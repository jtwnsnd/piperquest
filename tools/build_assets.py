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
import re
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


# ---------------------------------------------------------------- menus
def title_logo():
    """Drawn small; the game shows it at double size (sprite scale 2) to save memory."""
    img = blank(68, 10)
    text(img, "PIPER QUEST", 1, 1, lambda gy: GOLD if gy < 4 else AMBER)
    return img


def title_sub():
    img = blank(38, 10)
    text(img, "ECHOES", 1, 1, lambda gy: CRIMSON if gy % 2 else PINK)
    return img


def star_tile(seed):
    """Mostly empty tile with a star or two: cheap scenery instead of big backgrounds."""
    rng = random.Random(seed)
    img = blank(T, T)
    for _ in range(rng.choice((1, 1, 2))):
        x, y = rng.randrange(1, 15), rng.randrange(1, 15)
        img[y][x] = rng.choice((WHITE, ICE, STEEL))
        if rng.random() < 0.3:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                put(img, x + dx, y + dy, STEEL)
    return img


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
# theme: (ground top, ground fill, decoration, background colour used in main.ts)
THEMES = {
    "moon": ("moonTop", "moonRock", "moonPlant", BLACK),
    "cave": ("caveTop", "caveRock", "caveCrystals", SLATE),
    "hive": ("hiveTop", "hiveWall", "hiveEye", BLACK),
}
FIXED = {
    "~": "hazard", "^": "hazardTop",
    "A": "violetOn", "a": "violetOff", "B": "tealOn", "b": "tealOff",
    "D": "lockDoor", "N": "nodeSocket",
}
MARKERS = {
    "P": "startSpot", "*": "shardSpot", "w": "walkerSpot", "z": "droneSpot", "O": "portalSpot",
    "K": "keySpot", "S": "switchSpot", "L": "logSpot", "C": "beaconSpot", "H": "bossSpot",
}
WALLS = "#=ABD"


def parse_level(path):
    theme, rows = None, []
    for line in path.read_text().splitlines():
        if line.startswith("# ") or not line.strip():
            continue
        if line.startswith("theme:"):
            theme = line.split(":", 1)[1].strip()
        else:
            rows.append(line.rstrip())
    widths = {len(r) for r in rows}
    if len(widths) != 1:
        raise SystemExit(f"{path.name}: rows have different widths {sorted(widths)}")
    return theme, rows


