"""Draws the four link buttons, link-<name>.svg: an eye shape in one of the site's colours, with the
icon bulging in it the way the logo's letters do. They are vectors, so they stay sharp at any size."""
import math, pathlib
out = pathlib.Path(__file__).resolve().parent.parent
W, H = 200, 116
# ---- the eye shape: the header's lids
def lids(w, up, dn, n=40):
    xs = [-1 + 2 * i / n for i in range(n + 1)]
    return [(x * w, -up * (1 - abs(x) ** 2.25) * (1 - .10 * x)) for x in xs] + [(x * w, dn * (1 - x * x)) for x in reversed(xs[1:-1])]
# ---- icons, as outlines in a -1..1 box
def line(pts, step=.05):
    o = []
    for (a, b), (c, d) in zip(pts, pts[1:] + pts[:1]):
        n = max(1, round(math.hypot(c - a, d - b) / step)); o += [(a + (c - a) * i / n, b + (d - b) * i / n) for i in range(n)]
    return o
def ring(r, cx=0, cy=0, n=56): return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
def rect(x, y, w, h): return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
def curve(p0, p1, p2, p3, n=12):
    return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * e for a, b, c, e in zip(p0, p1, p2, p3)) for t in [i / n for i in range(1, n + 1)]]
def fit(pts, cx, cy, r): return [((x - cx) / r, (y - cy) / r) for x, y in pts]   # from the logo's own 24-unit square
LETTER_N = ([(20.448, 20.452), (16.893, 20.452), (16.893, 14.883)] + curve((16.893, 14.883), (16.893, 13.555), (16.866, 11.846), (15.041, 11.846))
            + curve((15.041, 11.846), (13.188, 11.846), (12.905, 13.291), (12.905, 14.785)) + [(12.905, 20.452), (9.351, 20.452), (9.351, 9), (12.765, 9), (12.765, 10.561), (12.811, 10.561)]
            + curve((12.811, 10.561), (13.288, 9.661), (14.448, 8.711), (16.181, 8.711)) + curve((16.181, 8.711), (19.782, 8.711), (20.448, 11.081), (20.448, 14.166)))
CROSS = [(18.901, 1.153), (22.581, 1.153), (14.541, 10.343), (24, 22.846), (16.594, 22.846), (10.794, 15.262), (4.156, 22.846), (.474, 22.846), (9.074, 13.016), (0, 1.154), (7.594, 1.154), (12.837, 8.086)]
CUT = [(17.61, 20.644), (19.649, 20.644), (6.486, 3.24), (4.298, 3.24)]
ICONS = {
    'email': [line([(-1.0, -.80), (1.0, -.80), (0, .05)]), line([(-1.16, -.66), (0, .33), (1.16, -.66), (1.16, .80), (-1.16, .80)])],
    'x': [line(fit(CROSS, 12, 12, 12.2)), line(fit(CUT, 12, 12, 12.2))],
    'linkedin': [line(fit(rect(3.555, 9, 3.564, 11.452), 12, 11.9, 9.4)), fit(ring(2.064, 5.337, 5.368), 12, 11.9, 9.4), line(fit(LETTER_N, 12, 11.9, 9.4))],
}
def bulge(p, k=.16):
    x, y = p; r = min(1.5, x * x + y * y); s = (1 + k) * (1 - k * r * .5); return x * s, y * s
def d(pts, s=1, cx=W / 2, cy=H * .535): return 'M' + 'L'.join(f'{cx + x * s:.1f} {cy + y * s:.1f}' for x, y in pts) + 'Z'
BUTTONS = {'site': ('loserlabs.dev', '#F4611A', '#260A02'), 'email': ('Email', '#A8EBD5', '#04261D'), 'x': ('X', '#BCC4FF', '#120E45'), 'linkedin': ('LinkedIn', '#FFC81F', '#2B1900')}
for name, (title, paper, ink) in BUTTONS.items():
    shape = f'<path fill="{paper}" d="{d(lids(W / 2 - 1, H * .53, H * .455))}"/>'
    if name == 'site':   # the site opens on an eye, so its button is one
        cx, cy = W / 2, H * .535
        art = f'<circle cx="{cx}" cy="{cy}" r="39" fill="{ink}"/><circle cx="{cx}" cy="{cy}" r="27.5" fill="{paper}"/><circle cx="{cx}" cy="{cy}" r="17" fill="{ink}"/><circle cx="{cx - 8}" cy="{cy - 9}" r="6.5" fill="#fff"/>'
    else: art = f'<path fill="{ink}" fill-rule="evenodd" d="{"".join(d([bulge(p) for p in s], 34) for s in ICONS[name])}"/>'
    (out / f'link-{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img"><title>{title}</title>{shape}{art}</svg>\n', encoding='utf-8')
print('four buttons')
