"""Packs header.mjs's frames into header-eye.webp."""
import json, pathlib
from PIL import Image
here = pathlib.Path(__file__).resolve().parent
frames = json.loads((here / 'work/frames.json').read_text())
pics = [Image.open(here / 'work' / f['name']).convert('RGBA') for f in frames]
out = here.parent / 'header-eye.webp'
pics[0].save(out, save_all=True, append_images=pics[1:], duration=[round(f['ms']) for f in frames], loop=0, quality=80, alpha_quality=90, method=4, minimize_size=False, kmax=400, kmin=399)
print(out.name, pics[0].size, len(pics), 'pictures', out.stat().st_size // 1024, 'KB')
