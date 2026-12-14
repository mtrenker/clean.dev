"""The layer names match the deformations in the motion reference."""

import numpy as np
from numpy import cos, pi, sin
from sky import Sky


def medusa(sky: Sky):
    draw, cut = sky.draw, sky.cut
    random, rng, ran = sky.random, sky.rng, sky.random.uniform
    cut("sky")

    def jelly(x0, y0, r, angle, light=1):
        def stroke(x, y, c):
            draw(
                x0 + r * (x * cos(angle) - y * sin(angle)),
                y0 + r * (x * sin(angle) + y * cos(angle)),
                np.array(c) * light,
            )

        def bell(u, f):
            a = u * pi / 2
            rw = (
                sin(a)
                * (
                    0.99
                    + 0.018 * sin(7 * f + 2 * u)
                    + 0.014 * cos(21 * f)
                    + 0.008 * sin(41 * f * u)
                )
                * (1 - 0.09 * u**9)
            )
            x = rw * cos(f)
            y = (
                -0.91 * cos(a)
                + 0.21 * rw * sin(f)
                + u**4
                * (0.058 * sin(10 * f + 1.4) + 0.018 * cos(38 * f + u * 5) + 0.011 * sin(88 * f))
            )
            return x, y

        cyan = np.array([0.055, 0.94, 1.3])
        blue = np.array([0.13, 0.3, 1])
        pink = np.array([1.2, 0.045, 0.58])
        lilac = np.array([0.54, 0.14, 1])
        white = np.array([0.60, 1, 1.3])
        # drifting silky tentacles
        for n in range(115 if r > 240 else 50):
            start = ran(-0.83, 0.83)
            d = ran(1.05, 3.8)
            phase = ran(0, pi * 2)
            wave = ran(1, 5)
            width = ran(0.005, 0.055)
            k = ran(-0.4, 0.4)
            color = random.choice([cyan, blue, blue, pink, lilac, pink])
            power = ran(0.75, 16) ** 1.11
            for num in range(random.randint(1, 4)):
                t = np.linspace(0, 1, int(d * r * 1.5))
                y = t * d + 0.11 * sin(t * 4 + phase) * t
                x = (
                    start * (1 - 0.43 * sin(t * pi / 1.26))
                    + 0.13 * sin(y * wave + phase) * t
                    + 0.24 * (cos(y * 3.1) - 1) * t
                    + k * t * t
                    + num * width * cos(y * 6 + phase) * 0.34
                )
                stroke(
                    x,
                    y,
                    color * power * ((1 - t) ** 0.7 * (1 + 0.35 * sin(y * 13 + phase)))[:, None],
                )
        if r > 240:
            cut("threads")
        # frilled oral arms
        for n in range(6):
            d = ran(1.4, 2.7)
            phase = ran(0, pi * 2)
            start = (n - 2.5) * 0.177
            co = [pink, cyan, lilac, pink, blue, cyan][n]
            t = np.linspace(0, 1, int(r * 3.45))
            y = t * d - 0.045
            for j in range(55):
                v = j / 54
                w = (0.056 + 0.052 * sin(7 * y + phase)) * (1 - 0.77 * t)
                a = phase + 23 * y + 3.1 * sin(6 * y + phase) + 0.83 * cos(y * 13 + phase)
                width = w * (1 + sin(y * 64 + v * 3 + phase) * 0.24)
                x = (
                    start
                    + 0.12 * sin(4 * y + phase) * sin(t * pi)
                    + 0.34 * t * t * cos(phase)
                    + width * cos(a + v * 3.2)
                )
                yy = y + w * sin(a + v * 4.15) + 0.023 * sin(y * 52 + v * 4 + phase) * (1 - t)
                stroke(
                    x, yy, co * ((1 - t) ** 0.83 * (0.52 + 9 * (v**20 + (1 - v) ** 25)))[:, None]
                )
        if r > 240:
            cut("ribbons")
        # internal petals
        for j in range(8):
            f = j * pi / 4
            u = np.linspace(0, 1, int(r * 2))
            for v in np.linspace(0.62, 1, 27):
                h = f + 0.36 * sin(u * 2 * pi) * v + 0.35 * u
                R = 0.61 * sin(pi * u) * v
                stroke(
                    R * cos(h),
                    R * 0.23 * sin(h) - 0.045 - 0.3 * sin(pi * u),
                    random.choice([pink, lilac]) * (0.9 + 7 * v**30),
                )
        # thousands of suspended points
        x = rng.normal(0, 0.63, 12000)
        y = rng.normal(0.22, 0.77, 12000)
        a = rng.random(x.size)
        stroke(x, y, cyan * (a**8 * 280)[:, None])
        if r > 240:
            cut("seeds")
        # transparent umbrella and ridge lines
        for j in range(740):
            u = ran(0.001, 1)
            a = np.linspace(0, 2 * pi, int(5 * r * max(0.15, u)))
            x, y = bell(u, a)
            stroke(
                x,
                y,
                ((blue * (1 - u) + cyan * u) * (0.32 + u**4)) * (1 + sin(a + 0.3) * 0.65)[:, None],
            )
        for j in range(420):
            f = ran(0, pi * 2)
            u = np.linspace(0.012, 1, int(1.7 * r))
            x, y = bell(u, f + 0.092 * sin(4 * u + f * 2))
            stroke(x, y, random.choice([blue, cyan, lilac]) * ran(0.6, 8) * (u**0.77)[:, None])
        for j in range(28):
            f = j * pi / 14
            u = np.linspace(0.035, 0.998, int(r * 2))
            for l in range(6):
                x, y = bell(u, f + 0.11 * sin(4 * u + f * 2) + l * 0.006)
                stroke(x, y, (cyan if j % 4 else pink) * (20 / (l + 1)) * (0.15 + u**0.7)[:, None])
        a = np.linspace(0, 2 * pi, int(10 * r))
        for u in np.linspace(0.925, 1, 42):
            x, y = bell(u, a)
            stroke(
                x,
                y,
                (cyan if u < 0.961 else pink)
                * ((0.58 + 12 * (abs(u - 0.965) * 25) ** 5) * (1 + 0.37 * sin(27 * a)))[:, None],
            )
        for j in range(13):
            u = ran(0.25, 1)
            f = ran(0, pi * 2)
            tu = np.linspace(u * 0.61, u, int(r * 0.9))
            x, y = bell(tu, f + 0.08 * sin(4 * tu))
            stroke(x, y, white * 65)
        u = rng.random(20000) ** 0.69
        f = rng.random(len(u)) * 2 * pi
        x, y = bell(u, f)
        stroke(x, y, white * (rng.random(len(x)) ** 6 * 390)[:, None])

    jelly(1890, 525, 451, 0.41, 3.55)
    cut("bell")
    jelly(1160, 1030, 109, -0.34, 0.66)
    cut("baby")
    jelly(2280, 1004, 76, 0.47, 0.65)
    cut("far")
    jelly(230, 1100, 230, -0.43, 0.5)

    cut("left")


