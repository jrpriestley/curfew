"""Render curfew's TV banner (wide) and launcher icon from vectors, in
Inter, into the app's res/: `uv run --with playwright --with pillow python tv/art/art.py`."""
import random
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

random.seed(7)
stars = "".join(
    f'<circle cx="{random.uniform(0, 1280):.0f}" cy="{random.uniform(0, 720):.0f}" '
    f'r="{random.choice([1.2, 1.6, 2.2, 2.8])}" opacity="{random.uniform(0.25, 0.85):.2f}"/>'
    for _ in range(90)
)
SKY = """<defs>
<linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
 <stop offset="0" stop-color="#101633"/><stop offset="0.55" stop-color="#26306a"/>
 <stop offset="1" stop-color="#4a3a78"/></linearGradient>
<radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
 <stop offset="0" stop-color="#f4f4f0" stop-opacity="0.35"/>
 <stop offset="1" stop-color="#f4f4f0" stop-opacity="0"/></radialGradient>
<mask id="crescent"><rect width="100%" height="100%" fill="black"/>
 <circle cx="0" cy="0" r="1" fill="white"/><circle cx="0.42" cy="-0.18" r="0.9" fill="black"/></mask>
</defs>"""

def moon(cx, cy, r, glow=True):
    return ((f'<circle cx="{cx}" cy="{cy}" r="{r * 1.9}" fill="url(#glow)"/>' if glow else '')
            + f'<g transform="translate({cx} {cy}) scale({r})"><g mask="url(#crescent)">'
            '<rect x="-1.2" y="-1.2" width="2.4" height="2.4" fill="#f4f1e6"/></g></g>')

banner = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
{SKY.replace('id="crescent"', 'id="crescent" maskContentUnits="userSpaceOnUse"')}
<rect width="1280" height="720" fill="url(#sky)"/><g fill="#ffffff">{stars}</g>
{moon(1075, 330, 215)}
<text x="92" y="410" font-family="Inter" font-weight="750" font-size="205" letter-spacing="-8"
 fill="#f4f1e6">curfew</text>
<text x="100" y="500" font-family="Inter" font-weight="500" font-size="58" letter-spacing="2"
 fill="#b6bbd8">homehub · the house</text></svg>"""

def page(svg):
    return ("<!doctype html><style>@font-face{font-family:Inter;src:url(../../curfew/src/curfew/web/static/inter.woff2)}"
            "html,body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh}</style>" + svg)

out = str(Path(__file__).resolve().parent)
res = Path(out).parent / "app/src/main/res"
with open(f"{out}/banner-art.html", "w") as f: f.write(page(banner))
# The banner at Fire TV's sizes (160x90 dp: xhdpi and xxxhdpi), drawn at each, not scaled.
SHOTS = (
    ("banner-art", 320, 180, 1, "drawable-xhdpi/banner.png"),
    ("banner-art", 320, 180, 2, "drawable-xxxhdpi/banner.png"),
)
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h, scale, target in SHOTS:
        pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=scale)
        pg.goto(f"file://{out}/{name}.html")
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(res / target), omit_background=True)
    b.close()

# The icon: a crescent on the grey of Fire TV's app cards (#5a5a5a), so it has no edge of
# its own. Fire TV draws it at 96 dp, twice a launcher icon's size, so each density gets an
# image twice the usual size; drawn 16 times over and reduced, for smooth edges.
SS = 16
for px, folder in ((192, "xhdpi"), (288, "xxhdpi"), (384, "xxxhdpi")):
    n = px * SS
    u = n / 512
    cx, cy, r = 266 * u, 256 * u, 170 * u
    m = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(m)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    bx, by, br = cx + 0.42 * r, cy - 0.18 * r, 0.9 * r
    d.ellipse((bx - br, by - br, bx + br, by + br), fill=0)
    mask = m.resize((px, px), Image.LANCZOS)
    img = Image.new("RGB", (px, px), (0x5A, 0x5A, 0x5A))
    img.paste((0xF4, 0xF1, 0xE6), (0, 0), mask)
    (res / f"mipmap-{folder}").mkdir(exist_ok=True)
    img.save(res / f"mipmap-{folder}/ic_launcher.png")
