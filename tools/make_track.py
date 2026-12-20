#!/usr/bin/env python3
"""
make_track.py - gera a trilha da prévia do ASCII Live (loop synthwave de 7,5 s).

Síntese 100% procedural (só numpy): nenhuma amostra ou música de terceiros, então
o áudio pode ser publicado livremente junto com o site, sob a mesma licença MIT.

O loop tem exatamente 4 compassos a 128 BPM (7,5 s), o mesmo tamanho do vídeo de
prévia, e é renderizado "em círculo": as caudas das notas que passam do fim voltam
para o começo, então ele repete sem emenda.

Uso:
  python tools/make_track.py saida.wav
"""
import sys
import wave

import numpy as np

SR = 44100
BPM = 128
BEAT = 60 / BPM
BAR = 4 * BEAT
N = int(round(4 * BAR * SR))          # 4 compassos = 7,5 s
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
    """Mixer circular: o que passa do fim volta para o começo."""

    def __init__(self):
        self.buf = np.zeros((2, N))

    def add(self, start_s, sig, pan=0.0, gain=1.0):
        i0 = int(round(start_s * SR)) % N
        sig = sig * gain
        left, right = sig * np.sqrt((1 - pan) / 2), sig * np.sqrt((1 + pan) / 2)
        for ch, s in ((0, left), (1, right)):
            idx = (i0 + np.arange(len(s))) % N
            np.add.at(self.buf[ch], idx, s)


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


def sidechain():
    """'Respiração' do synthwave: tudo abaixa um pouco a cada bumbo."""
    t = (np.arange(N) / SR) % BEAT
    return 1 - 0.55 * np.exp(-t / 0.11)


def main(out_path):
    drums, music = Track(), Track()

    # ---- bateria: bumbo em todo tempo, caixa no 2 e 4, chimbal nos contratempos
    for b in range(16):
        drums.add(b * BEAT, kick())
        if b % 2 == 1:
            drums.add(b * BEAT, snare(), pan=0.05)
        drums.add(b * BEAT + BEAT / 2, hat(open_=(b % 4 == 3)), pan=0.3)
        drums.add(b * BEAT + BEAT / 4, hat(), pan=0.3, gain=0.5)
        drums.add(b * BEAT + 3 * BEAT / 4, hat(), pan=0.3, gain=0.5)

    for bar, (chord, root) in enumerate(zip(CHORDS, ROOTS)):
        t0 = bar * BAR

        # ---- pad: três serras desafinadas por nota, ataque lento
        n = int((BAR + 0.6) * SR)
        t = np.arange(n) / SR
        e = env_adsr(n, 0.25, 0.8, 0.8, 0.35, BAR)
        for note in chord:
            for det, pan in ((-0.08, -0.5), (0.0, 0.0), (0.08, 0.5)):
                f = hz(note + det)
                music.add(t0, saw(f, t, 2400) * e, pan=pan, gain=0.07)

        # ---- baixo: colcheias na fundamental, com "pluck"
        for k in range(8):
            n = int(BEAT / 2 * SR)
            t = np.arange(n) / SR
            f = hz(root - 12 + (12 if k % 4 == 3 else 0))
            e = env_adsr(n, 0.004, 0.09, 0.35, 0.03, BEAT / 2 - 0.03)
            music.add(t0 + k * BEAT / 2, saw(f, t, 900) * e, gain=0.32)

        # ---- arpejo: semicolcheias subindo pelo acorde, uma oitava acima
        pattern = [0, 1, 2, 1] * 4
        for k, p in enumerate(pattern):
            note = chord[p] + 12 + (12 if k % 8 >= 6 else 0)
            n = int(0.5 * SR)
            t = np.arange(n) / SR
            e = np.exp(-t / 0.09) * np.minimum(1, t / 0.003)
            sig = square(hz(note), t, 5000) * e
            when = t0 + k * BEAT / 4
            pan = -0.35 if k % 2 else 0.35
            music.add(when, sig, pan=pan, gain=0.07)
            music.add(when + 3 * BEAT / 4, sig, pan=-pan, gain=0.03)      # eco em 3/16
            music.add(when + 6 * BEAT / 4, sig, pan=pan, gain=0.012)

    mix = drums.buf * 0.9 + music.buf * sidechain()
    mix = np.tanh(mix * 1.2) / np.tanh(1.2)               # saturação suave, segura os picos
    mix *= 0.89 / np.max(np.abs(mix))
    mix *= 0.6                                            # ~-16 LUFS: confortável para uma prévia

    pcm = (mix.T * 32767).astype("<i2")
    with wave.open(out_path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{out_path}: {N / SR:.3f} s, {BPM} BPM")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
