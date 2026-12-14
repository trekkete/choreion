"""Builds the Choreion logo files from the approved design D2 (#82): the C of "Choreion" is a herald
trumpet bent round (mouthpiece below, piston on the back, bell above) with the snare sticks crossed
behind it; it takes the exact place and size of Poppins' C. Letters become outlines, so the files
need no font.

    python3 -m venv .venv && .venv/bin/pip install fonttools pillow
    curl -sLo Poppins-SemiBold.ttf https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-SemiBold.ttf
    .venv/bin/python build_logo.py Poppins-SemiBold.ttf ../../frontend/public
Then PNG icons with rsvg-convert (see README.md).
"""
import math
import subprocess
import sys
import tempfile
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

NAVY = '#1F2A44'
WHITE = '#FFFFFF'
LETTER_SPACING = -13.3  # font units, as -2 px at 150 px

# The C is drawn in a 100-unit box: centre (CX, CY), the trumpet between radius RI and RO.
CX, CY, RO, RI = 48, 50, 44, 32
START, END = 52, 300  # the arc, clockwise in SVG angles (0 = east): open on the right


def pt(r, deg, cx=CX, cy=CY):
    a = math.radians(deg)
    return cx + r * math.cos(a), cy + r * math.sin(a)


def arc_band(ro, ri, start, end):
    large = 1 if (end - start) % 360 > 180 else 0
    o1, o2, i1, i2 = pt(ro, start), pt(ro, end), pt(ri, start), pt(ri, end)
    return (f'M{o1[0]:.2f} {o1[1]:.2f} A{ro} {ro} 0 {large} 1 {o2[0]:.2f} {o2[1]:.2f} '
            f'L{i2[0]:.2f} {i2[1]:.2f} A{ri} {ri} 0 {large} 0 {i1[0]:.2f} {i1[1]:.2f} Z')


def bell(x, y, deg, length=20, mouth=32, neck=12):
    d = (f'M0 {-neck / 2} C {length * 0.55} {-neck / 2}, {length * 0.8} {-mouth / 2 + 2}, {length} {-mouth / 2} '
         f'L {length + 2.5} {-mouth / 2} L {length + 2.5} {mouth / 2} L {length} {mouth / 2} '
         f'C {length * 0.8} {mouth / 2 - 2}, {length * 0.55} {neck / 2}, 0 {neck / 2} Z')
    return f'<path d="{d}" transform="translate({x:.2f} {y:.2f}) rotate({deg:.1f})"/>'


def piston(deg):
    """Valve casing across the tube (radial), with stem and finger button outside."""
    return (f'<g transform="rotate({deg + 90} {CX} {CY})">'
            f'<rect x="{CX - 6.5}" y="{CY - RO - 7}" width="13" height="{RO - RI + 9}" rx="2.5"/>'
            f'<rect x="{CX - 2}" y="{CY - RO - 12}" width="4" height="6"/>'
            f'<rect x="{CX - 6}" y="{CY - RO - 15.5}" width="12" height="4.5" rx="2"/></g>')


def mouthpiece(x, y, deg, thick):
    t = thick / 2
    d = (f'M0 {-t} L 6 {-t} L 11 -2.6 L 15 -2.6 L 15 -4.8 L 19.5 -4.8 '
         f'Q 21 -4.8 21 -3.2 L 21 3.2 Q 21 4.8 19.5 4.8 L 15 4.8 L 15 2.6 L 11 2.6 L 6 {t} L 0 {t} Z')
    return f'<path d="{d}" transform="translate({x:.2f} {y:.2f}) rotate({deg:.1f})"/>'


def stick(x, y, deg, length):
    return (f'<g transform="translate({x:.2f} {y:.2f}) rotate({deg})">'
            f'<ellipse cx="0" cy="5" rx="3.2" ry="5.5"/><path d="M-1.4 9 L1.4 9 L2.8 24 L-2.8 24 Z"/>'
            f'<rect x="-2.8" y="23" width="5.6" height="{length - 23}" rx="2.8"/></g>')


def trumpet_c(color, stick_r, stick_len, uid):
    """The C: sticks crossed behind (clipped out of the inside of the C, so any background works)."""
    a = 30
    sa, ca = math.sin(math.radians(a)), math.cos(math.radians(a))
    sticks = (f'{stick(CX - stick_r * sa, CY - stick_r * ca, -a, stick_len + 30)}'
              f'{stick(CX + stick_r * sa, CY - stick_r * ca, a, stick_len + 30)}')
    hole = f'M-200 -200 H300 V300 H-200 Z M{CX} {CY - RI - 0.5} a{RI + 0.5} {RI + 0.5} 0 1 0 0.001 0 Z'
    mid, thick = (RO + RI) / 2, RO - RI
    bx, by = pt(mid, END)
    mx, my = pt(mid, START)
    return (f'<clipPath id="{uid}"><path clip-rule="evenodd" d="{hole}"/></clipPath>'
            f'<g fill="{color}"><g clip-path="url(#{uid})">{sticks}</g>'
            f'<path d="{arc_band(RO, RI, START, END)}"/>{piston(200)}{mouthpiece(mx, my, START - 90, thick)}'
            f'{bell(bx, by, END + 90, length=20, mouth=32, neck=thick)}</g>')


