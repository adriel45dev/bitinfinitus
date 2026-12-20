#!/usr/bin/env python3
"""
make_track.py - gera as trilhas do ASCII Live (synthwave em lá menor, 128 BPM).

Síntese 100% procedural (só numpy): nenhuma amostra ou música de terceiros, então
o áudio pode ser publicado livremente junto com o site, sob a mesma licença MIT.

Dois formatos:
  loop   4 compassos (7,5 s), o tamanho do vídeo de prévia da home. Renderizado
         "em círculo": as caudas das notas que passam do fim voltam para o começo,
         então ele repete sem emenda.
  song   16 compassos (30 s) + final: uma trilha alternativa (não usada no site). Introdução
         só com pad e arpejo (0:00-0:07), bateria a partir de 0:07,5, variação do
         arpejo em 0:15 e um acorde final que soa até sumir.

Uso:
  python tools/make_track.py loop saida.wav
  python tools/make_track.py song saida.wav
"""
import sys
import wave

import numpy as np

SR = 44100
BPM = 128
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(3)

# Lá menor: Am - F - C - G (um compasso cada)
CHORDS = [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]]
ROOTS = [45, 41, 48, 43]


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def saw(f, t, cutoff):
    """Dente de serra aditiva: só harmônicos abaixo do 'cutoff' (já sai filtrada)."""
    out = np.zeros_like(t)
    k = 1
    while k * f < cutoff and k < 60:
        out += np.sin(2 * np.pi * k * f * t) / k
        k += 1
    return out * (2 / np.pi)


def square(f, t, cutoff):
    out = np.zeros_like(t)
    k = 1
    while k * f < cutoff and k < 40:
        out += np.sin(2 * np.pi * k * f * t) / k
        k += 2
    return out * (4 / np.pi)


class Track:
    """Mixer estéreo. circular=True: o que passa do fim volta para o começo."""

    def __init__(self, n, circular):
        self.n, self.circular = n, circular
        self.buf = np.zeros((2, n))

    def add(self, start_s, sig, pan=0.0, gain=1.0):
        i0 = int(round(start_s * SR))
        sig = sig * gain
        left, right = sig * np.sqrt((1 - pan) / 2), sig * np.sqrt((1 + pan) / 2)
        idx = i0 + np.arange(len(sig))
        if self.circular:
            idx %= self.n
        else:
            keep = idx < self.n
            idx, left, right = idx[keep], left[keep], right[keep]
        np.add.at(self.buf[0], idx, left)
        np.add.at(self.buf[1], idx, right)


def env_adsr(n, a, d, s, r, hold):
    """Envelope em amostras: ataque, decaimento, sustentação, soltura; 'hold' = duração da nota."""
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-6), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-6)))
    after = t > hold
    e[after] = e[after] * np.exp(-(t[after] - hold) / max(r, 1e-6))
    return e


def kick():
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 45 + 95 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    click = np.exp(-t / 0.004) * 0.4
    return (np.sin(ph) * np.exp(-t / 0.18) + click) * 0.9


def snare():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    noise = noise - np.convolve(noise, np.ones(6) / 6, mode="same")      # tira os graves
    tone = np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.05)
    return (noise * np.exp(-t / 0.09) * 0.25 + tone * 0.5) * 0.8


