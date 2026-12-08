#!/usr/bin/env python3
"""Check WCAG contrast ratios for foreground/background hex color pairs."""
import argparse
import json
import re

def rgb(value):
    value = value.strip().lstrip('#')
    if not re.fullmatch(r'[0-9a-fA-F]{6}', value):
        raise ValueError(f"Expected six-digit hex color, got {value!r}")
    return [int(value[i:i+2], 16) / 255 for i in (0, 2, 4)]

def luminance(value):
    channels = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb(value)]
    return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2]

def ratio(a, b):
    x, y = sorted((luminance(a), luminance(b)), reverse=True)
    return (x + .05) / (y + .05)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('pairs', nargs='+', help='Pairs in FOREGROUND:BACKGROUND form')
    args = p.parse_args()
    results = []
    for pair in args.pairs:
        fg, bg = pair.split(':', 1)
        r = ratio(fg, bg)
        results.append({"foreground": fg, "background": bg, "ratio": round(r, 2), "normalTextAA": r >= 4.5, "largeTextAA": r >= 3, "uiAA": r >= 3})
    print(json.dumps(results, ensure_ascii=False, indent=2))
    if not all(x["normalTextAA"] for x in results):
        raise SystemExit(2)
if __name__ == '__main__':
    main()
