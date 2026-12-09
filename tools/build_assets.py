#!/usr/bin/env python3
"""
Builds the MakeCode Arcade asset files for Piper Quest: Echoes.

  py tools/build_assets.py

Reads   tools/art.txt          (hand-drawn sprites)
        tools/levels/*.txt     (level maps drawn with letters)
Draws   tiles, the boss, the wrecked ship, backgrounds and the title with code
Writes  images.g.jres / images.g.ts      (sprite + background pictures)
        tilemap.g.jres / tilemap.g.ts    (tiles + the levels)
        pxt.json "palette"               (the game's 16 colours)
        tools/preview/*.png              (pictures to look at, not used by the game)

You never *need* this script: once the project is in MakeCode, every picture and
level can be edited with MakeCode's own image and tilemap editors. Running the
script again overwrites those edits.
"""
import base64
import json
import math
import random
import struct
import zlib
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
PREVIEW = TOOLS / "preview"

# The game's palette. Index 0 is always "see-through".
PALETTE_HEX = [
    "#000000",  # 0 transparent
    "#EEEAE0",  # 1 warm white
    "#D7263D",  # 2 crimson
    "#F07DAA",  # 3 pink
    "#E8963F",  # 4 amber
    "#F5D76E",  # 5 gold
    "#1C8C8C",  # 6 teal
    "#78C9A0",  # 7 mint
    "#1D2C5A",  # 8 deep blue
    "#8ED6F2",  # 9 ice blue
    "#6B48B2",  # a violet
    "#7A7F96",  # b steel
    "#2A2C3F",  # c slate
    "#BBA98F",  # d sand
    "#4A2A3B",  # e plum
    "#07080E",  # f near-black
]
PALETTE = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in PALETTE_HEX]
HEX = "0123456789abcdef"
T = 16  # tile size

CLEAR, WHITE, CRIMSON, PINK, AMBER, GOLD, TEAL, MINT, DEEP, ICE, \
    VIOLET, STEEL, SLATE, SAND, PLUM, BLACK = range(16)


# ---------------------------------------------------------------- helpers
def blank(w, h, c=CLEAR):
    return [[c] * w for _ in range(h)]


def size(img):
    return len(img[0]), len(img)


def mirror(img):
    return [row[::-1] for row in img]


def vflip(img):
    return [list(row) for row in img[::-1]]


def recolor(img, mapping):
    return [[mapping.get(c, c) for c in row] for row in img]


def put(img, x, y, c):
    w, h = size(img)
    if 0 <= x < w and 0 <= y < h:
        img[y][x] = c


def paste(dst, src, ox, oy, scale=1):
    for y, row in enumerate(src):
        for x, c in enumerate(row):
            if c:
                for sy in range(scale):
                    for sx in range(scale):
                        put(dst, ox + x * scale + sx, oy + y * scale + sy, c)


