"""Generates e2e/fixtures/show.json: an invented show used by the end-to-end tests and the guide
screenshots (athletes, pieces and figures are made up; no audio).

Movements are planned like a real choreography: a decisive move towards the next figure with
small steps on the spot before and after, arrival facing the jury, and no contacts between
athletes (checked every half beat). Requires numpy:  python3 -m pip install numpy
Run from the repository root:  python3 e2e/fixtures/generate.py
"""
import json
import math
import random
from pathlib import Path

import numpy as np

MIN_D = 0.8  # metres between athletes at any half beat
STRIDE = {'FAST': 0.65, 'SLOW': 1.0}  # natural stride per step of the pace

# ------------------------------------------------------------------ athletes (invented)
FLAGS = [('Ar', 'Arianna'), ('B', 'Bruno'), ('Ce', 'Cesare'), ('Di', 'Diletta'),
         ('E', 'Edoardo'), ('Fe', 'Federica'), ('Gi', 'Giacomo'), ('I', 'Irene')]
WINDS = [('L', 'Livia'), ('Mi', 'Mirko'), ('No', 'Noemi'), ('O', 'Ottavio'),
         ('P', 'Pietro'), ('Q', 'Quirino'), ('R', 'Rebecca')]
DRUMS = [('S', 'Samuele'), ('T', 'Tiziana'), ('U', 'Ugo'), ('Ve', 'Veronica'),
         ('Z', 'Zeno'), ('Y', 'Yara')]
ATHLETES = ([('FLAG_BEARER', i, n) for i, n in FLAGS] + [('WIND', i, n) for i, n in WINDS]
            + [('PERCUSSION', i, n) for i, n in DRUMS])
key = lambda a: f'{a[0]}|{a[1]}'
FLAG_KEYS = [key(a) for a in ATHLETES if a[0] == 'FLAG_BEARER']
WIND_KEYS = [key(a) for a in ATHLETES if a[0] == 'WIND']
DRUM_KEYS = [key(a) for a in ATHLETES if a[0] == 'PERCUSSION']


# ------------------------------------------------------------------ formations (metres, jury at y = 0)
def line(n, x0, x1, y):
    return [(x0 + (x1 - x0) * i / max(1, n - 1), y) for i in range(n)]


def arc(n, cx, cy, r, a0, a1):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / max(1, n - 1))),
             cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / max(1, n - 1)))) for i in range(n)]


def circle(n, cx, cy, r, a0=90):
    return [(cx + r * math.cos(math.radians(a0 + 360 * i / n)), cy + r * math.sin(math.radians(a0 + 360 * i / n)))
            for i in range(n)]


def place(keys, points, order='x'):
    """Assigns points to athletes keeping their left-to-right order (fewer crossings)."""
    pts = sorted(points, key=(lambda p: (p[0], p[1])) if order == 'x' else order)
    return dict(zip(keys, pts))


def flags_front_back(y_front, y_back):
    return place(FLAG_KEYS[:4], line(4, -6, 6, y_front)) | place(FLAG_KEYS[4:], line(4, -6, 6, y_back))


START = (place(FLAG_KEYS, line(8, -8.75, 8.75, 12)) | place(WIND_KEYS, line(7, -10.5, -1.5, 19.5))
         | place(DRUM_KEYS, line(6, 2, 9.5, 19.5)))
musicians = WIND_KEYS + DRUM_KEYS
FIGURES = {
    'arc': place(musicians, arc(13, 0, 11, 7, 165, 15)[::-1])
           | place(FLAG_KEYS[:4], line(4, -6, 6, 8)) | place(FLAG_KEYS[4:], line(4, -5, 5, 10.5)),
    'block': place(WIND_KEYS, line(7, -4.5, 4.5, 12.5)) | place(DRUM_KEYS, line(6, -3.75, 3.75, 14.5))
             | flags_front_back(6, 18.5),
    'circle': place(musicians, circle(13, 0, 13.5, 3.8)),
    'wedge': place(WIND_KEYS, line(7, -10, -3.5, 16)) | place(DRUM_KEYS, line(6, 3.5, 9.5, 16)),
    'wide': place(musicians, arc(13, 0, 9, 9, 150, 30)[::-1]) | place(FLAG_KEYS, line(8, -8.75, 8.75, 8.5)),
    'final': place(FLAG_KEYS, line(8, -8.75, 8.75, 11)) | place(WIND_KEYS, line(7, -10.5, -1.5, 20))
             | place(DRUM_KEYS, line(6, 1.5, 9, 20)),
}
# the circle is assigned by angle so neighbours stay neighbours
FIGURES['circle'] = dict(zip(sorted(musicians, key=lambda k: START[k][0]),
                             sorted(circle(13, 0, 13.5, 3.8), key=lambda p: math.atan2(p[1] - 13.5, p[0]))[::-1]))

# ------------------------------------------------------------------ pieces (invented)
PIECES = [
    dict(name='Aurora', section='BOTH', bpm=112, flags=True, wind='SLOW',
         plan=[('Apertura', 10, 4, 'arc'), ('Insieme', 16, 0, 'block')]),
    dict(name='Tramontana', section='PERCUSSION', bpm=126, flags=False, wind='FAST',
         plan=[('Cerchio', 8, 4, 'circle'), ('Ventaglio', 10, 0, 'wedge')]),
    dict(name='Vento di Levante', section='BOTH', bpm=116, flags=True, wind='SLOW',
         plan=[('Onda', 12, 6, 'wide'), ('Chiusura', 12, 0, 'final')]),
]


# ------------------------------------------------------------------ planner
def pace_of(k, pace):
    return pace['WIND'] if k.startswith('WIND') else 'FAST'


