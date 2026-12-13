"""Builds the Choreion logo files (#59) from the approved design: Poppins SemiBold with the syllable
"io" drawn as instruments (i = single-piston herald trumpet, o = drum seen from above with the
sticks crossed behind it). Letters become outlines, so the files need no font.

    python3 -m venv .venv && .venv/bin/pip install fonttools
    curl -sLo Poppins-SemiBold.ttf https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-SemiBold.ttf
    .venv/bin/python build_logo.py Poppins-SemiBold.ttf ../../frontend/public
Then PNG icons with rsvg-convert (see README.md).
"""
import math
import sys
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

NAVY = '#1F2A44'
BLUE = '#1F4E9A'
WHITE = '#FFFFFF'

# Proportions of the approved design, in px at a 150 px font size (1 em = 1000 font units).
FS = 150
U = 1000 / FS  # font units per px
LETTER_SPACING = -2 * U


def chiarina(color):
    return (f'<g fill="{color}">'
            '<path d="M2 3 L 38 3 L 38 7 C 30 9, 26.5 19, 26.5 30 L 13.5 30 C 13.5 19, 10 9, 2 7 Z"/>'
            '<rect x="13.5" y="35" width="13" height="66"/>'
            '<path d="M13.5 100 L 26.5 100 L 24.5 107 L 15.5 107 Z"/>'
            '<rect x="14.5" y="106" width="11" height="14" rx="3"/>'
            '<rect x="10" y="62" width="22" height="12" rx="2"/>'
            '<rect x="32" y="66" width="4" height="4"/>'
            '<rect x="36" y="62.5" width="3.5" height="11" rx="1.2"/></g>')


def stick(x, y, angle):
    return (f'<g transform="translate({x:.2f} {y:.2f}) rotate({angle})">'
            '<ellipse cx="0" cy="6" rx="3.4" ry="6"/>'
            '<path d="M-1.6 10 L 1.6 10 L 3 30 L -3 30 Z"/>'
            '<rect x="-3" y="29" width="6" height="131" rx="3"/></g>')


def drum(color, head):
    """Drum in a 100x100 box (sticks reach outside it); head = the background colour hiding the sticks."""
    lug = ('M45.4 8 V5.6 A4.6 3.4 0 0 1 54.6 5.6 V8 Z '
           'M48.8 4.2 a1.2 1.2 0 1 0 2.4 0 a1.2 1.2 0 1 0 -2.4 0 Z')
    lugs = ''.join(f'<path d="{lug}" fill-rule="evenodd" transform="rotate({a} 50 50)"/>' for a in range(0, 360, 45))
    a, top = 23, 80
    lx, ly = 50 - top * math.sin(math.radians(a)), 50 - top * math.cos(math.radians(a))
    rx = 50 + top * math.sin(math.radians(a))
    head_fill = f'<circle cx="50" cy="50" r="40" fill="{head}"/>' if head else ''
    # Without a head colour (transparent background) the sticks are clipped out of the drum instead.
    sticks = f'<g fill="{color}">{stick(lx, ly, -a)}{stick(rx, ly, a)}</g>'
    if not head:
        sticks = (f'<clipPath id="outside-drum"><path clip-rule="evenodd" d="M-60 -60 H160 V160 H-60 Z '
                  'M50 10 a40 40 0 1 0 0.001 0 Z"/></clipPath>'
                  f'<g clip-path="url(#outside-drum)">{sticks}</g>')
    return (f'{sticks}{head_fill}<g fill="{color}">{lugs}</g>'
            f'<circle cx="50" cy="50" r="40.5" fill="none" stroke="{color}" stroke-width="8"/>')


def glyph_path(font, char, x):
    glyphs = font.getGlyphSet()
    name = font.getBestCmap()[ord(char)]
    pen = SVGPathPen(glyphs)
    glyphs[name].draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))  # y up → y down, baseline at 0
    return pen.getCommands(), glyphs[name].width


def wordmark(font, ink, instr, head=None):
    parts, x = [], 0.0
    for ch in 'Chore':
        d, adv = glyph_path(font, ch, x)
        parts.append(f'<path d="{d}"/>')
        x += adv + LETTER_SPACING
    # i: the herald trumpet, 39x116 px with 4 px margins, bottom on the baseline.
    x += 4 * U
    s = 116 / 120 * U
    parts.append(f'<g transform="translate({x:.1f} {-120 * s:.1f}) scale({s:.4f})">{chiarina(instr)}</g>')
    x += 39 * U + 4 * U
    # o: the drum, 82 px, margins 3 and 4 px, the 100-unit box ending on the baseline.
    x += 3 * U
    s = 82 / 100 * U
    parts.append(f'<g transform="translate({x:.1f} {-100 * s:.1f}) scale({s:.4f})">{drum(instr, head)}</g>')
    x += 82 * U + 4 * U
    d, adv = glyph_path(font, 'n', x)
    parts.append(f'<path d="{d}"/>')
    width = x + adv
    top, bottom = -870, 190
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 {top} {width + 40:.0f} {bottom - top}" '
            f'role="img" aria-label="Choreion"><title>Choreion</title>'
            f'<g fill="{ink}">{"".join(parts)}</g></svg>\n')


def mark(bg, color, size=240, radius=52, scale=1.0):
    """The syllable "io" on a square: favicon and app icons (radius 0 = full bleed, for maskable icons)."""
    k = scale
    baseline = size - 58 * k - (size - 240 * k) / 2 if k != 1 else size - 58
    cx = size / 2
    total = (43 + 10 + 88) * k
    x0 = cx - total / 2
    s_i = 128 / 120 * k
    s_o = 88 / 100 * k
    rect = f'<rect width="{size}" height="{size}" rx="{radius}" fill="{bg}"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" role="img" aria-label="Choreion">'
            f'<title>Choreion</title>{rect}'
            f'<g transform="translate({x0:.1f} {baseline - 120 * s_i:.1f}) scale({s_i:.4f})">{chiarina(color)}</g>'
            f'<g transform="translate({x0 + 53 * k:.1f} {baseline - 100 * s_o:.1f}) scale({s_o:.4f})">{drum(color, bg)}</g>'
            '</svg>\n')


def main(font_path, out_dir):
    font = TTFont(font_path)
    out = Path(out_dir)
    (out / 'brand').mkdir(parents=True, exist_ok=True)
    files = {
        'brand/logo.svg': wordmark(font, NAVY, NAVY),
        'brand/logo-blue.svg': wordmark(font, NAVY, BLUE),
        'brand/logo-white.svg': wordmark(font, WHITE, WHITE),
        'brand/mark.svg': mark(NAVY, WHITE),
        'favicon.svg': mark(NAVY, WHITE),
        # Maskable icon: full bleed, the drawing inside the central safe zone.
        'brand/mark-maskable.svg': mark(NAVY, WHITE, radius=0, scale=0.78),
        # iOS rounds the corners itself.
        'brand/mark-square.svg': mark(NAVY, WHITE, radius=0),
    }
    for name, text in files.items():
        (out / name).write_text(text)
        print(out / name)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