def shrink(img, factor):
    w, h = size(img)
    out = blank(math.ceil(w / factor), math.ceil(h / factor))
    for y in range(0, h, factor):
        for x in range(0, w, factor):
            out[y // factor][x // factor] = img[y][x]
    return out


def disc(img, cx, cy, r, color_fn):
    w, h = size(img)
    for y in range(max(0, int(cy - r - 1)), min(h, int(cy + r + 2))):
        for x in range(max(0, int(cx - r - 1)), min(w, int(cx + r + 2))):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            d = math.hypot(dx, dy)
            if d <= r:
                c = color_fn(dx / r, dy / r, d / r)
                if c is not None:
                    img[y][x] = c


def sprinkle_stars(img, rng, count, area=None):
    w, h = size(img)
    x0, y0, x1, y1 = area or (0, 0, w, h)
    for _ in range(count):
        x, y = rng.randrange(x0, x1), rng.randrange(y0, y1)
        if img[y][x] != BLACK:
            continue
        v = rng.random()
        if v < 0.03:
            img[y][x] = WHITE
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                put(img, x + dx, y + dy, STEEL)
        elif v < 0.15:
            img[y][x] = WHITE
        elif v < 0.25:
            img[y][x] = ICE
        elif v < 0.5:
            img[y][x] = STEEL
        else:
            img[y][x] = SLATE


FONT = {
    "A": [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    "C": [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
    "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    "H": ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    "I": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
    "O": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    "P": ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
    "Q": [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
    "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    "S": [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    "T": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    "U": ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
    "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
    "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
    "B": ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
    "D": ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
    "F": ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
    "G": [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
    "J": ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
    "K": ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
    "L": ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
    "M": ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
    "N": ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
    "V": ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
    "W": ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
    "X": ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
    "Y": ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
    "Z": ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
    "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
    ":": [".....", "..#..", ".....", ".....", ".....", "..#..", "....."],
    "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
    " ": ["....."] * 7,
}
SMALL_DIGITS = {
    "2": ["##.", "..#", ".#.", "#..", "###"],
    "4": ["#.#", "#.#", "###", "..#", "..#"],
    "7": ["###", "..#", ".#.", ".#.", ".#."],
}


def glyph(img, ch, x, y, color, font=FONT, scale=1):
    for gy, row in enumerate(font[ch]):
        for gx, px in enumerate(row):
            if px == "#":
                for sy in range(scale):
                    for sx in range(scale):
                        put(img, x + gx * scale + sx, y + gy * scale + sy, color)


def text(img, s, y, scale, color_fn, outline=True):
    width = len(s) * 6 * scale - scale
    x0 = (size(img)[0] - width) // 2
    passes = []
    if outline:
        passes += [((dx, dy), None) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy]
    passes.append(((0, 0), "text"))
    for (ox, oy), kind in passes:
        for i, ch in enumerate(s):
            for gy, row in enumerate(FONT[ch]):
                for gx, px in enumerate(row):
                    if px != "#":
                        continue
                    c = BLACK if kind is None else color_fn(gy)
                    for sy in range(scale):
                        for sx in range(scale):
                            put(img, x0 + (i * 6 + gx) * scale + sx + ox, y + gy * scale + sy + oy, c)


# ---------------------------------------------------------------- hand-drawn art
def load_art():
    art, name, rows = {}, None, []

    def flush():
        if name:
            widths = {len(r) for r in rows}
            if len(widths) != 1:
                raise SystemExit(f"art '{name}': rows have different widths {widths}")
            art[name] = [[0 if ch == "." else int(ch, 16) for ch in r] for r in rows]

    for line in (TOOLS / "art.txt").read_text().splitlines():
        line = line.strip()
        if line.startswith("#"):
            continue
        if line.startswith("@"):
            flush()
            name, rows = line[1:].strip(), []
        elif line:
            rows.append(line)
    flush()
    return art


def bbox(img):
    xs = [x for row in img for x, c in enumerate(row) if c]
    ys = [y for y, row in enumerate(img) for c in row if c]
    return min(xs), min(ys), max(xs), max(ys)


# ---------------------------------------------------------------- tiles
def speckled(name, base, specks):
    rng = random.Random(name)
    img = blank(T, T, base)
    for y in range(T):
        for x in range(T):
            v, acc = rng.random(), 0
            for color, chance in specks:
                acc += chance
                if v < acc:
                    img[y][x] = color
                    break
    return img


def moon_rock():
    img = speckled("moonRock", VIOLET, [(SLATE, 0.16), (PLUM, 0.06)])
    for cx, cy in ((4, 5), (11, 11)):
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
            put(img, cx + dx, cy + dy, PLUM)
        put(img, cx, cy - 1, STEEL)
    return img


def moon_top():
    img = moon_rock()
    for x in range(T):
        depth = 3 + (1 if math.sin(x / T * 4 * math.pi) > 0.3 else 0) + (2 if x in (5, 12) else 0)
        for y in range(depth):
            img[y][x] = MINT
        img[depth - 1][x] = TEAL
    for x in (1, 6, 9, 14):
        img[0][x] = WHITE
    return img


def moon_plant():
    img = blank(T, T)
    for y in range(7, 16):
        img[y][8] = TEAL
    for x, y in ((6, 11), (7, 11), (9, 13), (10, 13), (10, 12)):
        img[y][x] = MINT
    disc(img, 8.5, 5.5, 3.2, lambda dx, dy, d: WHITE if dx < -0.3 and dy < -0.3 and d > 0.4 else (VIOLET if dy > 0.5 else ICE))
    for y in range(12, 16):
        img[y][3] = TEAL
    disc(img, 3.5, 11, 1.6, lambda dx, dy, d: GOLD)
    return img


def cave_rock():
    return speckled("caveRock", DEEP, [(SLATE, 0.16), (BLACK, 0.06), (TEAL, 0.02)])


def cave_top():
    img = cave_rock()
    rng = random.Random("caveTop")
    for x in range(T):
        img[0][x] = ICE
        img[1][x] = ICE if x % 3 else TEAL
        if rng.random() < 0.4:
            img[2][x] = TEAL
    for x in (3, 11):
        img[0][x] = WHITE
    return img


def cave_crystals():
    img = blank(T, T)
    for cx, length in ((3, 8), (8, 13), (12, 6)):
        for y in range(length):
            width = max(1, round(3 * (1 - y / length) + 0.4))
            left = cx - width // 2
            for i in range(width):
                put(img, left + i, y, WHITE if i == 0 else TEAL if i == width - 1 else ICE)
    return img


def station_top():
    img = blank(T, T, STEEL)
    for y in range(3):
        for x in range(T):
            img[y][x] = AMBER if (x + y) % 6 < 3 else BLACK
    for x in range(T):
        img[3][x] = SLATE
        img[4][x] = WHITE
        img[15][x] = SLATE
    for y in range(4, T):
        img[y][15] = SLATE
    for x, y in ((3, 8), (12, 8), (3, 12), (12, 12)):
        img[y][x] = SLATE
        put(img, x - 1, y - 1, WHITE)
    return img


def station_wall():
    img = blank(T, T, SLATE)
    for i in range(T):
        img[0][i] = STEEL
        img[i][0] = STEEL
        img[15][i] = BLACK
        img[i][15] = BLACK
    for x, y in ((3, 3), (12, 3), (3, 12), (12, 12)):
        img[y][x] = STEEL
    for x in range(5, 11):
        img[7][x] = DEEP
        img[8][x] = DEEP
    img[7][7] = img[7][8] = ICE
    return img


def station_lamp():
    img = blank(T, T)
    for y in range(6):
        img[y][7] = img[y][8] = SLATE
    for x in range(5, 11):
        img[6][x] = STEEL
    for x in range(4, 12):
        img[7][x] = STEEL
        img[8][x] = SLATE
    for x in range(5, 11):
        img[9][x] = GOLD
    for x in range(6, 10):
        img[10][x] = GOLD
    img[9][7] = img[9][8] = WHITE
    for x, y in ((3, 11), (12, 11), (5, 13), (10, 13), (7, 14), (8, 14)):
        img[y][x] = AMBER
    return img


def abyss_rock():
    return speckled("abyssRock", DEEP, [(BLACK, 0.18), (SLATE, 0.08), (TEAL, 0.03)])


def abyss_top():
    img = abyss_rock()
    for x in range(T):
        img[0][x] = TEAL
        if x % 4 == 1:
            img[1][x] = ICE
    return img


def abyss_kelp():
    img = blank(T, T)
    for base, height, phase in ((4, 12, 0.0), (10, 9, 1.7), (13, 6, 3.1)):
        for i in range(height):
            y = 15 - i
            x = base + round(1.2 * math.sin(i / 2.2 + phase))
            put(img, x, y, TEAL if i % 3 else MINT)
        put(img, base + round(1.2 * math.sin((height - 1) / 2.2 + phase)), 15 - height, ICE)
    return img


def hive_wall():
    img = speckled("hiveWall", PLUM, [(BLACK, 0.15), (SLATE, 0.08)])
    for x in range(T):
        y = int(8 + 4 * math.sin(x / T * 2 * math.pi))
        img[y][x] = CRIMSON
        if x % 5 == 0:
            put(img, x, y + 1, CRIMSON)
    return img


def hive_top():
    img = hive_wall()
    for x in range(T):
        img[0][x] = STEEL
        img[1][x] = SLATE
        img[2][x] = BLACK
    img[0][4] = img[0][11] = CRIMSON
    return img


def hive_eye():
    img = blank(T, T)
    for y in range(5):
        img[y][7] = img[y][8] = SLATE
    disc(img, 8, 9, 4.6, lambda dx, dy, d: SLATE if d > 0.8 else (CRIMSON if d > 0.4 else (AMBER if d > 0.15 else WHITE)))
    return img


def hazard():
    rng = random.Random("hazard")
    img = blank(T, T)
    for x in range(T):
        top = 5 + (1 if math.sin(x / T * 4 * math.pi) > 0 else 0)
        img[top][x] = GOLD
        for y in range(top + 1, T):
            img[y][x] = AMBER if y < 9 else (CRIMSON if rng.random() < 0.7 else PLUM)
    for x, y in ((3, 9), (10, 8), (6, 13), (13, 12)):
        img[y][x] = GOLD
        put(img, x + 1, y, AMBER)
    img[4][4] = GOLD
    img[3][11] = AMBER
    return img


def toggle_block(main, light, dark, solid):
    img = blank(T, T)
    if solid:
        for y in range(T):
            for x in range(T):
                edge = x in (0, 15) or y in (0, 15)
                img[y][x] = BLACK if edge else main
        for i in range(1, 15):
            img[1][i] = light
            img[i][1] = light
            img[14][i] = dark
            img[i][14] = dark
        for i in range(4, 12):  # a diamond in the middle
            d = abs(i - 7.5)
            put(img, int(7.5 - (3.5 - d)), i, light)
            put(img, int(7.5 + (3.5 - d)), i, dark)
    else:
        for i in range(T):
            if i % 3 != 1:
                for x, y in ((i, 0), (i, 15), (0, i), (15, i)):
                    img[y][x] = main
        img[7][7] = img[8][8] = main
    return img


def lock_door():
    img = blank(T, T, SLATE)
    for y in range(T):
        img[y][0] = img[y][15] = BLACK
        for x in range(1, 15):
            if (x + y) % 8 < 2:
                img[y][x] = CRIMSON
    disc(img, 8, 8, 3.2, lambda dx, dy, d: AMBER if d > 0.5 else BLACK)
    img[10][8] = img[11][8] = BLACK
    return img


def code_door():
    img = blank(T, T, SLATE)
    for y in range(T):
        img[y][0] = img[y][15] = BLACK
        img[y][1] = img[y][14] = STEEL
    for y in (0, 5, 10, 15):
        for x in range(1, 15):
            img[y][x] = STEEL
    for i, (x, y) in enumerate((x, y) for y in (6, 8) for x in (5, 8, 11)):
        img[y][x] = AMBER if i % 2 else GOLD
    return img


def node_socket():
    img = blank(T, T)
    for x in range(3, 13):
        img[13][x] = STEEL
        img[14][x] = SLATE
        img[15][x] = BLACK
    for x in (5, 10):
        img[12][x] = STEEL
    img[12][7] = img[12][8] = GOLD
    return img


def clue_tile(digit, position):
    img = blank(T, T, SLATE)
    for i in range(T):
        img[0][i] = img[15][i] = img[i][0] = img[i][15] = STEEL
    glyph(img, str(digit), 5, 2, GOLD)
    spots = {1: [7], 2: [4, 10], 3: [3, 7, 11]}[position]
    for x in spots:
        for dx in (0, 1):
            for y in (11, 12):
                img[y][x + dx] = ICE
    return img


def marker(sprite):
    """Tiles that show where things appear. The game swaps them for real sprites."""
    img = blank(T, T)
    for cx, cy, sx, sy in ((0, 0, 1, 1), (15, 0, -1, 1), (0, 15, 1, -1), (15, 15, -1, -1)):
        for i in range(3):
            img[cy][cx + sx * i] = GOLD
            img[cy + sy * i][cx] = GOLD
    w, h = size(sprite)
    factor = max(1, math.ceil(max(w, h) / 14))
    small = shrink(sprite, factor) if factor > 1 else sprite
    w, h = size(small)
    paste(img, small, (T - w) // 2, (T - h) // 2)
    return img


# ---------------------------------------------------------------- procedural sprites
def portal(frame):
    img = blank(T, T)

    def color(dx, dy, d):
        if frame is None:
            if d > 0.78:
                return STEEL if dy < 0.4 else SLATE
            return SLATE if d > 0.3 else BLACK
        if d > 0.86:
            return VIOLET
        if d > 0.7:
            return ICE
        if d < 0.22:
            return WHITE
        s = math.sin(3 * math.atan2(dy, dx) + 7 * d - frame * 2 * math.pi / 3)
        return ICE if s > 0.35 else TEAL if s < -0.35 else DEEP

    disc(img, 8, 8, 8, color)
    return img


def node_orb():
    img = blank(10, 10)
    disc(img, 5, 5, 4.9, lambda dx, dy, d: AMBER if d > 0.75 else (WHITE if d < 0.3 else GOLD))
    put(img, 3, 3, WHITE)
    return img


def gravity_pad():
    img = blank(T, T)
    for i, y in enumerate(range(9, 14)):  # up arrow
        if i == 1:
            for x in (4, 5, 6):
                img[y][x] = ICE
        else:
            img[y][5] = ICE
    for i, y in enumerate(range(9, 14)):  # down arrow
        if i == 3:
            for x in (9, 10, 11):
                img[y][x] = ICE
        else:
            img[y][10] = ICE
    for x in range(1, 15):
        img[14][x] = VIOLET if x not in (7, 8) else ICE
        img[15][x] = STEEL
    img[15][0] = img[15][15] = SLATE
    return img


def wreck():
    """The crashed survey ship Lumen, hull number 472."""
    img = blank(48, 32)
    for y in range(32):
        for x in range(48):
            ex, ey = (x + 0.5 - 25) / 22, (y + 0.5 - 17) / 7
            if ex * ex + ey * ey <= 1:
                img[y][x] = SLATE if y >= 20 else (STEEL if y > 12 else WHITE)
    for x in range(36, 44):  # cockpit window
        for y in range(13, 16):
            if img[y][x]:
                img[y][x] = ICE if (x + y) % 5 else WHITE
    for x, top in ((4, 6), (5, 7), (6, 8), (7, 9), (8, 10), (9, 10)):  # tail fin
        for y in range(top, 13):
            img[y][x] = VIOLET
    rng = random.Random("wreck")
    for x in range(3, 12):  # broken rear end
        for y in range(10, 24):
            if img[y][x] and rng.random() < 0.35:
                img[y][x] = BLACK
    for x in range(14, 30):
        img[19][x] = PINK
    for i, ch in enumerate("472"):
        glyph(img, ch, 16 + i * 4, 13, PINK, SMALL_DIGITS)
    for x, y in ((20, 2), (22, 4), (19, 6), (23, 1), (21, 8)):  # smoke
        img[y][x] = SLATE
        put(img, x + 1, y, STEEL)
    return img


def hush(frame, shielded):
    rng = random.Random(f"hush{frame}")
    img = blank(32, 32)
    for _ in range(60):  # static tendrils
        a, r = rng.random() * 6.28, 12 + rng.random() * 4
        put(img, int(16 + r * math.cos(a)), int(16 + r * math.sin(a)), VIOLET if rng.random() < 0.6 else SLATE)
    disc(img, 16, 16, 13, lambda dx, dy, d: (VIOLET if rng.random() < 0.5 else SLATE) if d > 0.85 else
         (SLATE if rng.random() < 0.15 else BLACK))
    eye = 5 if frame == 0 else 4
    disc(img, 16, 16, eye, lambda dx, dy, d: CRIMSON if d > 0.45 else (AMBER if d > 0.2 else WHITE))
    if shielded:
        for a in range(0, 360, 6):
            x = 16 + 15.4 * math.cos(math.radians(a + frame * 3))
            y = 16 + 15.4 * math.sin(math.radians(a + frame * 3))
            put(img, int(x), int(y), ICE if (a // 6) % 2 else TEAL)
    return img


def dialog_frame():
    img = blank(15, 15, SLATE)
    for i in range(15):
        img[0][i] = img[14][i] = img[i][0] = img[i][14] = BLACK
    for i in range(1, 14):
        img[1][i] = img[13][i] = img[i][1] = img[i][13] = STEEL
    for x, y in ((1, 1), (13, 1), (1, 13), (13, 13)):
        img[y][x] = ICE
    return img


# ---------------------------------------------------------------- backgrounds
def dither_band(img, y0, y1, color):
    """Fade a colour in from y0 (none) to y1 (solid) using an ordered pattern."""
    for y in range(y0, min(y1, 120)):
        t = (y - y0) / max(1, y1 - y0)
        for x in range(160):
            threshold = ((x % 4) * 4 + (y % 4)) / 16
            if t > threshold and img[y][x] == BLACK:
                img[y][x] = color


def bg_moon(seed="bgMoon", planet=(118, 34, 18)):
    rng = random.Random(seed)
    img = blank(160, 120, BLACK)
    if planet:
        cx, cy, r = planet
        disc(img, cx, cy, r, lambda dx, dy, d: SAND if dx + dy < -0.5 else STEEL if dx + dy < 0.4 else SLATE)
        for y in range(120):  # a thin ring
            for x in range(160):
                ex, ey = (x + 0.5 - cx) / (r * 2.0), (y + 0.5 - cy) / (r * 0.35)
                e = ex * ex + ey * ey
                behind = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < r * r and y + 0.5 < cy
                if 0.8 < e < 1.0 and not behind:
                    img[y][x] = SAND if e < 0.9 else STEEL
    sprinkle_stars(img, rng, 240)
    dither_band(img, 70, 100, PLUM)
    for x in range(160):
        hill = 98 + 6 * math.sin(x / 23) + 4 * math.sin(x / 9 + 1)
        for y in range(int(hill), 120):
            img[y][x] = SLATE
    return img


def bg_cave():
    rng = random.Random("bgCave")
    img = blank(160, 120, BLACK)
    phases = [rng.random() * 6.28 for _ in range(4)]
    for y in range(120):
        for x in range(160):
            n = (math.sin(x / 13 + phases[0]) + math.sin(y / 11 + phases[1])
                 + math.sin((x + y) / 17 + phases[2]) + 0.6 * math.sin((x - y) / 7 + phases[3]))
            if n > 1.2:
                img[y][x] = SLATE
            elif n > 1.0:
                img[y][x] = DEEP if (x + y) % 2 else BLACK
    for x in range(0, 160, 9):
        length = rng.randrange(6, 26)
        for y in range(length):
            half = int(3 * (1 - y / length))
            for dx in range(-half, half + 1):
                put(img, x + dx, y, SLATE)
    for _ in range(26):
        x, y = rng.randrange(4, 156), rng.randrange(20, 116)
        put(img, x, y, ICE)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            put(img, x + dx, y + dy, TEAL)
    return img


def bg_station():
    rng = random.Random("bgStation")
    img = blank(160, 120, BLACK)
    for y in range(120):
        for x in range(160):
            if x % 40 == 0 or y % 40 == 0:
                img[y][x] = SLATE
    for x in range(0, 160, 40):
        for y in range(0, 120, 40):
            for dx, dy in ((3, 3), (-3, 3), (3, -3), (-3, -3)):
                put(img, x + dx, y + dy, STEEL)
    for cx in (40, 120):
        disc(img, cx, 52, 14, lambda dx, dy, d: STEEL if d > 0.84 else (SLATE if d > 0.76 else BLACK))
        sub = random.Random(f"window{cx}")
        for _ in range(30):
            a, r = sub.random() * 6.28, sub.random() * 10
            img[int(52 + r * math.sin(a))][int(cx + r * math.cos(a))] = sub.choice([WHITE, ICE, STEEL])
    disc(img, 126, 57, 4, lambda dx, dy, d: CRIMSON if dx + dy < 0.3 else PLUM)  # something watching
    for y in range(86, 92):
        for x in range(160):
            img[y][x] = STEEL if y == 86 else (SLATE if y < 91 else BLACK)
    for x in range(8, 160, 24):
        img[88][x] = img[88][x + 1] = rng.choice([CRIMSON, MINT, AMBER])
    return img


def bg_abyss():
    rng = random.Random("bgAbyss")
    img = blank(160, 120, BLACK)
    dither_band(img, 20, 60, DEEP)
    for y in range(60, 120):
        for x in range(160):
            img[y][x] = DEEP
    for y in range(100, 120):
        for x in range(160):
            if ((x % 4) * 4 + (y % 4)) / 16 < (y - 100) / 20:
                img[y][x] = BLACK
    for x in range(6, 160, 14):  # hanging and rising strands
        top = rng.randrange(10, 50)
        for y in range(top):
            put(img, x + round(math.sin(y / 5 + x)), y, SLATE)
        bottom = rng.randrange(70, 110)
        for y in range(bottom, 120):
            put(img, x + 7 + round(math.sin(y / 5 + x)), y, SLATE)
    for _ in range(60):  # glowing motes
        x, y = rng.randrange(160), rng.randrange(120)
        img[y][x] = rng.choice([TEAL, TEAL, ICE, MINT])
    return img


def bg_hive():
    rng = random.Random("bgHive")
    img = blank(160, 120, BLACK)
    for y in range(120):
        for x in range(160):
            n = math.sin(x / 9 + math.sin(y / 13) * 2) + math.sin(y / 7 + math.sin(x / 17) * 2)
            if n > 1.3:
                img[y][x] = PLUM
            elif n > 1.15:
                img[y][x] = SLATE
    for cx in (30, 80, 130):  # ribs
        for a in range(0, 180, 2):
            x = cx + 34 * math.cos(math.radians(a))
            y = 120 - 70 * math.sin(math.radians(a))
            put(img, int(x), int(y), SLATE)
            put(img, int(x), int(y) + 1, BLACK)
    for _ in range(40):
        x, y = rng.randrange(160), rng.randrange(120)
        img[y][x] = CRIMSON
    return img


def bg_title(art, tiles, images):
    img = bg_moon("bgTitle", planet=(132, 76, 8))
    for y in range(98, 120):
        for x in range(160):
            img[y][x] = BLACK
    for tx in range(10):
        paste(img, tiles["moonTop"], tx * 16, 104)
    text(img, "PIPER", 4, 3, lambda gy: GOLD if gy < 4 else AMBER)
    text(img, "QUEST", 28, 3, lambda gy: GOLD if gy < 4 else AMBER)
    text(img, "ECHOES", 54, 2, lambda gy: CRIMSON if gy % 2 else PINK)
    paste(img, images["wreck"], 104, 80)
    paste(img, art["heroIdleR"], 14, 72, 2)
    paste(img, art["drone1"], 70, 76)
    text(img, "PRESS A", 108, 1, lambda gy: WHITE)
    return img


# ---------------------------------------------------------------- menus
def label(s, color=WHITE):
    """One menu line: text on a dark bar. A row of these makes a menu panel."""
    img = blank(128, 11, SLATE)
    for x in range(128):
        img[0][x] = img[10][x] = BLACK
    for y in range(11):
        img[y][0] = img[y][127] = BLACK
    text(img, s, 2, 1, lambda gy: color, outline=False)
    return img


def menu_cursor():
    img = blank(7, 7)
    for y in range(7):
        for x in range(4 - abs(3 - y)):
            put(img, x + 1, y, GOLD)
    return img


def digit_tile(d):
    img = blank(14, 18, DEEP)
    for x in range(14):
        img[0][x] = img[17][x] = ICE
    for y in range(18):
        img[y][0] = img[y][13] = ICE
    glyph(img, str(d), 2, 2, GOLD, scale=2)
    return img


def dial_select():
    img = blank(18, 30)
    for i in range(4):
        for x in range(9 - i * 2 - 1, 9 + i * 2 + 1):
            put(img, x, i, PINK)
            put(img, x, 29 - i, PINK)
    return img


def dial_frame():
    img = blank(96, 60, BLACK)
    for x in range(96):
        img[0][x] = img[59][x] = ICE
    for y in range(60):
        img[y][0] = img[y][95] = ICE
    text(img, "ENTER CODE", 4, 1, lambda gy: GOLD, outline=False)
    text(img, "A: OK   B: BACK", 50, 1, lambda gy: STEEL, outline=False)
    return img


def bg_menu():
    img = bg_moon("bgMenu", planet=(132, 96, 10))
    text(img, "PIPER QUEST", 13, 2, lambda gy: GOLD if gy < 4 else AMBER)
    text(img, "ECHOES", 32, 1, lambda gy: CRIMSON if gy % 2 else PINK)
    return img


MENU_LABELS = {
    "optStory": "STORY", "optBattle": "BATTLE ROYALE",
    "optResume": "RESUME", "optRestart": "RESTART", "optQuit": "MAIN MENU",
    "optWorld1": "1  THE GREEN MOON", "optWorld2": "2  CRYSTAL CAVES", "optWorld3": "3  DRIFT STATION",
    "optWorld4": "4  THE UNDERTOW", "optWorld5": "5  THE MOTHERSHIP", "optWorld6": "6  THE HUSH",
}


# ---------------------------------------------------------------- jetpack
def add_jetpack(img):
    """A small pack on Piper's back (her left side, since the art faces right)."""
    for y in range(3, 9):
        for x in (2, 3):
            if y == 3 or y == 8:
                c = BLACK
            elif x == 2:
                c = BLACK
            elif y == 7:
                c = AMBER
            else:
                c = STEEL
            if img[y][x] in (CLEAR, BLACK) or y < 8:
                img[y][x] = c


def jet_flame(frame):
    img = blank(6, 7)
    rows = [["..55..", ".5445.", ".4224.", "..22..", "..2...", "......", "......"],
            ["..55..", ".5445.", "54224.", ".4224.", "..22..", "...2..", "..2..."]][frame]
    lookup = {"5": GOLD, "4": AMBER, "2": CRIMSON}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in lookup:
                img[y][x] = lookup[ch]
    return img


def fuel_bar(level):
    """Fuel gauge, level 0..10."""
    img = blank(24, 5, BLACK)
    color = MINT if level > 5 else AMBER if level > 2 else CRIMSON
    for x in range(1, 23):
        for y in range(1, 4):
            filled = x - 1 < level * 22 // 10
            img[y][x] = color if filled else SLATE
    return img


# ---------------------------------------------------------------- encoders
def f4_base64(img):
    """MakeCode's image format: header, then columns of 4-bit pixels."""
    w, h = size(img)
    out = bytearray([0x87, 4, w & 255, w >> 8, h & 255, h >> 8, 0, 0])
    for x in range(w):
        col = bytearray()
        for y in range(0, h, 2):
            lo = img[y][x]
            hi = img[y + 1][x] if y + 1 < h else 0
            col.append(lo | (hi << 4))
        while len(col) % 4:
            col.append(0)
        out += col
    return base64.b64encode(bytes(out)).decode()


def img_literal(img):
    rows = [" ".join("." if c == 0 else HEX[c] for c in row) for row in img]
    return "img`\n" + "\n".join(rows) + "\n`"


def png(path, img, scale=1):
    w, h = size(img)
    raw = bytearray()
    for y in range(h * scale):
        raw.append(0)
        row = img[y // scale]
        for x in range(w * scale):
            c = row[x // scale]
            raw += bytes((60, 56, 80) if c == 0 else PALETTE[c] if c < 16 else (30, 30, 40))

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    path.write_bytes(b"\x89PNG\r\n\x1a\n"
                     + chunk(b"IHDR", struct.pack(">IIBBBBB", w * scale, h * scale, 8, 2, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b""))


# ---------------------------------------------------------------- levels
THEMES = {
    "moon": ("moonTop", "moonRock", "moonPlant", "bgMoon"),
    "cave": ("caveTop", "caveRock", "caveCrystals", "bgCave"),
    "station": ("stationTop", "stationWall", "stationLamp", "bgStation"),
    "abyss": ("abyssTop", "abyssRock", "abyssKelp", "bgAbyss"),
    "hive": ("hiveTop", "hiveWall", "hiveEye", "bgHive"),
}
FIXED = {
    "~": "hazard", "^": "hazardTop",
    "A": "violetOn", "a": "violetOff", "B": "tealOn", "b": "tealOff",
    "D": "lockDoor", "X": "codeDoor", "N": "nodeSocket",
}
MARKERS = {
    "P": "startSpot", "*": "shardSpot", "w": "walkerSpot", "z": "droneSpot", "O": "portalSpot",
    "K": "keySpot", "S": "switchSpot", "g": "padSpot", "G": "padTopSpot", "T": "termSpot",
    "L": "logSpot", "C": "beaconSpot", "H": "bossSpot", "W": "wreckSpot",
}
WALLS = "#=ABDX"


def parse_level(path):
    theme, rows, keys = None, [], {}
    for line in path.read_text().splitlines():
        if line.startswith("# ") or not line.strip():
            continue
        if line.startswith("theme:"):
            theme = line.split(":", 1)[1].strip()
        elif line.startswith("key:"):
            # key: 1 = clue 3 2   ->  map letter "1" is a sign showing digit 3 with 2 dots
            ch, rest = line[4:].split("=")
            _, digit, pos = rest.split()
            keys[ch.strip()] = f"clue{digit}{pos}"
        else:
            rows.append(line.rstrip())
    widths = {len(r) for r in rows}
    if len(widths) != 1:
        raise SystemExit(f"{path.name}: rows have different widths {sorted(widths)}")
    return theme, rows, keys


def main():
    art = load_art()
    hero_box = bbox(art["heroIdleR"])
    for name in ("heroWalkR1", "heroWalkR2", "heroJumpR"):
        if bbox(art[name]) != hero_box:
            print(f"warning: {name} outline {bbox(art[name])} differs from heroIdleR {hero_box}")
    for name in [n for n in art if n.startswith("hero")]:
        add_jetpack(art[name])
    for name in [n for n in art if n.startswith("hero")]:
        art[name.replace("R", "L")] = mirror(art[name])
    for name in [n for n in art if n.startswith("hero")]:
        art[name + "U"] = vflip(art[name])
    art["switchB"] = recolor(art["switchA"], {VIOLET: TEAL, PLUM: DEEP})

    images = dict(art)
    images["portalClosed"] = portal(None)
    for i in range(3):
        images[f"portalOpen{i + 1}"] = portal(i)
    images["nodeOrb"] = node_orb()
    images["padFloor"] = gravity_pad()
    images["padCeiling"] = vflip(images["padFloor"])
    images["wreck"] = wreck()
    images["hush1"], images["hush2"] = hush(0, False), hush(1, False)
    images["hushShield1"], images["hushShield2"] = hush(0, True), hush(1, True)
    images["dialogFrame"] = dialog_frame()

    tiles = {
        "transparency16": blank(T, T),
        "moonTop": moon_top(), "moonRock": moon_rock(), "moonPlant": moon_plant(),
        "caveTop": cave_top(), "caveRock": cave_rock(), "caveCrystals": cave_crystals(),
        "stationTop": station_top(), "stationWall": station_wall(), "stationLamp": station_lamp(),
        "abyssTop": abyss_top(), "abyssRock": abyss_rock(), "abyssKelp": abyss_kelp(),
        "hiveTop": hive_top(), "hiveWall": hive_wall(), "hiveEye": hive_eye(),
        "hazard": hazard(),
        "violetOn": toggle_block(VIOLET, ICE, PLUM, True), "violetOff": toggle_block(VIOLET, ICE, PLUM, False),
        "tealOn": toggle_block(TEAL, ICE, DEEP, True), "tealOff": toggle_block(TEAL, ICE, DEEP, False),
        "lockDoor": lock_door(), "codeDoor": code_door(), "nodeSocket": node_socket(),
    }
    tiles["hazardTop"] = vflip(tiles["hazard"])
    marker_art = {
        "startSpot": art["heroIdleR"], "shardSpot": art["shard1"], "walkerSpot": art["walker1"],
        "droneSpot": art["drone1"], "portalSpot": images["portalOpen1"], "keySpot": art["keycard"],
        "switchSpot": art["switchA"], "padSpot": images["padFloor"], "padTopSpot": images["padCeiling"],
        "termSpot": art["codeTerm"], "logSpot": art["logTerm"], "beaconSpot": art["beaconOn"],
        "bossSpot": images["hushShield1"], "wreckSpot": images["wreck"],
    }
    for name, spr in marker_art.items():
        tiles[name] = marker(spr)

    level_files = sorted((TOOLS / "levels").glob("*.txt"))
    levels = [(p.stem, *parse_level(p)) for p in level_files]
    for _, _, _, keys in levels:
        for tname in keys.values():
            if tname not in tiles:
                tiles[tname] = clue_tile(int(tname[4]), int(tname[5]))

    images["bgMoon"] = bg_moon()
    images["bgCave"] = bg_cave()
    images["bgStation"] = bg_station()
    images["bgAbyss"] = bg_abyss()
    images["bgHive"] = bg_hive()
    images["bgTitle"] = bg_title(art, tiles, images)
    images["bgMenu"] = bg_menu()
    for name, words in MENU_LABELS.items():
        images[name] = label(words)
    images["optLocked"] = label("- LOCKED -", STEEL)
    images["menuCursor"] = menu_cursor()
    for d in range(10):
        images[f"digit{d}"] = digit_tile(d)
    images["dialSelect"] = dial_select()
    images["dialFrame"] = dial_frame()
    for f in range(2):
        images[f"jetFlame{f + 1}"] = jet_flame(f)
        images[f"jetFlame{f + 1}U"] = vflip(jet_flame(f))
    for lv in range(11):
        images[f"fuel{lv}"] = fuel_bar(lv)

    # ---- palette into pxt.json
    pxt_path = ROOT / "pxt.json"
    cfg = json.loads(pxt_path.read_text())
    cfg["palette"] = PALETTE_HEX
    pxt_path.write_text(json.dumps(cfg, indent=4) + "\n")

    # ---- images.g.jres / images.g.ts
    jres = {name: {"data": f4_base64(img), "mimeType": "image/x-mkcd-f4", "displayName": name}
            for name, img in images.items()}
    jres["*"] = {"mimeType": "image/x-mkcd-f4", "dataEncoding": "base64", "namespace": "myImages"}
    (ROOT / "images.g.jres").write_text(json.dumps(jres, indent=4) + "\n")
    cases = "\n".join(f'            case "{n}":return {img_literal(img)};' for n, img in images.items())
    (ROOT / "images.g.ts").write_text(
        "// Auto-generated code. Do not edit.\nnamespace myImages {\n\n"
        '    helpers._registerFactory("image", function(name: string) {\n'
        "        switch(helpers.stringTrim(name)) {\n" + cases + "\n        }\n        return null;\n    })\n\n"
        "}\n// Auto-generated code. Do not edit.\n")

    # ---- tilemap.g.jres / tilemap.g.ts
    tile_names = list(tiles)
    tjres, decls, maps = {}, [], []
    for name, img in tiles.items():
        entry = {"data": f4_base64(img), "mimeType": "image/x-mkcd-f4", "tilemapTile": True}
        if name != "transparency16":
            entry["displayName"] = name
        tjres[name] = entry
        decls.append(f"    //% fixedInstance jres blockIdentity=images._tile\n"
                     f"    export const {name} = image.ofBuffer(hex``);")
    PREVIEW.mkdir(exist_ok=True)
    for lname, theme, rows, keys in levels:
        top, fill, decor, bg_name = THEMES[theme]
        legend = {".": "transparency16", "#": top, "=": fill, "d": decor, **FIXED, **MARKERS, **keys}
        for r in rows:
            for ch in r:
                if ch not in legend:
                    raise SystemExit(f"{lname}: unknown map letter '{ch}'")
        cells = [[tile_names.index(legend[ch]) for ch in r] for r in rows]
        walls = [[2 if ch in WALLS else 0 for ch in r] for r in rows]
        w, h = len(rows[0]), len(rows)
        tm = bytes([w & 255, w >> 8, h & 255, h >> 8] + [c for row in cells for c in row])
        flat = [v for row in walls for v in row]
        wall_bytes = bytearray((len(flat) + 1) // 2)
        for i, v in enumerate(flat):
            wall_bytes[i // 2] |= v << (4 * (i % 2))
        data = bytes([T]) + tm + bytes(wall_bytes)
        tjres[lname] = {
            "id": lname, "mimeType": "application/mkcd-tilemap",
            "data": base64.b64encode(data.hex().encode()).decode(),
            "tileset": [f"myTiles.{t}" for t in tile_names], "displayName": lname,
        }
        maps.append(f'            case "{lname}":return tiles.createTilemap(hex`{tm.hex()}`, {img_literal(walls)}, '
                    f'[{", ".join("myTiles." + t for t in tile_names)}], TileScale.Sixteen);')
        bg = images[bg_name]
        canvas = blank(w * T, h * T)
        for y in range(h * T):
            for x in range(w * T):
                canvas[y][x] = bg[y % 120][x % 160]
        for ty, row in enumerate(rows):
            for tx, ch in enumerate(row):
                tname = legend[ch]
                if tname in marker_art:
                    spr = marker_art[tname]
                    sw, sh = size(spr)
                    paste(canvas, spr, tx * T + (T - sw) // 2, ty * T + (T - sh) // 2)
                else:
                    paste(canvas, tiles[tname], tx * T, ty * T)
        png(PREVIEW / f"{lname}.png", canvas, 1)
    tjres["*"] = {"mimeType": "image/x-mkcd-f4", "dataEncoding": "base64", "namespace": "myTiles"}
    (ROOT / "tilemap.g.jres").write_text(json.dumps(tjres, indent=4) + "\n")
    tile_cases = "\n".join(f'            case "{n}":return {n};' for n in tiles)
    (ROOT / "tilemap.g.ts").write_text(
        "// Auto-generated code. Do not edit.\nnamespace myTiles {\n"
        + "\n".join(decls) + "\n\n"
        '    helpers._registerFactory("tilemap", function(name: string) {\n'
        "        switch(helpers.stringTrim(name)) {\n" + "\n".join(maps) + "\n        }\n        return null;\n    })\n\n"
        '    helpers._registerFactory("tile", function(name: string) {\n'
        "        switch(helpers.stringTrim(name)) {\n" + tile_cases + "\n        }\n        return null;\n    })\n\n"
        "}\n// Auto-generated code. Do not edit.\n")

    # ---- preview sheets
    def sheet(items, cols, cell):
        rows_n = (len(items) + cols - 1) // cols
        s = blank(cols * (cell + 2), rows_n * (cell + 2), 16)
        for i, img in enumerate(items):
            ox, oy = (i % cols) * (cell + 2) + 1, (i // cols) * (cell + 2) + 1
            w, h = size(img)
            for y in range(min(h, cell)):
                for x in range(min(w, cell)):
                    s[oy + y][ox + x] = img[y][x]
        return s

    sprites = [img for n, img in images.items() if not n.startswith("bg") and max(size(img)) <= 16]
    png(PREVIEW / "sprites.png", sheet(sprites, 10, 16), 5)
    big = [images[n] for n in ("wreck", "hush1", "hush2", "hushShield1", "hushShield2")]
    png(PREVIEW / "big.png", sheet(big, 5, 48), 4)
    png(PREVIEW / "tiles.png", sheet(list(tiles.values()), 10, 16), 5)
    menu = blank(160, 120)
    paste(menu, images["bgMenu"], 0, 0)
    for i, n in enumerate(["optWorld1", "optWorld2", "optWorld3", "optLocked", "optLocked", "optLocked"]):
        paste(menu, images[n], 16, 42 + i * 12)
    paste(menu, images["menuCursor"], 19, 44)
    png(PREVIEW / "menu.png", menu, 2)
    dial = blank(160, 120)
    paste(dial, images["bgStation"], 0, 0)
    paste(dial, images["dialFrame"], 32, 30)
    for i, d in enumerate((3, 8, 6)):
        paste(dial, images[f"digit{d}"], 49 + 24 * i, 53)
    paste(dial, images["dialSelect"], 71, 47)
    png(PREVIEW / "dial.png", dial, 2)
    for n in ("bgTitle", "bgMoon", "bgCave", "bgStation", "bgAbyss", "bgHive"):
        png(PREVIEW / f"{n}.png", images[n], 2)
    print(f"built {len(images)} images, {len(tiles)} tiles, {len(levels)} levels")


if __name__ == "__main__":
    main()
