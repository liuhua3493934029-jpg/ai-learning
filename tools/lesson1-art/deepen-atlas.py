#!/usr/bin/env python3
"""Bake detail into just the existing stone, timber and plank atlas tiles."""
from pathlib import Path
import argparse
import hashlib
import numpy as np
from PIL import Image

CLI = argparse.ArgumentParser()
CLI.add_argument("src", type=Path)
CLI.add_argument("out", type=Path)
args = CLI.parse_args()
im = Image.open(args.src).convert("RGBA")
assert im.size == (1024, 1024)
base = np.asarray(im)
result = base.copy()
rng = np.random.default_rng(13122026)
Y, X = np.mgrid[0:128, 0:128]
def ease(t):
    f = np.clip(t, 0, 1)
    return f*f*(3-2*f)
def organic(w,h):
    tex = rng.integers(0, 256, (h, w), dtype=np.uint8)
    return (np.asarray(Image.fromarray(tex).resize((128,128),Image.Resampling.BICUBIC)).astype(float)-128)/128
# Leave tile borders intact for sampling padding, and never paint white swatches, plants or sprites.
falloff = ease(np.minimum.reduce((X,Y,127-X,127-Y))/9)
tiles = {
    (2,0):"masonry", (3,0):"masonry", (4,0):"masonry", (5,0):"paving",
    (1,1):"vertical", (5,1):"vertical", (0,1):"horizontal", (3,2):"horizontal"
}
for (x,y), kind in tiles.items():
    box = np.s_[128*y:128*(y+1),128*x:128*(x+1)]
    old = base[box]
    out = result[box]
    if kind in ("masonry","paving"):
        # Soft watercolor granulation; sparse aggregate flecks. Reduced on painted mortar.
        grey = np.mean(old[:,:,:3], axis=2)
        uneven = 9*organic(15,12)+17*organic(6,6)+5*organic(42,46)
        grit = np.where(rng.random((128,128))>.977, -4, 0)
        strength = (.45+.55*ease((grey-113)/108))*(1-.55*ease((grey-250)/5))
        delta = (uneven+grit)*strength
    else:
        # Lengthwise brush grain, following the baked plank direction rather than adding 3D geometry.
        shift = 2.6*organic(5,5)
        vert = kind == "vertical"
        across = (X if vert else Y)+shift
        delta = (5.3*np.sin(across*1.31)+2.8*np.sin(across*2.57))*(.55+.45*organic(8,7))
        delta += 11*organic(*( (29,6) if vert else (6,29)))+6*organic(7,8)
    shift = np.clip(np.round(delta*falloff),-13,13)[:,:,None]
    out[:,:,:3] = np.clip(old[:,:,:3].astype(float)+shift,0,255).astype(np.uint8)
assert np.array_equal(result[:,:,3],base[:,:,3])
assert np.max(np.abs(result.astype(int)-base.astype(int)))<=13
Image.fromarray(result).save(args.out,lossless=True,method=6,exact=True)
reopened = np.asarray(Image.open(args.out).convert("RGBA"))
assert np.array_equal(reopened,result)
print(f"changed pixels: {np.any(base!=result,axis=2).sum()}; original: {args.src.stat().st_size} B; output: {args.out.stat().st_size} B")
print(f"encoded sha256: {hashlib.sha256(args.out.read_bytes()).hexdigest()}")
