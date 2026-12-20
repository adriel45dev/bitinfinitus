#!/usr/bin/env python3
"""
ascii_video.py - converte um video comum em video ASCII colorido.

Pipeline (por frame):
  1. ffmpeg decodifica o video ja reduzido para COLS x ROWS pixels
     (filtro "area" = cada pixel resultante e a MEDIA da celula original).
  2. Para cada celula: luminancia -> indice no charset (ordenado por densidade).
  3. Cada caractere e pintado com a cor media da propria celula.
  4. Efeitos opcionais: bloom (brilho), scanlines, fundo tingido.
  5. Os frames prontos vao por pipe para outro ffmpeg, que codifica o MP4
     e copia o audio original.

A "animacao" e simplesmente o movimento do video de origem: cada frame e
convertido de forma independente, 30 vezes por segundo.

Uso:
  python ascii_video.py entrada.mp4 saida.mp4
  python ascii_video.py entrada.mp4 saida.mp4 --cols 120 --charset letters --bloom 0.8
  python ascii_video.py entrada.mp4 previa.png --preview 3.5     # testa 1 frame
"""
import argparse
import json
import os
import subprocess
import sys
import time

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# Os conjuntos nao precisam estar em ordem: o script mede a "tinta" de cada
# caractere na fonte escolhida e ordena sozinho do mais vazio ao mais cheio.
CHARSETS = {
    "classic": " .:-=+*#%@",
    "letters": " .,:;-~+*vxcsoeaVXYW&%8@0",          # parecido com os videos de referencia
    "dense": " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    "symbols": " .·:+*x%#@",
    "binary": " 01",
    "blocks": " ░▒▓█",
}

DEFAULT_FONTS = [
    "C:/Windows/Fonts/consola.ttf",
    "C:/Windows/Fonts/lucon.ttf",
    "C:/Windows/Fonts/cour.ttf",
    "/System/Library/Fonts/Menlo.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
]


# ---------------------------------------------------------------- utilidades
def hex_to_rgb(s):
    s = s.lstrip("#")
    return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32) / 255.0


def probe(path):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-print_format", "json",
        "-show_streams", "-show_format", path,
    ])
    info = json.loads(out)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    num, den = v.get("avg_frame_rate", "30/1").split("/")
    fps = float(num) / float(den) if float(den) else 30.0
    has_audio = any(s["codec_type"] == "audio" for s in info["streams"])
    duration = float(info["format"].get("duration", 0) or 0)
    return int(v["width"]), int(v["height"]), fps, has_audio, duration


def load_font(path, size):
    candidates = [path] if path else DEFAULT_FONTS
    for p in candidates:
        if p and os.path.exists(p):
            return ImageFont.truetype(p, size)
    sys.exit("Nenhuma fonte monoespacada encontrada. Use --font caminho/para/fonte.ttf")


# ------------------------------------------------------------- atlas de glifos
def build_atlas(chars, font):
    """Renderiza cada caractere numa celula e devolve (glifos, cw, ch) ordenados por densidade."""
    ascent, descent = font.getmetrics()
    cw = int(round(font.getlength("M")))
    ch = ascent + descent

    seen, uniq = set(), []
    for c in chars:
        if c not in seen:
            seen.add(c)
            uniq.append(c)

    glyphs, ink = [], []
    for c in uniq:
        im = Image.new("L", (cw, ch), 0)
        ImageDraw.Draw(im).text((0, 0), c, font=font, fill=255)
        a = np.asarray(im, dtype=np.float32) / 255.0
        glyphs.append(a)
        ink.append(a.mean())

    order = np.argsort(ink, kind="stable")
    glyphs = np.stack([glyphs[i] for i in order])
    ordered = "".join(uniq[i] for i in order)
    return glyphs, ordered, cw, ch