def hat(open_=False):
    n = int((0.2 if open_ else 0.06) * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    for _ in range(2):
        noise = noise - np.convolve(noise, np.ones(3) / 3, mode="same")
    return noise * np.exp(-t / (0.06 if open_ else 0.015)) * 0.07


def sidechain(n, drums_from):
    """'Respiração' do synthwave: tudo abaixa um pouco a cada bumbo (só onde há bateria)."""
    t = np.arange(n) / SR
    duck = 1 - 0.55 * np.exp(-(t % BEAT) / 0.11)
    return np.where(t >= drums_from, duck, 1.0)


def pad(track, t0, chord, length, gain=0.07, release=0.35):
    n = int((length + 5 * release) * SR)
    t = np.arange(n) / SR
    e = env_adsr(n, 0.25, 0.8, 0.8, release, length)
    for note in chord:
        for det, pan in ((-0.08, -0.5), (0.0, 0.0), (0.08, 0.5)):
            track.add(t0, saw(hz(note + det), t, 2400) * e, pan=pan, gain=gain)


def bar_music(track, t0, chord, root, bass=True, arp_gain=0.07, arp_up=False):
    pad(track, t0, chord, BAR)
    if bass:                                   # colcheias na fundamental, com "pluck"
        for k in range(8):
            n = int(BEAT / 2 * SR)
            t = np.arange(n) / SR
            f = hz(root - 12 + (12 if k % 4 == 3 else 0))
            e = env_adsr(n, 0.004, 0.09, 0.35, 0.03, BEAT / 2 - 0.03)
            track.add(t0 + k * BEAT / 2, saw(f, t, 900) * e, gain=0.32)
    # arpejo: semicolcheias subindo pelo acorde, uma oitava acima (duas na variação)
    pattern = [0, 1, 2, 1] * 4 if not arp_up else [0, 1, 2, 0, 1, 2, 0, 2] * 2
    for k, p in enumerate(pattern):
        note = chord[p] + 12 + (12 if (k % 8 >= 6 or arp_up) else 0)
        n = int(0.5 * SR)
        t = np.arange(n) / SR
        e = np.exp(-t / 0.09) * np.minimum(1, t / 0.003)
        sig = square(hz(note), t, 5000) * e
        when = t0 + k * BEAT / 4
        pan = -0.35 if k % 2 else 0.35
        track.add(when, sig, pan=pan, gain=arp_gain)
        track.add(when + 3 * BEAT / 4, sig, pan=-pan, gain=arp_gain * 0.43)     # eco em 3/16
        track.add(when + 6 * BEAT / 4, sig, pan=pan, gain=arp_gain * 0.17)


def bar_drums(track, t0, fill=False):
    for b in range(4):
        tb = t0 + b * BEAT
        track.add(tb, kick())
        if b % 2 == 1:
            track.add(tb, snare(), pan=0.05)
        track.add(tb + BEAT / 2, hat(open_=(b == 3)), pan=0.3)
        track.add(tb + BEAT / 4, hat(), pan=0.3, gain=0.5)
        track.add(tb + 3 * BEAT / 4, hat(), pan=0.3, gain=0.5)
    if fill:                                   # virada de caixa no último tempo
        for k in range(4):
            track.add(t0 + 3 * BEAT + k * BEAT / 4, snare(), pan=-0.1, gain=0.35 + 0.15 * k)


def render(mode):
    if mode == "loop":
        bars, drums_from, n, circular = 4, 0.0, int(round(4 * BAR * SR)), True
    else:
        bars, drums_from, circular = 16, 4 * BAR, False
        n = int(round((16 * BAR + 3.0) * SR))  # 30 s + cauda do acorde final
    drums, music = Track(n, circular), Track(n, circular)

    for bar in range(bars):
        t0 = bar * BAR
        chord, root = CHORDS[bar % 4], ROOTS[bar % 4]
        intro = t0 < drums_from
        if intro:
            bar_music(music, t0, chord, root, bass=bar >= 2, arp_gain=0.05)
        else:
            bar_music(music, t0, chord, root, arp_up=(8 <= bar < 12))
            bar_drums(drums, t0, fill=(mode == "song" and bar % 4 == 3))
        if intro and bar == 3:                 # entrada da bateria anunciada por uma virada
            for k in range(8):
                drums.add(t0 + 2 * BEAT + k * BEAT / 4, snare(), gain=0.15 + 0.08 * k)

    if mode == "song":                         # final: bumbo + Lá menor soando até sumir
        t_end = 16 * BAR
        drums.add(t_end, kick())
        pad(music, t_end, [45] + CHORDS[0] + [69], 1.0, gain=0.08, release=0.7)

    mix = drums.buf * 0.9 + music.buf * sidechain(n, drums_from)
    if mode == "song":                         # fade nos últimos 2,5 s
        t = np.arange(n) / SR
        mix *= np.clip((n / SR - t) / 2.5, 0, 1)
    mix = np.tanh(mix * 1.2) / np.tanh(1.2)    # saturação suave, segura os picos
    mix *= 0.89 / np.max(np.abs(mix))
    mix *= 0.6                                 # ~-16 LUFS: confortável para ouvir no site
    return mix


def main(mode, out_path):
    mix = render(mode)
    pcm = (mix.T * 32767).astype("<i2")
    with wave.open(out_path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{out_path}: {mix.shape[1] / SR:.3f} s, {BPM} BPM, modo {mode}")


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("loop", "song"):
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
