"""Plantillas de cajas con skin al estilo Minecraft (sin Blender: solo datos y pintura).

Cada plantilla es un modelo de cajas en píxeles de Blockbench (Y hacia arriba,
16 píxeles = 1 casilla antes de la escala de asset.json) que mira al norte (-Z),
como en Minecraft. La textura es una skin con la UV de caja de Minecraft: cada
caja se despliega en una cruz (arriba, abajo y los cuatro lados).

La usan tools/art/make_template.py (modelo de Blockbench, glTF y skin de
ejemplo) y la guía de cada skin (dónde va cada parte).

Solo los edificios son de cajas: unidades, animales y recursos son low poly,
hechos por código en tools/art/models.py.
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field

import numpy as np

Vec3 = tuple[int, int, int]
Color = tuple[int, int, int]

# Caras de una caja y cómo se llaman en la guía (vistas como si fueras el modelo, mirando al norte).
FACES = ("up", "down", "east", "north", "west", "south")
FACE_NAMES = {
    "up": "arriba",
    "down": "abajo",
    "north": "delante",
    "south": "detrás",
    "east": "derecha",
    "west": "izquierda",
}
# Un edificio no gira: en el juego solo se ven estas caras (delante, su izquierda y arriba).
VISIBLE_FIXED = ("up", "north", "west")


@dataclass(frozen=True)
class Part:
    name: str
    start: Vec3
    end: Vec3
    # Punto de giro para las animaciones; por defecto, el centro de la base de la caja.
    pivot: Vec3 | None = None
    # Esquina de la cruz en la skin; si no se da, se coloca sola.
    uv: tuple[int, int] | None = None
    # Pieza de la que cuelga (gira con ella).
    parent: str | None = None

    @property
    def size(self) -> Vec3:
        return tuple(self.end[i] - self.start[i] for i in range(3))  # type: ignore[return-value]

    @property
    def origin(self) -> Vec3:
        if self.pivot is not None:
            return self.pivot
        (x0, y0, z0), (x1, _, z1) = self.start, self.end
        return ((x0 + x1) // 2, y0, (z0 + z1) // 2)


@dataclass
class Template:
    parts: list[Part]
    # Animaciones: grados de giro sobre el eje X por pieza en cada clave (segundos).
    animations: dict = field(default_factory=dict)
    # Tamaño de la skin; si no se da, el menor que quepa.
    skin: tuple[int, int] | None = None
    # Edificios y nodos: no giran, así que algunas caras nunca se ven.
    fixed: bool = False


def box_uv(origin: tuple[int, int], size: Vec3) -> dict[str, tuple[int, int, int, int]]:
    """Rectángulo de cada cara en la skin (x0, y0, x1, y1): la UV de caja de Minecraft."""
    u, v = origin
    w, h, d = size
    return {
        "up": (u + d, v, u + d + w, v + d),
        "down": (u + d + w, v, u + d + 2 * w, v + d),
        "east": (u, v + d, u + d, v + d + h),
        "north": (u + d, v + d, u + d + w, v + d + h),
        "west": (u + d + w, v + d, u + 2 * d + w, v + d + h),
        "south": (u + 2 * d + w, v + d, u + 2 * d + 2 * w, v + d + h),
    }


def cross_size(size: Vec3) -> tuple[int, int]:
    w, h, d = size
    return 2 * (w + d), d + h


def layout(template: Template) -> tuple[tuple[int, int], dict[str, tuple[int, int]]]:
    """Tamaño de la skin y esquina de cada cruz. Las que no tienen sitio fijo se colocan
    por filas, de la más alta a la más baja, cada una en la primera fila donde cabe, en la
    skin cuadrada más pequeña posible (la altura puede ser la mitad si sobra)."""
    fixed = {p.name: p.uv for p in template.parts if p.uv is not None}
    free = sorted(
        (p for p in template.parts if p.uv is None),
        key=lambda p: (-cross_size(p.size)[1], -cross_size(p.size)[0], p.name),
    )
    if template.skin and not free:
        return template.skin, fixed  # type: ignore[return-value]
    widest = max((cross_size(p.size)[0] for p in free), default=0)
    width = 16
    while True:
        if width >= widest:
            placed: dict[str, tuple[int, int]] = {}
            rows: list[list[int]] = []  # [y, alto, x libre]
            for part in free:
                w, h = cross_size(part.size)
                row = next((r for r in rows if r[2] + w <= width and h <= r[1]), None)
                if row is None:
                    row = [sum(r[1] for r in rows), h, 0]
                    rows.append(row)
                placed[part.name] = (row[2], row[0])
                row[2] += w
            height = sum(r[1] for r in rows)
            if height <= width:
                size = template.skin or (width, _pow2(height))
                return size, {**fixed, **placed}
        width *= 2


def _pow2(n: int) -> int:
    p = 16
    while p < n:
        p *= 2
    return p


class Skin:
    """Pintura de una skin con nombres de pieza y cara, en coordenadas de cada cara:
    (0, 0) es la esquina de arriba a la izquierda vista desde fuera."""

    def __init__(self, template: Template):
        self.template = template
        self.size, self.uvs = layout(template)
        self.parts = {p.name: p for p in template.parts}
        self.img = np.zeros((self.size[1], self.size[0], 4), dtype=np.uint8)
        self.rng = random.Random(0)

    def rects(self, part: str) -> dict[str, tuple[int, int, int, int]]:
        return box_uv(self.uvs[part], self.parts[part].size)

    def face(self, part: str, face: str) -> tuple[int, int, int, int]:
        return self.rects(part)[face]

    def fill(self, rect: tuple[int, int, int, int], color: Color) -> None:
        x0, y0, x1, y1 = rect
        self.img[y0:y1, x0:x1, :3] = color
        self.img[y0:y1, x0:x1, 3] = 255

    def part(self, part: str, color: Color, faces=FACES) -> None:
        for face in faces:
            self.fill(self.face(part, face), color)

    def rect(self, part: str, face: str, x: int, y: int, w: int, h: int, color: Color) -> None:
        """Rectángulo dentro de una cara (se recorta a la cara)."""
        x0, y0, x1, y1 = self.face(part, face)
        self.fill((max(x0, x0 + x), max(y0, y0 + y), min(x1, x0 + x + w), min(y1, y0 + y + h)), color)

    def rows(self, part: str, faces, color: Color, every: int, start: int = 0) -> None:
        """Líneas horizontales cada `every` píxeles (tablas, tejas, piedras)."""
        for face in faces:
            x0, y0, x1, y1 = self.face(part, face)
            for y in range(y0 + start, y1, every):
                self.fill((x0, y, x1, y + 1), color)

    def columns(self, part: str, faces, color: Color, every: int, start: int = 0) -> None:
        for face in faces:
            x0, y0, x1, y1 = self.face(part, face)
            for x in range(x0 + start, x1, every):
                self.fill((x, y0, x + 1, y1), color)

    def bricks(self, part: str, faces, mortar: Color, high: int = 3, wide: int = 6) -> None:
        """Juntas de piedra o ladrillo: filas desplazadas a medias."""
        for face in faces:
            x0, y0, x1, y1 = self.face(part, face)
            for k, y in enumerate(range(y0 + high - 1, y1, high)):
                self.fill((x0, y, x1, y + 1), mortar)
                offset = 0 if k % 2 == 0 else wide // 2
                for x in range(x0 + offset, x1, wide):
                    self.fill((x, y - high + 1, x + 1, y), mortar)

    def speckle(self, part: str, faces, colors: list[Color], amount: float) -> None:
        """Motas sueltas (hojas, roca, pelo): siempre las mismas, para que no cambie al regenerar."""
        for face in faces:
            x0, y0, x1, y1 = self.face(part, face)
            for y in range(y0, y1):
                for x in range(x0, x1):
                    if self.rng.random() < amount:
                        self.fill((x, y, x + 1, y + 1), self.rng.choice(colors))


# Colores de la paleta (tools/art/palette.json) para las skins de ejemplo.
INK = (27, 31, 42)
STONE_DARK, STONE, STONE_LIGHT = (74, 81, 98), (115, 122, 140), (163, 169, 184)
WOOD_DARKEST, WOOD_DARK, WOOD, WOOD_LIGHT = (59, 36, 22), (92, 58, 34), (138, 90, 53), (176, 125, 74)
SAND, PLASTER, CREAM = (212, 168, 106), (212, 168, 106), (240, 200, 160)
LEAF_DARK, LEAF, LEAF_LIGHT, LEAF_BRIGHT = (31, 58, 36), (47, 90, 46), (74, 127, 58), (111, 174, 79)
RED_DARK, RED, RED_LIGHT = (90, 26, 30), (155, 44, 44), (208, 80, 58)
GOLD_DARK, GOLD, GOLD_LIGHT = (138, 106, 30), (201, 160, 50), (240, 216, 112)
WHITE, BONE = (244, 241, 232), (213, 217, 224)
HIDE_DARK, HIDE, HIDE_LIGHT = (141, 90, 64), (176, 125, 74), (212, 168, 106)
TEAM, TEAM_DARK = (255, 0, 255), (176, 0, 176)
SIDES = ("north", "south", "east", "west")


# --- Edificios (16 píxeles = 1 casilla; la puerta, delante, al norte) ---

def _flag(x: int, z: int, base: int, top: int) -> list[Part]:
    """Mástil de 1 x 1 y bandera del equipo hacia el oeste (se ve en el juego)."""
    return [
        Part("mastil", (x, base, z), (x + 1, top, z + 1)),
        Part("bandera", (x - 6, top - 5, z), (x, top - 1, z + 1)),
    ]


def _paint_flag(s: Skin) -> None:
    s.part("mastil", WOOD_DARK)
    s.part("bandera", TEAM)
    for face in ("north", "south"):
        s.rect("bandera", face, 0, 3, 6, 1, TEAM_DARK)


CENTRO_URBANO = Template(
    fixed=True,
    parts=[
        Part("plataforma", (-23, 0, -23), (23, 3, 23)),
        Part("sala", (-17, 3, -8), (15, 14, 18)),
        Part("tejado_1", (-18, 14, -9), (16, 17, 19)),
        Part("tejado_2", (-18, 17, -5), (16, 20, 15)),
        Part("tejado_3", (-18, 20, -1), (16, 23, 11)),
        Part("tejado_4", (-18, 23, 3), (16, 25, 7)),
        Part("torre", (8, 3, -21), (20, 27, -9)),
        Part("almena_1", (8, 27, -21), (11, 30, -18)),
        Part("almena_2", (17, 27, -21), (20, 30, -18)),
        Part("almena_3", (8, 27, -12), (11, 30, -9)),
        Part("almena_4", (17, 27, -12), (20, 30, -9)),
        *_flag(14, -15, 27, 40),
    ],
)


def paint_centro_urbano(s: Skin) -> None:
    s.part("plataforma", STONE)
    s.bricks("plataforma", ("up",), STONE_DARK, 6, 12)
    s.rows("plataforma", SIDES, STONE_DARK, 3, 2)
    s.part("sala", PLASTER)
    s.rows("sala", SIDES, SAND, 4, 3)
    # Puerta y ventanas delante (norte); ventanas también a la izquierda (oeste).
    s.rect("sala", "north", 13, 3, 6, 8, WOOD_DARK)
    s.rect("sala", "north", 15, 3, 1, 8, WOOD_DARKEST)
    for x in (4, 25):
        s.rect("sala", "north", x, 3, 3, 3, INK)
    for x in (5, 12, 19):
        s.rect("sala", "west", x, 3, 3, 3, INK)
    for part in ("tejado_1", "tejado_2", "tejado_3", "tejado_4"):
        s.part(part, RED)
        s.rows(part, FACES, RED_DARK, 2, 1)
    s.part("torre", STONE)
    s.bricks("torre", SIDES, STONE_DARK, 3, 6)
    s.rect("torre", "north", 5, 4, 2, 4, INK)  # tronera
    s.rect("torre", "west", 5, 4, 2, 4, INK)
    for k in range(1, 5):
        s.part(f"almena_{k}", STONE_LIGHT)
    _paint_flag(s)


CASA = Template(
    fixed=True,
    parts=[
        Part("zocalo", (-12, 0, -12), (12, 2, 12)),
        Part("muros", (-11, 2, -11), (11, 11, 11)),
        Part("tejado_1", (-12, 11, -12), (12, 14, 12)),
        Part("tejado_2", (-12, 14, -8), (12, 17, 8)),
        Part("tejado_3", (-12, 17, -4), (12, 19, 4)),
        Part("chimenea", (5, 15, 2), (8, 22, 5)),
        *_flag(11, -12, 14, 26),
    ],
)


def paint_casa(s: Skin) -> None:
    s.part("zocalo", STONE)
    s.bricks("zocalo", SIDES, STONE_DARK, 2, 6)
    s.part("muros", PLASTER)
    s.columns("muros", SIDES, WOOD, 7, 0)
    s.rect("muros", "north", 13, 3, 4, 6, WOOD_DARK)  # puerta
    s.rect("muros", "north", 4, 3, 3, 3, INK)
    for x in (4, 14):
        s.rect("muros", "west", x, 3, 3, 3, INK)
    for part in ("tejado_1", "tejado_2", "tejado_3"):
        s.part(part, RED)
        s.rows(part, FACES, RED_DARK, 2, 1)
    s.part("chimenea", STONE)
    s.bricks("chimenea", SIDES, STONE_DARK, 2, 3)
    s.fill(s.face("chimenea", "up"), INK)
    _paint_flag(s)


ALMACEN = Template(
    fixed=True,
    parts=[
        Part("suelo", (-13, 0, -13), (13, 2, 13)),
        Part("poste_1", (-12, 2, -12), (-10, 15, -10)),
        Part("poste_2", (10, 2, -12), (12, 15, -10)),
        Part("poste_3", (-12, 2, 10), (-10, 15, 12)),
        Part("poste_4", (10, 2, 10), (12, 15, 12)),
        Part("tejado_1", (-14, 15, -14), (14, 17, 14)),
        Part("tejado_2", (-14, 17, -6), (14, 19, 14)),
        Part("tejado_3", (-14, 19, 2), (14, 21, 14)),
        Part("tronco_1", (-8, 2, 2), (6, 5, 5)),
        Part("tronco_2", (-8, 2, 5), (6, 5, 8)),
        Part("tronco_3", (-8, 5, 3), (6, 8, 7)),
        Part("caja", (3, 2, -8), (8, 7, -3)),
        Part("oro", (4, 7, -7), (7, 8, -4)),
        *_flag(12, -13, 17, 29),
    ],
)


def paint_almacen(s: Skin) -> None:
    s.part("suelo", STONE)
    s.bricks("suelo", ("up",), STONE_DARK, 4, 8)
    for k in range(1, 5):
        s.part(f"poste_{k}", WOOD_DARK)
    for part in ("tejado_1", "tejado_2", "tejado_3"):
        s.part(part, WOOD_LIGHT)
        s.columns(part, ("up", "down"), WOOD, 4, 0)
        s.rows(part, SIDES, WOOD, 2, 1)
    for k in range(1, 4):
        part = f"tronco_{k}"
        s.part(part, WOOD)
        s.rows(part, SIDES, WOOD_DARK, 2, 1)
        for face in ("east", "west"):
            s.fill(s.face(part, face), WOOD_LIGHT)  # cortes del tronco
    s.part("caja", WOOD)
    s.rows("caja", SIDES, WOOD_DARK, 2, 1)
    s.part("oro", GOLD)
    s.speckle("oro", FACES, [GOLD_LIGHT], 0.4)
    _paint_flag(s)


GRANERO = Template(
    fixed=True,
    parts=[
        Part("suelo", (-13, 0, -13), (13, 2, 13)),
        Part("silo_ancho", (-9, 2, -5), (9, 16, 9)),
        Part("silo_largo", (-7, 2, -7), (7, 16, 11)),
        Part("techo_1", (-10, 16, -8), (10, 19, 12)),
        Part("techo_2", (-7, 19, -5), (7, 22, 9)),
        Part("techo_3", (-4, 22, -2), (4, 24, 6)),
        Part("techo_4", (-2, 24, 0), (2, 26, 4)),
        Part("saco_1", (-12, 2, -12), (-8, 6, -8)),
        Part("saco_2", (-7, 2, -12), (-3, 5, -9)),
        *_flag(11, -12, 2, 17),
    ],
)


def paint_granero(s: Skin) -> None:
    s.part("suelo", STONE)
    s.bricks("suelo", ("up",), STONE_DARK, 4, 8)
    for part in ("silo_ancho", "silo_largo"):
        s.part(part, PLASTER)
        s.rows(part, SIDES, SAND, 3, 2)
    s.rect("silo_largo", "north", 5, 6, 4, 8, WOOD_DARK)  # puerta
    for part in ("techo_1", "techo_2", "techo_3", "techo_4"):
        s.part(part, GOLD)
        s.rows(part, FACES, GOLD_DARK, 2, 1)
        s.speckle(part, ("up",), [GOLD_LIGHT], 0.2)
    for part in ("saco_1", "saco_2"):
        s.part(part, CREAM)
        s.rows(part, SIDES, SAND, 3, 1)
    _paint_flag(s)


GRANJA = Template(
    fixed=True,
    parts=[
        Part("tierra", (-14, 0, -14), (14, 1, 14)),
        *[Part(f"trigo_{k}", (-11, 1, z), (11, 4, z + 3)) for k, z in enumerate((-11, -5, 1, 7))],
        *[
            Part(f"poste_{k}", (x, 0, z), (x + 2, 5, z + 2))
            for k, (x, z) in enumerate(((-15, -15), (13, -15), (-15, 13), (13, 13)))
        ],
        Part("valla_delante", (-13, 3, -15), (13, 4, -14)),
        Part("valla_izquierda", (-15, 3, -13), (-14, 4, 13)),
    ],
)


def paint_granja(s: Skin) -> None:
    s.part("tierra", WOOD)
    s.rows("tierra", ("up",), WOOD_DARK, 3, 1)
    s.speckle("tierra", ("up",), [WOOD_DARKEST, WOOD_LIGHT], 0.08)
    for k in range(4):
        part = f"trigo_{k}"
        s.part(part, GOLD)
        s.columns(part, FACES, GOLD_DARK, 2, 1)
        s.speckle(part, ("up",), [GOLD_LIGHT, LEAF_LIGHT], 0.25)
    for k in range(4):
        s.part(f"poste_{k}", WOOD_DARK)
    for part in ("valla_delante", "valla_izquierda"):
        s.part(part, WOOD_LIGHT)


TEMPLATES: dict[str, tuple[Template, callable]] = {
    "centro-urbano": (CENTRO_URBANO, paint_centro_urbano),
    "casa": (CASA, paint_casa),
    "almacen": (ALMACEN, paint_almacen),
    "granero": (GRANERO, paint_granero),
    "granja": (GRANJA, paint_granja),
}


def example_skin(template_id: str) -> np.ndarray:
    """Skin de ejemplo de una plantilla (RGBA)."""
    template, paint = TEMPLATES[template_id]
    skin = Skin(template)
    paint(skin)
    return skin.img