def mono(sky: Sky):
    draw, cut = sky.draw, sky.cut
    random, rng, ran = sky.random, sky.rng, sky.random.uniform
    cyan = np.array([0.15, 0.84, 1.3])
    blue = np.array([0.27, 0.35, 1])
    pink = np.array([1.3, 0.14, 0.56])
    lilac = np.array([0.64, 0.25, 1])
    gold = np.array([1.5, 0.7, 0.35])
    white = np.array([1, 1, 1])
    magenta = np.array([1, 0.08, 0.91])
    sky.aura(1800, 410, 590, 477, [35, -17, -10])
    sky.aura(1800, 580, 420, 460, [29, 0, 9])
    sky.aura(1900, 900, 570, 450, [-12, 14, 39])
    sky.aura(460, 700, 780, 700, [12, 0, 5])
    cut("sky")
    # contiguous strands that diverge along a common trunk
    X0 = 1845
    leaves = []

    def tree(x, y, a, l, thick, depth, col):
        a1 = a + ran(-0.35, 0.35)
        steps = max(9, int(l * 1.35))
        t = np.linspace(0, 1, steps)
        bend = ran(-0.7, 0.7)
        f = ran(0, 6)
        b = a + (a1 - a) * t + bend * sin(t * 4.6) + 0.13 * sin(t * 13 + f)
        xx = x + np.cumsum(sin(b)) * l / steps
        yy = y - np.cumsum(cos(b)) * l / steps
        w = thick * (1 - 0.38 * t)
        for i in range(max(1, round(thick * 1.23))):
            off = ran(-1, 1)
            u = w * (off + 0.14 * sin(t * 7 + ran(0, 6)) + 0.052 * sin(t * 21 + ran(0, 6)))
            color = random.choice([cyan, blue, lilac, col, col, white])
            power = ran(0.8, 11) ** 1.37 * 3.1
            draw(
                xx + u * cos(b),
                yy + u * sin(b),
                color * power * (1 + 0.5 * sin(t * 7 + ran(0, 6)))[:, None],
            )
        if depth > 0:
            for i, s in enumerate([-1, 1]):
                angle = (a1 * 0.94 + s * ran(0.29, 0.76)) * 0.94
                k = -1 if i else -random.randint(1, max(2, int(steps * 0.17)))
                tree(
                    xx[k],
                    yy[k],
                    angle,
                    l * ran(0.59, 0.83),
                    thick * 0.66,
                    depth - 1,
                    random.choice([col, pink, magenta]) if depth < 4 else col,
                )
        else:
            leaves.append((xx[-1], yy[-1], col))

    for a, x, y, l, w, d in [
        (-1.26, 1846, 675, 160, 14, 6),
        (-0.98, 1837, 601, 145, 13, 6),
        (-0.52, 1845, 612, 142, 12, 6),
        (-0.26, 1849, 588, 173, 15, 6),
        (0.27, 1851, 545, 135, 12, 6),
        (0.67, 1850, 630, 166, 15, 6),
        (1.2, 1860, 667, 130, 13, 6),
    ]:
        tree(x, y, a, l, w, d, lilac)
    cut("boughs")
    # twisting root fibres
    for i in range(310):
        t = np.linspace(0, 1, 800)
        u = ran(0, 6.28)
        g = ran(-1, 1)
        x = (
            X0
            + 20 * sin(t * 10)
            + cos(t * 6 + u) * (19 + 31 * sin(4 * t) ** 4)
            + g * (34 + 770 * t**3)
        )
        y = 550 + 645 * t + 20 * sin(t * 10 + u) + t**3 * ran(-180, 110)
        co = random.choice([pink, cyan, blue, cyan, lilac])
        draw(x, y, co * ran(2, 56) * ((1 - t) ** 0.65 * (1 + sin(t * 12 + u) * 0.67))[:, None])
    cut("roots")
    # blossom sprays and drifting sparks
    for x, y, c in leaves:
        co = random.choice([pink, pink, gold, magenta, pink, lilac, white])
        sz = ran(5, 26)
        n = int(sz * 7)
        ox, oy = rng.normal(0, 1, (2, n)) * sz
        xx = x + ox
        yy = y + oy * 0.76
        power = rng.random(n) ** 5 * 605 + 11
        draw(xx, yy, co * power[:, None])
        draw(xx + 1, yy + 1, co * power[:, None] * 0.32)
        if ran(0, 1) > 0.72:
            k = ran(1, 3)
            v = np.linspace(0, 1, 60)
            draw(x + k * 7 * v, y - k * 6 * v, co * 80 * sin(pi * v)[:, None])
            draw(x + k * 7 * v, y - k * 6 * v - 1, co * 35 * sin(pi * v)[:, None])
    cut("flowers")
    for i in range(520):
        t = ran(0, 1)
        x = ran(1380, 2140) - t**2 * 1020
        y = ran(220, 670) + t * ran(200, 640)
        u = np.linspace(0, 1, 20)
        size = ran(1, 10)
        g = ran(0.4, 2)
        draw(
            x - size * u,
            y + size * (sin(u * g) * 0.6 - u**2),
            random.choice([pink, magenta, gold, cyan]) * ran(4, 100) * sin(u * pi)[:, None],
        )
    cut("wind")


