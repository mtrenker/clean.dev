"""The two work illustrations and Yamiat's floating inn share one seeded stream."""

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


def draw(output: Path):
    rng = random.Random(441)
    im = dr = light = li = None

    def start(w, h):
        nonlocal im, dr, light, li
        im = Image.new("RGBA", (w, h))
        light = im.copy()
        dr = ImageDraw.Draw(im)
        li = ImageDraw.Draw(light)

    def rect(x, y, r, b, c):
        dr.rectangle((x, y, r, b), c)

    def line(p, c, w=1):
        dr.line(p, c, width=w)

    def dot(x, y, c):
        dr.point((x, y), c)

    def poly(p, c):
        dr.polygon(p, c)

    def star(x, y, c):
        line((x - 2, y, x + 2, y), c)
        line((x, y - 3, x, y + 3), c)
        dot(x, y, "#ffffff")

    def save(n):
        out = Image.alpha_composite(light.filter(ImageFilter.GaussianBlur(6)), im)
        out = Image.alpha_composite(out, light.filter(ImageFilter.GaussianBlur(3)))
        out.save(output / f"{n}.png")

    ink = "#171532"
    violet = "#554492"
    purple = "#9383dd"
    rose = "#ff8da0"
    blue = "#77e8eb"
    cream = "#ffe09c"
    teal = "#3094ad"

    def tree(x, y, h, base, edge):
        rect(x - 1, y - h, x, y, base)
        for i in range(3, h - 2):
            w = int(i % 5 * 0.53 + i * 0.17)
            line((x - w, y - h + i, x + w, y - h + i), base)
            if i % 5 > 1:
                line((x - w, y - h + i, x - w + int(w * 0.6), y - h + i), edge)

    def house(x, y, w, h, top, facade, roof):
        rect(x - w, y - h, x + w, y, ink)
        rect(x - w + 1, y - h, x + w - 1, y - 1, facade)
        rect(x + w // 3, y - h, x + w - 1, y - 1, "#482956")
        for j in range(1, top + 1):
            a = int((w + 3) * j / top)
            yy = y - h - top + j
            line((x - a - 1, yy, x + a + 1, yy), ink)
            line((x - a, yy, x + a, yy), roof)
            line((x - a, yy, x - a + 2, yy), rose)
            if j % 3 == 0:
                line((x - a + 3, yy, x + a, yy), "#7a3d70")
        rect(x - w - 3, y - h, x + w + 3, y - h + 1, ink)
        for xx in range(x - w + 2, x + w - 2, 5):
            for yy in range(y - h + 4, y - 2, 7):
                rect(xx - 1, yy - 1, xx + 2, yy + 3, ink)
                rect(xx, yy, xx + 1, yy + 2, cream)
                li.rectangle((xx, yy, xx + 1, yy + 2), "#ff954dcc")

    start(230, 164)
    for _ in range(128):
        x = rng.randrange(6, 224)
        y = rng.randrange(1, 158)
        if rng.random() > 0.94:
            star(x, y, rng.choice([blue, cream, rose]))
        else:
            dot(x, y, rng.choice([purple, violet, teal]))
    # A cold moon over the distant hills
    dr.ellipse((119, 9, 180, 70), "#7972ce")
    dr.ellipse((122, 11, 177, 67), "#c4c6ff")
    dr.ellipse((125, 13, 174, 64), "#fff3c9")
    for y in [22, 31, 37, 44, 52]:
        x = rng.choice([114, 165])
        rect(x, y, x + rng.randrange(12, 28), y + 1, "#ceadf0")
    for x, y in [(25, 44), (178, 28), (91, 35), (57, 26)]:
        for i in range(4):
            a = rng.randrange(1, 11)
            rect(
                x + a,
                y - i,
                x + a + rng.randrange(7, 24),
                y - i,
                ["#53417c", "#9673bd", "#b59cde", "#efb4ce"][i],
            )
    for x, h, w in [(86, 54, 32), (118, 62, 43), (151, 40, 28), (64, 36, 26)]:
        poly([(x - w, 91), (x, 91 - h), (x + w, 91)], "#57489d")
        poly([(x - w, 91), (x, 91 - h), (x - 2, 91 - h // 2), (x + 6, 91)], "#8576ca")
        poly(
            [
                (x - w // 3, 91 - 2 * h // 3),
                (x, 91 - h),
                (x + w // 4, 91 - 3 * h // 4),
                (x + 1, 85 - 2 * h // 3),
                (x - 5, 91 - 2 * h // 3),
            ],
            "#d7d9ff",
        )
    for x in range(32, 197, 4):
        tree(x, 92, rng.randrange(16, 31), "#32316a", "#6251a0")
    for x in range(19, 209):
        f = math.sin((x - 19) / 190 * math.pi)
        bottom = round(
            96 + f * (31 + 9 * math.sin(x * 0.33) + 7 * math.sin(x * 0.11)) + rng.uniform(0, 4)
        )
        if x == 19 or x % 4 == 0:
            shade = rng.choice([ink, "#312858", "#42336f", "#2b2151"])
        line((x, 94, x, bottom), shade)
        line((x, 92, x, 96 + rng.randint(0, 4)), teal)
        line((x, 92, x, 94), "#70d6b3")
        if rng.random() < 0.23:
            line((x, 96, x, rng.randrange(98, 109)), "#2c6076")
    for x in [32, 41, 47, 56, 62, 68, 181, 187, 199, 206, 173, 165]:
        tree(x, 91, rng.randint(21, 46), ink, "#32849b")
    house(134, 91, 9, 38, 28, "#69508a", "#86497a")
    line((134, 25, 134, 13), cream)
    poly([(135, 13), (145, 14), (135, 18)], rose)
    house(81, 91, 10, 14, 13, "#935675", "#a14976")
    house(111, 91, 16, 24, 20, "#925a71", "#cd545d")
    house(120, 91, 7, 13, 9, "#a86673", "#bd5155")
    house(154, 91, 8, 13, 10, "#915472", "#bf5d6e")
    rect(107, 80, 113, 91, ink)
    rect(108, 81, 112, 91, cream)
    for x in range(87, 106):
        for y in range(93, 143 + int(math.sin(x) * 6)):
            rng.randrange(3)  # Preserve the original spacing of waterfall glints.
            if y < 126 or rng.random() > 0.2 + (y - 126) * 0.04:
                dot(
                    x,
                    y,
                    rng.choice([blue, "#b3fbfd", blue])
                    if x % 6 < 2
                    else rng.choice([teal, "#5395c7", "#698bd7"]),
                )
    for x in range(88, 105):
        line((x, 92, x, 93), "#cffdff")
    for x, y in [(80, 142), (119, 154), (64, 135), (158, 137), (59, 130), (189, 115)]:
        star(x, y, "#a5efff")
    for x in range(72, 134):
        if rng.random() < 0.46:
            dot(x, rng.randrange(141, 156), rng.choice([blue, teal]))
    save("island")
    # Two quiet chapter marks
    start(120, 80)
    for x, y in [(13, 28), (98, 8), (110, 50), (20, 61), (7, 49), (42, 11)]:
        star(x, y, purple)
    for x in range(17, 104, 4):
        n = rng.randint(3, 10)
        line((x, 65, x, 65 + n), violet)
    rect(17, 65, 103, 67, ink)
    rect(24, 22, 95, 64, ink)
    rect(26, 24, 93, 63, "#795390")
    for x in [29, 51, 70]:
        rect(x, 33, x + 17, 62, ink)
        rect(x + 2, 35, x + 15, 59, "#ef8d76")
        rect(x + 2, 36, x + 15, 43, cream)
        rect(x + 2, 53, x + 15, 60, "#a04a71")
        rect(x + 8, 35, x + 9, 60, ink)
        li.rectangle((x, 36, x + 14, 58), "#ff98493b")
    rect(21, 19, 98, 24, ink)
    rect(23, 20, 96, 21, purple)
    for i in range(12):
        x = 24 + i * 6
        c = [rose, "#b73c6e"][i % 2]
        rect(x, 24, x + 5, 29, c)
        rect(x + 1, 30, x + 4, 31, c)
        line((x, 24, x + 5, 24), cream)
    rect(50, 8, 69, 21, ink)
    rect(51, 9, 68, 19, violet)
    star(60, 14, cream)
    for x in [18, 100]:
        tree(x, 60, 17, "#203052", teal)
        rect(x - 4, 60, x + 4, 61, rose)
        rect(x - 3, 62, x + 3, 64, violet)
    line((16, 65, 104, 65), purple)
    save("shop")
    start(120, 80)
    for x, y in [(13, 35), (91, 11), (109, 36), (94, 66), (32, 64), (30, 14)]:
        star(x, y, purple)
    rect(25, 20, 86, 59, ink)
    rect(27, 22, 84, 57, violet)
    rect(30, 25, 81, 54, "#2f2557")
    rect(41, 13, 96, 51, ink)
    rect(43, 15, 94, 49, "#bfbcef")
    rect(45, 17, 92, 42, "#5d62ac")
    dr.ellipse((75, 20, 85, 30), cream)
    poly([(45, 41), (62, 22), (78, 41)], "#31668a")
    poly([(45, 41), (62, 22), (59, 38)], blue)
    poly([(60, 41), (81, 28), (92, 38), (92, 42)], teal)
    rect(45, 45, 77, 46, violet)
    rect(83, 45, 91, 46, "#c64f83")
    for i in range(16):
        line((33 - i, 63 - i, 55 - i, 41 - i), ink, 2)
    for i in range(10):
        line((31 - i, 59 - i, 55 - i, 35 - i), ["#b44372", rose, cream][i // 4], 2)
    poly([(22, 51), (31, 60), (19, 63)], cream)
    line((26, 47, 35, 56), ink, 2)
    save("editor")
