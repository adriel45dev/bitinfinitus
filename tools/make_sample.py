#!/usr/bin/env python3
"""
make_sample.py - gera o video de exemplo do site (fogos de artificio sobre uma cidade).

Animacao 100% procedural (numpy + Pillow + ffmpeg): nenhuma imagem de terceiros,
entao o video pode ser publicado livremente junto com o site.

Uso:
  python tools/make_sample.py site/media/exemplo.mp4
"""
import subprocess
import sys

import numpy as np
from PIL import Image, ImageFilter

W, H, FPS, SECONDS = 720, 900, 30, 10
GRAVITY = np.array([0.0, 140.0])        # px/s^2
HORIZON = int(H * 0.80)
rng = np.random.default_rng(7)

PALETTE = np.array([
    [1.00, 0.78, 0.40],   # dourado
    [1.00, 0.95, 0.85],   # branco quente
    [1.00, 0.35, 0.45],   # vermelho
    [0.35, 0.85, 1.00],   # ciano
    [0.65, 0.45, 1.00],   # violeta
    [0.45, 1.00, 0.55],   # verde
])


# ------------------------------------------------------------------ cenario
def build_city():
    """Silhueta de predios com janelas acesas + reflexo na agua."""
    img = np.zeros((H, W, 3), np.float32)
    x = 0
    while x < W:
        bw = int(rng.integers(26, 70))
        bh = int(rng.integers(30, 150))
        top = HORIZON - bh
        img[top:HORIZON, x:x + bw] = (0.035, 0.04, 0.06)
        for wy in range(top + 6, HORIZON - 4, 9):            # janelas
            for wx in range(x + 4, x + bw - 4, 8):
                if rng.random() < 0.28:
                    c = PALETTE[0] if rng.random() < 0.7 else np.array([0.75, 0.85, 1.0])
                    img[wy:wy + 3, wx:wx + 3] = c * rng.uniform(0.25, 0.7)
        if rng.random() < 0.25:                               # luz vermelha no topo
            img[top - 3:top, x + bw // 2 - 1:x + bw // 2 + 2] = (1.0, 0.2, 0.15)
        x += bw + int(rng.integers(0, 6))
    return img


def build_stars():
    n = 260
    return np.stack([rng.uniform(0, W, n), rng.uniform(0, HORIZON - 160, n),
                     rng.uniform(0.15, 0.7, n), rng.uniform(0, 6.28, n)], 1)


# ------------------------------------------------------------------ fogos
class Show:
    def __init__(self):
        self.rockets = []     # [x, y, vx, vy, explode_y, color_idx]
        self.p = np.zeros((0, 2), np.float32)   # posicao das particulas
        self.v = np.zeros((0, 2), np.float32)   # velocidade
        self.c = np.zeros((0, 3), np.float32)   # cor
        self.life = np.zeros(0, np.float32)     # vida restante (s)
        self.max_life = np.zeros(0, np.float32)
        self.flashes = []     # [x, y, idade]

    def launch(self, x=None):
        x = rng.uniform(W * 0.2, W * 0.8) if x is None else x
        self.rockets.append([x, HORIZON, rng.uniform(-25, 25), -rng.uniform(420, 520),
                             rng.uniform(H * 0.18, H * 0.42), int(rng.integers(len(PALETTE)))])

    def explode(self, x, y, ci):
        n = int(rng.integers(160, 260))
        ang = rng.uniform(0, 2 * np.pi, n)
        spd = rng.uniform(0.35, 1.0, n) ** 0.5 * rng.uniform(150, 230)   # casca esferica
        v = np.stack([np.cos(ang) * spd, np.sin(ang) * spd], 1)
        col = np.repeat(PALETTE[ci][None], n, 0)
        mix = rng.random(n) < 0.25                                       # pontos brancos
        col[mix] = PALETTE[1]
        life = rng.uniform(1.6, 2.6, n)
        self.p = np.vstack([self.p, np.repeat([[x, y]], n, 0)]).astype(np.float32)
        self.v = np.vstack([self.v, v]).astype(np.float32)
        self.c = np.vstack([self.c, col]).astype(np.float32)
        self.life = np.concatenate([self.life, life]).astype(np.float32)
        self.max_life = np.concatenate([self.max_life, life]).astype(np.float32)
        self.flashes.append([x, y, 0.0])

    def step(self, dt):
        alive = []
        for r in self.rockets:
            r[0] += r[2] * dt
            r[1] += r[3] * dt
            r[3] += GRAVITY[1] * dt * 0.5
            if r[1] <= r[4]:
                self.explode(r[0], r[1], r[5])
            else:
                alive.append(r)
        self.rockets = alive

        self.v *= np.float32(0.985 ** (dt * 60))                       # arrasto do ar
        self.v += GRAVITY.astype(np.float32) * dt * 0.55
        self.p += self.v * dt
        self.life -= dt
        keep = self.life > 0
        self.p, self.v, self.c = self.p[keep], self.v[keep], self.c[keep]
        self.life, self.max_life = self.life[keep], self.max_life[keep]
        self.flashes = [[x, y, a + dt] for x, y, a in self.flashes if a < 0.35]


def splat(img, xs, ys, cols, size=1):
    """Soma pontos (aditivo) na imagem."""
    xi, yi = np.rint(xs).astype(int), np.rint(ys).astype(int)
    for dy in range(-size + 1, size):
        for dx in range(-size + 1, size):
            x, y = xi + dx, yi + dy
            ok = (x >= 0) & (x < W) & (y >= 0) & (y < H)
            np.add.at(img, (y[ok], x[ok]), cols[ok])


# ------------------------------------------------------------------ main
def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "site/media/exemplo.mp4"
    enc = subprocess.Popen([
        "ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
        "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "24",
        "-preset", "slow", "-movflags", "+faststart", out], stdin=subprocess.PIPE)

    city, stars, show = build_city(), build_stars(), Show()
    sky = np.linspace(0.0, 1.0, H, dtype=np.float32)[:, None, None] * np.array([0.02, 0.03, 0.06], np.float32)
    trails = np.zeros((H, W, 3), np.float32)
    # roteiro: (segundo, posicao x relativa ou None = aleatoria)
    schedule = [(0.2, 0.5), (1.4, 0.3), (1.9, 0.72), (3.2, 0.5), (3.5, None), (4.6, 0.25),
                (4.9, 0.78), (5.8, 0.5), (6.6, None), (6.9, None), (7.2, 0.5), (7.6, None)]
    dt, total = 1 / FPS, FPS * SECONDS

    for f in range(total):
        t = f * dt
        for s, x in [e for e in schedule if t <= e[0] < t + dt]:
            show.launch(None if x is None else x * W)
        show.step(dt)

        trails *= 0.80                                            # rastro que se apaga
        fade = np.clip(show.life / show.max_life, 0, 1)[:, None] ** 1.4
        flick = rng.uniform(0.6, 1.0, (len(fade), 1))             # cintilacao
        splat(trails, show.p[:, 0], show.p[:, 1], show.c * fade * flick * 1.4, size=2)
        for r in show.rockets:
            splat(trails, np.array([r[0]]), np.array([r[1]]), np.array([[1.0, 0.85, 0.6]]) * 1.6, size=2)

        frame = sky + trails
        twinkle = stars[:, 2] * (0.75 + 0.25 * np.sin(t * 3 + stars[:, 3]))
        splat(frame, stars[:, 0], stars[:, 1], np.repeat(twinkle[:, None], 3, 1) * 0.8)
        for x, y, a in show.flashes:                              # clarao da explosao
            yy, xx = np.ogrid[:H, :W]
            frame += np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * 70 ** 2))[..., None] \
                * (0.35 * (1 - a / 0.35)) * np.array([1.0, 0.9, 0.75], np.float32)

        # brilho (bloom) + cidade + reflexo dos fogos na agua
        glow = np.asarray(Image.fromarray((np.clip(frame, 0, 1) * 255).astype(np.uint8))
                          .filter(ImageFilter.GaussianBlur(6)), np.float32) / 255
        frame = frame + glow * 0.9
        city_mask = city.sum(2, keepdims=True) > 0
        frame = np.where(city_mask, city, frame)
        refl = frame[HORIZON - (H - HORIZON):HORIZON][::-1] * 0.25
        frame[HORIZON:] = city[HORIZON:] + refl * np.linspace(1, 0.2, H - HORIZON)[:, None, None]

        enc.stdin.write((np.clip(frame, 0, 1) * 255).astype(np.uint8).tobytes())
        if f % 30 == 0:
            print(f"\r  {f}/{total}", end="", flush=True)

    enc.stdin.close()
    enc.wait()
    print(f"\npronto -> {out}")


if __name__ == "__main__":
    main()
