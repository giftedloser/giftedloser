# Featured cards

The header, the Univrs family card, the five app cards and the activity card in the profile README.

## App cards

`card.html?app=<name>` lays out Orbit, Moon and Reach: the app's paper, ink and accent, over its own
backdrop. `src/world-<name>.png` is the 1200x400 print from univrs (`scripts/make-cards.py` there says how to
make it), and `src/<name>-icon.png` the app's icon, cropped to its tile. Change the copy in the `APPS` table
rather than the CSS.

`tools.html?app=<name>` draws Kestrel and Canopy. They aren't part of the Univrs family, so each has its own
layout, font and art. `src/art-kestrel.png` is cropped from Kestrel's `.github/header-dark.png`, and
`src/art-canopy.png` from Canopy's `.github/header.png`. The icons are each repo's app icon, made smaller.

`univrs.png` is the family card, copied from univrs (`docs/univrs-card.png`), where `make-cards.py` draws it.

`render.sh` renders the cards to `<name>.png` at 2400x800 with headless Chrome on macOS or Linux;
`build.ps1` does the same on Windows with Edge, along with the header and tiles.

```sh
assets/featured/render.sh               # all five
assets/featured/render.sh orbit canopy  # just these
```

## Header and links

`banner.png` is the animated Loser Labs header: the LOSER LABS letters, each bobbing on its own slow sine, over a
turning black hole in the five Univrs app colours. Light paths are traced round the hole, then printed as
square dots through a Bayer screen. It loops every 6 seconds.

The link buttons, `link-<name>.png`, take their colours from its disc. Both are drawn by the scripts in `brand/`
(Python with Pillow, NumPy and SciPy):

```sh
python assets/featured/brand/banner.py && python assets/featured/brand/pack.py   # banner.png
python assets/featured/brand/buttons.py                                          # the four buttons
```

`src/profile.png` is the profile picture. `assets/site/banner.png` and `links.html` are older versions; don't run
`render.sh` with a `link-` name, or it puts the old buttons back.

`header.html` is the older header, and `make-halftone.ps1` redraws the mascot as the halftone it uses.

## Activity card

`stats.html` draws the activity card in the header's style: stars on black, this calendar year's
contributions, current streak, best streak and best day up top, Bowie (redrawn as a halftone from the site)
in the corner, and the whole year, January to December, along the bottom as a calendar of dithered pixel
blocks, one per day, filled in by the day's count, with month and weekday labels and a less-to-more key.
Every number counts this calendar year only, and on January 1 the card starts over.
It reads `stats-data.js`, which `stats-data.mjs` writes from your GitHub account through
the `gh` CLI, keeping only daily counts and language totals.

`stats.sh` (macOS or Linux) or `stats.ps1` (Windows) refreshes the data and renders `stats.png`;
commit and push it to update the profile. `stats-task.ps1` does all of that on Windows, push included,
and `stats-task.ps1 -Register` schedules it nightly on the PC it runs on.

Fonts: Geist, Geist Mono and Geist Serif by Vercel, under the SIL Open Font License (`src/fonts/OFL.txt`).
Schibsted Grotesk (Kestrel) and Familjen Grotesk (Canopy) are under the same license, in `src/fonts/` too.
