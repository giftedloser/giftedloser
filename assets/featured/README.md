# Featured cards

The header and the six cards in the profile README. `header.html` is the header, and `make-halftone.ps1` redraws the mascot as the halftone it uses. `card.html?app=<name>` lays out one card from the
files in `src/`; `build.ps1` renders them to PNG with headless Microsoft Edge (`build.ps1 header orbit` renders just those).

## Animated cards

`card.html?app=<name>&anim=1` swaps a card's screenshot for an animated stage, drawn by `anim-<name>.js`
(Moon, Reach, Kestrel and Canopy share helpers and the typing mascot from `anim-kit.js`). The stage
draws any moment with `render(t)`, and `t = 0` is the finished still.

```powershell
node capture-anim.mjs orbit 24 $env:TEMP\orbit-frames
python encode-anim.py $env:TEMP\orbit-frames 24 orbit.webp orbit-still.png 90 2.0
```

The first saves every frame at 2400x800; the second packs them into an animated WebP under 2 MB and
saves the first frame as a PNG still.

Fonts: Geist, Geist Mono and Geist Serif by Vercel, and Comforter by Robert Leuschke,
both under the SIL Open Font License (`src/fonts/OFL.txt`).
