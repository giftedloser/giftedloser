# Featured cards

The header, the Univrs family card, the five app cards and the activity card in the profile README.

## App cards

`card.html?app=<name>` lays out one card in the loserlabs.dev frame style: the app's paper, ink and
accent from the site, its halftone art (`src/world-<name>.png`, copied from the site's `public/art`),
and a field of stars or dust behind it. Every card uses the same layout and margins, so change the
copy and art positions in the `APPS` table rather than the CSS.

Orbit, Moon and Reach use the app's own backdrop across the whole card instead: `src/world-<name>.png` is
the 1200x400 print from univrs (`scripts/make-cards.py` there says how to make it), and `src/<name>-icon.png`
the app's icon, cropped to its tile.

`univrs.png` is the family card, copied from univrs (`docs/univrs-card.png`), where `make-cards.py` draws it.

`render.sh` renders the cards to `<name>.png` at 2400x800 with headless Chrome on macOS or Linux;
`build.ps1` does the same on Windows with Edge, along with the header and tiles.

```sh
assets/featured/render.sh               # all five
assets/featured/render.sh orbit canopy  # just these
```

Canopy uses the dark version of its site colors, with the tree redrawn in light greens, so it sits
with the other four on GitHub's dark page.

## Header and links

`banner.png` is the Loser Labs banner, animated: an animated PNG of the site's LO SER LABS mark, rendered
with the site's own code, each letter bobbing on its own slow sine over twinkling stars, in the cards'
rounded corners and border. It loops every 6 seconds. `assets/site/banner.png` is the old still version. `links.html?link=<name>` draws one link button (site, email, x, linkedin): a pixel icon and a
label on black. `render.sh link-site link-email link-x link-linkedin` saves them as `link-<name>.png`.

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
