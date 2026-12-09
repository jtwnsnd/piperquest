#!/usr/bin/env python3
"""
Builds the MakeCode Arcade asset files for Piper Quest.

  py tools/build_assets.py

Reads   tools/art.txt          (hand-drawn sprites)
        tools/levels/*.txt     (level maps drawn with letters)
Draws   tiles, portal frames and backgrounds with code (see below)
Writes  images.g.jres / images.g.ts      (sprite + background pictures)
        tilemap.g.jres / tilemap.g.ts    (tiles + the 3 levels)
        tools/preview/*.png              (pictures to look at, not used by the game)

You never *need* this script: once the project is in MakeCode you can edit
every picture and level with MakeCode's own image and tilemap editors.
It's just a faster way to make lots of art at once.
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

# MakeCode Arcade's default palette (index 0 = transparent)
PALETTE = [
    (0, 0, 0), (255, 255, 255), (255, 33, 33), (255, 147, 196),
    (255, 129, 53), (255, 246, 9), (36, 156, 163), (120, 220, 82),
    (0, 63, 173), (135, 242, 255), (142, 46, 196), (164, 131, 159),
    (92, 64, 108), (229, 205, 196), (145, 70, 61), (0, 0, 0),
]
HEX = "0123456789abcdef"
T = 16  # tile size

# colour names, to keep the drawing code readable
CLEAR, WHITE, RED, PINK, ORANGE, YELLOW, TEAL, GREEN, BLUE, LIGHTBLUE, \
    PURPLE, MAUVE, DARK, TAN, BROWN, BLACK = range(16)


# ---------------------------------------------------------------- helpers
def blank(w, h, c=CLEAR):
    return [[c] * w for _ in range(h)]


def size(img):
    return len(img[0]), len(img)


def mirror(img):
    return [row[::-1] for row in img]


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
        if img[y][x] not in (BLACK,):
            continue
        v = rng.random()
        if v < 0.03:  # big twinkly star
            img[y][x] = WHITE
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                put(img, x + dx, y + dy, LIGHTBLUE)
        elif v < 0.18:
            img[y][x] = WHITE
        elif v < 0.25:
            img[y][x] = LIGHTBLUE
        elif v < 0.5:
            img[y][x] = MAUVE
        else:
            img[y][x] = DARK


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
def rock(name, base, specks):
    rng = random.Random(name)
    img = blank(T, T, base)
    for y in range(T):
        for x in range(T):
            v = rng.random()
            acc = 0
            for color, chance in specks:
                acc += chance
                if v < acc:
                    img[y][x] = color
                    break
    return img


def moon_rock():
    img = rock("moonRock", PURPLE, [(DARK, 0.14), (MAUVE, 0.05)])
    for cx, cy in ((4, 5), (11, 11)):  # little craters
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
            put(img, cx + dx, cy + dy, DARK)
        put(img, cx, cy - 1, MAUVE)
    return img


def moon_top():
    img = moon_rock()
    for x in range(T):
        depth = 3 + (1 if math.sin(x / T * 4 * math.pi) > 0.3 else 0) + (2 if x in (5, 12) else 0)
        for y in range(depth):
            img[y][x] = GREEN
        img[depth - 1][x] = TEAL
    for x in (1, 6, 9, 14):  # little highlights on the grass
        img[0][x] = YELLOW
    return img


def moon_plant():
    img = blank(T, T)
    for y in range(7, 16):
        img[y][8] = GREEN
    for x, y in ((6, 11), (7, 11), (9, 13), (10, 13), (10, 12)):
        img[y][x] = TEAL
    disc(img, 8.5, 5.5, 3.2, lambda dx, dy, d: WHITE if dx < -0.3 and dy < -0.3 and d > 0.4 else (PURPLE if dy > 0.5 else PINK))
    for y in range(12, 16):
        img[y][3] = GREEN
    disc(img, 3.5, 11, 1.6, lambda dx, dy, d: YELLOW)
    return img


def cave_rock():
    return rock("caveRock", BLUE, [(DARK, 0.14), (BLACK, 0.05), (TEAL, 0.02)])


def cave_top():
    img = cave_rock()
    rng = random.Random("caveTop")
    for x in range(T):
        img[0][x] = LIGHTBLUE
        img[1][x] = LIGHTBLUE if x % 3 else TEAL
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
                color = LIGHTBLUE
                if i == 0:
                    color = WHITE
                elif i == width - 1:
                    color = TEAL
                put(img, left + i, y, color)
    return img


def ship_top():
    img = blank(T, T, MAUVE)
    for y in range(3):
        for x in range(T):
            img[y][x] = YELLOW if (x + y) % 6 < 3 else BLACK
    for x in range(T):
        img[3][x] = DARK
        img[4][x] = WHITE
        img[15][x] = DARK
    for y in range(4, T):
        img[y][15] = DARK
    for x, y in ((3, 8), (12, 8), (3, 12), (12, 12)):
        img[y][x] = DARK
        put(img, x - 1, y - 1, WHITE)
    return img


def ship_wall():
    img = blank(T, T, DARK)
    for i in range(T):
        img[0][i] = MAUVE
        img[i][0] = MAUVE
        img[15][i] = BLACK
        img[i][15] = BLACK
    for x, y in ((3, 3), (12, 3), (3, 12), (12, 12)):
        img[y][x] = MAUVE
    for x in range(5, 11):
        img[7][x] = BLUE
        img[8][x] = BLUE
    img[7][7] = img[7][8] = LIGHTBLUE
    return img


def ship_lamp():
    img = blank(T, T)
    for y in range(6):
        img[y][7] = img[y][8] = DARK
    for x in range(5, 11):
        img[6][x] = MAUVE
    for x in range(4, 12):
        img[7][x] = MAUVE
        img[8][x] = DARK
    for x in range(5, 11):
        img[9][x] = YELLOW
    for x in range(6, 10):
        img[10][x] = YELLOW
    img[9][7] = img[9][8] = WHITE
    for x, y in ((3, 11), (12, 11), (5, 13), (10, 13), (7, 14), (8, 14)):
        img[y][x] = ORANGE
    return img


def lava():
    rng = random.Random("lava")
    img = blank(T, T)
    for x in range(T):
        top = 5 + (1 if math.sin(x / T * 4 * math.pi) > 0 else 0)
        img[top][x] = YELLOW
        for y in range(top + 1, T):
            img[y][x] = ORANGE if y < 11 or rng.random() < 0.5 else RED
    for x, y in ((3, 9), (10, 8), (6, 13), (13, 12)):
        img[y][x] = YELLOW
        put(img, x + 1, y, YELLOW)
    img[4][4] = YELLOW  # a popping bubble
    img[3][11] = ORANGE
    return img


def marker(sprite):
    """Tiles that show where things appear. The game swaps them for real sprites."""
    img = blank(T, T)
    for cx, cy, sx, sy in ((0, 0, 1, 1), (15, 0, -1, 1), (0, 15, 1, -1), (15, 15, -1, -1)):
        for i in range(3):
            img[cy][cx + sx * i] = YELLOW
            img[cy + sy * i][cx] = YELLOW
    w, h = size(sprite)
    paste(img, sprite, (T - w) // 2, (T - h) // 2)
    return img


# ---------------------------------------------------------------- portal
def portal(frame):
    img = blank(T, T)

    def color(dx, dy, d):
        if frame is None:  # closed
            if d > 0.78:
                return MAUVE if dy < 0.4 else DARK
            return DARK if d > 0.3 else BLACK
        if d > 0.86:
            return PURPLE
        if d > 0.7:
            return PINK
        if d < 0.22:
            return WHITE
        angle = math.atan2(dy, dx)
        s = math.sin(3 * angle + 7 * d - frame * 2 * math.pi / 3)
        if s > 0.35:
            return LIGHTBLUE
        if s < -0.35:
            return TEAL
        return BLUE

    disc(img, 8, 8, 8, color)
    return img


# ---------------------------------------------------------------- backgrounds
def ringed_planet(img, cx, cy, r):
    disc(img, cx, cy, r, lambda dx, dy, d: (
        WHITE if (dx + 0.45) ** 2 + (dy + 0.45) ** 2 < 0.03 else
        PINK if dx + dy < 0.4 else
        PURPLE if dx + dy < 1.0 else DARK))
    # stripes
    w, h = size(img)
    for y in range(h):
        for x in range(w):
            dx, dy = (x + 0.5 - cx) / r, (y + 0.5 - cy) / r
            if dx * dx + dy * dy < 1 and abs(math.sin(dy * 7)) < 0.15 and img[y][x] == PINK:
                img[y][x] = MAUVE
    # ring: in front of the planet only on its lower half
    for y in range(h):
        for x in range(w):
            ex, ey = (x + 0.5 - cx) / (r * 2.0), (y + 0.5 - cy) / (r * 0.42)
            e = ex * ex + ey * ey
            behind = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < r * r and y + 0.5 < cy
            if 0.72 < e < 1.0 and not behind:
                img[y][x] = TAN if e < 0.86 else YELLOW


def bg_moon(seed="bgMoon", planet=(120, 32, 16), moon=(28, 22)):
    rng = random.Random(seed)
    img = blank(160, 120, BLACK)
    if planet:
        ringed_planet(img, *planet)
    if moon:
        mx, my = moon
        disc(img, mx, my, 6, lambda dx, dy, d: MAUVE if dx + dy > 0.5 else TAN)
        put(img, mx - 2, my - 1, MAUVE); put(img, mx + 2, my + 2, MAUVE)
    sprinkle_stars(img, rng, 260)
    for x in range(160):  # far-away hills
        hill = 96 + 6 * math.sin(x / 23) + 4 * math.sin(x / 9 + 1)
        for y in range(int(hill), 120):
            img[y][x] = DARK
    return img


def bg_cave():
    rng = random.Random("bgCave")
    img = blank(160, 120, BLACK)
    phases = [rng.random() * 6.28 for _ in range(6)]
    for y in range(120):
        for x in range(160):
            n = (math.sin(x / 13 + phases[0]) + math.sin(y / 11 + phases[1])
                 + math.sin((x + y) / 17 + phases[2]) + 0.6 * math.sin((x - y) / 7 + phases[3]))
            if n > 1.2:
                img[y][x] = DARK
            elif n > 1.0:
                img[y][x] = BLUE if (x + y) % 2 else BLACK
    for x in range(0, 160, 9):  # stalactites hanging from the top
        length = rng.randrange(6, 26)
        for y in range(length):
            half = int(3 * (1 - y / length))
            for dx in range(-half, half + 1):
                put(img, x + dx, y, DARK)
    for _ in range(26):  # glowing crystals in the walls
        x, y = rng.randrange(4, 156), rng.randrange(20, 116)
        put(img, x, y, LIGHTBLUE)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            put(img, x + dx, y + dy, TEAL)
    return img


def bg_ship():
    rng = random.Random("bgShip")
    img = blank(160, 120, BLACK)
    for y in range(120):
        for x in range(160):
            if x % 40 == 0 or y % 40 == 0:
                img[y][x] = DARK
    for x in range(0, 160, 40):
        for y in range(0, 120, 40):
            for dx, dy in ((3, 3), (-3, 3), (3, -3), (-3, -3)):
                put(img, x + dx, y + dy, MAUVE)
    for cx in (40, 120):  # round windows looking out at space
        disc(img, cx, 52, 14, lambda dx, dy, d: MAUVE if d > 0.84 else (DARK if d > 0.76 else BLACK))
        sub = random.Random(f"window{cx}")
        for _ in range(30):
            a, r = sub.random() * 6.28, sub.random() * 10
            x, y = int(cx + r * math.cos(a)), int(52 + r * math.sin(a))
            img[y][x] = sub.choice([WHITE, WHITE, LIGHTBLUE, MAUVE])
    disc(img, 126, 57, 4, lambda dx, dy, d: GREEN if dx + dy < 0.3 else TEAL)
    for y in range(86, 92):  # a big pipe
        for x in range(160):
            img[y][x] = MAUVE if y == 86 else (DARK if y < 91 else BLACK)
    for x in range(8, 160, 24):
        img[88][x] = rng.choice([RED, GREEN, YELLOW])
        img[88][x + 1] = img[88][x]
    return img


FONT = {
    "A": [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    "I": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
    "O": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    "P": ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
    "Q": [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
    "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    "S": [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    "T": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    "U": ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    " ": ["....."] * 7,
}


def text(img, s, y, scale, color_fn, shadow=None):
    width = len(s) * 6 * scale - scale
    x0 = (160 - width) // 2
    # layers: black outline, then coloured drop shadow, then the letters
    layers = [("outline", d) for d in ((-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (0, 1), (1, 1))]
    if shadow is not None:
        layers += [("outline", (scale + dx, scale + dy)) for dx, dy in ((1, 0), (0, 1), (1, 1))]
        layers.append(("shadow", (scale, scale)))
    layers.append(("text", (0, 0)))
    for kind, (ox, oy) in layers:
        for i, ch in enumerate(s):
            for gy, row in enumerate(FONT[ch]):
                for gx, px in enumerate(row):
                    if px != "#":
                        continue
                    c = BLACK if kind == "outline" else shadow if kind == "shadow" else color_fn(gy)
                    for sy in range(scale):
                        for sx in range(scale):
                            put(img, x0 + (i * 6 + gx) * scale + sx + ox, y + gy * scale + sy + oy, c)


def bg_title(art, tiles):
    img = bg_moon("bgTitle", planet=(136, 80, 7), moon=(14, 80))
    for y in range(96, 120):  # replace the hills with ground
        for x in range(160):
            img[y][x] = BLACK
    for tx in range(10):
        paste(img, tiles["moonTop"], tx * 16, 104)
    paste(img, tiles["moonPlant"], 56, 88)
    text(img, "PIPER", 6, 3, lambda gy: YELLOW if gy < 4 else ORANGE)
    text(img, "QUEST", 32, 3, lambda gy: YELLOW if gy < 4 else ORANGE)
    text(img, "PRESS A TO START", 60, 1, lambda gy: WHITE)
    paste(img, art["heroIdleR"], 16, 72, 2)
    paste(img, art["blob1"], 124, 92)
    paste(img, art["zapper1"], 76, 68)
    paste(img, art["crystal1"], 80, 92)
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
    "moon": ("moonTop", "moonRock", "moonPlant"),
    "cave": ("caveTop", "caveRock", "caveCrystals"),
    "ship": ("shipTop", "shipWall", "shipLamp"),
}
MARKERS = {"~": "lava", "P": "startSpot", "c": "crystalSpot", "b": "blobSpot",
           "z": "zapperSpot", "O": "portalSpot"}
WALLS = "#="


def load_level(path):
    theme, rows = None, []
    for line in path.read_text().splitlines():
        if line.startswith("# ") or not line.strip():  # comments start with "# " (ground rows start with "##")
            continue
        if line.startswith("theme:"):
            theme = line.split(":", 1)[1].strip()
            continue
        rows.append(line.rstrip())
    widths = {len(r) for r in rows}
    if len(widths) != 1:
        raise SystemExit(f"{path.name}: rows have different widths {sorted(widths)}")
    top, fill, decor = THEMES[theme]
    legend = {".": "transparency16", "#": top, "=": fill, "d": decor, **MARKERS}
    tileset = ["transparency16", top, fill, decor] + list(MARKERS.values())
    for r in rows:
        for ch in r:
            if ch not in legend:
                raise SystemExit(f"{path.name}: unknown map letter '{ch}'")
    cells = [[tileset.index(legend[ch]) for ch in r] for r in rows]
    walls = [[2 if ch in WALLS else 0 for ch in r] for r in rows]
    return theme, tileset, cells, walls


def tilemap_bytes(cells):
    w, h = len(cells[0]), len(cells)
    return bytes([w & 255, w >> 8, h & 255, h >> 8] + [c for row in cells for c in row])


def wall_bytes(walls):
    flat = [v for row in walls for v in row]
    out = bytearray((len(flat) + 1) // 2)
    for i, v in enumerate(flat):
        out[i // 2] |= v << (4 * (i % 2))
    return bytes(out)


# ---------------------------------------------------------------- main
def main():
    art = load_art()
    hero_box = bbox(art["heroIdleR"])
    for name in ("heroWalkR1", "heroWalkR2", "heroJumpR"):
        if bbox(art[name]) != hero_box:
            print(f"warning: {name} outline {bbox(art[name])} differs from heroIdleR {hero_box}")
    for name in [n for n in art if n.startswith("hero") and "R" in n]:
        art[name.replace("R", "L")] = mirror(art[name])

    tiles = {
        "transparency16": blank(T, T),
        "moonTop": moon_top(), "moonRock": moon_rock(), "moonPlant": moon_plant(),
        "caveTop": cave_top(), "caveRock": cave_rock(), "caveCrystals": cave_crystals(),
        "shipTop": ship_top(), "shipWall": ship_wall(), "shipLamp": ship_lamp(),
        "lava": lava(),
    }
    images = dict(art)
    images["portalClosed"] = portal(None)
    for i in range(3):
        images[f"portalOpen{i + 1}"] = portal(i)
    tiles.update({
        "startSpot": marker(art["heroIdleR"]), "crystalSpot": marker(art["crystal1"]),
        "blobSpot": marker(art["blob1"]), "zapperSpot": marker(art["zapper1"]),
        "portalSpot": marker(images["portalOpen1"]),
    })
    images["bgMoon"] = bg_moon()
    images["bgCave"] = bg_cave()
    images["bgShip"] = bg_ship()
    images["bgTitle"] = bg_title(art, tiles)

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
    tjres, decls, maps = {}, [], []
    for name, img in tiles.items():
        entry = {"data": f4_base64(img), "mimeType": "image/x-mkcd-f4", "tilemapTile": True}
        if name != "transparency16":
            entry["displayName"] = name
        tjres[name] = entry
        decls.append(f"    //% fixedInstance jres blockIdentity=images._tile\n"
                     f"    export const {name} = image.ofBuffer(hex``);")
    level_files = sorted((TOOLS / "levels").glob("level*.txt"))
    for path in level_files:
        lname = path.stem
        theme, tileset, cells, walls = load_level(path)
        tm = tilemap_bytes(cells)
        data = bytes([T]) + tm + wall_bytes(walls)
        tjres[lname] = {
            "id": lname, "mimeType": "application/mkcd-tilemap",
            "data": base64.b64encode(data.hex().encode()).decode(),
            "tileset": [f"myTiles.{t}" for t in tileset], "displayName": lname,
        }
        wall_img = img_literal(walls)
        maps.append(f'            case "{lname}":return tiles.createTilemap(hex`{tm.hex()}`, {wall_img}, '
                    f'[{", ".join("myTiles." + t for t in tileset)}], TileScale.Sixteen);')
        # preview: background + tiles + sprites that replace the markers
        bg = images[{"moon": "bgMoon", "cave": "bgCave", "ship": "bgShip"}[theme]]
        h, w = len(cells), len(cells[0])
        canvas = blank(w * T, h * T)
        for y in range(h * T):
            for x in range(w * T):
                canvas[y][x] = bg[y % 120][x % 160]
        swap = {"startSpot": art["heroIdleR"], "crystalSpot": art["crystal1"], "blobSpot": art["blob1"],
                "zapperSpot": art["zapper1"], "portalSpot": images["portalOpen1"]}
        for ty, row in enumerate(cells):
            for tx, idx in enumerate(row):
                tname = tileset[idx]
                if tname in swap:
                    spr = swap[tname]
                    sw, sh = size(spr)
                    paste(canvas, spr, tx * T + (T - sw) // 2, ty * T + (T - sh) // 2)
                else:
                    paste(canvas, tiles[tname], tx * T, ty * T)
        PREVIEW.mkdir(exist_ok=True)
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
    PREVIEW.mkdir(exist_ok=True)
    def sheet(items, cols, cell):
        rows = (len(items) + cols - 1) // cols
        s = blank(cols * (cell + 2), rows * (cell + 2), 16)
        for i, img in enumerate(items):
            paste(s, img, (i % cols) * (cell + 2) + 1, (i // cols) * (cell + 2) + 1)
            w, h = size(img)
            for y in range(h):
                for x in range(w):
                    if img[y][x] == 0:
                        s[(i // cols) * (cell + 2) + 1 + y][(i % cols) * (cell + 2) + 1 + x] = 0
        return s
    sprites = [img for n, img in images.items() if not n.startswith("bg")]
    png(PREVIEW / "sprites.png", sheet(sprites, 8, 16), 6)
    png(PREVIEW / "tiles.png", sheet(list(tiles.values()), 8, 16), 6)
    for n in ("bgTitle", "bgMoon", "bgCave", "bgShip"):
        png(PREVIEW / f"{n}.png", images[n], 3)
    print(f"built {len(images)} images, {len(tiles)} tiles, {len(level_files)} levels")


if __name__ == "__main__":
    main()