def main():
    art = load_art()
    hero_box = bbox(art["heroIdleR"])
    for name in ("heroWalkR1", "heroWalkR2", "heroJumpR"):
        if bbox(art[name]) != hero_box:
            print(f"warning: {name} outline {bbox(art[name])} differs from heroIdleR {hero_box}")
    for name in [n for n in art if n.startswith("hero")]:
        add_jetpack(art[name])
    # left-facing Piper, the teal switch and the Hush's shield are made by
    # main.ts when the game starts (flip / change colour), so they aren't stored

    images = dict(art)
    images["portalClosed"] = portal(None)
    for i in range(3):
        images[f"portalOpen{i + 1}"] = portal(i)
    images["nodeOrb"] = node_orb()
    images["hush1"], images["hush2"] = hush(0, False), hush(1, False)
    images["dialogFrame"] = dialog_frame()

    tiles = {
        "transparency16": blank(T, T),
        "moonTop": moon_top(), "moonRock": moon_rock(), "moonPlant": moon_plant(),
        "caveTop": cave_top(), "caveRock": cave_rock(), "caveCrystals": cave_crystals(),
        "hiveTop": hive_top(), "hiveWall": hive_wall(), "hiveEye": hive_eye(),
        "hazard": hazard(),
        "violetOn": toggle_block(VIOLET, ICE, PLUM, True), "violetOff": toggle_block(VIOLET, ICE, PLUM, False),
        "tealOn": toggle_block(TEAL, ICE, DEEP, True), "tealOff": toggle_block(TEAL, ICE, DEEP, False),
        "lockDoor": lock_door(), "nodeSocket": node_socket(),
        "star1": star_tile("star1"), "star2": star_tile("star2"), "star3": star_tile("star3"),
    }
    marker_art = {
        "startSpot": art["heroIdleR"], "shardSpot": art["shard1"], "walkerSpot": art["walker1"],
        "droneSpot": art["drone1"], "portalSpot": images["portalOpen1"], "keySpot": art["keycard"],
        "switchSpot": art["switchA"], "logSpot": art["logTerm"], "beaconSpot": art["beaconOn"],
        "bossSpot": images["hush1"],
    }
    for name, spr in marker_art.items():
        tiles[name] = marker(spr)

    level_files = sorted((TOOLS / "levels").glob("*.txt"))
    levels = [(p.stem, *parse_level(p)) for p in level_files]

    images["titleLogo"] = title_logo()
    images["titleSub"] = title_sub()
    for f in range(2):
        images[f"jetFlame{f + 1}"] = jet_flame(f)

    # ---- palette into pxt.json
    pxt_path = ROOT / "pxt.json"
    cfg = json.loads(pxt_path.read_text())
    cfg["palette"] = PALETTE_HEX
    pxt_path.write_text(json.dumps(cfg, indent=4) + "\n")

    # ---- only keep art the game uses: everything in images.g.ts ends up on the
    # console, used or not, and the Retro Arcade has very little room.
    code = (ROOT / "main.ts").read_text(encoding="utf-8")
    used_images = set(re.findall(r"assets\.image`(\w+)`", code))
    dropped = sorted(n for n in images if n not in used_images)
    images = {n: img for n, img in images.items() if n in used_images}
    missing = sorted(used_images - set(images))
    if missing:
        raise SystemExit(f"main.ts uses images that don't exist: {missing}")
    print("left out (not used by main.ts):", ", ".join(dropped) or "nothing")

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

    # ---- work out every map's tiles first, scattering stars into empty space
    grids = []
    for lname, theme, rows in levels:
        top, fill, decor, bg_color = THEMES[theme]
        legend = {".": "transparency16", "#": top, "=": fill, "d": decor, **FIXED, **MARKERS}
        rng = random.Random(lname)
        grid = []
        for r in rows:
            out = []
            for ch in r:
                if ch not in legend:
                    raise SystemExit(f"{lname}: unknown map letter '{ch}'")
                name = legend[ch]
                if ch == "." and rng.random() < 0.06:
                    name = rng.choice(("star1", "star2", "star3"))
                out.append(name)
            grid.append(out)
        grids.append((lname, rows, grid, bg_color))
    used_tiles = {"transparency16"} | set(re.findall(r"assets\.tile`(\w+)`", code))
    for _, _, grid, _ in grids:
        used_tiles |= {n for row in grid for n in row}
    tiles = {n: img for n, img in tiles.items() if n in used_tiles}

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
    for lname, rows, grid, bg_color in grids:
        # each map only lists the tiles it uses, which keeps the console build small
        level_tiles = ["transparency16"] + [t for t in tile_names if t != "transparency16" and any(t in row for row in grid)]
        cells = [[level_tiles.index(n) for n in row] for row in grid]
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
            "tileset": [f"myTiles.{t}" for t in level_tiles], "displayName": lname,
        }
        maps.append(f'            case "{lname}":return tiles.createTilemap(hex`{tm.hex()}`, {img_literal(walls)}, '
                    f'[{", ".join("myTiles." + t for t in level_tiles)}], TileScale.Sixteen);')
        canvas = blank(w * T, h * T, bg_color)
        for ty, row in enumerate(grid):
            for tx, tname in enumerate(row):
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

    sprites = [img for n, img in images.items() if max(size(img)) <= 16]
    png(PREVIEW / "sprites.png", sheet(sprites, 10, 16), 5)
    big = [images[n] for n in ("hush1", "hush2")]
    png(PREVIEW / "big.png", sheet(big, 2, 48), 4)
    png(PREVIEW / "tiles.png", sheet(list(tiles.values()), 10, 16), 5)
    menu = blank(160, 120, BLACK)
    logo2 = [[c for c in row for _ in range(2)] for row in images["titleLogo"] for _ in range(2)]
    paste(menu, logo2, 80 - len(logo2[0]) // 2, 16)
    paste(menu, images["titleSub"], 61, 33)
    png(PREVIEW / "menu.png", menu, 2)
    print(f"built {len(images)} images, {len(tiles)} tiles, {len(levels)} levels")


if __name__ == "__main__":
    main()
