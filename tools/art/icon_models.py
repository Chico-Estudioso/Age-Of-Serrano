"""Iconos de los botones y de los datos del panel: órdenes, tecnologías, habilidades, edades…

Cada uno es una función que dibuja con piezas de poco fondo en un plano de -1 a 1 (x a la derecha,
y hacia arriba, z hacia quien mira). make_icons.py lo pone de cara a la cámara, algo ladeado para
que se vea el canto, y lo renderiza con la misma luz, paleta y contorno que los sprites.
"""

import math

from models import material, poly, srgb
from mathutils import Vector

INK, IRON, GREY, STEEL, SILVER, WHITE = "#2e3442", "#4a5162", "#737a8c", "#a3a9b8", "#d5d9e0", "#f4f1e8"
DARK, BROWN, WOOD, TAN, SAND, SKIN = "#3b2416", "#5c3a22", "#8a5a35", "#b07d4a", "#d4a86a", "#f0c8a0"
PINE, GREEN, LEAF, LIME = "#2f5a2e", "#4a7f3a", "#6fae4f", "#a5d16e"
NAVY, BLUE, SKY, ICE = "#1a2a4a", "#2c4f7c", "#4a7fb5", "#8cc0e8"
WINE, RED, CORAL = "#5a1a1e", "#9b2c2c", "#d0503a"
BRONZE, GOLD, YELLOW, PURPLE = "#8a6a1e", "#c9a032", "#f0d870", "#5e4a6e"
METALS = {"bronce": (TAN, WOOD), "plata": (SILVER, STEEL), "oro": (YELLOW, GOLD)}