# --------------------------------------------------------------- renderizacao
class Renderer:
    def __init__(self, args, cols, rows, glyphs, cw, ch):
        self.a = args
        self.cols, self.rows, self.cw, self.ch = cols, rows, cw, ch
        self.glyphs = glyphs
        self.n = len(glyphs)
        self.W, self.H = cols * cw, rows * ch
        self.bg = hex_to_rgb(args.bg)
        self.mono = hex_to_rgb(args.color) if args.color_mode == "mono" else None
        self.rng = np.random.default_rng(args.seed)

        # mascara de scanlines (escurece 1 linha a cada 3)
        self.scan = None
        if args.scanlines > 0:
            y = np.arange(self.H)
            self.scan = np.where(y % 3 == 0, 1.0 - args.scanlines, 1.0).astype(np.float32)[:, None, None]

    def frame(self, small_rgb):
        """small_rgb: (rows, cols, 3) uint8 -> imagem final (H, W, 3) uint8."""
        a = self.a
        rgb = small_rgb.astype(np.float32) / 255.0

        # 1) luminancia perceptual (Rec. 709)
        lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

        # 2) ajustes: pontos de preto/branco, contraste (gamma), inversao
        lum = np.clip((lum - a.black) / max(a.white - a.black, 1e-6), 0, 1)
        lum = lum ** a.gamma
        if a.invert:
            lum = 1.0 - lum

        # 3) "jitter": pequena variacao aleatoria por celula -> o texto fica vivo,
        #    os caracteres trocam entre vizinhos de densidade a cada frame
        if a.jitter > 0:
            lum = lum + self.rng.uniform(-a.jitter, a.jitter, lum.shape).astype(np.float32)
            lum = np.clip(lum, 0, 1)

        idx = np.rint(lum * (self.n - 1)).astype(np.int32)

        # 4) cor de cada caractere
        if self.mono is not None:
            color = self.mono[None, None, :] * (0.35 + 0.65 * lum[..., None])
        else:
            gray = lum[..., None]
            color = gray + (rgb - gray) * a.saturation   # saturacao
            color = color * a.brightness
        color = np.clip(color, 0, 1)

        # 5) monta a imagem: cada celula recebe o glifo escolhido
        m = self.glyphs[idx]                                   # (rows, cols, ch, cw)
        m = m.transpose(0, 2, 1, 3).reshape(self.H, self.W)    # (H, W)
        col_big = np.repeat(np.repeat(color, self.ch, axis=0), self.cw, axis=1)

        base = self.bg[None, None, :]
        if a.bg_tint > 0:   # fundo levemente tingido com a cor da celula
            base = base + col_big * a.bg_tint
        img = base + m[..., None] * col_big

        # 6) bloom: borra uma copia reduzida e soma por cima (brilho de "luz")
        if a.bloom > 0:
            small = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
            k = 4
            small = small.resize((max(1, self.W // k), max(1, self.H // k)), Image.BILINEAR)
            small = small.filter(ImageFilter.GaussianBlur(a.bloom_radius))
            small = small.resize((self.W, self.H), Image.BILINEAR)
            glow = np.asarray(small, dtype=np.float32) / 255.0
            glow = np.clip(glow - a.bloom_threshold, 0, 1) / (1 - a.bloom_threshold)
            img = img + glow * a.bloom

        if self.scan is not None:
            img = img * self.scan

        return (np.clip(img, 0, 1) * 255).astype(np.uint8)


# ----------------------------------------------------------------------- main
def parse_args():
    p = argparse.ArgumentParser(description="Converte video em video ASCII colorido.")
    p.add_argument("input")
    p.add_argument("output", help=".mp4 (video) ou .png (com --preview)")
    p.add_argument("--cols", type=int, default=110, help="colunas de caracteres (detalhe)")
    p.add_argument("--width", type=int, default=1080, help="largura aproximada do video final")
    p.add_argument("--font", default=None, help="fonte monoespacada .ttf")
    p.add_argument("--font-size", type=int, default=None, help="tamanho da fonte (padrao: calculado por --width)")
    p.add_argument("--charset", default="letters",
                   help=f"preset ({', '.join(CHARSETS)}) ou uma string propria de caracteres")
    p.add_argument("--color-mode", choices=["source", "mono"], default="source")
    p.add_argument("--color", default="#33ff88", help="cor usada em --color-mode mono")
    p.add_argument("--bg", default="#05070a", help="cor de fundo")
    p.add_argument("--bg-tint", type=float, default=0.0, help="0..0.3 fundo tingido pela cor da celula")
    p.add_argument("--saturation", type=float, default=1.25)
    p.add_argument("--brightness", type=float, default=1.35)
    p.add_argument("--gamma", type=float, default=0.8, help="<1 clareia tons medios, >1 escurece")
    p.add_argument("--black", type=float, default=0.03, help="luminancia abaixo disso vira vazio")
    p.add_argument("--white", type=float, default=0.95)
    p.add_argument("--invert", action="store_true", help="para fundos claros")
    p.add_argument("--jitter", type=float, default=0.04, help="variacao aleatoria de caractere por frame")
    p.add_argument("--bloom", type=float, default=0.6, help="intensidade do brilho (0 desliga)")
    p.add_argument("--bloom-radius", type=float, default=3.0)
    p.add_argument("--bloom-threshold", type=float, default=0.25)
    p.add_argument("--scanlines", type=float, default=0.12, help="0 desliga")
    p.add_argument("--fps", type=float, default=None, help="padrao: o do video original")
    p.add_argument("--start", type=float, default=None, help="segundo inicial")
    p.add_argument("--duration", type=float, default=None, help="duracao em segundos")
    p.add_argument("--preview", type=float, default=None, help="renderiza so o frame neste segundo (PNG)")
    p.add_argument("--crf", type=int, default=18, help="qualidade x264 (menor = melhor)")
    p.add_argument("--seed", type=int, default=0)
    return p.parse_args()


def main():
    a = parse_args()
    src_w, src_h, src_fps, has_audio, duration = probe(a.input)
    fps = a.fps or src_fps

    chars = CHARSETS.get(a.charset, a.charset)
    if chars[0] != " " and " " not in chars:
        chars = " " + chars   # garante que areas escuras fiquem vazias

    # tamanho da fonte: escolhido para o video final ficar com ~--width px
    size = a.font_size
    if size is None:
        f = load_font(a.font, 100)
        size = max(6, int(a.width / a.cols / (f.getlength("M") / 100)))
    font = load_font(a.font, size)
    glyphs, ordered, cw, ch = build_atlas(chars, font)

    # linhas: compensa que a celula de caractere e mais alta que larga
    rows = max(1, int(round(a.cols * (src_h / src_w) * (cw / ch))))
    cols = a.cols
    R = Renderer(a, cols, rows, glyphs, cw, ch)
    print(f"origem {src_w}x{src_h} @ {src_fps:.2f}fps | grade {cols}x{rows} | "
          f"celula {cw}x{ch}px (fonte {size}) | saida {R.W}x{R.H}")
    print(f"charset (vazio->cheio): {ordered!r}")

    # ---- decodificador: ja entrega cada frame reduzido a cols x rows
    dec = ["ffmpeg", "-v", "error"]
    if a.preview is not None:
        dec += ["-ss", str(a.preview)]
    elif a.start is not None:
        dec += ["-ss", str(a.start)]
    dec += ["-i", a.input]
    if a.duration is not None and a.preview is None:
        dec += ["-t", str(a.duration)]
    vf = f"fps={fps},scale={cols}:{rows}:flags=area"
    dec += ["-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24"]
    if a.preview is not None:
        dec += ["-frames:v", "1"]
    dec += ["-"]
    decoder = subprocess.Popen(dec, stdout=subprocess.PIPE)
    frame_bytes = cols * rows * 3

    # ---- modo previa: um unico PNG
    if a.preview is not None:
        buf = decoder.stdout.read(frame_bytes)
        decoder.wait()
        if len(buf) < frame_bytes:
            sys.exit("Nao foi possivel ler o frame (tempo alem da duracao?)")
        out = R.frame(np.frombuffer(buf, np.uint8).reshape(rows, cols, 3))
        Image.fromarray(out).save(a.output)
        print(f"previa salva em {a.output}")
        return

    # ---- codificador: recebe frames prontos e copia o audio original
    enc = ["ffmpeg", "-v", "error", "-y",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{R.W}x{R.H}", "-r", str(fps), "-i", "-"]
    if has_audio:
        if a.start is not None:
            enc += ["-ss", str(a.start)]
        if a.duration is not None:
            enc += ["-t", str(a.duration)]
        enc += ["-i", a.input, "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "192k", "-shortest"]
    enc += ["-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", str(a.crf), "-preset", "medium",
            "-movflags", "+faststart", a.output]
    encoder = subprocess.Popen(enc, stdin=subprocess.PIPE)

    total = int((a.duration or max(duration - (a.start or 0), 0)) * fps) or None
    t0, i = time.time(), 0
    try:
        while True:
            buf = decoder.stdout.read(frame_bytes)
            if len(buf) < frame_bytes:
                break
            small = np.frombuffer(buf, np.uint8).reshape(rows, cols, 3)
            encoder.stdin.write(R.frame(small).tobytes())
            i += 1
            if i % 15 == 0:
                el = time.time() - t0
                pct = f"{100 * i / total:5.1f}%" if total else ""
                print(f"\r  frame {i}{'/' + str(total) if total else ''} {pct}  {i / el:.1f} fps",
                      end="", flush=True)
    finally:
        encoder.stdin.close()
        encoder.wait()
        decoder.wait()
    print(f"\npronto: {i} frames em {time.time() - t0:.1f}s -> {a.output}")


if __name__ == "__main__":
    main()
