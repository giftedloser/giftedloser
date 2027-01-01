# Featured cards

The header, the link buttons, the seven app cards and the activity card in the profile README.

## App cards

`apps/<name>.webp` are Orbit, Moon, Reach, Clipse and Parsec. Each is its app's piece from loserlabs.dev, over a strip
that says what the app is and what it runs on. `apps/art-<name>.webp` is the piece, caught in Chrome from the running
site at card shape (Parsec's is from the home page, the others from their own pages). `apps/card.html` holds the words
and colours, in `APPS`, and `apps/cards.mjs` draws the cards.

```sh
npm i --no-save playwright-core && node assets/featured/apps/cards.mjs   # all five, also needs Pillow
```

Clipse and Parsec link to their pages on the site, because their repos are private.

`tools.html?app=<name>` draws Kestrel and Canopy. They aren't part of the Univrs family, so each has its own
layout, font and art. `src/art-kestrel.png` is cropped from Kestrel's `.github/header-dark.png`, and
`src/art-canopy.png` from Canopy's `.github/header.png`. The icons are each repo's app icon, made smaller.

`render.sh` renders those two to `<name>.png` at 2400x800 with headless Chrome on macOS or Linux;
`build.ps1` does the same on Windows with Edge, along with the header and tiles.

```sh
assets/featured/render.sh kestrel canopy
```

## Header and links

`header-eye.webp` is the animated header: the eye from loserlabs.dev with the logo in its pupil. It looks around,
blinks, and its pupil opens when it finds you, every 8.4 seconds. There is no background, so GitHub's page, dark or
light, is the eyelid. `eye/eye.html` draws it with the site's own shader (`eye/eye.frag`) and `eye/header.mjs` steps
through it in Chrome, keeping one picture per pose. Change where it looks in `moves`.

The link buttons, `link-<name>.svg`, are the same eye shape in four of the site's page colours, drawn by
`eye/buttons.py`.

```sh
npm i --no-save playwright-core && node assets/featured/eye/header.mjs   # header-eye.webp, also needs Pillow
python assets/featured/eye/buttons.py                                    # the four buttons
```

Older versions, no longer on the profile: `banner.png` and `link-<name>.png` (the scripts in `brand/`), `links.html`,
`header.html`, `stats.png`, `assets/site/banner.png`, and the space cards: `univrs.png`, `orbit.png`, `moon.png` and
`reach.png`, drawn by `card.html`. `src/profile.png` is the profile picture.

## Activity card

`stats.html` is the header's eye, closed. Every lash is one week of the last 12 months: longer and warmer the more
contributions it had, short and grey if it had none. Lengths are softened so one huge week doesn't flatten the rest.
Above it are the total, the best day and the best streak, all from the same 12 months. It renders twice,
`stats-dark.png` and `stats-light.png`, and the README shows the one that fits the reader's GitHub theme.
It reads `stats-data.js`, which `stats-data.mjs` writes from your GitHub account through the `gh` CLI, keeping only
weekly totals, the best day and the best streak.

`stats.sh` (macOS or Linux) or `stats.ps1` (Windows) refreshes the data and renders both pictures;
commit and push them to update the profile. `stats-task.ps1` does all of that on Windows, push included,
and `stats-task.ps1 -Register` schedules it nightly on the PC it runs on. It skips nights when no number changed,
and commits as "Activity card" rather than as you, so the refresh never counts as a contribution.

Fonts: Anybody and Instrument Sans (the eye, as on the site), under the SIL Open Font License (in `src/fonts/`).
Geist, Geist Mono and Geist Serif by Vercel, under the SIL Open Font License (`src/fonts/OFL.txt`).
Schibsted Grotesk (Kestrel) and Familjen Grotesk (Canopy) are under the same license, in `src/fonts/` too.