def letters(font, text, x):
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    paths = []
    for ch in text:
        name = cmap[ord(ch)]
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
        paths.append(f'<path d="{pen.getCommands()}"/>')
        x += glyphs[name].width + LETTER_SPACING
    return ''.join(paths), x


def wordmark_d2(font, color):
    """Full logo: the trumpet C in place of Poppins' C, the sticks going beyond the letters."""
    cmap, glyf = font.getBestCmap(), font['glyf']
    gc = glyf[cmap[ord('C')]]
    k = (gc.yMax - gc.yMin) / (2 * RO)
    tx = gc.xMin - (CX - RO) * k
    ty = -gc.yMax - (CY - RO) * k
    stick_r, stick_len = 70, 130
    c = f'<g transform="translate({tx:.1f} {ty:.1f}) scale({k:.4f})">{trumpet_c(color, stick_r, stick_len, "inside-c")}</g>'
    rest, end = letters(font, 'horeion', font['hmtx'][cmap[ord('C')]][0] + LETTER_SPACING)
    cos = math.cos(math.radians(30))
    top = ty + (CY - stick_r * cos - 8) * k
    bottom = ty + (CY - stick_r * cos + (stick_len + 30) * cos + 4) * k
    left = tx + (CX - RO - 30) * k
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{left:.0f} {top:.0f} {end - left + 20:.0f} {bottom - top:.0f}" '
            f'role="img" aria-label="Choreion"><title>Choreion</title>{c}<g fill="{color}">{rest}</g></svg>\n')


def wordmark_plain(font, color):
    """"Choreion" in plain Poppins, for the app bar and the menu."""
    paths, end = letters(font, 'Choreion', 0)
    glyf, cmap = font['glyf'], font.getBestCmap()
    top = -max(glyf[cmap[ord(ch)]].yMax for ch in 'Choreion') - 10
    bottom = -min(glyf[cmap[ord(ch)]].yMin for ch in 'Choreion') + 10
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {top} {end - LETTER_SPACING:.0f} {bottom - top}" '
            f'role="img" aria-label="Choreion"><title>Choreion</title><g fill="{color}">{paths}</g></svg>\n')


def bounding_box():
    """What the C really occupies (sticks included), to centre it in icons."""
    from PIL import Image
    size, x0, span = 600, -40, 180
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {x0} {span} {span}" width="{size}" height="{size}">'
           f'{trumpet_c("#000000", 60, 100, "b")}</svg>')
    with tempfile.TemporaryDirectory() as d:
        Path(d, 'c.svg').write_text(svg)
        subprocess.run(['rsvg-convert', f'{d}/c.svg', '-o', f'{d}/c.png'], check=True)
        box = Image.open(f'{d}/c.png').getbbox()
    k = span / size
    return x0 + box[0] * k, x0 + box[1] * k, x0 + box[2] * k, x0 + box[3] * k


def mark(bg, color, radius_ratio=0.2, margin=0.12):
    """The C alone, centred on a square (radius 0 = full bleed; larger margin for maskable icons)."""
    x0, y0, x1, y1 = bounding_box()
    side = max(x1 - x0, y1 - y0) * (1 + 2 * margin)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    vx, vy = cx - side / 2, cy - side / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vx:.1f} {vy:.1f} {side:.1f} {side:.1f}" '
            f'role="img" aria-label="Choreion"><title>Choreion</title>'
            f'<rect x="{vx:.1f}" y="{vy:.1f}" width="{side:.1f}" height="{side:.1f}" rx="{side * radius_ratio:.1f}" fill="{bg}"/>'
            f'{trumpet_c(color, 60, 100, "inside-c")}</svg>\n')


def main(font_path, out_dir):
    font = TTFont(font_path)
    out = Path(out_dir)
    (out / 'brand').mkdir(parents=True, exist_ok=True)
    files = {
        'brand/logo.svg': wordmark_d2(font, NAVY),
        'brand/logo-white.svg': wordmark_d2(font, WHITE),
        'brand/wordmark.svg': wordmark_plain(font, NAVY),
        'brand/wordmark-white.svg': wordmark_plain(font, WHITE),
        'brand/mark.svg': mark(NAVY, WHITE),
        'favicon.svg': mark(NAVY, WHITE),
        'brand/mark-maskable.svg': mark(NAVY, WHITE, radius_ratio=0, margin=0.3),
        'brand/mark-square.svg': mark(NAVY, WHITE, radius_ratio=0),
    }
    for name, text in files.items():
        (out / name).write_text(text)
        print(out / name)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
