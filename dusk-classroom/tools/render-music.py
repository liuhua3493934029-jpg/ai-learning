"""Render the original piano and celesta loop with NumPy, SciPy and FFmpeg."""
from pathlib import Path
import subprocess
import tempfile

import numpy as np
from scipy import signal
from scipy.io import wavfile


RATE = 44100
BEAT = 60 / 86
TONE = 2 * np.pi

# Root, mid-register voicing, and melody (beat, MIDI note, hold length).
SCORE = (
    (38, (54, 57, 62, 66), ((.54, 74, .46), (1.04, 78, .70), (2.49, 76, .40), (3.03, 74, .76))),
    (42, (54, 57, 61, 64), ((.54, 69, .58), (1.58, 73, .44), (2.05, 76, 1.16))),
    (43, (55, 59, 62, 66), ((.50, 71, .48), (1.04, 74, .68), (2.00, 78, .44), (2.55, 81, .87))),
    (45, (52, 57, 61, 64), ((.17, 76, .80), (1.60, 73, .44), (2.14, 74, .76))),
    (35, (54, 57, 62, 66), ((.10, 74, .53), (.65, 78, .52), (1.27, 81, .70), (2.52, 83, .41), (3.10, 81, .76))),
    (42, (54, 57, 61, 64), ((.58, 78, .53), (1.31, 76, .52), (2.06, 73, 1.21))),
    (40, (52, 55, 59, 66), ((.50, 71, .43), (1.08, 74, .47), (1.61, 78, .86), (3.17, 76, .52))),
    (45, (55, 57, 61, 64), ((.51, 73, .57), (1.55, 69, .65), (2.72, 76, .54))),
    (43, (54, 59, 62, 67), ((.17, 79, .63), (1.12, 83, .82), (2.54, 81, .48), (3.07, 78, .70))),
    (38, (54, 57, 62, 66), ((.54, 74, .63), (1.54, 78, 1.09), (3.09, 76, .48))),
    (40, (55, 59, 62, 66), ((.13, 71, .68), (1.12, 74, .55), (1.74, 76, .66), (2.96, 78, .63))),
    (45, (55, 57, 61, 64), ((.55, 76, .92), (2.08, 73, 1.06))),
    (38, (54, 57, 62, 64), ((.17, 74, .48), (.73, 78, .59), (1.72, 81, 1.04), (3.12, 78, .61))),
    (42, (54, 57, 61, 64), ((.53, 73, .55), (1.57, 76, 1.16), (3.12, 74, .60))),
    (43, (54, 59, 62, 66), ((.16, 71, .73), (1.16, 74, .51), (1.77, 78, 1.07))),
    (45, (55, 57, 61, 64), ((.58, 76, .72), (2.04, 73, .70), (3.24, 69, .49))),
    (35, (54, 57, 62, 66), ((.54, 74, .58), (1.23, 78, .76), (2.54, 83, .49), (3.12, 81, .57))),
    (43, (55, 59, 62, 64), ((.58, 79, .72), (1.62, 76, .68), (2.63, 74, .68))),
    (45, (52, 55, 57, 61), ((.15, 76, .55), (1.09, 73, .67), (2.62, 69, .68))),
    (38, (54, 57, 62, 66), ((.20, 74, 1.78), (2.51, 78, .51), (3.19, 69, .38))),
)

LENGTH = round(len(SCORE) * 4 * BEAT * RATE)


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


def celesta(note, hold, velocity):
    time = np.arange(round((hold + .78) * RATE)) / RATE
    pitch = TONE * 440 * 2 ** ((note - 69) / 12)
    chime = (np.sin(pitch * time) * np.exp(-time / .37) +
             .21 * np.sin(2.01 * pitch * time) * np.exp(-time / .17) +
             .09 * np.sin(4.03 * pitch * time) * np.exp(-time / .076))
    return chime * (1 - np.exp(-time / .006)) * np.exp(-np.maximum(time - hold, 0) / .17) * velocity


def arrange():
    generator = np.random.default_rng(632)
    dry = np.zeros((LENGTH, 2))

    def add(beat, note, hold, velocity, bell=False):
        panned = np.clip((note - 60) / 85, -.42, .42)
        tone = (celesta(note, hold * BEAT, velocity) if bell else
                felt_piano(note, hold * BEAT, velocity, generator))
        start = round(beat * BEAT * RATE)
        placement = (start + np.arange(tone.size)) % LENGTH
        dry[placement] += tone[:, None] * np.sqrt([(1 - panned) / 2, (1 + panned) / 2])

    for bar, (root, chord, melody) in enumerate(SCORE):
        start = bar * 4
        add(start + .02, root, 1.56, .057)
        add(start + 2.53, root + 12, .69, .027)
        for beat, index, velocity in ((.17, 0, .031), (.62, 1, .027), (1.30, 2, .028),
                                     (1.78, -1, .037), (2.26, 1, .027), (3.42, -2, .024)):
            add(start + beat + generator.uniform(-.014, .014), chord[index], .62, velocity)
        for position, note, hold in melody:
            add(start + position, note, hold, generator.uniform(.052, .069))
        if bar % 4 in (0, 2):
            position, note, hold = melody[-1]
            add(start + position + .02, note + 12, hold, .026, bell=True)

    wet = dry.copy()
    softened = signal.sosfilt(signal.butter(2, 3250, fs=RATE, output='sos'), dry, axis=0)
    for delay, amount in ((.026, .16), (.063, .12), (.099, .092), (.161, .07), (.258, .046), (.348, .03), (.49, .013)):
        wet += np.roll(softened[:, ::-1], round(delay * RATE), axis=0) * amount

    air = signal.sosfilt(signal.butter(2, (180, 630), btype='bandpass', fs=RATE, output='sos'),
                         generator.normal(0, 1, (LENGTH, 2)), axis=0)
    phase = np.arange(LENGTH) / LENGTH
    wet += air * (.014 + .005 * np.sin(phase * TONE * 4))[:, None]
    return np.int16(np.clip(wet * 1.84, -1, 1) * 32767)


if __name__ == '__main__':
    destination = Path(__file__).resolve().parents[1] / 'assets' / 'classroom-golden-theme.mp3'
    with tempfile.TemporaryDirectory() as directory:
        wave = Path(directory) / 'classroom.wav'
        wavfile.write(wave, RATE, arrange())
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(wave),
                        '-codec:a', 'libmp3lame', '-q:a', '6', '-metadata', 'title=Chalk Cat After School',
                        str(destination)], check=True)