def npos(p, n):
    return n + 1 if p == 'SLOW' else 2 * n


def build(start, end, count, hs, he, bend):
    moving = count - 1 - hs - he
    if moving < 1:
        return None
    s, e = np.array(start), np.array(end)
    d = e - s
    length = np.linalg.norm(d) or 1.0
    ctrl = (s + e) / 2 + np.array([-d[1], d[0]]) / length * bend * 2
    t = np.linspace(0, 1, moving + 1)[:, None]
    pts = (1 - t) ** 2 * s + 2 * (1 - t) * t * ctrl + t ** 2 * e
    return np.vstack([np.repeat(s[None], hs, 0), pts, np.repeat(e[None], he, 0)])


def sampled(path, p, n):
    beats = np.arange(0, 2 * n - 1 + 0.25, 0.5)
    idx = beats if p == 'FAST' else np.where(beats <= 1, beats, (beats + 1) / 2)
    i = np.minimum(np.floor(idx).astype(int), len(path) - 1)
    j = np.minimum(i + 1, len(path) - 1)
    f = (idx - i)[:, None]
    return path[i] * (1 - f) + path[j] * f


def candidates(start, end, p, n):
    count = npos(p, n)
    base = max(2, min(count - 1, math.ceil(math.dist(start, end) / STRIDE[p])))
    out = []
    for m in range(base, min(count - 1, base + 6) + 1):
        free = count - 1 - m
        for hs in range(0, free + 1):
            for bend in (0, 0.75, -0.75, 1.5, -1.5, 2.5, -2.5):
                path = build(start, end, count, hs, free - hs, bend)
                if path is not None:
                    cost = (m - base) * 0.6 + abs(bend) * 1.2 + abs(hs - free / 2) * 0.05
                    out.append((cost, path))
    out.sort(key=lambda c: c[0])
    return out


def plan_transition(starts, ends, n, pace, tries=60, seed=1):
    rnd = random.Random(seed)
    ids = list(starts)
    cands = {k: [(c, p, sampled(p, pace_of(k, pace), n)) for c, p in
                 candidates(starts[k], ends[k], pace_of(k, pace), n)] for k in ids}

    def lim(a, b):
        return min(MIN_D, math.dist(starts[a], starts[b]), math.dist(ends[a], ends[b])) - 0.05

    best = None
    orders = [sorted(ids, key=lambda k: -math.dist(starts[k], ends[k]))] + [rnd.sample(ids, len(ids))
                                                                           for _ in range(tries)]
    for order in orders:
        chosen, total, bad = {}, 0.0, 0
        for k in order:
            pick = next((c for c in cands[k] if all(
                np.min(np.linalg.norm(c[2] - chosen[o][2], axis=1)) >= lim(k, o) for o in chosen)), None)
            if pick is None:
                pick = min(cands[k][:60], key=lambda c: sum(
                    np.min(np.linalg.norm(c[2] - chosen[o][2], axis=1)) < lim(k, o) for o in chosen))
                bad += 1
            chosen[k] = pick
            total += pick[0]
        if best is None or (bad, total) < best[0]:
            best = ((bad, total), chosen)
        if bad == 0 and total < 3:
            break
    return best[1], best[0][0]


def positions(path):
    """Positions with facing 0 (towards the jury) from the arrival on."""
    out = [{'x': round(float(x), 2), 'y': round(float(y), 2)} for x, y in path]
    last = out[-1]
    i = len(out) - 1
    while i > 0 and (out[i - 1]['x'], out[i - 1]['y']) == (last['x'], last['y']):
        i -= 1
    for p in out[i:]:
        p['facing'] = 0
    return out


def main():
    current = dict(START)
    pieces, residual = [], 0
    for piece in PIECES:
        pace = {'WIND': piece['wind']}
        step, choreographies = 1, []
        for name, n, pause, figure in piece['plan']:
            target = FIGURES[figure]
            movers = [k for k in target if piece['flags'] or not k.startswith('FLAG')]
            # Regulation: everyone involved moves at least 1 metre (with some margin).
            short = [k for k in movers if math.dist(current[k], target[k]) < 1.2]
            assert not short, f"{piece['name']} {name}: si spostano meno di 1,2 m: {short}"
            chosen, bad = plan_transition({k: current[k] for k in movers}, {k: target[k] for k in movers}, n, pace)
            residual += bad
            print(f"{piece['name']:17} {name:10} passi {step:2}-{step + n - 1:2}: {len(movers)} atleti, contatti {bad}")
            choreographies.append(dict(
                name=name, startStep=step, lengthSteps=n,
                windPace=piece['wind'], percussionPace='FAST', flagBearerPace='FAST',
                movements=[dict(athlete=k, positions=positions(chosen[k][1])) for k in movers]))
            current |= {k: target[k] for k in movers}
            step += n + pause
        pieces.append(dict(name=piece['name'], section=piece['section'], bpm=piece['bpm'], lengthSteps=step - 1,
                           flagBearersInvolved=piece['flags'], choreographies=choreographies))
    # The first choreography must move everyone, so that every athlete has a starting position.
    first = pieces[0]['choreographies'][0]
    assert {m['athlete'] for m in first['movements']} == {key(a) for a in ATHLETES}
    show = dict(
        project=dict(name='Spettacolo di prova', description='Dati inventati per le prove e le schermate della guida'),
        athletes=[dict(key=key(a), category=a[0], initial=a[1], name=a[2]) for a in ATHLETES],
        pieces=pieces)
    out = Path(__file__).with_name('show.json')
    out.write_text(json.dumps(show, ensure_ascii=False, indent=1) + '\n')
    print(f'{out} scritto, contatti residui: {residual}')


if __name__ == '__main__':
    main()
