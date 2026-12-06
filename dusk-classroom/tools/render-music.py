"""Render the original sixteen-bar felt-piano loop with NumPy, SciPy and FFmpeg."""
from pathlib import Path
import subprocess
import tempfile

import numpy as np
from scipy import signal
from scipy.io import wavfile


RATE = 44100
BEAT = 1.0
LENGTH = int(64 * BEAT * RATE)
TONE = 2 * np.pi

# Root, mid-register voicing, and melody (beat, MIDI note, hold length).
SCORE = (
    (38, (50, 57, 61, 64, 66), ((0.85, 78, 1.6), (2.18, 76, 0.8), (3.16, 74, 1.2))),
    (37, (49, 57, 59, 64), ((0.45, 69, 1.45), (2.64, 76, 1.44))),
    (35, (47, 54, 57, 62, 66), ((0.04, 74, 1.7), (2.04, 78, 1.3), (3.34, 76, 0.7))),
    (43, (50, 55, 57, 59, 66), ((0.6, 74, 1.9), (2.8, 71, 1.18))),
    (40, (47, 55, 62, 66), ((1.04, 71, 0.66), (1.86, 74, 0.68), (2.71, 78, 1.4))),
    (42, (50, 57, 62, 64, 66), ((0.50, 76, 1.25), (2.12, 74, 1.45))),
    (43, (50, 59, 62, 64), ((0.97, 71, 1.65), (2.92, 76, 1.35))),
    (45, (52, 57, 59, 61, 67), ((0.56, 73, 1.38), (2.82, 69, 1.04))),
    (38, (50, 57, 61, 64, 66), ((0.08, 78, 1.45), (1.49, 81, 0.93), (2.78, 76, 1.05))),
    (42, (49, 54, 57, 61, 64), ((0.55, 73, 1.6), (2.77, 76, 1.33))),
    (35, (47, 54, 57, 62, 66), ((0.07, 78, 1.35), (1.64, 74, 1.85))),
    (43, (50, 55, 59, 62, 66), ((0.64, 71, 1.5), (2.9, 69, 0.95))),
    (40, (47, 55, 59, 62, 66), ((0.6, 74, 1.32), (2.3, 78, 0.68), (3.14, 76, 0.97))),
    (45, (52, 55, 57, 61, 64), ((0.47, 73, 1.3), (2.7, 69, 1.0))),
    (38, (50, 57, 59, 62, 66), ((0.13, 74, 2.7), (3.09, 66, 0.83))),
    (45, (52, 57, 61, 64), ((0.64, 69, 1.5),)),
)


def felt_piano(note, hold, velocity, generator):
    time = np.arange(round((hold + 1.5) * RATE)) / RATE
    frequency = 440 * 2 ** ((note - 69) / 12)
    sound = np.zeros_like(time)
    for index, strength in enumerate((1, .43, .21, .097, .043, .030, .020, .011), 1):
        partial = frequency * index * np.sqrt(1 + .00021 * index * index)
        if partial >= RATE / 2:
            break
        decay = 1.76 / (1 + (index - 1) * .51) + .14
        sound += strength * np.sin(TONE * partial * time) * np.exp(-time / decay)
        sound += strength * .09 * np.sin(TONE * (partial * 1.0008) * time) * np.exp(-time / (decay * 1.19))
    hammer = generator.normal(0, .03, time.size) * np.exp(-time / .026)
    attack = 1 - np.exp(-time / .007)
    release = np.exp(-np.maximum(time - hold, 0) / .25)
    return (sound + hammer) * attack * release * velocity


def arrange():
    generator = np.random.default_rng(421)
    dry = np.zeros((LENGTH, 2))

    def add(beat, note, hold, velocity):
        panned = np.clip((note - 60) / 85, -.42, .42)
        tone = felt_piano(note, hold * BEAT, velocity, generator)
        start = round(beat * BEAT * RATE)
        placement = (start + np.arange(tone.size)) % LENGTH
        dry[placement] += tone[:, None] * np.sqrt([(1 - panned) / 2, (1 + panned) / 2])

    for bar, (root, chord, melody) in enumerate(SCORE):
        start = bar * 4
        add(start + .02, root, 2.52, .053)
        for beat, index, velocity in ((.13, 0, .034), (.64, 1, .029), (1.27, 2, .026),
                                     (1.89, -1, .032), (2.55, 1, .027), (3.42, -2, .024)):
            add(start + beat + generator.uniform(-.024, .024), chord[index], 1.48, velocity)
        for position, note, hold in melody:
            add(start + position, note, hold, generator.uniform(.049, .068))

    wet = dry.copy()
    softened = signal.sosfilt(signal.butter(2, 3250, fs=RATE, output='sos'), dry, axis=0)
    for delay, amount in ((.026, .16), (.063, .12), (.099, .092), (.161, .07), (.258, .046), (.348, .03), (.49, .013)):
        wet += np.roll(softened[:, ::-1], round(delay * RATE), axis=0) * amount

    air = signal.sosfilt(signal.butter(2, (180, 630), btype='bandpass', fs=RATE, output='sos'),
                         generator.normal(0, 1, (LENGTH, 2)), axis=0)
    phase = np.arange(LENGTH) / LENGTH
    wet += air * (.019 + .008 * np.sin(phase * TONE * 4))[:, None]
    return np.int16(np.clip(wet * 1.84, -1, 1) * 32767)


if __name__ == '__main__':
    destination = Path(__file__).resolve().parents[1] / 'assets' / 'classroom-theme.mp3'
    with tempfile.TemporaryDirectory() as directory:
        wave = Path(directory) / 'classroom.wav'
        wavfile.write(wave, RATE, arrange())
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(wave),
                        '-codec:a', 'libmp3lame', '-q:a', '6', '-metadata', 'title=After Class',
                        str(destination)], check=True)