def twins(sky: Sky):
    draw, cut = sky.draw, sky.cut
    random, rng, ran = sky.random, sky.rng, sky.random.uniform
    cyan = np.array([0.07, 1.1, 1.3])
    blue = np.array([0.14, 0.42, 1.45])
    lilac = np.array([0.64, 0.25, 1])
    gold = np.array([1.42, 0.51, 0.09])
    white = np.array([1, 1, 1])
    orange = np.array([1.3, 0.11, 0.015])
    sky.aura(1680, 570, 540, 540, [0, 20, 0])
    sky.aura(2100, 380, 360, 360, [59, -20, -33])
    sky.aura(1950, 900, 520, 450, [4, 5, -11])
    cut("sky")
    # two point field processors, connected by bands of light
    suns = [(1650, 651, 253, cyan, blue), (2085, 362, 182, gold, orange)]
    for cx, cy, r, col, shade in suns:

        def paint(x, y, c, cx=cx, cy=cy, r=r):
            draw(cx + x * r, cy + y * r, c)

        for i in range(500):
            th = ran(0, 6.28)
            al = ran(0, 6.28)
            v = ran(0, 6.28)
            a = np.linspace(v, v + ran(0.25, 5.3), 920)
            k = ran(0.83, 1)
            rad = k + 0.02 * sin(a * 8 + al) + 0.018 * sin(a * 6 + v)
            x = cos(a) * rad
            y = sin(a) * cos(th) * rad
            paint(
                x * cos(al) + y * sin(al),
                y * cos(al) - x * sin(al),
                random.choice([col, shade, shade, white])
                * ran(0.7, 12)
                * (0.1 + sin(a * 3 + al) ** 4)[:, None],
            )
        # transversely tilted latitude rings
        for i in range(25):
            b = -1.52 + i * 0.124
            a = np.linspace(0, pi * 2, 2100)
            x = cos(b) * cos(a)
            y = sin(b) * 0.95 + 0.31 * cos(b) * sin(a)
            paint(x * cos(0.42) + y * sin(0.42), y * cos(0.42) - x * sin(0.42), col * ran(4, 26))
        # irregular network and its flares
        n = 520
        a = rng.uniform(0, 2 * pi, n)
        h = rng.uniform(-1, 1, n)
        rw = np.sqrt(1 - h * h)
        X = cos(a) * rw
        Y = sin(a) * rw
        for i, (x, y) in enumerate(zip(X, Y)):
            ds = (X - x) ** 2 + (Y - y) ** 2 + (h - h[i]) ** 2
            for j in np.argsort(ds)[1:4]:
                t = np.linspace(0, 1, 128)
                paint(x * (1 - t) + X[j] * t, y * (1 - t) + Y[j] * t, col * ran(1, 9))
            if random.random() > 0.8:
                t = np.linspace(-0.04, 0.04, 90)
                paint(x + t, y + t * 0, col * 190 * np.exp(-abs(t * 97))[:, None])
                paint(x + t * 0, y + t, col * 173 * np.exp(-abs(t * 120))[:, None])
        n = 77000
        a = rng.uniform(0, 2 * pi, n)
        h = rng.uniform(-1, 1, n)
        rw = np.sqrt(1 - h * h) * rng.normal(1.015, 0.034, n)
        paint(cos(a) * rw, sin(a) * rw, col * (rng.random(n) ** 8 * 400)[:, None])
        for i in range(75):
            a = np.linspace(0, pi * 2, 2900)
            k = 1.003 + ran(-0.015, 0.015)
            paint(k * cos(a), k * sin(a), col * ran(0.4, 4))
        cut("blue" if r > 200 else "red")
        for i in range(80):
            a = np.linspace(0, pi * 2, 2000)
            k = ran(1.28, 1.96)
            x = k * cos(a)
            y = k * sin(a) * ran(0.14, 0.22)
            b = ran(-0.04, 0.04) + 0.33
            co = random.choice([shade, col, col, col, white])
            paint(
                x * cos(b) + y * sin(b),
                y * cos(b) - x * sin(b),
                co * ran(1, 16) * np.where(sin(a) > 0.0, 1, 0.05)[:, None],
            )
        cut("ice" if r > 200 else "fire")
    for i in range(360):
        t = np.linspace(0, 1, 1550)
        a = t * 2 * pi
        v = ran(0, 2 * pi)
        k = ran(245, 334)
        b = 0.54
        u = k * sin(a) * 1.66
        y = k * sin(a * 2 + v * 0.035) * 0.95
        co = cyan * (1 - sin(a)[:, None]) * 0.5 + gold * (1 + sin(a)[:, None]) * 0.5
        draw(
            1867 + u * cos(b) + y * sin(b),
            510 + y * cos(b) - u * sin(b),
            co * ran(0.07, 3.8) * (0.1 + cos(a * 3 + v) ** 4)[:, None],
        )
    for i in range(108):
        t = np.linspace(0, 1, 2600)
        x = ran(300, 1060) + t * (ran(1550, 1800) - 870)
        y = ran(920, 1250) - t**1.5 * ran(110, 430) + cos(t * 6 + ran(0, 6)) * (1 - t) * 90
        draw(x, y, random.choice([blue, cyan, lilac]) * ran(1, 8) * sin(t * pi)[:, None] ** 3)
    cut("bridge")
