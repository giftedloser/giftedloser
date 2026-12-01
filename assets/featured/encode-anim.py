"""Packs captured card frames into an animated WebP plus a still of the first frame.

    python encode-anim.py <frames dir> <fps> <out.webp> <still.png> [quality] [max MB]

The first frame is the still: viewers that don't play WebP animation show it.
If the file is over the size cap, quality steps down until it fits.
"""
import sys
from pathlib import Path

from PIL import Image

frames_dir, fps, out, still = Path(sys.argv[1]), float(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
quality = int(sys.argv[5]) if len(sys.argv) > 5 else 82
cap = float(sys.argv[6]) if len(sys.argv) > 6 else 2.0

files = sorted(frames_dir.glob("f*.png"))
if not files:
    sys.exit(f"No frames in {frames_dir}")
frames = [Image.open(f).convert("RGBA") for f in files]
frames[0].save(still, optimize=True)

duration = round(1000 / fps)
while True:
    frames[0].save(out, save_all=True, append_images=frames[1:], duration=duration, loop=0,
                   quality=quality, alpha_quality=100, method=4, minimize_size=True, allow_mixed=False)
    mb = out.stat().st_size / 1024 / 1024
    print(f"{out.name}: {len(frames)} frames, quality {quality}, {mb:.2f} MB")
    if mb <= cap or quality <= 40:
        break
    quality -= 6
print(f"{still.name}: {still.stat().st_size / 1024:.0f} KB")
