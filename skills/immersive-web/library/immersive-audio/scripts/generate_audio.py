#!/usr/bin/env python3
"""Generate original, deterministic mono WAV ambience and UI tones (stdlib only)."""
import argparse
import math
import random
import struct
import wave
from pathlib import Path

RATE = 22050

def write_wav(path, seconds, kind, seed):
    rng = random.Random(seed)
    frames = bytearray()
    filtered = 0.0
    for i in range(int(RATE * seconds)):
        t = i / RATE
        fade = min(1.0, t / .35, (seconds - t) / .5)
        if kind == 'ambient':
            noise = rng.uniform(-1, 1)
            filtered = filtered * .985 + noise * .015
            sample = (.16 * math.sin(2*math.pi*110*t) + .08 * math.sin(2*math.pi*164.81*t) + .8*filtered) * fade
        elif kind == 'chime':
            sample = (.34*math.sin(2*math.pi*660*t) + .16*math.sin(2*math.pi*990*t)) * math.exp(-5*t) * fade
        else:
            sample = .28 * math.sin(2*math.pi*(420 + 160*t)*t) * math.exp(-12*t) * fade
        value = max(-32767, min(32767, int(sample * 32767)))
        frames.extend(struct.pack('<h', value))
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), 'wb') as wav:
        wav.setnchannels(1); wav.setsampwidth(2); wav.setframerate(RATE); wav.writeframes(frames)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('output', type=Path)
    p.add_argument('--kind', choices=['ambient','chime','click'], default='ambient')
    p.add_argument('--seconds', type=float, default=4.0)
    p.add_argument('--seed', type=int, default=20261207)
    args = p.parse_args()
    if not 0.05 <= args.seconds <= 60:
        p.error('--seconds must be between 0.05 and 60')
    write_wav(args.output, args.seconds, args.kind, args.seed)
    print(f'{args.output} | original procedural audio | seed={args.seed} | rate={RATE}Hz | mono PCM16')
if __name__ == '__main__':
    main()
