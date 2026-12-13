"""Grid drawings. Coordinates are native pixels, not CSS display sizes."""

import math
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw, ImageFilter


def city(output: Path):
    random = Random(779)
    r = random.randint
    c = random.choice
    W, H = 800, 177
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    b = Image.new("RGBA", im.size)
    light = ImageDraw.Draw(b)

    def rect(x, y, w, h, t):
        d.rectangle((x, y, x + w - 1, y + h - 1), t)

    def line(x, y, x1, y1, t):
        d.line((x, y, x1, y1), t)

    def lamp(x, y, w, h, k):
        rect(x, y, w, h, k)
        light.rectangle((x - 1, y - 1, x + w, y + h), k)

    for i in range(3):
        x = -12
        while x < W:
            w = r(5, 16) + i * 4
            h = int(
                (
                    r(10, 36)
                    + (25 - i * 4) * math.sin(0.017 * x + 0.9) ** 4
                    + max(0, (x - 546) / 9)
                    + max(0, (89 - x) / 5)
                )
                * (1 - i * 0.11)
            )
            y = H - h
            if x > 525 and r(1, 7) == 4:
                y -= r(17, 45)
            color = c(
                [
                    ["#4d4197", "#514ca4", "#42489a"],
                    ["#282469", "#302983", "#332677"],
                    ["#12143b", "#15163e", "#141644"],
                ][i]
            )
            edge = ["#7061b1", "#533ca5", "#222059"][i]
            rect(x, y, w, h + 90, color)
            rect(x, y, 2, h + 90, edge)
            rect(x, y, w, 1, edge)
            if r(1, 5) != 1:
                ww = r(3, w - 1)
                xx = x + r(0, w - ww)
                hh = r(2, 7)
                rect(xx, y - hh, ww, hh, color)
                rect(xx, y - hh, ww, 1, edge)
                if r(0, 3) == 1:
                    a = r(5, 20)
                    rect(xx + 1, y - hh - a, 1, a, color)
                    lamp(xx + 1, y - hh - a, 1, 1, "#ff99ad")
            spacing = 2 + i
            for py in range(y + 3, H, spacing):
                t = c([edge, edge, edge, edge, "#4ab6f7", "#ca73eb", "#f288cc"])
                for px in range(x + 3, x + w - 1, spacing + 1):
                    if r(0, 4) == 1:
                        rect(px, py, r(1, spacing), 1, t)
            if i and w > 10 and r(1, 6) == 1:
                t = c(["#ff47a7", "#834aff", "#7eabff", "#43e8fc"])
                lamp(x + w - 4, y + 1, 1, r(6, 27), t)
                rect(x + 1, y, w - 2, 1, t)
            x += w + r(-1, 4)
    # spire
    x = 620
    y = 66
    dark = "#111135"
    aqua = "#6bedff"
    pink = "#ff5a9e"
    for w, h, k in [
        (36, 31, 44),
        (23, 11, 26),
        (15, 0, 18),
        (9, -5, 9),
        (3, -15, 14),
        (1, -37, 33),
    ]:
        rect(x - w // 2, y + h, w, H, dark)
        rect(x - w // 2, y + h, 1, k, "#4343ac")
    for j in range(0, 67, 4):
        w = 12 if j < 12 else 18 if j < 31 else 30
        if j % 12 == 0:
            lamp(x - w // 2, y + j, w, 1, "#7c65ff")
        else:
            rect(x - w // 2, y + j, w - 4, 1, "#2d327a")
    for h in [-37, -26, -16]:
        lamp(x, y + h, 1, 1, pink)
    lamp(x - 8, y + 1, 1, 24, aqua)
    lamp(x - 13, y + 12, 1, 54, "#ec51c1")
    # bridge and passing train
    for x in range(-19, W + 65, 62):
        rect(x, 145, 5, 50, dark)
        rect(x, 145, 1, 50, "#3d3292")
        line(x, 155, x + 12, 144, dark)
        line(x, 155, x - 11, 144, dark)
    rect(0, 139, W, 6, dark)
    rect(0, 139, W, 1, "#5151be")
    rect(0, 143, W, 1, "#0e092f")
    base, glow = im, b
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    b = Image.new("RGBA", im.size)
    light = ImageDraw.Draw(b)
    for x in range(378, 525, 37):
        rect(x, 129, 36, 9, "#171641")
        rect(x + 1, 128, 34, 2, "#26255f")
        rect(x + 1, 128, 34, 1, "#ad8ceb")
        rect(x, 136, 35, 1, "#fa4fb0")
        for dx in range(3, 34, 5):
            lamp(x + dx, 131, 3, 3, c(["#69d3ea", "#54a9e5", "#fedcaa", "#dda1fe"]))
    lamp(525, 134, 2, 2, "#b4ffff")
    a = b.filter(ImageFilter.GaussianBlur(radius=3))
    Image.alpha_composite(im, a).save(output / "train.png")
    im = base
    b = glow
    d = ImageDraw.Draw(im)
    light = ImageDraw.Draw(b)
    for x in range(0, W, 7):
        rect(x, 140, 1, 1, "#b780de")
    for x in range(0, W, 13):
        y = r(154, 174)
        rect(x, y, r(8, 50), 30, "#090927")
    # rooftop power lines
    for x, dy in [(36, 81), (142, 113), (709, 89), (797, 59)]:
        rect(x, dy, 3, 141, dark)
        rect(x - 6, dy + 5, 16, 2, dark)
        rect(x - 5, dy + 2, 1, 5, dark)
        rect(x + 5, dy + 2, 1, 5, dark)
        rect(x - 3, dy + 11, 10, 1, dark)
        for x0, y0 in (
            [(-50, 30)]
            if x == 36
            else [(36, 81)]
            if x == 142
            else [(570, 131)]
            if x == 709
            else [(709, 89)]
        ):
            for diff in [3, 9]:
                d.line(
                    [
                        (
                            t,
                            int(
                                y0
                                + diff
                                + (dy - y0) * (t - x0) / (x - x0)
                                + 16 * math.sin(math.pi * (t - x0) / (x - x0))
                            ),
                        )
                        for t in range(x0, x + 1)
                    ],
                    dark,
                )
    for k in range(W):
        h = int(7 + 25 * math.exp(-k / 95) + 26 * math.exp((k - W) / 69) + 3 * math.sin(k * 0.07))
        rect(k, H - h - r(0, 2), 1, 60, "#080721")
    a = b.filter(ImageFilter.GaussianBlur(radius=3))
    a.putalpha(a.getchannel("A").point(lambda k: min(255, k * 1.1)))
    Image.alpha_composite(im, a).save(output / "city.png")

    # tiny pixel medusa
    j = [
        "     aaaaaa     ",
        "   aawwwwwwa a  ",
        "  awwaaaaaaawwa ",
        " awaaaaacccaawa ",
        " awaccaaaccccaa ",
        " awaaccccccccca ",
        " aaccdcccdcccca ",
        "acccddcccddcccca",
        "acccddcccddcccca",
        " acccccpcccccca ",
        "   vvcccccavv   ",
        "  v  p v  p  v  ",
        " v  p  v  p  v  ",
        " v  p   v  p  v ",
        "  v  p  v  p    ",
        "     p     p    ",
    ]
    im = Image.new("RGBA", (16, 16))
    colors = {
        "a": "#71fbff",
        "w": "#ffffff",
        "c": "#6895ff",
        "v": "#bfb5ff",
        "p": "#ff82de",
        "d": "#211550",
    }
    for y, row in enumerate(j):
        for x, k in enumerate(row):
            if k != " ":
                im.putpixel((x, y), tuple(bytes.fromhex(colors[k][1:])))
    im.save(output / "jelly.png")


def district(output: Path):
    random = Random(213)
    im = d = lights = bl = None
    r = random.randint
    c = random.choice
    ink = "#100e2b"
    night = "#19183e"
    plum = "#372466"
    slate = "#303065"
    haze = "#5e58ae"
    lilac = "#aa98ff"
    edge = "#8180da"
    pink = "#ff5fac"
    red = "#bd336d"
    cyan = "#64ffff"
    aqua = "#41bcf6"
    cream = "#ffe3ac"
    amber = "#ff9f56"
    foam = "#f2feff"

    def start(w, h):
        nonlocal im, d, lights, bl
        im = Image.new("RGBA", (w, h))
        d = ImageDraw.Draw(im)
        lights = Image.new("RGBA", im.size)
        bl = ImageDraw.Draw(lights)

    def rect(x, y, w, h, t):
        if w > 0 and h > 0:
            d.rectangle((x, y, x + w - 1, y + h - 1), t)

    def line(a, t, w=1):
        d.line(a, t, w)

    def polygon(a, t):
        d.polygon(a, t)

    def ellipse(x, y, w, h, t):
        d.ellipse((x - w, y - h, x + w, y + h), t)

    def lum(x, y, w, h, t):
        rect(x, y, w, h, t)
        bl.rectangle((x - 1, y - 1, x + w, y + h), t)

    def star(x, y, col):
        rect(x - 2, y, 5, 1, col)
        rect(x, y - 3, 1, 7, col)
        lum(x, y, 1, 1, foam)

    def save(name):
        out = im.copy()
        for k, f in [(6, 0.32), (1, 0.42)]:
            b = lights.filter(ImageFilter.GaussianBlur(radius=k))
            b.putalpha(b.getchannel("A").point(lambda n, f=f: n * f))
            out = Image.alpha_composite(out, b)
        out.save(output / (name + ".png"))

    def cord(x, y, xx, yy, s, t=ink):
        line(
            [
                (
                    i,
                    round(
                        y
                        + (yy - y) * (i - x) / (xx - x)
                        + s * math.sin(math.pi * (i - x) / (xx - x))
                    ),
                )
                for i in range(x, xx + 1)
            ],
            t,
        )

    def aerial(x, y, h):
        rect(x - 1, y - h + 5, 3, h - 4, night)
        rect(x, y - h, 1, h, haze)
        rect(x - 3, y - h + 6, 7, 1, plum)
        rect(x - 3, y - h + 5, 7, 1, edge)
        lum(x, y - h, 1, 2, pink)

    def sparkles():
        for i in range(66):
            x = r(8, 201)
            y = r(10, 115)
            rect(x, y, 1, 1, c([slate, plum, haze, edge]))
        for x, y in [(25, 43), (183, 32), (48, 18), (190, 82), (38, 94), (146, 15)]:
            star(x, y, c([aqua, lilac, pink]))

    def base(col):
        for a, b in [(56, 86), (122, 154), (90, 122)]:
            cord(a, 95, b, 95, r(14, 32), haze)
            cord(a + 4, 95, b, 95, r(14, 26), plum)
        for x in range(43, 168, 4):
            h = round((1 - abs(x - 105) / 66) * r(12, 26))
            rect(x, 95, 5, h, ink)
            rect(x, 95, 2, h - 1, c([slate, plum, night]))
            rect(x + 1, 95, 1, h // 2, haze)
            if r(1, 3) == 1:
                lum(x + 3, 95 + h, 1, 2, col)
        for x in (47, 85, 130, 157):
            rect(x - 2, 99, 10, 6, ink)
            rect(x, 103, 7, 2, slate)
            lum(x + 1, 105, 5, 1, cyan)
            rect(x + 3, 107, 1, 5, aqua)
        rect(36, 90, 138, 9, ink)
        rect(39, 96, 132, 5, night)
        rect(32, 90, 145, 3, haze)
        rect(33, 90, 143, 1, lilac)
        rect(35, 93, 140, 1, slate)
        for x in range(38, 171, 10):
            rect(x, 94, 5, 3, slate)
            rect(x + 1, 94, 4, 1, edge)
        for x in (52, 99, 145):
            lum(x, 98, 13, 1, col)
        for x in [36, 133]:
            rect(x, 92, 37, 2, slate)
            rect(x, 92, 37, 1, col)

    def block(x, y, w, h, col):
        rect(x - 1, y - 1, w + 2, h + 1, ink)
        rect(x, y, w, h, night)
        rect(x, y, 5, h, slate)
        rect(x, y, 1, h, edge)
        rect(x + w - 4, y, 4, h, plum)
        rect(x - 2, y, w + 4, 3, haze)
        rect(x - 2, y, w + 4, 1, lilac)
        rect(x + 1, y + 3, w - 1, 2, ink)
        for a in range(x + 4, x + w - 3, 5):
            for b in range(y + 6, y + h - 2, 6):
                t = c([haze, slate, slate, col, col, col])
                rect(a, b, 3, 3, t)
                rect(a, b + 2, 3, 1, slate)
        rect(x + 3, y - 4, w // 3, 4, slate)
        rect(x + 3, y - 4, w // 3, 1, edge)
        rect(x + w - 6, y - 6, 3, 6, plum)
        rect(x + w - 6, y - 6, 1, 6, haze)
        if w >= 23:
            lum(x + 4, y + 3, w - 9, 1, col)

    def tree():
        def branch(pts, w):
            line(pts, ink, w + 1)
            line([(x - 1, y) for x, y in pts], plum, w)
            line([(x - w // 2, y) for x, y in pts], haze, max(1, w // 3))

        branch([(105, 81), (105, 69), (99, 60), (100, 54), (111, 40), (106, 24)], 8)
        for pts in [
            [(101, 58), (90, 51), (74, 50), (66, 41), (55, 38)],
            [(102, 57), (112, 54), (121, 45), (139, 40), (144, 29)],
            [(105, 68), (125, 59), (147, 57), (166, 47)],
            [(105, 45), (93, 39), (88, 25)],
            [(103, 61), (80, 60), (64, 56), (54, 50)],
            [(109, 43), (124, 30), (137, 27)],
        ]:
            branch(pts, 3)
        for x, y, x1, y1 in [
            (77, 50, 73, 36),
            (69, 49, 53, 48),
            (94, 43, 98, 30),
            (144, 56, 154, 42),
            (127, 43, 139, 32),
            (126, 57, 131, 51),
            (121, 30, 118, 22),
            (116, 51, 110, 33),
            (80, 60, 74, 55),
        ]:
            branch([(x, y), (x1, y1)], 1)
        for x, y, w in [
            (64, 39, 14),
            (51, 49, 11),
            (144, 34, 13),
            (163, 48, 13),
            (75, 51, 9),
            (83, 32, 14),
            (132, 50, 9),
            (123, 24, 16),
            (105, 18, 16),
            (91, 23, 14),
            (104, 31, 16),
            (114, 40, 9),
        ]:
            for k, pal in enumerate(
                [
                    ["#4e236a", "#742766", "#872962"],
                    ["#96346f", "#c53876", "#ce447f"],
                    ["#de518b", "#f75f9e", "#f376b1"],
                ]
            ):
                for _ in range(w * 2):
                    xx, yy = r(-w, w), r(-4, 3)
                    xx += x
                    yy += y - k * 3
                    ellipse(xx, yy, r(2, 5), r(2, 4), c(pal))
                for _ in range(w * 3):
                    xx = x + r(-w - 5, w + 5)
                    yy = y - k * 3 + r(-6, 7)
                    rect(xx, yy, r(1, 3), r(1, 2), c(pal))
            for _ in range(w * 2):
                xx = x + r(-w, w)
                yy = y + r(-11, -5)
                rect(xx, yy, r(1, 3), 1, c(["#ff8fd4", "#ff83b7", "#ffc8d4"]))
            lum(x, y - 8, 2, 1, "#ffb4c7")
        for _ in range(55):
            rect(r(29, 179), r(28, 85), r(1, 2), 1, c([red, pink, "#f8aad4"]))

    start(210, 130)
    sparkles()
    base(pink)
    tree()
    cord(41, 63, 164, 64, 15, edge)
    cord(44, 61, 163, 58, 18, plum)
    for x, y, w in [(45, 77, 21), (69, 67, 24), (122, 68, 31), (153, 80, 14)]:
        block(x, y, w, 90 - y, c([pink, amber, aqua]))
    aerial(40, 90, 32)
    aerial(166, 88, 26)
    cord(39, 65, 68, 69, 7, haze)
    cord(145, 66, 167, 63, 7, edge)
    for x in (53, 98, 142):
        rect(x, 83, 14, 7, ink)
        rect(x + 1, 84, 12, 6, slate)
        lum(x + 1, 82, 12, 1, cyan)
        rect(x + 2, 84, 3, 6, aqua)
        rect(x + 6, 84, 4, 6, cyan)
    for x in (38, 168, 81, 118):
        lum(x, 88, 2, 2, cream)
    save("grove")

    def fan(x, y, rad, col, mid, shade):
        ellipse(x, y, rad + 2, rad + 2, ink)
        ellipse(x, y, rad + 1, rad + 1, shade)
        ellipse(x, y, rad, rad, col)
        ellipse(x, y, rad - 1, rad - 1, ink)
        for i in range(8):
            a = i * math.pi / 4

            def pt(v, d, a=a):
                return (round(x + math.cos(a + v) * d * rad), round(y + math.sin(a + v) * d * rad))

            polygon(
                [
                    pt(0, 0.15),
                    pt(0.14, 0.55),
                    pt(0.5, 0.8),
                    pt(0.86, 0.78),
                    pt(0.81, 0.48),
                    pt(0.44, 0.16),
                ],
                mid,
            )
            line([pt(0, 0.15), pt(0.14, 0.55), pt(0.5, 0.8)], col)
        ellipse(x, y, 3, 3, ink)
        ellipse(x, y, 2, 2, shade)
        lum(x - 1, y - 1, 2, 2, col)

    def server(x, y, w, col, mid, shade):
        rect(x, y, w, 90 - y, ink)
        rect(x + 1, y, w - 2, 90 - y, shade)
        rect(x + 2, y + 2, w - 4, 88 - y, night)
        rect(x + 2, y + 2, w - 4, 1, edge)
        rect(x + 3, y + 3, w - 6, 2, ink)
        rect(x - 2, y - 2, w + 4, 4, slate)
        rect(x - 2, y - 2, w + 4, 1, lilac)
        rect(x + 3, y - 1, 3, 1, foam)
        lum(x + 1, y + 7, 1, 80 - y, col)
        rect(x + w - 3, y + 2, 2, 88 - y, plum)
        for i in range(x + 5, x + w - 5, 4):
            rect(i, y + 6, 2, 2, c([mid, shade, slate, col]))
            rect(i, 85, 2, 3, slate)
        rect(x + 5, y + 10, w - 10, 69 - y, ink)
        fan(x + w // 2, y + 28, 15, col, mid, shade)
        if y < 23:
            fan(x + w // 2, y + 55, 10, col, mid, shade)
        else:
            for j in range(3):
                rect(x + 6, 74 + j * 3, w - 12, 2, slate)
                lum(x + 7, 74 + j * 3, 3, 1, col)
        for i in (-1, 1):
            rect(x + w // 2 + i * (w // 2 - 4), y + 9, 1, 73 - y, mid)

    start(210, 130)
    sparkles()
    base(aqua)
    for j in range(3):
        cord(64, 21 + j * 6, 181, 54 + j * 4, 25, haze)
        cord(30, 65 + j * 7, 122, 17 + j * 8, 21, plum)
    for x in (34, 168):
        block(x, 67, 12, 23, haze)
        aerial(x + 5, 67, 21)
    for x in (47, 123):
        block(x, 48, 37, 42, lilac)
    for i in range(3):
        for t in (0, 1):
            line(
                [
                    (72 + i * 3, 44),
                    (72 + i * 3, 33 - i * 4),
                    (77 + i * 3, 28 - i * 4),
                    (123 + i * 3, 28 - i * 4),
                    (129 + i * 3, 34 - i * 4),
                    (129 + i * 3, 38),
                ],
                ink if not t else c([pink, edge, haze]),
                3 if not t else 1,
            )
    aerial(149, 29, 18)
    aerial(55, 40, 21)
    server(52, 29, 45, cyan, "#158ce0", "#294698")
    server(113, 15, 46, "#ffdc86", "#e36d49", "#8b3966")
    for j in range(3):
        cord(94, 59 + j * 7, 117, 43 + j * 7, 10, ink)
        cord(94, 60 + j * 7, 117, 44 + j * 7, 10, c([cyan, pink, lilac]))
    for x in (33, 98, 159):
        rect(x, 77, 14, 13, ink)
        rect(x + 1, 78, 12, 12, slate)
        rect(x + 2, 79, 10, 6, night)
        lum(x + 3, 80, 7, 3, c([cyan, pink, amber]))
        rect(x + 4, 87, 6, 1, edge)
    save("twin")
    # A miniature courier and the station signs
    for name in ["courier", "book", "case", "marker", "cat", "up"]:
        start(24, 22)
        if name == "courier":
            rect(5, 2, 12, 17, ink)
            rect(6, 3, 10, 15, pink)
            rect(7, 4, 8, 13, "#b1226b")
            rect(13, 2, 4, 4, ink)
            rect(12, 4, 3, 3, cream)
            rect(8, 9, 6, 1, foam)
            rect(8, 12, 4, 1, foam)
            rect(8, 14, 5, 1, foam)
        if name == "marker":
            for i in range(5):
                rect(6 + 2 * i, 4 + i * 2, 2, 18 - 4 * i, pink)
        if name == "book":
            for x in (1, 12):
                rect(x, 4, 11, 15, plum)
                rect(x, 4, 10, 14, edge)
                rect(x + 1, 3, 9, 13, lilac)
                rect(x + 2, 4, 8, 11, "#dedaff")
                rect(x + 2, 7, 6, 1, haze)
                rect(x + 2, 9, 7, 1, haze)
                rect(x + 2, 11, 4, 1, haze)
            rect(11, 5, 1, 13, haze)
            rect(16, 3, 2, 11, pink)
            rect(16, 3, 1, 9, red)
        if name == "case":
            rect(7, 2, 10, 6, amber)
            rect(9, 4, 6, 4, ink)
            rect(2, 6, 20, 13, red)
            rect(3, 6, 18, 12, "#e76559")
            rect(3, 8, 18, 5, plum)
            rect(2, 6, 20, 5, amber)
            rect(4, 6, 16, 1, cream)
            rect(10, 10, 4, 4, ink)
            rect(11, 10, 2, 3, cream)
        if name == "cat":
            for y, row in enumerate(
                [
                    "    p    p",
                    "    pp  pp",
                    "    pppppp",
                    "   pwwwwwwp",
                    "   pwpwwpwp",
                    "    wwwwww",
                    "     pppp",
                    "    ppwwpp    p",
                    "    ppwwpp    p",
                    "    pwwwwpp  pp",
                    "   ppwwwwpp pp",
                    "   wwwwwwwppp",
                ]
            ):
                for x, k in enumerate(row):
                    if k != " ":
                        rect(x + 1, y + 8, 1, 1, {"w": "#e4d7ff", "p": "#6963a3"}[k])
        if name == "up":
            for k in range(4):
                rect(10 - k * 2, 4 + k * 2, 4 + k * 4, 2, cyan)
            rect(10, 11, 4, 7, cyan)
        save(name)

    # Night shop. The original drawing used this offset in seed 213 after other
    # sprites. Restart here so changing them never reshuffles the windows.
    random.seed(213)
    for _ in range(26354):
        random.getrandbits(32)
    # The last stop, an all-night shop by the elevated railway
    start(720, 104)
    for _ in range(212):
        x, y = r(0, 719), r(10, 100)
        rect(x, y, 1, 1, c([slate, plum, haze, plum]))
    for x, y in [(103, 28), (422, 53), (548, 21), (311, 41), (212, 59), (624, 52), (45, 64)]:
        star(x, y, c([lilac, edge, aqua]))
    for x in range(-4, 720, 7):
        y = 99 - r(4, 22) - round(9 * math.sin(x / 47))
        w = r(7, 15)
        rect(x, y, w, 42, c([plum, slate, night]))
        rect(x, y, w, 1, haze)
        for i in range(x + 2, x + w, 3):
            for j in range(y + 2, 104, 4):
                if r(1, 4) == 1:
                    rect(i, j, 1, 2, c([haze, edge, "#f77aac", "#8a61b2"]))
    for x in [9, 20, 43, 82, 140, 598, 655, 685]:
        y = r(44, 76)
        w = r(18, 33)
        block(x, y, w, 105 - y, haze)
        aerial(x + 6, y, 15)
    for x in [0, 73, 203, 438, 669]:
        for q in range(x, x + 49, 15):
            rect(q, 83, 4, 22, ink)
            rect(q, 83, 1, 22, haze)
    for y in [81, 85, 93]:
        rect(0, y, 720, 3, ink)
        rect(0, y, 720, 1, plum)
    for x in range(1, 720, 12):
        rect(x, 79, 1, 18, ink)
        rect(x, 79, 1, 1, edge)
    for x in range(225, 408, 37):
        rect(x, 71, 36, 9, ink)
        rect(x + 1, 70, 34, 2, slate)
        rect(x + 1, 70, 34, 1, lilac)
        rect(x, 78, 35, 1, "#c73e86")
        for dx in range(3, 34, 5):
            lum(x + dx, 73, 3, 3, c(["#69d3ea", "#54a9e5", "#fedcaa", "#dda1fe"]))
    lum(409, 76, 2, 2, "#b4ffff")
    # power poles
    for x, y in [(59, 13), (163, 45), (466, 27), (600, 33), (693, 12)]:
        rect(x, y, 3, 104, ink)
        rect(x, y, 1, 103, haze)
        rect(x - 5, y + 5, 13, 2, ink)
        rect(x - 3, y + 1, 1, 4, slate)
        rect(x + 5, y + 1, 1, 4, slate)
        rect(x - 2, y + 13, 5, 7, night)
    for x, y, xx, yy in [
        (-26, 38, 59, 17),
        (59, 17, 163, 49),
        (163, 49, 245, 96),
        (396, 91, 466, 31),
        (466, 31, 600, 37),
        (600, 37, 693, 16),
        (693, 16, 750, 31),
    ]:
        cord(x, y, xx, yy, 12, slate)
        cord(x, y + 5, xx, yy + 4, 17, plum)
        cord(x, y + 9, xx, yy + 11, 16, ink)
    # the counter
    block(494, 55, 80, 40, amber)
    rect(489, 56, 89, 6, ink)
    rect(489, 55, 89, 2, haze)
    rect(490, 57, 87, 1, lilac)
    lum(492, 60, 83, 1, pink)
    rect(497, 63, 74, 28, ink)
    rect(499, 65, 68, 22, "#bb5973")
    rect(499, 69, 68, 15, "#ed9065")
    rect(500, 71, 66, 8, "#ffb875")
    for x in [502, 512, 522, 543, 552, 563]:
        rect(x, 65, 2, 21, plum)
        rect(x + 1, 65, 1, 16, red)
    rect(499, 80, 69, 3, plum)
    rect(499, 82, 69, 1, haze)
    rect(532, 64, 10, 26, night)
    rect(534, 66, 6, 18, slate)
    rect(534, 68, 6, 5, aqua)
    rect(535, 69, 4, 3, cyan)
    for x in (493, 574):
        rect(x, 62, 1, 5, ink)
        ellipse(x, 69, 3, 5, red)
        rect(x - 2, 66, 5, 6, "#ed5478")
        lum(x - 1, 66, 2, 5, "#ffb082")
        rect(x - 1, 75, 3, 1, plum)
    for x in (506, 516, 526, 547, 558, 568):
        rect(x, 84, 1, 6, ink)
        rect(x - 2, 84, 5, 2, red)
        rect(x - 2, 84, 5, 1, pink)
    rect(485, 90, 98, 6, night)
    rect(485, 90, 98, 1, haze)
    rect(505, 29, 25, 26, ink)
    rect(506, 30, 23, 23, haze)
    rect(507, 31, 21, 21, night)
    lum(508, 31, 19, 1, cyan)
    im.alpha_composite(Image.open(output / "jelly.png"), (510, 34))
    for x in (20, 95, 120, 128, 157, 483, 583, 589, 679, 706):
        rect(x, 87, 3, 6, ink)
        ellipse(x + 1, 86, 4, 6, plum)
        ellipse(x, 85, 3, 4, slate)
        ellipse(x, 83, 2, 2, haze)
    for x in range(720):
        h = r(2, 4) + int(6 + 3 * math.sin(x / 69))
        rect(x, 104 - h, 1, h, ink)
    rect(0, 97, 720, 7, ink)
    rect(0, 97, 720, 1, slate)
    for x in range(3, 720, 7):
        rect(x, 98, r(2, 5), 1, c([slate, night, plum]))
    im.alpha_composite(Image.open(output / "cat.png"), (452, 77))
    save("quay")

    random.seed(213)
    start(320, 156)
    # Elevated line at night
    for _ in range(330):
        rect(r(6, 313), r(4, 105), 1, 1, c([slate, plum, haze, edge]))
    for x, y in [(60, 47), (217, 39), (101, 21), (159, 51), (260, 12), (21, 19)]:
        star(x, y, c([aqua, lilac, pink]))
    ellipse(211, 25, 16, 16, "#b1acff")
    ellipse(212, 24, 15, 15, "#e0deff")
    ellipse(218, 22, 14, 14, "#282555")
    ellipse(217, 21, 14, 14, "#1d1b44")
    for x in range(-4, 320, 7):
        y = 102 - r(10, 36) - round(13 * math.cos(x / 27))
        w = r(7, 16)
        rect(x, y, w, 70, c([plum, slate, night]))
        rect(x, y, w, 1, haze)
        for i in range(x + 2, x + w, 3):
            for j in range(y + 2, 138, 4):
                if r(1, 4) == 1:
                    rect(i, j, 1, 2, c([haze, edge, "#f77aac", "#8a61b2"]))
    for x in (4, 26, 49, 89, 116, 137, 156, 182, 218, 251, 282, 308):
        w = r(16, 28)
        y = r(64, 94)
        block(x, y, w, 142 - y, c([pink, aqua, lilac, haze]))
        aerial(x + 6, y, r(6, 24))
    for x, y in [(70, 32), (238, 47), (279, 35)]:
        rect(x - 4, y, 12, 100, night)
        rect(x, y - 6, 5, 7, slate)
        aerial(x + 2, y, 18)
        rect(x - 4, y, 1, 63, edge)
        rect(x - 7, y + 16, 18, 70, night)
        for j in range(5, 61, 4):
            rect(x - 3, y + j, 10, 1, c([haze, aqua, pink, slate]))
            rect(x, y + j, 2, 1, night)
        lum(x + 5, y + 14, 1, 33, pink)
    for x in range(12, 320, 54):
        rect(x - 2, 107, 9, 38, ink)
        rect(x - 1, 107, 1, 37, haze)
        line([(x - 12, 106), (x, 119), (x + 14, 106)], ink, 4)
    for x in range(0, 320, 8):
        rect(x, 98, 1, 7, ink)
    rect(0, 98, 320, 1, plum)
    rect(0, 104, 320, 9, ink)
    rect(0, 104, 320, 1, lilac)
    rect(0, 106, 320, 1, haze)
    rect(0, 111, 320, 1, plum)
    for x in range(1, 320, 3):
        rect(x, 108, 2, 1, slate)
    for x in range(0, 320, 7):
        y = r(121, 144)
        rect(x, y, r(8, 24), 36, ink)
        rect(x, y, 7, 1, slate)
    for x, y in [(10, 29), (303, 27)]:
        rect(x, y, 3, 111, ink)
        rect(x, y, 1, 111, haze)
        rect(x - 5, y + 4, 13, 2, ink)
        rect(x - 3, y + 1, 1, 4, slate)
        rect(x + 5, y + 1, 1, 4, slate)
    cord(10, 35, 303, 33, 26, slate)
    cord(10, 36, 303, 35, 30, haze)
    for x in (10, 303):
        cord(x, 36, x + 12, 87, 9, plum)
    save("line")
    start(36, 24)
    rect(1, 4, 31, 16, ink)
    rect(0, 5, 31, 13, "#c63381")
    rect(1, 4, 30, 1, "#ffb5d3")
    rect(2, 6, 30, 7, plum)
    rect(2, 14, 30, 3, pink)
    rect(29, 8, 4, 10, pink)
    rect(31, 11, 3, 6, red)
    rect(27, 3, 3, 1, lilac)
    rect(4, 18, 24, 2, slate)
    for x in (4, 9, 14, 19, 24):
        rect(x, 7, 4, 5, cyan)
        rect(x, 7, 3, 3, foam)
    for x in (6, 25):
        ellipse(x, 21, 2, 2, ink)
        rect(x, 20, 1, 1, haze)
    lum(32, 13, 3, 2, cream)
    rect(6, 1, 9, 3, slate)
    rect(7, 1, 7, 1, lilac)
    save("shuttle")
