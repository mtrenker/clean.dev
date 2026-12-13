"""Offline light painting shared by the static skies and WebGL textures."""

import json
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageFilter

W, H = 2400, 1500
Y, X = np.ogrid[0:H, 0:W]
BLOOM = ((1.3, 0.51), (4.5, 0.57), (14, 0.64), (55, 0.97), (103, 0.76))


class Sky:
    def __init__(self, output: Path, name: str):
        self.output = output
        self.name = name
        self.layers = []
        random = self.random = Random(43)
        rng = self.rng = np.random.default_rng(42)
        bg = self.background = np.empty((H, W, 3), dtype="float32")
        bg[:] = [7, 4, 36]
        self.aura(1840, 600, 940, 1020, [2, 23, 80])
        self.aura(2030, 500, 680, 550, [0, 43, 60])
        self.aura(1460, 1190, 810, 680, [46, 12, 92])
        self.aura(0, 0, 1240, 880, [45, 12, 80])
        self.aura(30, 1360, 840, 650, [6, 13, 68])
        self.aura(1500, 500, 380, 360, [31, 0, 69])
        self.aura(2450, 1490, 450, 970, [19, 3, 68])
        for i in range(6):
            a = Image.fromarray(np.uint8(rng.random((8 * 2**i, 13 * 2**i)) * 255)).resize(
                (W, H), Image.Resampling.BICUBIC
            )
            noise = np.array(a) / 255 - 0.5
            bg[:] += noise[..., None] * np.array([6, 8, 19]) / (1 + i * 0.36)
        self.layer = np.zeros_like(bg)
        self.total = np.zeros_like(bg)
        for i in range(4400):
            x = random.uniform(0, W)
            y = random.uniform(0, H)
            a = random.random() ** 8
            r = random.random() ** 14 * 2 + 0.4
            cl = np.array(random.choice([[0.2, 0.7, 1], [0.48, 0.5, 1], [1, 0.44, 0.98]])) * (
                20 + 225 * a
            )
            grid = np.arange(-int(r * 2), int(r * 2) + 1)
            xf, yf = np.meshgrid(grid, grid)
            self.draw(x + xf, y + yf, cl * np.exp(-(xf**2 + yf**2) / r**2)[..., None])
            if r > 2.1 and a > 0.56:
                g = np.linspace(-12, 12, 74)
                self.draw(x + g, y + 0 * g, cl * np.exp(-abs(g) / 4)[:, None])
                self.draw(x + 0 * g, y + g * 1.65, cl * np.exp(-abs(g) / 4)[:, None])

    def aura(self, x, y, w, h, color):
        g = np.exp(-(((X - x) / w) ** 2 + ((Y - y) / h) ** 2))
        self.background += g[..., None] * color

    def draw(self, x, y, C):
        """Distribute light to adjacent pixels without rounding the stroke path."""
        x = np.ravel(x)
        y = np.ravel(y)
        sel = (x >= 0) & (y >= 0) & (x < W - 1) & (y < H - 1)
        x = x[sel]
        y = y[sel]
        xi = x.astype(int)
        yi = y.astype(int)
        xf = x - xi
        yf = y - yi
        c = np.asarray(C, dtype="float32")
        if c.ndim != 1:
            c = c.reshape(-1, 3)[sel]
        for u, v, weight in [
            (0, 0, (1 - xf) * (1 - yf)),
            (0, 1, (1 - xf) * yf),
            (1, 0, xf * (1 - yf)),
            (1, 1, xf * yf),
        ]:
            sample = c * weight[:, None]
            # Keep the original accumulation order for the static sky, even across cuts.
            np.add.at(self.layer, (yi + v, xi + u), sample)
            np.add.at(self.total, (yi + v, xi + u), sample)

    def cut(self, name):
        """Store just the lit rectangle, plus a small border for texture filtering."""
        a = Image.fromarray(np.uint8(np.clip(self.layer, 0, 255)))
        c = self.layer * 1.17
        for radius, power in BLOOM:
            c += np.array(a.filter(ImageFilter.GaussianBlur(radius))) * power
        if name == "sky":
            c += self.background * 0.79
        q = 255 * (1 - np.exp(-c / 255))
        if name == "sky":
            q += np.random.default_rng(7).normal(0, 1.5, (H, W, 1))
        pic = Image.fromarray(np.uint8(np.clip(q, 0, 255)))
        x, y, r, b = pic.getbbox()
        x = max(0, x - 3)
        y = max(0, y - 3)
        r = min(W, r + 3)
        b = min(H, b + 3)
        file = f"{self.name}-{name}.webp"
        pic.crop((x, y, r, b)).save(self.output / file, quality=95, method=4)
        self.layers.append({"file": file, "rect": [x, y, r - x, b - y], "name": name})
        self.layer.fill(0)

    def finish(self):
        """Bloom once across the full illustration for the non-WebGL version."""
        halo = np.zeros_like(self.background)
        li = Image.fromarray(np.uint8(np.clip(self.total, 0, 255)))
        for radius, power in BLOOM:
            halo += np.asarray(li.filter(ImageFilter.GaussianBlur(radius))) * power
        c = 255 * (
            1 - np.exp(-(self.background * 0.79 + self.total * 1.17 + halo) / 255)
        ) + self.rng.normal(0, 1.5, (H, W, 1))
        image = Image.fromarray(np.uint8(np.clip(c, 0, 255)))
        image.save(self.output / f"{self.name}.webp", quality=95 if self.name == "medusa" else 92)
        (self.output / f"{self.name}.json").write_text(
            json.dumps(self.layers) + "\n", encoding="utf-8"
        )