class Kit:
    """Las piezas con las que se dibujan los iconos."""

    def __init__(self, root):
        self.root = root
        self.count = 0
        self.mats = {}

    def _mat(self, color):
        if color not in self.mats:
            self.mats[color] = material(f"icono_{color[1:]}", srgb(color))
        return self.mats[color]

    def _name(self):
        self.count += 1
        return f"pieza_{self.count}"

    def plate(self, points, color, z=0.0, depth=0.16):
        """Un polígono (en cualquier sentido) con fondo."""
        n = len(points)
        verts = [(x, y, z + depth / 2) for x, y in points] + [(x, y, z - depth / 2) for x, y in points]
        faces = [list(range(n)), list(range(n, 2 * n))[::-1]]
        faces += [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
        return poly(self._name(), verts, faces, self._mat(color), self.root)

    def bar(self, a, b, width, color, z=0.0, depth=0.16, end=None):
        """Una barra de `a` a `b`; `end`, el ancho en la punta si no es el mismo."""
        a, b = Vector(a), Vector(b)
        side = (b - a).normalized().orthogonal() / 2
        end = width if end is None else end
        points = [a + side * width, b + side * end, b - side * end, a - side * width]
        if end == 0:
            points = [points[0], b, points[3]]
        return self.plate([tuple(p) for p in points], color, z, depth)

    def disc(self, center, radius, color, z=0.0, depth=0.16, height=None, segments=20, start=0.0, end=360.0):
        """Un disco u óvalo, o un sector de él."""
        height = radius if height is None else height
        whole = end - start >= 360
        steps = segments if whole else segments + 1
        points = [
            (
                center[0] + radius * math.cos(math.radians(start + (end - start) * k / segments)),
                center[1] + height * math.sin(math.radians(start + (end - start) * k / segments)),
            )
            for k in range(steps)
        ]
        return self.plate(points, color, z, depth)

    def arc(self, center, radius, width, color, start, end, z=0.0, depth=0.16, segments=12, height=None):
        """Un trozo de aro."""
        height = radius if height is None else height
        outer, inner = [], []
        for k in range(segments + 1):
            a = math.radians(start + (end - start) * k / segments)
            c, s = math.cos(a), math.sin(a)
            outer.append((center[0] + (radius + width / 2) * c, center[1] + (height + width / 2) * s))
            inner.append((center[0] + (radius - width / 2) * c, center[1] + (height - width / 2) * s))
        for k in range(segments):
            self.plate([outer[k], outer[k + 1], inner[k + 1], inner[k]], color, z, depth)

    def star(self, center, radius, color, z=0.0, points=5, inner=0.45, turn=90.0, depth=0.16):
        out = []
        for k in range(points * 2):
            r = radius if k % 2 == 0 else radius * inner
            a = math.radians(turn + 180 * k / points)
            out.append((center[0] + r * math.cos(a), center[1] + r * math.sin(a)))
        return self.plate(out, color, z, depth)

    def dome(self, center, radius, color, z=0.0, height=None, rise=0.6, rings=4, segments=14):
        """Media bola que sale hacia quien mira: da volumen."""
        height = radius if height is None else height
        verts, faces = [], []
        for i in range(rings):
            a = math.pi / 2 * i / rings
            for k in range(segments):
                b = 2 * math.pi * k / segments
                verts.append(
                    (
                        center[0] + radius * math.cos(a) * math.cos(b),
                        center[1] + height * math.cos(a) * math.sin(b),
                        z + radius * rise * math.sin(a),
                    )
                )
        top = len(verts)
        verts.append((center[0], center[1], z + radius * rise))
        for i in range(rings - 1):
            for k in range(segments):
                n = (k + 1) % segments
                faces.append([i * segments + k, i * segments + n, (i + 1) * segments + n, (i + 1) * segments + k])
        base = (rings - 1) * segments
        faces += [[base + k, base + (k + 1) % segments, top] for k in range(segments)]
        return poly(self._name(), verts, faces, self._mat(color), self.root)


# --- Motivos que se repiten -----------------------------------------------------------------


def sword(k, a, b, blade=SILVER, edge=STEEL, hilt=GOLD, z=0.0, width=0.24):
    """Espada con el puño en `a` y la punta en `b`."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    side = d.orthogonal()
    length = (b - a).length
    guard = a + d * length * 0.28
    neck = a + d * length * 0.86
    k.plate([tuple(guard + side * width / 2), tuple(neck + side * width / 2), tuple(b), tuple(guard)], blade, z)
    k.plate([tuple(guard), tuple(b), tuple(neck - side * width / 2), tuple(guard - side * width / 2)], edge, z)
    k.bar(tuple(a), tuple(guard), 0.15, BROWN, z)
    k.bar(tuple(guard + side * width * 1.25), tuple(guard - side * width * 1.25), 0.15, hilt, z + 0.05, 0.22)
    k.disc(tuple(a), 0.11, hilt, z + 0.03, 0.2, segments=8)


def arrow(k, a, b, head=STEEL, shaft=TAN, feather=WHITE, z=0.0, size=0.3):
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    side = d.orthogonal()
    k.bar(tuple(a), tuple(b - d * size * 0.7), 0.1, shaft, z)
    k.plate([tuple(b), tuple(b - d * size + side * size * 0.45), tuple(b - d * size - side * size * 0.45)], head, z + 0.02, 0.2)
    for s in (1, -1):
        k.plate(
            [tuple(a), tuple(a + d * 0.3), tuple(a + d * 0.2 + side * 0.17 * s), tuple(a - d * 0.12 + side * 0.17 * s)],
            feather, z + 0.01,
        )


def shield(k, center=(0.0, 0.0), size=1.0, face=SKY, dark=BLUE, rim=GOLD, z=0.0):
    def shape(s):
        half = [(0.0, 0.85), (0.35, 0.78), (0.68, 0.72), (0.68, 0.05), (0.5, -0.4), (0.0, -0.85)]
        points = half + [(-x, y) for x, y in half[-2:0:-1]]
        return [(center[0] + x * s, center[1] + y * s) for x, y in points]

    k.plate(shape(size), rim, z)
    inner = shape(size * 0.8)
    k.plate(inner[:6], face, z + 0.06, 0.2)
    k.plate([inner[0], *inner[5:]], dark, z + 0.06, 0.2)


def heart(k, center=(0.0, 0.0), size=1.0, color=CORAL, dark=RED, z=0.0):
    cx, cy = center
    for side in (1, -1):
        points = [(0.0, 0.45)]
        points += [
            (0.4 + 0.42 * math.cos(math.radians(a)), 0.38 + 0.4 * math.sin(math.radians(a)))
            for a in range(165, -31, -28)
        ]
        points.append((0.0, -0.8))
        k.plate([(cx + side * x * size, cy + y * size) for x, y in points], dark if side > 0 else color, z)
    k.disc((cx - 0.42 * size, cy + 0.45 * size), 0.13 * size, WHITE, z + 0.05, 0.18, segments=8)


def flame(k, center=(0.0, 0.0), size=1.0, z=0.0):
    cx, cy = center
    outer = [(-0.5, -0.6), (-0.6, -0.1), (-0.32, 0.3), (-0.3, 0.05), (0.02, 0.9), (0.2, 0.3), (0.4, 0.45), (0.58, -0.1),
             (0.45, -0.6), (0.0, -0.75)]
    k.plate([(cx + x * size, cy + y * size) for x, y in outer], CORAL, z)
    k.plate([(cx + x * size * 0.62, cy - 0.2 * size + y * size * 0.62) for x, y in outer], GOLD, z + 0.05, 0.18)
    k.plate([(cx + x * size * 0.32, cy - 0.34 * size + y * size * 0.32) for x, y in outer], YELLOW, z + 0.1, 0.18)


def hammer(k, a, b, head=GREY, dark=IRON, wood=WOOD, z=0.0, size=0.36):
    """Martillo con el mango de `a` a `b` y la cabeza en `b`."""
    a, b = Vector(a), Vector(b)
    side = (b - a).normalized().orthogonal()
    k.bar(tuple(a), tuple(b), 0.15, wood, z)
    k.bar(tuple(b + side * size * 1.15), tuple(b - side * size * 1.15), size, head, z + 0.05, 0.36)
    k.bar(tuple(b + side * size * 1.15), tuple(b + side * size * 0.75), size * 1.12, dark, z + 0.06, 0.38)


def helmet(k, center=(0.0, 0.0), size=1.0, metal=STEEL, dark=GREY, crest=CORAL, z=0.0):
    cx, cy = center

    def at(points):
        return [(cx + x * size, cy + y * size) for x, y in points]

    k.arc((cx, cy + 0.1 * size), 0.72 * size, 0.24 * size, crest, 20, 160, z - 0.05)
    k.plate(at([(-0.6, -0.7), (-0.62, 0.1), (-0.42, 0.5), (0.0, 0.66), (0.0, -0.7)]), metal, z)
    k.plate(at([(0.6, -0.7), (0.62, 0.1), (0.42, 0.5), (0.0, 0.66), (0.0, -0.7)]), dark, z)
    k.plate(at([(-0.42, 0.0), (0.42, 0.0), (0.42, -0.18), (0.11, -0.22), (0.11, -0.72), (-0.11, -0.72), (-0.11, -0.22),
                (-0.42, -0.18)]), INK, z + 0.04, 0.18)


def bricks(k, rows, top, bottom, width=1.7, light=STEEL, dark=GREY, z=0.0):
    """Un muro de sillares."""
    h = (top - bottom) / rows
    for r in range(rows):
        y = bottom + r * h
        cuts = [-0.5, -0.02, 0.5] if r % 2 == 0 else [-0.5, -0.24, 0.24, 0.5]
        for i in range(len(cuts) - 1):
            x0, x1 = cuts[i] * width + 0.03, cuts[i + 1] * width - 0.03
            tone = light if (r + i) % 2 == 0 else dark
            k.plate([(x0, y + 0.03), (x1, y + 0.03), (x1, y + h - 0.03), (x0, y + h - 0.03)], tone, z + 0.04, 0.22)
    w = width / 2
    k.plate([(-w, bottom), (w, bottom), (w, top), (-w, top)], IRON, z, 0.16)


def cuirass(k, light, dark, trim=GOLD, z=0.0):
    half = [(0.0, 0.42), (0.24, 0.55), (0.34, 0.8), (0.6, 0.72), (0.66, 0.3), (0.52, 0.05), (0.5, -0.45), (0.4, -0.75), (0.0, -0.82)]
    k.plate([(-x, y) for x, y in half], light, z)
    k.plate(half, dark, z)
    k.plate([(-0.5, -0.4), (0.5, -0.4), (0.47, -0.56), (-0.47, -0.56)], trim, z + 0.05, 0.18)


def wolf(k, fur=GREY, dark=IRON, eye=YELLOW, z=0.0, dy=0.0):
    def at(points):
        return [(x, y + dy) for x, y in points]

    for s in (1, -1):
        k.plate(at([(0.12 * s, 0.4), (0.62 * s, 0.95), (0.68 * s, 0.2)]), dark, z - 0.04)
        k.plate(at([(0.0, 0.5), (0.5 * s, 0.45), (0.78 * s, -0.1), (0.4 * s, -0.4), (0.24 * s, -0.8), (0.0, -0.9)]),
                fur if s < 0 else dark, z)
        k.plate(at([(0.14 * s, 0.02), (0.42 * s, 0.16), (0.36 * s, -0.06)]), eye, z + 0.06, 0.18)
    k.plate(at([(-0.2, -0.35), (0.2, -0.35), (0.22, -0.72), (0.0, -0.88), (-0.22, -0.72)]), SILVER, z + 0.05, 0.2)
    k.plate(at([(-0.15, -0.34), (0.15, -0.34), (0.0, -0.52)]), INK, z + 0.12, 0.2)


def horse(k, coat=WOOD, dark=BROWN, z=0.0):
    head = [(-0.35, 0.78), (-0.05, 0.62), (0.28, 0.2), (0.66, -0.12), (0.72, -0.4), (0.45, -0.55), (0.1, -0.25), (0.02, -0.8), (-0.72, -0.8),
            (-0.68, 0.2)]
    k.plate(head, coat, z)
    k.plate([(-0.35, 0.78), (-0.5, 0.98), (-0.12, 0.66)], dark, z)
    k.plate([(-0.42, 0.72), (-0.68, 0.25), (-0.74, -0.8), (-0.95, -0.5), (-0.9, 0.35), (-0.62, 0.78)], dark, z - 0.02)
    k.disc((0.1, 0.18), 0.08, INK, z + 0.05, 0.18, segments=8)


def skull(k, z=0.0, size=1.0):
    k.disc((0.0, 0.2 * size), 0.66 * size, WHITE, z, height=0.6 * size)
    k.plate([(-0.36 * size, -0.2 * size), (0.36 * size, -0.2 * size), (0.32 * size, -0.72 * size), (-0.32 * size, -0.72 * size)], SILVER, z)
    for s in (1, -1):
        k.disc((0.27 * s * size, 0.12 * size), 0.18 * size, INK, z + 0.05, 0.18, segments=10)
        k.bar((0.11 * s * size, -0.44 * size), (0.11 * s * size, -0.74 * size), 0.06 * size, INK, z + 0.05, 0.18)
    k.plate([(0.0, -0.02 * size), (0.1 * size, -0.2 * size), (-0.1 * size, -0.2 * size)], INK, z + 0.05, 0.18)


def cross(k, center, size, color, z=0.0):
    x, y = center
    k.bar((x - size, y), (x + size, y), size * 0.7, color, z, 0.2)
    k.bar((x, y - size), (x, y + size), size * 0.7, color, z + 0.005, 0.2)


def note(k, center, size, color, z=0.0):
    x, y = center
    k.disc((x, y), 0.26 * size, color, z, height=0.2 * size, segments=12)
    k.bar((x + 0.2 * size, y), (x + 0.2 * size, y + 1.1 * size), 0.12 * size, color, z)


def waves(k, center, color=YELLOW, z=0.0, start=-35, end=35, radii=(0.3, 0.55)):
    for r in radii:
        k.arc(center, r, 0.12, color, start, end, z, segments=6)


def log(k, center=(0.0, 0.0), size=1.0, z=0.0):
    x, y = center
    k.bar((x - 0.55 * size, y - 0.1 * size), (x + 0.5 * size, y + 0.22 * size), 0.5 * size, WOOD, z)
    k.disc((x + 0.5 * size, y + 0.22 * size), 0.17 * size, SAND, z + 0.05, 0.2, height=0.27 * size, segments=12)


def drumstick(k, center=(0.0, 0.0), size=1.0, z=0.0):
    x, y = center
    k.bar((x + 0.1 * size, y - 0.1 * size), (x + 0.65 * size, y - 0.5 * size), 0.16 * size, WHITE, z)
    k.disc((x + 0.68 * size, y - 0.5 * size), 0.13 * size, WHITE, z, segments=8)
    k.dome((x - 0.16 * size, y + 0.12 * size), 0.5 * size, CORAL, z, height=0.4 * size)


def coin(k, center, radius, z=0.0):
    k.disc(center, radius, GOLD, z)
    k.disc(center, radius * 0.7, YELLOW, z + 0.05, 0.18)


def pointer(k, a, b, color, width=0.24, z=0.0):
    """Flecha gorda de `a` a `b`."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    side = d.orthogonal()
    neck = b - d * width * 1.5
    k.bar(tuple(a), tuple(neck), width, color, z, 0.2)
    k.plate([tuple(b), tuple(neck + side * width * 1.25), tuple(neck - side * width * 1.25)], color, z, 0.2)


def tower(k, center=(0.0, 0.0), size=1.0, light=STEEL, dark=GREY, z=0.0):
    x, y = center

    def at(points):
        return [(x + px * size, y + py * size) for px, py in points]

    k.plate(at([(-0.42, -0.85), (0.0, -0.85), (0.0, 0.4), (-0.36, 0.4)]), light, z)
    k.plate(at([(0.42, -0.85), (0.0, -0.85), (0.0, 0.4), (0.36, 0.4)]), dark, z)
    k.plate(at([(-0.54, 0.35), (0.54, 0.35), (0.54, 0.62), (-0.54, 0.62)]), light, z + 0.05, 0.22)
    for px in (-0.4, 0.0, 0.4):
        k.plate(at([(px - 0.14, 0.6), (px + 0.14, 0.6), (px + 0.14, 0.85), (px - 0.14, 0.85)]), light, z + 0.05, 0.22)
    k.plate(at([(-0.08, -0.15), (0.08, -0.15), (0.08, 0.2), (-0.08, 0.2)]), INK, z + 0.05, 0.18)
    k.plate(at([(-0.16, -0.85), (0.16, -0.85), (0.16, -0.5), (0.0, -0.38), (-0.16, -0.5)]), DARK, z + 0.05, 0.18)


def wheat(k, x, y, size=1.0, z=0.0, lean=0.0):
    k.bar((x, y - 0.9 * size), (x + lean, y + 0.5 * size), 0.09 * size, GOLD, z)
    for i in range(4):
        h = y + (0.0 + 0.24 * i) * size
        cx = x + lean * (0.6 + 0.12 * i)
        for s in (1, -1):
            k.plate([(cx, h - 0.05 * size), (cx + 0.24 * s * size, h + 0.12 * size), (cx + 0.16 * s * size, h + 0.32 * size),
                     (cx, h + 0.14 * size)], YELLOW if s < 0 else GOLD, z + 0.03)


def wheel(k, center, radius, z=0.0):
    k.arc(center, radius, radius * 0.32, BROWN, 0, 360, z, segments=14)
    for a in (0, 45, 90, 135):
        c, s = math.cos(math.radians(a)) * radius, math.sin(math.radians(a)) * radius
        k.bar((center[0] - c, center[1] - s), (center[0] + c, center[1] + s), radius * 0.16, WOOD, z)
    k.disc(center, radius * 0.24, TAN, z + 0.04, 0.2, segments=8)


def pickaxe(k, a, b, metal=STEEL, z=0.0):
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    side = d.orthogonal()
    k.bar(tuple(a), tuple(b), 0.15, WOOD, z)
    for s in (1, -1):
        k.plate([tuple(b + d * 0.12), tuple(b + side * 0.42 * s + d * 0.02), tuple(b + side * 0.8 * s - d * 0.3),
                 tuple(b + side * 0.4 * s - d * 0.2), tuple(b - d * 0.12)], metal if s > 0 else GREY, z + 0.05, 0.2)


def axe_head(k, base, side, up, size, metal=SILVER, z=0.0):
    """Hoja de hacha que sale de `base` hacia `side`."""
    base, side, up = Vector(base), Vector(side), Vector(up)
    k.plate([tuple(base + up * 0.18 * size), tuple(base + side * 0.5 * size + up * 0.46 * size),
             tuple(base + side * 0.62 * size), tuple(base + side * 0.5 * size - up * 0.46 * size),
             tuple(base - up * 0.18 * size)], metal, z, 0.18)


def saw_blade(k, a, b, width, z=0.0, teeth=9, metal=SILVER):
    a, b = Vector(a), Vector(b)
    d = (b - a) / teeth
    side = d.normalized().orthogonal()
    points = [tuple(a + side * width), tuple(b + side * width)]
    for i in range(teeth, 0, -1):
        points.append(tuple(a + d * i))
        points.append(tuple(a + d * (i - 0.5) - side * width * 0.7))
    points.append(tuple(a))
    k.plate(points, metal, z)


# --- Órdenes --------------------------------------------------------------------------------


def atacar_mover(k):
    sword(k, (-0.75, -0.55), (0.35, 0.85), z=0.0)
    pointer(k, (-0.15, -0.68), (0.88, -0.68), CORAL, 0.26, z=0.15)


def parar(k):
    points = [(0.88 * math.cos(math.radians(22.5 + 45 * i)), 0.88 * math.sin(math.radians(22.5 + 45 * i))) for i in range(8)]
    k.plate(points, WHITE)
    k.plate([(x * 0.86, y * 0.86) for x, y in points], RED, 0.05, 0.18)
    # Una mano abierta.
    k.plate([(-0.3, 0.05), (0.32, 0.05), (0.3, -0.35), (0.12, -0.56), (-0.14, -0.56), (-0.3, -0.35)], WHITE, 0.12, 0.18)
    for x, y in ((-0.23, 0.42), (-0.05, 0.54), (0.12, 0.5), (0.27, 0.36)):
        k.bar((x, 0.0), (x, y), 0.13, WHITE, 0.12, 0.18)
    k.bar((-0.24, -0.3), (-0.5, 0.0), 0.14, WHITE, 0.12, 0.18)


def reunion(k):
    k.disc((-0.1, -0.78), 0.6, PINE, -0.1, height=0.18)
    k.disc((-0.1, -0.74), 0.4, LEAF, 0.0, height=0.1)
    k.bar((-0.45, -0.75), (-0.45, 0.9), 0.13, WOOD)
    k.plate([(-0.4, 0.86), (0.2, 0.74), (0.85, 0.84), (0.62, 0.45), (0.85, 0.08), (0.2, 0.0), (-0.4, 0.1)], CORAL, 0.02)
    k.plate([(-0.4, 0.3), (0.2, 0.2), (0.76, 0.26), (0.85, 0.08), (0.2, 0.0), (-0.4, 0.1)], RED, 0.05)


def militares(k):
    sword(k, (0.8, -0.8), (-0.8, 0.8), z=-0.15)
    sword(k, (-0.8, -0.8), (0.8, 0.8), z=-0.12)
    helmet(k, (0.0, -0.05), 0.78, z=0.1)


def heroes(k):
    k.plate([(-0.82, 0.5), (-0.42, 0.05), (0.0, 0.8), (0.42, 0.05), (0.82, 0.5), (0.66, -0.5), (-0.66, -0.5)], YELLOW)
    k.plate([(0.0, 0.8), (0.42, 0.05), (0.82, 0.5), (0.66, -0.5), (0.0, -0.5)], GOLD, 0.02)
    k.plate([(-0.7, -0.42), (0.7, -0.42), (0.66, -0.72), (-0.66, -0.72)], BRONZE, 0.05, 0.2)
    for x, y, c in ((-0.82, 0.56, CORAL), (0.0, 0.86, SKY), (0.82, 0.56, CORAL)):
        k.disc((x, y), 0.13, c, 0.05, 0.2, segments=10)
    for x, c in ((-0.36, SKY), (0.0, CORAL), (0.36, SKY)):
        k.disc((x, -0.2), 0.1, c, 0.08, 0.18, segments=8)


def volver(k):
    k.arc((0.05, -0.12), 0.52, 0.3, SAND, -70, 150, segments=14)
    k.plate([(-0.86, 0.12), (-0.24, 0.62), (-0.14, -0.14)], SAND, 0.02, 0.2)


def cancelar(k):
    for s in (1, -1):
        k.bar((-0.66, -0.66 * s), (0.66, 0.66 * s), 0.34, CORAL if s > 0 else RED, 0.02 * s, 0.2)


def colocar(k):
    k.plate([(-0.85, 0.0), (-0.6, 0.26), (-0.24, -0.1), (0.6, 0.78), (0.86, 0.52), (-0.24, -0.66)], LEAF, 0.0, 0.2)
    k.plate([(-0.85, 0.0), (-0.24, -0.66), (0.86, 0.52), (0.76, 0.42), (-0.24, -0.48), (-0.76, 0.1)], GREEN, 0.04, 0.2)


def _trade(goods, buying):
    def draw(k):
        goods(k, (-0.12, 0.28), 0.98)
        coin(k, (-0.5, -0.52), 0.32, 0.1)
        if buying:
            pointer(k, (0.55, 0.05), (0.55, -0.88), LEAF, 0.26, 0.15)
        else:
            pointer(k, (0.55, -0.85), (0.55, 0.08), YELLOW, 0.26, 0.15)

    return draw


# --- Habilidades ----------------------------------------------------------------------------


def dar_vida(k):
    heart(k, (-0.12, -0.05), 0.98)
    k.disc((0.52, -0.46), 0.38, WHITE, 0.12, 0.2)
    cross(k, (0.52, -0.46), 0.23, GREEN, 0.18)


def furia_roja(k):
    for i, x in enumerate((-0.5, 0.0, 0.5)):
        k.plate([(x + 0.3, 0.9 - 0.12 * abs(i - 1)), (x + 0.12, 0.05), (x - 0.34, -0.88 + 0.12 * abs(i - 1)), (x - 0.12, 0.1)],
                CORAL, 0.02 * i, 0.2)
        k.plate([(x + 0.3, 0.9 - 0.12 * abs(i - 1)), (x + 0.12, 0.05), (x - 0.34, -0.88 + 0.12 * abs(i - 1)), (x + 0.0, 0.05)],
                RED, 0.05 + 0.02 * i, 0.2)


def pizza(k):
    k.plate([(-0.78, 0.6), (0.78, 0.6), (0.0, -0.9)], YELLOW)
    k.plate([(-0.88, 0.62), (-0.5, 0.84), (0.0, 0.9), (0.5, 0.84), (0.88, 0.62), (0.72, 0.46), (0.0, 0.62), (-0.72, 0.46)], TAN, 0.05, 0.24)
    for x, y in ((-0.32, 0.26), (0.28, 0.2), (-0.02, -0.28)):
        k.disc((x, y), 0.17, RED, 0.06, 0.18, segments=10)
    for x, y in ((0.02, 0.4), (0.12, -0.02), (-0.2, -0.05)):
        k.disc((x, y), 0.07, GREEN, 0.06, 0.18, segments=6)


def compartir_vida(k):
    heart(k, (-0.36, 0.22), 0.66)
    heart(k, (0.38, -0.3), 0.6, LEAF, GREEN, 0.12)
    k.arc((0.1, 0.02), 0.72, 0.12, WHITE, 15, 65, 0.05, segments=6)
    k.arc((-0.02, -0.08), 0.72, 0.12, WHITE, 195, 245, 0.05, segments=6)


def escupir_vinagre(k):
    k.plate([(-0.75, -0.75), (-0.75, 0.05), (-0.58, 0.3), (-0.58, 0.72), (-0.3, 0.72), (-0.3, 0.3), (-0.13, 0.05), (-0.13, -0.75)], GREEN)
    k.plate([(-0.75, -0.55), (-0.13, -0.55), (-0.13, -0.1), (-0.75, -0.1)], WHITE, 0.05, 0.18)
    k.plate([(-0.6, 0.66), (-0.28, 0.66), (-0.28, 0.88), (-0.6, 0.88)], TAN, 0.05, 0.2)
    for x, y, r in ((0.2, 0.5, 0.17), (0.6, 0.25, 0.23), (0.3, -0.08, 0.2), (0.7, -0.4, 0.16), (0.25, -0.6, 0.14)):
        k.dome((x, y), r, LIME)


def canto(k):
    note(k, (-0.5, -0.5), 1.05, YELLOW)
    note(k, (0.36, -0.36), 1.05, YELLOW)
    k.plate([(-0.35, 0.65), (0.63, 0.8), (0.63, 0.54), (-0.35, 0.39)], GOLD, 0.02, 0.2)


def mordisco(k):
    k.plate([(-0.85, 0.75), (0.85, 0.75), (0.7, 0.25), (-0.7, 0.25)], PURPLE)
    k.plate([(-0.85, -0.75), (0.85, -0.75), (0.7, -0.35), (-0.7, -0.35)], PURPLE)
    k.plate([(-0.7, 0.3), (0.7, 0.3), (0.7, -0.4), (-0.7, -0.4)], WINE, -0.1)
    for i in range(5):
        x = -0.56 + 0.28 * i
        k.plate([(x - 0.13, 0.34), (x + 0.13, 0.34), (x, -0.02)], WHITE, 0.08, 0.2)
        k.plate([(x - 0.13, -0.42), (x + 0.13, -0.42), (x, -0.1)], SILVER, 0.04, 0.2)


def descarga(k):
    k.disc((0.0, 0.0), 0.86, NAVY)
    for a in (35, 100, 200, 285):
        x, y = math.cos(math.radians(a)), math.sin(math.radians(a))
        k.bar((0.5 * x, 0.5 * y), (0.8 * x, 0.8 * y), 0.1, SKY, 0.06, 0.18, end=0)
    k.plate([(0.18, 0.94), (-0.5, -0.1), (-0.06, -0.1), (-0.26, -0.94), (0.5, 0.18), (0.06, 0.18), (0.42, 0.94)], ICE, 0.1, 0.24)
    k.plate([(0.3, 0.94), (-0.02, 0.18), (0.06, 0.18), (0.42, 0.94)], WHITE, 0.14, 0.24)


def zarpazo(k):
    # Una garra: la palma y cuatro dedos acabados en uña.
    k.disc((-0.05, -0.42), 0.46, RED, height=0.4)
    k.dome((-0.05, -0.42), 0.36, CORAL, 0.06, rise=0.35)
    for a, b, tip in (((-0.42, -0.3), (-0.66, 0.22), (-0.6, 0.62)), ((-0.18, -0.1), (-0.26, 0.48), (-0.14, 0.92)),
                      ((0.12, -0.1), (0.2, 0.46), (0.36, 0.86)), ((0.34, -0.38), (0.62, 0.02), (0.86, 0.32))):
        k.bar(a, b, 0.24, CORAL, 0.02, 0.2, end=0.2)
        k.bar(b, tip, 0.2, SAND, 0.06, 0.2, end=0)


def silbido(k):
    k.plate([(-0.55, -0.4), (0.25, -0.4), (0.08, 0.0), (0.02, 0.4), (-0.15, 0.6), (-0.32, 0.4), (-0.38, 0.0)], YELLOW)
    k.plate([(0.25, -0.4), (0.08, 0.0), (0.02, 0.4), (-0.15, 0.6), (-0.15, -0.4)], GOLD, 0.02)
    k.plate([(-0.66, -0.38), (0.36, -0.38), (0.36, -0.55), (-0.66, -0.55)], GOLD, 0.05, 0.24)
    k.disc((-0.15, -0.66), 0.14, BRONZE, segments=10)
    k.arc((-0.15, 0.72), 0.12, 0.09, BRONZE, 0, 360, segments=8)
    waves(k, (0.12, 0.1), ICE, 0.05, -30, 40, (0.42, 0.68))


def curar(k):
    k.disc((0.0, 0.0), 0.85, SKY)
    k.dome((0.0, 0.0), 0.74, WHITE, 0.08, rise=0.35)
    cross(k, (0.0, 0.0), 0.42, LEAF, 0.4)


def esconderse(k):
    k.plate([(-0.7, -0.85), (-0.62, 0.2), (-0.3, 0.75), (0.0, 0.92), (0.3, 0.75), (0.62, 0.2), (0.7, -0.85)], NAVY)
    k.plate([(0.0, 0.92), (0.3, 0.75), (0.62, 0.2), (0.7, -0.85), (0.0, -0.85)], INK, 0.02)
    k.disc((0.0, 0.08), 0.42, "#0f1218", 0.06, 0.18, height=0.48)
    for s in (1, -1):
        k.plate([(0.07 * s, 0.05), (0.32 * s, 0.2), (0.28 * s, 0.0)], LIME, 0.12, 0.18)


def aceite(k):
    k.plate([(-0.42, -0.85), (-0.46, 0.1), (-0.16, 0.42), (-0.16, 0.72), (0.16, 0.72), (0.16, 0.42), (0.46, 0.1), (0.42, -0.85)], YELLOW)
    k.plate([(0.0, -0.85), (0.0, 0.72), (0.16, 0.72), (0.16, 0.42), (0.46, 0.1), (0.42, -0.85)], GOLD, 0.02)
    k.plate([(-0.2, 0.66), (0.2, 0.66), (0.2, 0.9), (-0.2, 0.9)], RED, 0.05, 0.22)
    k.plate([(-0.44, -0.6), (0.44, -0.6), (0.44, -0.06), (-0.44, -0.06)], WHITE, 0.05, 0.2)
    k.bar((0.0, -0.55), (0.0, -0.3), 0.09, BROWN, 0.1, 0.2)
    for a in (20, 65, 115, 160):
        k.bar((0.0, -0.32), (0.3 * math.cos(math.radians(a)), -0.32 + 0.22 * math.sin(math.radians(a))), 0.12, GREEN, 0.1, 0.2)


def ladrido(k):
    head = [(-0.8, 0.5), (-0.35, 0.6), (0.0, 0.3), (0.4, 0.2), (0.4, -0.02), (0.0, -0.12), (0.34, -0.4), (0.2, -0.56), (-0.3, -0.5), (-0.4, -0.85),
            (-0.9, -0.85)]
    k.plate(head, GREY)
    k.plate([(-0.75, 0.52), (-0.7, 0.92), (-0.35, 0.58)], IRON, 0.03)
    k.disc((0.36, 0.14), 0.1, INK, 0.05, 0.2, segments=8)
    k.disc((-0.2, 0.28), 0.08, YELLOW, 0.05, 0.2, segments=8)
    waves(k, (0.2, -0.1), CORAL, 0.05, -35, 30, (0.42, 0.66))


def sacrificio(k):
    sword(k, (0.62, 0.86), (-0.3, -0.42), z=0.1, width=0.22)
    k.plate([(-0.42, -0.12), (-0.68, -0.5), (-0.6, -0.8), (-0.34, -0.9), (-0.08, -0.78), (-0.04, -0.5)], CORAL, 0.18, 0.2)
    k.disc((0.44, -0.46), 0.36, WHITE, 0.0)
    cross(k, (0.44, -0.46), 0.22, GREEN, 0.08)


# --- Tecnologías ----------------------------------------------------------------------------


def hacha_doble(k):
    k.bar((-0.5, -0.9), (0.38, 0.72), 0.16, WOOD)
    d, n = Vector((0.88, 1.62)).normalized(), Vector((1.62, -0.88)).normalized()
    axe_head(k, (0.22, 0.42), n, d, 0.92, SILVER, 0.06)
    axe_head(k, (0.22, 0.42), -n, d, 0.92, STEEL, 0.06)


def sierra_arco(k):
    k.arc((0.0, -0.3), 0.76, 0.17, WOOD, 8, 172, segments=12, height=0.95)
    saw_blade(k, (-0.8, -0.35), (0.8, -0.35), 0.2)


def sierra_dos_hombres(k):
    saw_blade(k, (-0.72, -0.22), (0.72, 0.18), 0.36, teeth=8)
    for x, y in ((-0.78, -0.2), (0.76, 0.24)):
        k.bar((x + 0.06, y - 0.28), (x - 0.12, y + 0.52), 0.18, WOOD, 0.06, 0.24)


def pico_minero(k):
    pickaxe(k, (-0.6, -0.85), (0.3, 0.45))
    k.disc((0.5, -0.6), 0.2, GOLD, 0.1, segments=6)
    k.disc((0.2, -0.75), 0.15, YELLOW, 0.12, segments=6)


def mineria_de_vetas(k):
    k.plate([(-0.85, -0.7), (-0.78, 0.2), (-0.35, 0.72), (0.25, 0.8), (0.78, 0.35), (0.88, -0.7)], GREY)
    k.plate([(0.25, 0.8), (0.78, 0.35), (0.88, -0.7), (0.1, -0.7), (0.3, 0.1)], IRON, 0.02)
    k.plate([(-0.7, 0.1), (-0.3, 0.3), (0.0, 0.05), (0.36, 0.22), (0.7, 0.0), (0.66, -0.2), (0.36, 0.0), (0.02, -0.2), (-0.3, 0.05), (-0.72, -0.12)],
            YELLOW, 0.06, 0.18)
    k.plate([(-0.6, -0.4), (-0.2, -0.28), (0.2, -0.5), (0.18, -0.64), (-0.2, -0.45), (-0.6, -0.56)], GOLD, 0.06, 0.18)


def pozo_profundo(k):
    k.plate([(-0.72, -0.85), (0.72, -0.85), (0.72, -0.25), (-0.72, -0.25)], GREY)
    k.disc((0.0, -0.26), 0.72, STEEL, 0.05, height=0.22)
    k.disc((0.0, -0.24), 0.52, "#0f1218", 0.1, height=0.13)
    for x in (-0.6, 0.6):
        k.bar((x, -0.3), (x, 0.62), 0.14, WOOD, 0.0)
    k.plate([(-0.9, 0.52), (0.0, 0.95), (0.9, 0.52), (0.9, 0.4), (-0.9, 0.4)], BROWN, 0.05, 0.24)
    k.bar((0.0, 0.4), (0.0, 0.12), 0.06, SAND, 0.1)
    k.plate([(-0.2, 0.14), (0.2, 0.14), (0.15, -0.16), (-0.15, -0.16)], GOLD, 0.15, 0.2)


def arado(k):
    k.disc((0.0, -0.78), 0.9, BROWN, -0.05, height=0.16)
    k.bar((-0.85, 0.72), (0.1, -0.3), 0.15, WOOD)
    k.bar((-0.45, 0.85), (0.22, -0.2), 0.13, TAN, -0.05)
    k.bar((0.05, -0.18), (0.9, 0.2), 0.15, WOOD)
    k.plate([(-0.1, -0.15), (0.35, -0.2), (0.5, -0.5), (0.72, -0.82), (0.05, -0.66)], SILVER, 0.08, 0.22)


def rotacion_de_cultivos(k):
    wheat(k, 0.0, -0.05, 0.72)
    for a in (0, 180):
        k.arc((0.0, 0.0), 0.8, 0.16, LEAF, a + 25, a + 135, segments=8)
        t = math.radians(a + 150)
        x, y = 0.8 * math.cos(t), 0.8 * math.sin(t)
        d = Vector((-math.sin(t), math.cos(t)))
        n = Vector((math.cos(t), math.sin(t)))
        p = Vector((x, y))
        k.plate([tuple(p + d * 0.24), tuple(p - d * 0.14 + n * 0.24), tuple(p - d * 0.14 - n * 0.24)], LEAF, 0.02, 0.2)


def regadio(k):
    k.plate([(0.0, 0.92), (0.36, 0.3), (0.46, -0.02), (0.32, -0.36), (0.0, -0.48), (-0.32, -0.36), (-0.46, -0.02), (-0.36, 0.3)], SKY)
    k.plate([(0.0, 0.92), (0.36, 0.3), (0.46, -0.02), (0.32, -0.36), (0.0, -0.48), (0.16, -0.1)], BLUE, 0.02)
    k.disc((-0.16, 0.04), 0.1, WHITE, 0.08, 0.18, height=0.16, segments=8)
    for y in (-0.62, -0.84):
        points = [(-0.85 + 0.17 * i, y + (0.06 if i % 2 else -0.03)) for i in range(11)]
        for p, q in zip(points, points[1:]):
            k.bar(p, q, 0.12, ICE if y > -0.7 else SKY, 0.05)


def cestos_y_lazos(k):
    for x, y, c in ((-0.36, 0.12, CORAL), (0.0, 0.24, RED), (0.36, 0.12, CORAL), (0.18, 0.4, PURPLE), (-0.18, 0.4, CORAL)):
        k.dome((x, y), 0.24, c)
    k.plate([(-0.75, 0.1), (0.75, 0.1), (0.55, -0.8), (-0.55, -0.8)], TAN, 0.12)
    for y in (-0.12, -0.36, -0.6):
        k.bar((-0.7 - y * 0.02 + 0.03, y), (0.7, y), 0.09, WOOD, 0.18, 0.18)
    for x in (-0.36, 0.0, 0.36):
        k.bar((x, 0.08), (x * 0.8, -0.78), 0.08, SAND, 0.2, 0.18)
    k.arc((0.0, 0.1), 0.72, 0.11, WOOD, 0, 180, -0.15, height=0.8)


def carretilla(k):
    k.plate([(-0.6, 0.42), (0.62, 0.42), (0.36, -0.22), (-0.32, -0.22)], WOOD)
    k.plate([(-0.6, 0.42), (0.62, 0.42), (0.56, 0.26), (-0.54, 0.26)], TAN, 0.05, 0.2)
    for x, y, r in ((-0.28, 0.5, 0.22), (0.08, 0.58, 0.26), (0.4, 0.48, 0.18)):
        k.dome((x, y), r, GREY, -0.05)
    k.bar((-0.2, -0.05), (-0.95, 0.28), 0.12, BROWN, 0.1)
    k.bar((-0.4, -0.15), (-0.48, -0.75), 0.11, BROWN, 0.05)
    wheel(k, (0.48, -0.46), 0.34, 0.1)


def carro_de_mano(k):
    k.plate([(-0.85, 0.25), (0.65, 0.25), (0.65, -0.12), (-0.85, -0.12)], WOOD)
    for x in (-0.7, -0.3, 0.1, 0.5):
        k.bar((x, 0.2), (x, 0.56), 0.1, TAN, 0.02)
    k.bar((-0.85, 0.55), (0.65, 0.55), 0.11, TAN, 0.04)
    for x in (-0.5, -0.1, 0.3):
        k.dome((x, 0.62), 0.24, YELLOW, -0.1)
    k.bar((0.6, 0.02), (0.98, -0.3), 0.11, BROWN, 0.05)
    wheel(k, (-0.15, -0.42), 0.44, 0.12)


def mamposteria(k):
    bricks(k, 3, 0.12, -0.85, 1.6, CORAL, RED)
    k.plate([(-0.35, 0.75), (0.32, 0.92), (0.2, 0.2)], SILVER, 0.2)
    k.plate([(-0.35, 0.75), (0.2, 0.2), (0.0, 0.66)], STEEL, 0.23)
    k.bar((0.24, 0.62), (0.58, 0.5), 0.1, GREY, 0.2)
    k.bar((0.55, 0.52), (0.92, 0.38), 0.17, WOOD, 0.2, 0.24)


def murallas_de_piedra(k):
    bricks(k, 4, 0.45, -0.85, 1.7)
    for x in (-0.68, 0.0, 0.68):
        k.plate([(x - 0.18, 0.42), (x + 0.18, 0.42), (x + 0.18, 0.8), (x - 0.18, 0.8)], STEEL, 0.05, 0.22)


def torres_reforzadas(k):
    tower(k, (-0.1, 0.0), 1.02)
    shield(k, (0.46, -0.42), 0.5, SKY, BLUE, GOLD, 0.15)


def _equipment(metal):
    light, dark = METALS[metal]

    def draw(k):
        sword(k, (0.8, -0.85), (-0.62, 0.88), light, dark, dark, -0.1, 0.28)
        k.disc((0.12, -0.08), 0.6, dark, 0.05)
        k.disc((0.12, -0.08), 0.48, light, 0.1, 0.18)
        k.disc((0.12, -0.08), 0.32, dark, 0.13, 0.18)
        k.dome((0.12, -0.08), 0.18, light, 0.2)

    return draw


def _ammo(metal):
    light, dark = METALS[metal]

    def draw(k):
        for i, x in enumerate((-0.46, 0.0, 0.46)):
            arrow(k, (x - 0.24, -0.82), (x + 0.24, 0.9 - 0.1 * abs(i - 1)), light if i != 1 else dark, TAN, WHITE, 0.05 * i, 0.42)

    return draw


def peto_cuero(k):
    cuirass(k, TAN, WOOD, BROWN)
    for y in (0.2, -0.05, -0.28):
        k.bar((-0.12, y), (0.12, y + 0.08), 0.06, SAND, 0.08, 0.18)


def peto_malla(k):
    cuirass(k, STEEL, GREY, BROWN)
    for j in range(5):
        for i in range(4):
            x = -0.36 + 0.24 * i + (0.12 if j % 2 else 0)
            if abs(x) < 0.44:
                k.disc((x, 0.36 - 0.17 * j), 0.05, INK, 0.05, 0.18, segments=6)


def peto_escamas(k):
    cuirass(k, YELLOW, GOLD, BROWN)
    for j in range(4):
        for i in range(4):
            x = -0.36 + 0.26 * i + (0.0 if j % 2 else 0.05)
            y = 0.3 - 0.18 * j
            k.plate([(x - 0.12, y + 0.08), (x + 0.1, y + 0.08), (x, y - 0.1)], BRONZE if (i + j) % 2 else GOLD, 0.06 + 0.01 * j, 0.18)


def _barding(light, dark, mark):
    def draw(k):
        horse(k)
        k.plate([(-0.32, 0.68), (-0.04, 0.56), (0.28, 0.16), (0.6, -0.12), (0.5, -0.28), (0.12, 0.0), (-0.24, 0.3)], light, 0.1, 0.2)
        k.plate([(-0.7, 0.05), (-0.05, -0.12), (0.02, -0.8), (-0.72, -0.8)], dark, 0.06, 0.2)
        for y in (-0.25, -0.48, -0.7):
            for x in (-0.58, -0.36, -0.14):
                k.disc((x, y), 0.055, mark, 0.12, 0.2, segments=6)
        k.disc((0.06, 0.2), 0.07, INK, 0.16, 0.2, segments=8)

    return draw


def saeteras(k):
    bricks(k, 4, 0.85, -0.85, 1.7)
    k.plate([(-0.13, -0.5), (0.13, -0.5), (0.13, 0.6), (-0.13, 0.6)], "#0f1218", 0.12, 0.18)
    k.plate([(-0.34, 0.16), (0.34, 0.16), (0.34, -0.08), (-0.34, -0.08)], "#0f1218", 0.12, 0.18)
    arrow(k, (-0.25, 0.28), (0.85, -0.42), SILVER, SAND, WHITE, 0.3, 0.34)


def muros_de_silleria(k):
    bricks(k, 3, 0.5, -0.85, 1.75, SILVER, STEEL)
    k.plate([(-0.95, 0.46), (0.95, 0.46), (0.95, 0.68), (-0.95, 0.68)], GOLD, 0.08, 0.26)
    for x in (-0.6, 0.0, 0.6):
        k.star((x, 0.82), 0.17, YELLOW, 0.05)


def _elite(weapon):
    def draw(k):
        weapon(k)
        k.star((0.5, -0.5), 0.46, YELLOW, 0.25)
        k.star((0.5, -0.5), 0.24, GOLD, 0.3)

    return draw


def _elite_infantry(k):
    helmet(k, (-0.1, 0.1), 1.0, YELLOW, GOLD, CORAL)


def _elite_spear(k):
    k.bar((-0.75, -0.88), (0.32, 0.4), 0.14, WOOD)
    k.plate([(0.68, 0.88), (0.12, 0.42), (0.36, 0.2)], YELLOW, 0.05)
    k.plate([(0.68, 0.88), (0.24, 0.3), (0.36, 0.2)], GOLD, 0.08)
    k.plate([(-0.02, 0.2), (0.22, 0.02), (-0.28, -0.55), (-0.62, -0.1)], CORAL, 0.05)


def _elite_bow(k):
    bow(k, YELLOW, GOLD)


def _elite_cavalry(k):
    horse(k, SILVER, GOLD)


def bow(k, wood=WOOD, dark=BROWN, tip=STEEL):
    k.arc((-0.3, -0.3), 0.98, 0.17, wood, -10, 45, segments=8)
    k.arc((-0.3, -0.3), 0.98, 0.17, dark, 45, 100, segments=8)
    a, b = math.radians(-10), math.radians(100)
    k.bar((-0.3 + 0.98 * math.cos(a), -0.3 + 0.98 * math.sin(a)), (-0.3 + 0.98 * math.cos(b), -0.3 + 0.98 * math.sin(b)), 0.05, WHITE, -0.02)
    arrow(k, (-0.62, -0.62), (0.88, 0.88), tip, TAN, CORAL, 0.06, 0.34)


def escuela_de_oficios(k):
    k.plate([(-0.9, 0.55), (-0.45, 0.68), (0.0, 0.52), (0.0, -0.62), (-0.45, -0.46), (-0.9, -0.58)], WHITE)
    k.plate([(0.9, 0.55), (0.45, 0.68), (0.0, 0.52), (0.0, -0.62), (0.45, -0.46), (0.9, -0.58)], SILVER, 0.02)
    k.plate([(-0.95, 0.46), (0.95, 0.46), (0.95, -0.7), (-0.95, -0.7)], BLUE, -0.12)
    for s in (-1, 1):
        for y in (0.32, 0.08, -0.16):
            k.bar((0.18 * s, y), (0.72 * s, y + 0.05), 0.07, GREY, 0.08, 0.18)
    hammer(k, (0.1, -0.85), (0.62, -0.1), YELLOW, GOLD, WOOD, 0.2, 0.28)


def canteria_serrana(k):
    k.plate([(-0.85, -0.85), (0.35, -0.85), (0.35, 0.0), (-0.85, 0.0)], STEEL)
    k.plate([(-0.85, 0.0), (0.35, 0.0), (0.62, 0.2), (-0.58, 0.2)], SILVER, 0.0)
    k.plate([(0.35, -0.85), (0.35, 0.0), (0.62, 0.2), (0.62, -0.65)], GREY, 0.0)
    k.bar((-0.2, -0.15), (0.25, 0.42), 0.13, IRON, 0.15)
    hammer(k, (0.85, 0.1), (0.3, 0.72), GREY, IRON, WOOD, 0.2, 0.32)


def aullido_de_la_manada(k):
    k.disc((0.12, 0.12), 0.82, YELLOW, -0.15)
    # Lobo aullando a la luna: morro hacia arriba.
    k.plate([(-0.2, 0.9), (0.06, 0.62), (0.02, 0.3), (0.32, 0.12), (0.5, -0.3), (0.55, -0.9), (-0.7, -0.9), (-0.55, -0.2), (-0.36, 0.2)], IRON)
    k.plate([(-0.2, 0.9), (0.06, 0.62), (0.02, 0.3), (-0.12, 0.0), (-0.1, -0.9), (-0.7, -0.9), (-0.55, -0.2), (-0.36, 0.2)], GREY, 0.02)
    k.plate([(0.3, 0.14), (0.66, 0.22), (0.44, -0.12)], INK, 0.04)
    k.disc((-0.1, 0.36), 0.06, YELLOW, 0.08, 0.18, segments=6)


def sangre_de_lobo(k):
    k.plate([(0.0, 0.95), (0.42, 0.3), (0.62, -0.18), (0.44, -0.66), (0.0, -0.86), (-0.44, -0.66), (-0.62, -0.18), (-0.42, 0.3)], CORAL)
    k.plate([(0.0, 0.95), (0.42, 0.3), (0.62, -0.18), (0.44, -0.66), (0.0, -0.86)], RED, 0.02)
    # La huella.
    k.disc((0.0, -0.34), 0.22, WHITE, 0.08, 0.18, height=0.18, segments=10)
    for x, y in ((-0.26, -0.06), (-0.09, 0.08), (0.09, 0.08), (0.26, -0.06)):
        k.disc((x, y), 0.085, WHITE, 0.08, 0.18, height=0.12, segments=8)


def cosecha_mayor(k):
    k.bar((-0.55, -0.9), (0.1, 0.8), 0.13, WOOD)
    k.plate([(0.02, 0.86), (0.5, 0.72), (0.86, 0.3), (0.9, -0.1), (0.62, 0.24), (0.05, 0.6)], SILVER, 0.06, 0.2)
    ghost = [(-0.02, -0.75), (0.08, -0.1), (0.36, 0.12), (0.66, -0.1), (0.78, -0.75), (0.6, -0.62), (0.42, -0.8), (0.2, -0.62)]
    k.plate(ghost, ICE, 0.12)
    for x in (0.26, 0.48):
        k.disc((x, -0.18), 0.07, INK, 0.18, 0.18, segments=6)


def hambre_de_almas(k):
    for x, s in ((-0.62, 0.55), (0.62, 0.55), (0.0, 0.8)):
        flame(k, (x, 0.25), s, -0.2)
    skull(k, 0.05, 0.92)


def escudos_mayores(k):
    k.disc((0.0, -0.1), 0.92, SKY, -0.1)
    k.dome((0.0, -0.1), 0.86, ICE, 0.0, rise=0.3)
    shield(k, (0.0, -0.1), 0.72, SKY, BLUE, WHITE, 0.35)


def gear(k, center, radius, color, hole=INK, z=0.0, teeth=8):
    for i in range(teeth):
        a = math.radians(360 * i / teeth)
        d = Vector((math.cos(a), math.sin(a)))
        c = Vector(center)
        k.bar(tuple(c + d * radius * 0.6), tuple(c + d * radius * 1.22), radius * 0.42, color, z, 0.2, radius * 0.3)
    k.disc(center, radius, color, z, 0.2)
    k.disc(center, radius * 0.42, hole, z + 0.05, 0.2)


def forja_autonoma(k):
    gear(k, (-0.28, 0.24), 0.48, STEEL)
    gear(k, (0.42, -0.36), 0.4, GOLD, INK, 0.08)
    k.star((0.62, 0.62), 0.3, ICE, 0.1, 4, 0.3)


# --- Edades ---------------------------------------------------------------------------------


def pasado_profundo(k):
    for a, b in (((-0.7, -0.78), (0.6, -0.42)), ((0.7, -0.78), (-0.6, -0.42))):
        k.bar(a, b, 0.24, WOOD, 0.05)
        k.disc(a, 0.13, SAND, 0.1, 0.18, segments=8)
    flame(k, (0.0, 0.15), 0.98)


def nueva_era(k):
    k.plate([(-0.9, 0.35), (0.0, 0.9), (0.9, 0.35)], SILVER)
    k.plate([(-0.5, 0.42), (0.0, 0.72), (0.5, 0.42)], SKY, 0.05, 0.18)
    k.plate([(-0.9, 0.35), (0.9, 0.35), (0.9, 0.18), (-0.9, 0.18)], WHITE, 0.05, 0.22)
    for x in (-0.62, -0.2, 0.2, 0.62):
        k.bar((x, -0.55), (x, 0.2), 0.22, WHITE if x < 0 else SILVER)
    k.plate([(-0.85, -0.55), (0.85, -0.55), (0.85, -0.7), (-0.85, -0.7)], SILVER, 0.05, 0.22)
    k.plate([(-0.98, -0.7), (0.98, -0.7), (0.98, -0.86), (-0.98, -0.86)], STEEL, 0.1, 0.24)


def etapa_serrana(k):
    k.plate([(-0.98, -0.75), (-0.42, 0.42), (0.1, -0.75)], IRON, -0.1)
    k.plate([(-0.42, 0.42), (-0.62, 0.0), (-0.42, 0.08), (-0.24, 0.0)], WHITE, -0.05)
    k.plate([(-0.3, -0.75), (0.36, 0.6), (0.98, -0.75)], GREY, -0.05)
    k.plate([(0.36, 0.6), (0.12, 0.12), (0.36, 0.24), (0.58, 0.12)], WHITE, 0.0)
    tower(k, (-0.32, -0.36), 0.58, SAND, TAN, 0.15)
    k.bar((-0.32, 0.1), (-0.32, 0.72), 0.07, BROWN, 0.15)
    k.plate([(-0.29, 0.72), (0.12, 0.6), (-0.29, 0.44)], CORAL, 0.15)
    k.plate([(-0.98, -0.74), (0.98, -0.74), (0.98, -0.9), (-0.98, -0.9)], GREEN, 0.2, 0.2)


def futuro_arcano(k):
    k.plate([(0.0, 0.95), (0.36, 0.3), (0.0, -0.9)], SKY, 0.0, 0.3)
    k.plate([(0.0, 0.95), (-0.36, 0.3), (0.0, -0.9)], ICE, 0.0, 0.3)
    k.plate([(0.0, 0.45), (0.36, 0.3), (0.0, -0.9), (-0.36, 0.3)], PURPLE, 0.1, 0.2)
    k.plate([(0.0, 0.32), (0.2, 0.2), (0.0, -0.6), (-0.2, 0.2)], ICE, 0.16, 0.2)
    k.arc((0.0, 0.0), 0.86, 0.1, YELLOW, 165, 375, 0.25, segments=16, height=0.3)
    for x, y in ((-0.62, 0.62), (0.66, 0.6), (0.6, -0.66)):
        k.star((x, y), 0.18, YELLOW, 0.1, 4, 0.3)


# --- Datos del panel ------------------------------------------------------------------------


def vida(k):
    heart(k, (0.0, 0.0), 1.05)


def ataque(k):
    sword(k, (-0.78, -0.78), (0.85, 0.85), width=0.34)


def armadura(k):
    cuirass(k, SILVER, STEEL, GOLD)


def escudo(k):
    shield(k, (0.0, 0.0), 1.05, ICE, SKY, WHITE)


def alcance(k):
    bow(k)


def velocidad(k):
    k.plate([(-0.4, 0.88), (0.12, 0.88), (0.12, 0.05), (0.72, -0.3), (0.85, -0.6), (-0.45, -0.6)], TAN)
    k.plate([(-0.5, -0.58), (0.88, -0.58), (0.88, -0.8), (-0.5, -0.8)], BROWN, 0.05, 0.2)
    k.plate([(-0.44, 0.9), (0.16, 0.9), (0.16, 0.62), (-0.44, 0.62)], WOOD, 0.05, 0.2)
    for y, x in ((0.4, -0.95), (0.08, -0.85), (-0.24, -0.95)):
        k.bar((x, y), (-0.52, y), 0.12, WHITE)


def vision(k):
    points = [(-0.92, 0.0)] + [(0.92 * math.cos(math.radians(a)), 0.62 * math.sin(math.radians(a))) for a in range(155, 24, -13)] + [(0.92, 0.0)]
    k.plate(points + [(x, -y) for x, y in points[-2:0:-1]], WHITE)
    k.disc((0.0, 0.0), 0.42, SKY, 0.06, 0.18)
    k.disc((0.0, 0.0), 0.2, INK, 0.1, 0.18, segments=12)
    k.disc((-0.14, 0.16), 0.1, WHITE, 0.14, 0.18, segments=8)


def veterania(k):
    for i, y in enumerate((0.42, 0.0, -0.42)):
        k.plate([(-0.7, y + 0.3), (0.0, y - 0.1), (0.7, y + 0.3), (0.7, y + 0.06), (0.0, y - 0.36), (-0.7, y + 0.06)], YELLOW if i % 2 == 0 else GOLD)


def fuerte(k):
    sword(k, (-0.8, -0.6), (0.3, 0.85), width=0.3)
    pointer(k, (0.55, -0.82), (0.55, 0.3), LEAF, 0.3, 0.15)


def debil(k):
    shield(k, (-0.2, 0.08), 0.86, STEEL, GREY, IRON)
    pointer(k, (0.55, 0.5), (0.55, -0.85), CORAL, 0.3, 0.15)


def construccion(k):
    hammer(k, (-0.6, -0.85), (0.3, 0.5), z=0.0, size=0.46)


def golpe(k):
    k.star((0.38, 0.38), 0.6, YELLOW, -0.1, 7, 0.5)
    k.star((0.38, 0.38), 0.36, CORAL, -0.04, 7, 0.55)
    sword(k, (-0.85, -0.85), (0.5, 0.5), z=0.1, width=0.32)


def trabajo(k):
    pickaxe(k, (-0.62, -0.85), (0.34, 0.45))
    hammer(k, (0.62, -0.85), (-0.3, 0.42), z=0.15, size=0.32)


def ocioso(k):
    k.disc((-0.12, -0.42), 0.86, YELLOW, 0.0, height=0.36)
    k.disc((-0.12, -0.5), 0.8, GOLD, -0.06, height=0.36)
    k.dome((-0.12, -0.26), 0.42, YELLOW, 0.05, height=0.42)
    k.arc((-0.12, -0.28), 0.42, 0.12, CORAL, 200, 340, 0.35, height=0.2, segments=8)
    for x, y, s in ((0.36, 0.34, 0.13), (0.74, 0.74, 0.21)):
        k.bar((x - s, y + s), (x + s, y + s), 0.13, WHITE, 0.1)
        k.bar((x + s, y + s), (x - s, y - s), 0.13, WHITE, 0.1)
        k.bar((x - s, y - s), (x + s, y - s), 0.13, WHITE, 0.1)


def carga(k):
    k.plate([(-0.3, 0.42), (0.3, 0.42), (0.72, -0.1), (0.76, -0.6), (0.5, -0.86), (-0.5, -0.86), (-0.76, -0.6), (-0.72, -0.1)], TAN)
    k.plate([(0.0, 0.42), (0.3, 0.42), (0.72, -0.1), (0.76, -0.6), (0.5, -0.86), (0.1, -0.86)], WOOD, 0.02)
    k.plate([(-0.42, 0.82), (0.42, 0.82), (0.26, 0.46), (-0.26, 0.46)], SAND, 0.02)
    k.bar((-0.32, 0.43), (0.32, 0.43), 0.12, BROWN, 0.08, 0.2)


def entrena(k):
    helmet(k, (-0.12, 0.06), 0.95)
    cross(k, (0.56, -0.5), 0.32, LEAF, 0.2)


def objetivo(k):
    for r, c, z in ((0.86, CORAL, 0.0), (0.62, WHITE, 0.04), (0.38, CORAL, 0.08), (0.16, WHITE, 0.12)):
        k.disc((0.0, 0.0), r, c, z)


def flechas(k):
    _ammo("plata")(k)


def area(k):
    k.star((0.0, 0.0), 0.95, CORAL, 0.0, 9, 0.62)
    k.star((0.0, 0.0), 0.62, YELLOW, 0.06, 9, 0.6)
    k.disc((0.0, 0.0), 0.2, WHITE, 0.12)


def cura(k):
    k.disc((0.0, 0.0), 0.86, WHITE)
    cross(k, (0.0, 0.0), 0.5, GREEN, 0.08)


def granjero(k):
    k.disc((0.0, 0.02), 0.95, YELLOW, 0.0, height=0.4)
    k.disc((0.0, -0.06), 0.9, GOLD, -0.06, height=0.42)
    k.dome((0.0, 0.18), 0.46, YELLOW, 0.05, height=0.46)
    k.arc((0.0, 0.16), 0.46, 0.12, CORAL, 200, 340, 0.35, height=0.22, segments=8)


def deposito(k):
    k.plate([(-0.7, -0.8), (0.7, -0.8), (0.7, 0.05), (-0.7, 0.05)], WOOD)
    for x in (-0.36, 0.0, 0.36):
        k.bar((x, -0.78), (x, 0.03), 0.06, BROWN, 0.05, 0.18)
    k.plate([(-0.74, 0.0), (0.74, 0.0), (0.74, -0.16), (-0.74, -0.16)], TAN, 0.08, 0.2)
    pointer(k, (0.0, 0.95), (0.0, 0.1), LEAF, 0.3, 0.2)


def aura(k):
    k.disc((0.0, 0.0), 0.95, LEAF, -0.1, 0.16)
    k.disc((0.0, 0.0), 0.8, INK, -0.04, 0.16)
    k.disc((0.0, 0.0), 0.62, LEAF, 0.02, 0.16)
    k.disc((0.0, 0.0), 0.48, INK, 0.08, 0.16)
    k.star((0.0, 0.0), 0.44, YELLOW, 0.16, 5, 0.5)


def desesperacion(k):
    heart(k, (-0.22, 0.1), 0.86)
    k.plate([(-0.12, 0.62), (0.02, 0.3), (-0.2, 0.08), (-0.02, -0.2), (-0.2, -0.62), (-0.36, -0.16), (-0.44, 0.1), (-0.24, 0.32)], INK, 0.3, 0.2)
    pointer(k, (0.62, -0.85), (0.62, 0.4), YELLOW, 0.3, 0.35)


def al_morir(k):
    skull(k, 0.0, 0.92)
    k.disc((0.52, -0.5), 0.4, WHITE, 0.4, 0.2)
    cross(k, (0.52, -0.5), 0.25, GREEN, 0.46)


def deja_fuego(k):
    k.disc((0.0, -0.62), 0.9, IRON, -0.2, height=0.3)
    k.disc((0.0, -0.6), 0.7, CORAL, -0.12, height=0.22)
    for x, y, size in ((-0.48, -0.1, 0.6), (0.48, -0.1, 0.6), (0.0, 0.1, 0.92)):
        flame(k, (x, y), size, 0.1 if x == 0.0 else 0.0)


def atraviesa(k):
    for x in (-0.46, 0.2):
        shield(k, (x, 0.0), 0.62, CORAL, RED, STEEL)
    k.bar((-0.98, 0.0), (0.6, 0.0), 0.18, WHITE, 0.5)
    pointer(k, (0.4, 0.0), (0.98, 0.0), YELLOW, 0.3, 0.56)


def estado(k):
    k.star((0.0, 0.0), 0.92, YELLOW, 0.0, 5)
    k.star((0.0, 0.0), 0.5, GOLD, 0.05, 5)


ICONS = {
    # Órdenes.
    "atacar-mover": atacar_mover,
    "parar": parar,
    "reunion": reunion,
    "militares": militares,
    "heroes": heroes,
    "volver": volver,
    "cancelar": cancelar,
    "colocar": colocar,
    "comprar-madera": _trade(log, True),
    "comprar-comida": _trade(drumstick, True),
    "vender-madera": _trade(log, False),
    "vender-comida": _trade(drumstick, False),
    # Habilidades.
    "dar-vida": dar_vida,
    "furia-roja": furia_roja,
    "pizza": pizza,
    "compartir-vida": compartir_vida,
    "escupir-vinagre": escupir_vinagre,
    "canto": canto,
    "mordisco": mordisco,
    "descarga": descarga,
    "zarpazo": zarpazo,
    "silbido": silbido,
    "curar": curar,
    "esconderse": esconderse,
    "aceite": aceite,
    "ladrido": ladrido,
    "sacrificio": sacrificio,
    # Tecnologías.
    "hacha-doble": hacha_doble,
    "sierra-arco": sierra_arco,
    "sierra-dos-hombres": sierra_dos_hombres,
    "pico-minero": pico_minero,
    "mineria-de-vetas": mineria_de_vetas,
    "pozo-profundo": pozo_profundo,
    "arado": arado,
    "rotacion-de-cultivos": rotacion_de_cultivos,
    "regadio": regadio,
    "cestos-y-lazos": cestos_y_lazos,
    "carretilla": carretilla,
    "carro-de-mano": carro_de_mano,
    "mamposteria": mamposteria,
    "murallas-de-piedra": murallas_de_piedra,
    "torres-reforzadas": torres_reforzadas,
    "equipo-bronce": _equipment("bronce"),
    "equipo-plata": _equipment("plata"),
    "equipo-oro": _equipment("oro"),
    "municion-bronce": _ammo("bronce"),
    "municion-plata": _ammo("plata"),
    "municion-oro": _ammo("oro"),
    "peto-cuero": peto_cuero,
    "peto-malla": peto_malla,
    "peto-escamas": peto_escamas,
    "barda-cuero": _barding(TAN, WOOD, SAND),
    "barda-malla": _barding(SILVER, GREY, INK),
    "saeteras": saeteras,
    "muros-de-silleria": muros_de_silleria,
    "infanteria-de-elite": _elite(_elite_infantry),
    "lanceros-de-elite": _elite(_elite_spear),
    "tiradores-de-elite": _elite(_elite_bow),
    "caballeria-de-elite": _elite(_elite_cavalry),
    "escuela-de-oficios": escuela_de_oficios,
    "canteria-serrana": canteria_serrana,
    "aullido-de-la-manada": aullido_de_la_manada,
    "sangre-de-lobo": sangre_de_lobo,
    "cosecha-mayor": cosecha_mayor,
    "hambre-de-almas": hambre_de_almas,
    "escudos-mayores": escudos_mayores,
    "forja-autonoma": forja_autonoma,
    # Edades.
    "pasado-profundo": pasado_profundo,
    "nueva-era": nueva_era,
    "etapa-serrana": etapa_serrana,
    "futuro-arcano": futuro_arcano,
    # Datos del panel.
    "vida": vida,
    "ataque": ataque,
    "armadura": armadura,
    "escudo": escudo,
    "alcance": alcance,
    "velocidad": velocidad,
    "vision": vision,
    "veterania": veterania,
    "fuerte": fuerte,
    "debil": debil,
    "construccion": construccion,
    "carga": carga,
    "golpe": golpe,
    "trabajo": trabajo,
    "ocioso": ocioso,
    "entrena": entrena,
    "objetivo": objetivo,
    "flechas": flechas,
    "area": area,
    "cura": cura,
    "granjero": granjero,
    "deposito": deposito,
    "estado": estado,
    "aura": aura,
    "desesperacion": desesperacion,
    "al-morir": al_morir,
    "deja-fuego": deja_fuego,
    "atraviesa": atraviesa,
}
