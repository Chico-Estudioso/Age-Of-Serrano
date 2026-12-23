"""Acabado de los modelos al renderizar: formas redondeadas, materiales con textura y luz con volumen.

Los modelos se guardan low poly (así se editan en Blockbench); esto los viste al dibujarlos:
una caja que se llama «muslo» sale con forma de muslo, y todo lo demás, con los cantos
redondeados. Lo que un artista ya haya modelado (no es una caja, una bola o un cilindro
sencillos) solo se suaviza.
"""

import colorsys
import math
import random
import re

import bpy
import bmesh
import numpy as np
from mathutils import Euler, Vector, noise
from mathutils.bvhtree import BVHTree

import models

SIDES = 16  # lados de una pieza redonda
RIBS = 14  # tramos de una pieza a lo largo

# Forma de cada parte del cuerpo, de abajo arriba: (altura, ancho, fondo, adelante), todo en
# fracción de la caja; el último número, lo cuadrada que es la sección (2, un óvalo).
LIMB = ([(0, 0.72, 0.74, 0), (0.5, 0.9, 0.9, 0), (1, 0.94, 0.94, 0)], 2.2)
SHAPES = {
    "muslo": ([(0, 0.8, 0.84, 0), (0.45, 0.92, 0.95, 0.02), (0.85, 1, 1, 0), (1, 0.9, 0.9, 0)], 2.3),
    "muslo_abajo": ([(0, 0.66, 0.7, 0), (0.3, 0.74, 0.84, -0.04), (0.65, 0.88, 1, -0.06), (1, 0.8, 0.86, 0)], 2.2),
    "manga": ([(0, 0.8, 0.84, 0), (0.5, 0.92, 0.94, 0), (0.8, 1, 1, 0), (1, 0.66, 0.7, 0)], 2.2),
    "brazal": LIMB,
    "brazo": LIMB,
    "bota": ([(0, 0.98, 1, 0), (0.22, 1, 1, 0), (0.45, 0.86, 0.8, -0.18), (1, 0.8, 0.7, -0.24)], 2.6),
    "torso": (
        [(0, 0.86, 0.9, 0), (0.22, 0.82, 0.86, 0), (0.55, 0.95, 1, 0.02), (0.8, 1, 0.96, 0), (0.93, 0.9, 0.8, 0), (1, 0.6, 0.6, 0)],
        2.8,
    ),
    "cinturon": ([(0, 0.92, 0.94, 0), (0.5, 0.96, 0.98, 0), (1, 0.92, 0.94, 0)], 2.7),
    "faldon": ([(0, 1.03, 1.03, 0), (0.5, 0.94, 0.95, 0), (1, 0.86, 0.9, 0)], 2.6),
    "hombrera": ([(0, 0.98, 0.98, 0), (0.45, 1, 1, 0), (0.8, 0.8, 0.8, 0), (1, 0.4, 0.4, 0)], 2.3),
    "yelmo": ([(0, 0.88, 0.9, 0), (0.4, 1, 1, 0), (0.75, 0.9, 0.9, 0), (1, 0.5, 0.5, 0)], 2.6),
}
ALIAS = {
    "pierna": "muslo", "canilla": "muslo_abajo", "manga_abajo": "brazal", "brazo_abajo": "brazal",
    "brazal_abajo": "brazal", "pie": "bota", "pezuna": "bota", "peto": "torso", "sobreveste": "torso",
    "coraza": "torso", "pecho": "torso", "cinto": "cinturon", "placa": "torso",
}
# Telas que cuelgan: una plancha que se curva alrededor del cuerpo y hace pliegues.
CLOTH = ("tabardo_delante", "tabardo_detras", "capa", "faldon", "ribete_delante", "ribete_detras", "tabardo")


def part(name: str) -> str:
    """El nombre de la pieza sin el lado ni los números: «muslo_izq_abajo.001» es «muslo_abajo»."""
    words = re.sub(r"\.\d+$", "", name.lower()).split("_")
    words = [w for w in words if w not in ("izq", "der", "jinete", "m") and not w.isdigit()]
    return "_".join(words)


def _bounds(points):
    lo = Vector([min(p[i] for p in points) for i in range(3)])
    hi = Vector([max(p[i] for p in points) for i in range(3)])
    return lo, hi


def _is_box(points, lo, hi) -> bool:
    size = hi - lo
    if len(points) != 8 or min(size) <= 0:
        return False
    return all(min(abs(p[i] - lo[i]), abs(p[i] - hi[i])) < size[i] * 0.02 for p in points for i in range(3))


def _profile(keys, u):
    """Valores de la forma a la altura `u`, con una curva suave entre las claves."""
    for a, b in zip(keys, keys[1:]):
        if u <= b[0]:
            f = (u - a[0]) / (b[0] - a[0]) if b[0] > a[0] else 0
            f = f * f * (3 - 2 * f)
            return [x + (y - x) * f for x, y in zip(a[1:], b[1:])]
    return list(keys[-1][1:])


def _loft(lo, hi, keys, square, front, folds=0.0):
    """Malla que llena la caja con la sección que toca en cada altura; la tapa y el fondo, abombados."""
    bm = bmesh.new()
    size, mid = hi - lo, (lo + hi) / 2
    rings = []
    for k in range(RIBS + 1):
        u = k / RIBS
        w, d, shift = _profile(keys, u)
        # Los extremos se cierran redondeados.
        cap = 1.0 if 0 < k < RIBS else 0.86
        ring = []
        for s in range(SIDES):
            a = 2 * math.pi * s / SIDES
            c, q = math.cos(a), math.sin(a)
            r = 1 / (abs(c) ** square + abs(q) ** square) ** (1 / square)
            wave = 1 + folds * (1 - u) * math.cos(a * 6)
            ring.append(
                bm.verts.new(
                    (
                        mid.x + c * r * w * wave * cap * size.x / 2,
                        mid.y + (q * r * d * wave * cap + front * shift) * size.y / 2,
                        lo.z + size.z * u,
                    )
                )
            )
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for s in range(SIDES):
            t = (s + 1) % SIDES
            bm.faces.new((a[s], a[t], b[t], b[s]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    return bm


def _cloth(lo, hi, front, trim):
    """Plancha de tela que se dobla hacia el cuerpo por los lados, con pliegues hacia abajo. Un
    ribete (`trim`) va pegado al borde: hace los pliegues de abajo."""
    size, mid = hi - lo, (lo + hi) / 2
    columns, rows = 14, 10
    outer = 1 if mid.y * front >= 0 else -1  # delante o detrás
    bm = bmesh.new()
    sheets = []
    for thick in (0.0, -1.0):
        grid = []
        for j in range(rows + 1):
            v = j / rows
            line = []
            for i in range(columns + 1):
                x = 2 * i / columns - 1
                wrap = -0.32 * size.x * 0.5 * abs(x) ** 2.6
                fold = size.x * 0.035 * (1 if trim else 1 - v) ** 1.4 * math.cos(x * 9.4 + 0.6)
                y = mid.y + front * outer * (size.y / 2 + wrap + fold + thick * size.y)
                line.append(bm.verts.new((mid.x + x * size.x / 2 * (0.94 + 0.08 * (1 if trim else 1 - v)), y, lo.z + v * size.z)))
            grid.append(line)
        sheets.append(grid)
    a, b = sheets
    for j in range(rows):
        for i in range(columns):
            bm.faces.new((a[j][i], a[j][i + 1], a[j + 1][i + 1], a[j + 1][i]))
            bm.faces.new((b[j][i], b[j + 1][i], b[j + 1][i + 1], b[j][i + 1]))
    for i in range(columns):
        bm.faces.new((a[0][i], b[0][i], b[0][i + 1], a[0][i + 1]))
        bm.faces.new((a[rows][i], a[rows][i + 1], b[rows][i + 1], b[rows][i]))
    for j in range(rows):
        bm.faces.new((a[j][0], a[j + 1][0], b[j + 1][0], b[j][0]))
        bm.faces.new((a[j][columns], b[j][columns], b[j + 1][columns], a[j + 1][columns]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def _ball(bm):
    """Si es una bola de pocas caras (aunque esté aplastada), la misma con muchas."""
    if len(bm.verts) not in (12, 42) or any(len(v.link_edges) not in (5, 6) for v in bm.verts):
        return None
    points = [v.co.copy() for v in bm.verts]
    mid = sum(points, Vector()) / len(points)
    away = np.array([p - mid for p in points]) ** 2
    # El elipsoide que mejor pasa por todos los vértices: suma de (x/a)^2 = 1.
    inverse, *_ = np.linalg.lstsq(away, np.ones(len(points)), rcond=None)
    if min(inverse) <= 0 or np.abs(away @ inverse - 1).max() > 0.08:
        return None
    # Algo menor: la de pocas caras se veía por dentro de sus vértices.
    half = 0.95 / np.sqrt(inverse)
    ball = bmesh.new()
    bmesh.ops.create_icosphere(ball, subdivisions=3, radius=1.0)
    for v in ball.verts:
        v.co = Vector([mid[i] + v.co[i] * half[i] for i in range(3)])
    return ball


def _tube(bm):
    """Si es un cilindro o un cono de pocos lados, esté como esté girado, el mismo con muchos."""
    n = len(bm.verts) // 2
    caps = [f for f in bm.faces if len(f.verts) == n]
    if not 5 <= n <= 12 or len(bm.verts) % 2 or len(caps) != 2 or set(caps[0].verts) & set(caps[1].verts):
        return None
    ends = []
    for cap in caps:
        center = sum((v.co for v in cap.verts), Vector()) / n
        radii = [(v.co - center).length for v in cap.verts]
        if max(radii) - min(radii) > max(radii) * 0.04:
            return None
        ends.append((center, sum(radii) / n))
    (a, ra), (b, rb) = ends
    axis = (b - a).normalized()
    if axis.length == 0 or any(abs(axis.dot(f.normal)) < 0.98 for f in caps):
        return None
    side = axis.orthogonal().normalized()
    other = axis.cross(side)
    tube = bmesh.new()
    m = SIDES + 4
    rings = [
        [tube.verts.new(c + (side * math.cos(2 * math.pi * s / m) + other * math.sin(2 * math.pi * s / m)) * r) for s in range(m)]
        for c, r in ((a, ra), (b, rb))
    ]
    for s in range(m):
        k = (s + 1) % m
        tube.faces.new((rings[0][s], rings[0][k], rings[1][k], rings[1][s]))
    tube.faces.new(rings[0][::-1])
    tube.faces.new(rings[1])
    return tube


def _chisel(ball, seed):
    """De una bola, una roca: la corta por planos al azar (siempre los mismos para la misma semilla)."""
    points = [v.co for v in ball.verts]
    lo, hi = _bounds(points)
    mid, half = (lo + hi) / 2, (hi - lo) / 2
    rng = random.Random(seed)
    cuts = []
    for _ in range(22):
        out = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        cuts.append((out, rng.uniform(0.7, 0.98)))
    for v in ball.verts:
        at = Vector([(v.co[i] - mid[i]) / half[i] for i in range(3)])
        for out, far in cuts:
            over = at.dot(out) - far
            if over > 0:
                at -= out * over
        v.co = Vector([mid[i] + at[i] * half[i] * 1.08 for i in range(3)])


def _foliage(ball, seed):
    """Una bola de copa, con bultos y cubierta de hojas sueltas."""
    draw = random.Random(seed)
    points = [v.co.copy() for v in ball.verts]
    lo, hi = _bounds(points)
    mid, radius = (lo + hi) / 2, max(hi - lo) / 2
    for v in ball.verts:
        away = v.co - mid
        v.co = mid + away * (0.9 + 0.2 * noise.noise(away / radius * 2.6 + Vector((seed, 0, 0))))
    for _ in range(420):
        spot = draw.choice(points) - mid
        out = (spot.normalized() + Vector([draw.uniform(-0.7, 0.7) for _ in range(3)])).normalized()
        side = out.orthogonal().normalized()
        side = side * math.cos(a := draw.uniform(0, 6.28)) + out.cross(side) * math.sin(a)
        other = out.cross(side)
        size = radius * draw.uniform(0.09, 0.16)
        center = mid + spot * draw.uniform(0.9, 1.07)
        corners = [center + side * size, center + other * size * 0.55, center - side * size, center - other * size * 0.55]
        ball.faces.new([ball.verts.new(c) for c in corners])
    return ball


# Lo que tiene que seguir con aristas.
FACETED = ("roca", "piedra", "cristal", "pepita", "gema", "hoja", "filo", "punta", "oreja", "garra", "cuerno", "colmillo", "diente", "pincho")


def round_mesh(obj, front: int, edge: float) -> None:
    mesh = obj.data
    if mesh.get("acabado") or not mesh.vertices:
        return
    mesh["acabado"] = True
    bm = bmesh.new()
    bm.from_mesh(mesh)
    size = max(obj.dimensions) or 1
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4 * max(1, max(v.co.length for v in bm.verts)))
    points = [v.co.copy() for v in bm.verts]
    lo, hi = _bounds(points)
    name = part(obj.name)
    stem = name.split("_")[0]
    stuff = _stuff(mesh.materials[0], (0, 0, 0)) if mesh.materials and mesh.materials[0] else "tela"
    faceted = stem in FACETED or stuff in ("cristal", "roca", "mies")
    new = None
    angle = 50
    if _is_box(points, lo, hi):
        key = ALIAS.get(name, name)
        key = key if key in SHAPES else ALIAS.get(stem, stem)
        extent = hi - lo
        if (name in CLOTH or stem in ("tabardo", "capa", "ribete")) and extent.y < extent.x * 0.5 and extent.y < extent.z:
            new = _cloth(lo, hi, front, stem == "ribete")
            angle = 70
        elif key in SHAPES:
            keys, square = SHAPES[key]
            new = _loft(lo, hi, keys, square, front, 0.05 if key == "faldon" else 0)
            angle = 62
    elif stuff == "roca":
        new = _ball(bm)
        if new is not None:
            _chisel(new, sum(map(ord, obj.name)))
    elif not faceted:
        new = _ball(bm)
        if new is None:
            # Sin las diagonales de las tapas, un cilindro son dos caras y sus lados.
            bmesh.ops.dissolve_limit(bm, angle_limit=0.01, verts=bm.verts, edges=bm.edges, delimit={"MATERIAL"})
            new = _tube(bm)
        if new is not None and stuff == "hoja" and stem not in ("baya", "manzana", "naranja"):
            new = _foliage(new, sum(map(ord, obj.name)))
            angle = 30
    if new is not None:
        bm.free()
        bm = new
        if mesh.uv_layers:
            bm.loops.layers.uv.new(mesh.uv_layers[0].name)
    else:
        small, middle, _ = sorted(hi - lo)
        width = max(small, middle * 0.12) * edge
        edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(50)]
        if edges and not faceted:
            bmesh.ops.bevel(bm, geom=edges, offset=width, segments=2, profile=0.6, affect="EDGES", clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    for face in mesh.polygons:
        face.use_smooth = True
        face.material_index = 0 if new is not None else face.material_index
    mesh.set_sharp_from_angle(angle=math.radians(25 if faceted else angle))
    mesh.update()


def _linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _srgb(c):
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


# De qué está hecho un material, por su nombre (el primero que encaje).
STUFF = (
    ("luz", ("luz", "llama", "fuego", "fogonazo", "brasa", "energia", "portal", "brillo", "ojo", "aura", "chispa", "rayo", "nucleo", "grieta", "farol", "fosforo", "pupila", "agua", "onda", "humo", "vaho", "gema_brillo")),
    ("metal", ("metal", "hierro", "acero", "cobre", "laton", "bronce", "coraza", "armadura", "malla", "placas", "casco", "yelmo", "dagas", "plata", "remaches", "oro", "punta", "llaves", "canon", "aros")),
    ("teja", ("tejado", "cupula", "escamas")),
    ("mies", ("trigo",)),
    ("paja", ("paja", "heno", "sombrero", "cuerda", "soga")),
    ("madera", ("madera", "tablas", "viga", "poste", "tronco", "cubierta", "corteza", "mango", "asta", "baston", "culata", "marco", "corcho", "pala")),
    ("hueso", ("hueso", "cuerno", "cuerna", "dientes", "garra", "calavera")),
    ("cesped", ("hierba", "musgo")),
    ("piedra", ("piedra", "pared", "muro", "zocalo", "basalto", "empedrado", "hilada", "losas", "adarve")),
    ("roca", ("roca", "tierra", "ceniza", "carbon", "patio", "asteroide")),
    ("hoja", ("hoja", "baya", "manzana", "naranja")),
    ("cristal", ("cristal", "gema", "perla", "frasco", "garrafa")),
    ("pelo", ("pelaje", "pelo", "lana", "pieles", "manto", "crin", "barba", "plumas", "pluma", "hocico", "patas", "alas", "canela")),
    ("piel", ("piel", "nariz", "boca", "morro", "panza", "lomo")),
)
# Cascos de caballo y de barco no son de metal.
NOT_METAL = {"cascos": "piel", "cascos_brasa": "piel", "casco_nave": "madera", "casco_sevix": "metal", "dorada": "metal"}


def _stuff(mat, rgb) -> str:
    """De qué parece hecho un material: por su nombre o, si no dice nada, por su color."""
    name = re.sub(r"\.\d+$", "", mat.name.lower())
    if name in NOT_METAL:
        return NOT_METAL[name]
    for stuff, words in STUFF:
        if any(name.startswith(w) or f"_{w}" in name for w in words):
            return stuff
    _, s, v = colorsys.rgb_to_hsv(*(_srgb(max(0, c)) for c in rgb))
    return "metal" if s < 0.22 and 0.5 < v < 0.8 else "tela"


class Shader:
    """Atajos para montar el material: cada método pone un nodo y devuelve su salida."""

    def __init__(self, mat, space, unit):
        self.nodes, self.links = mat.node_tree.nodes, mat.node_tree.links
        coords = self.nodes.new("ShaderNodeTexCoord")
        # Lo que no se mueve toma la textura del edificio entero; una figura, de cada pieza.
        coords.object = space
        self.point = self.scaled(coords.outputs["Object"], (unit, unit, unit))

    def scaled(self, vector, scale):
        node = self.nodes.new("ShaderNodeVectorMath")
        node.operation = "MULTIPLY"
        self.links.new(vector, node.inputs[0])
        node.inputs[1].default_value = scale
        return node.outputs[0]

    def noise(self, scale, detail=2.0):
        node = self.nodes.new("ShaderNodeTexNoise")
        node.inputs["Scale"].default_value = 1.0
        node.inputs["Detail"].default_value = detail
        self.links.new(self.scaled(self.point, scale), node.inputs["Vector"])
        return self.remap(node.outputs["Fac"], 0.3, 0.7, 0, 1)

    def cells(self, scale, feature="DISTANCE_TO_EDGE"):
        node = self.nodes.new("ShaderNodeTexVoronoi")
        node.feature = feature
        node.inputs["Scale"].default_value = 1.0
        self.links.new(self.scaled(self.point, scale), node.inputs["Vector"])
        return node.outputs["Distance"] if feature == "DISTANCE_TO_EDGE" else node.outputs["Color"]

    def remap(self, value, a, b, c, d):
        node = self.nodes.new("ShaderNodeMapRange")
        for key, v in (("From Min", a), ("From Max", b), ("To Min", c), ("To Max", d)):
            node.inputs[key].default_value = v
        self.links.new(value, node.inputs["Value"])
        return node.outputs["Result"]

    def math(self, op, a, b):
        node = self.nodes.new("ShaderNodeMath")
        node.operation = op
        for k, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                node.inputs[k].default_value = v
            else:
                self.links.new(v, node.inputs[k])
        return node.outputs[0]

    def rows(self, width, height, mortar, offset=0.5):
        """Hiladas (sillares, tablas, tejas): 0 en la junta y, dentro de cada pieza, su tono de 0,3 a 1."""
        split = self.nodes.new("ShaderNodeSeparateXYZ")
        self.links.new(self.point, split.inputs[0])
        # En una pared las hiladas van a lo alto; en un suelo, a lo ancho.
        coords = self.nodes.new("ShaderNodeTexCoord")
        normal = self.nodes.new("ShaderNodeSeparateXYZ")
        self.links.new(coords.outputs["Normal"], normal.inputs[0])
        floor = self.math("GREATER_THAN", self.math("ABSOLUTE", normal.outputs[2], 0), 0.85)
        wall = self.math("SUBTRACT", 1, floor)
        along = self.math("ADD", split.outputs[0], self.math("MULTIPLY", split.outputs[1], wall))
        across = self.math("ADD", self.math("MULTIPLY", split.outputs[2], wall), self.math("MULTIPLY", split.outputs[1], floor))
        join = self.nodes.new("ShaderNodeCombineXYZ")
        self.links.new(along, join.inputs[0])
        self.links.new(across, join.inputs[1])
        brick = self.nodes.new("ShaderNodeTexBrick")
        brick.offset = offset
        self.links.new(join.outputs[0], brick.inputs["Vector"])
        brick.inputs["Scale"].default_value = 1.0
        brick.inputs["Mortar Size"].default_value = mortar
        brick.inputs["Mortar Smooth"].default_value = 0.4
        brick.inputs["Brick Width"].default_value = width
        brick.inputs["Row Height"].default_value = height
        brick.inputs["Color1"].default_value = (0.3, 0.3, 0.3, 1)
        brick.inputs["Color2"].default_value = (1, 1, 1, 1)
        brick.inputs["Mortar"].default_value = (0, 0, 0, 1)
        gray = self.nodes.new("ShaderNodeRGBToBW")
        self.links.new(brick.outputs["Color"], gray.inputs[0])
        return gray.outputs[0]


# (rugosidad, brillo, metal)
SURFACE = {
    "tela": (0.95, 0.05, 0), "piel": (0.7, 0.25, 0), "metal": (0.36, 0.9, 0.12), "madera": (0.85, 0.1, 0),
    "piedra": (0.95, 0.05, 0), "teja": (0.8, 0.15, 0), "paja": (1, 0, 0), "roca": (1, 0, 0), "hoja": (0.8, 0.15, 0),
    "cristal": (0.15, 1, 0), "hueso": (0.8, 0.15, 0), "cesped": (1, 0, 0), "mies": (1, 0, 0), "pelo": (1, 0, 0), "luz": (1, 0, 0),
}


def _pattern(sh, stuff):
    """El dibujo de cada material: por cuánto se multiplica su color y cuánto relieve hace."""
    if stuff == "metal":
        return sh.remap(sh.noise((16, 16, 16)), 0, 1, 0.82, 1.12), 0
    if stuff == "piel":
        return sh.remap(sh.noise((12, 12, 12)), 0, 1, 0.92, 1.05), 0
    if stuff == "pelo":
        return sh.remap(sh.noise((34, 34, 11), 3), 0, 1, 0.6, 1.2), 0.3
    if stuff == "madera":
        grain = sh.remap(sh.noise((22, 22, 5), 3), 0, 1, 0.72, 1.12)
        return sh.math("MULTIPLY", grain, sh.remap(sh.rows(0.9, 0.11, 0.008, 0.37), 0, 1, 0.55, 1.12)), 0.4
    if stuff == "piedra":
        blocks = sh.remap(sh.rows(0.24, 0.115, 0.012), 0, 1, 0.45, 0.98)
        return sh.math("MULTIPLY", blocks, sh.remap(sh.noise((14, 14, 14), 3), 0, 1, 0.8, 1.12)), 0.5
    if stuff == "teja":
        tiles = sh.remap(sh.rows(0.13, 0.1, 0.014), 0, 1, 0.42, 1.2)
        return sh.math("MULTIPLY", tiles, sh.remap(sh.noise((9, 9, 9)), 0, 1, 0.82, 1.1)), 0.8
    if stuff == "paja":
        return sh.remap(sh.noise((40, 40, 7), 3), 0, 1, 0.55, 1.2), 0.4
    if stuff == "roca":
        cracks = sh.remap(sh.cells((5, 5, 6)), 0, 0.09, 0.6, 1)
        return sh.math("MULTIPLY", cracks, sh.remap(sh.noise((11, 11, 11), 4), 0, 1, 0.68, 1.2)), 0.5
    if stuff == "hoja":
        return sh.remap(sh.noise((9, 9, 9), 3), 0, 1, 0.62, 1.3), 0
    if stuff == "hueso":
        return sh.remap(sh.noise((10, 10, 10), 3), 0, 1, 0.78, 1.08), 0
    if stuff == "cesped":
        return sh.remap(sh.noise((30, 30, 30), 4), 0, 1, 0.55, 1.15), 0.3
    if stuff == "mies":
        return sh.remap(sh.noise((8, 8, 8), 2), 0, 1, 0.7, 1.2), 0
    if stuff == "cristal":
        return sh.remap(sh.noise((5, 5, 5)), 0, 1, 0.8, 1.25), 0
    return sh.remap(sh.noise((20, 20, 7), 2), 0, 1, 0.76, 1.12), 0.25


def dress_material(mat, space=None, unit=1.0) -> None:
    """Le da la textura de lo que es, oscurece los rincones y hace brillar el metal. `unit`, lo
    que mide una casilla en las coordenadas de la pieza."""
    if mat is None or mat.get("acabado") or not mat.use_nodes:
        return
    mat["acabado"] = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is None:
        return
    base = bsdf.inputs["Base Color"]
    source = base.links[0].from_socket if base.links else None
    image = next((n.image for n in mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
    rgb = [_linear(c) for c in image.pixels[:3]] if image else list(base.default_value[:3])
    team = mat.get("team") or mat.get("team_mask")
    stuff = _stuff(mat, rgb)
    if team and stuff not in ("metal", "madera"):
        stuff = "tela"
    mat["materia"] = stuff
    # El acero (no el oro ni el bronce) es lo que cambia de color con las mejoras de armas.
    saturation = colorsys.rgb_to_hsv(*(_srgb(max(0, c)) for c in rgb))[1]
    mat["acero"] = stuff == "metal" and saturation < 0.3
    rough, shine, metal = SURFACE[stuff]
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = 0 if team else metal
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = shine
    if stuff == "luz":
        return

    sh = Shader(mat, space, unit)
    tone, relief = _pattern(sh, stuff)
    if relief:
        bump = sh.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = relief
        bump.inputs["Distance"].default_value = 0.02 / unit
        sh.links.new(tone, bump.inputs["Height"])
        sh.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    corners = sh.nodes.new("ShaderNodeVertexColor")
    corners.layer_name = CORNERS
    both = sh.math("MULTIPLY", tone, corners.outputs["Color"])
    tinted = sh.nodes.new("ShaderNodeVectorMath")
    tinted.operation = "SCALE"
    if source:
        sh.links.new(source, tinted.inputs[0])
    else:
        tinted.inputs[0].default_value = rgb
    sh.links.new(both, tinted.inputs["Scale"])
    sh.links.new(tinted.outputs[0], base)


def _dab(name, center, radii, mat, face):
    """Bolita (ojo, nariz, oreja) pegada a una cara: se mueve con ella."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in bm.verts:
        v.co = Vector([center[i] + v.co[i] * radii[i] for i in range(3)])
    mesh = bpy.data.meshes.new(name)
    if face.data.uv_layers:
        bm.loops.layers.uv.new(face.data.uv_layers[0].name)
    bm.to_mesh(mesh)
    bm.free()
    mesh["acabado"] = True
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    mesh.materials.append(mat)
    obj.parent = face
    bpy.context.scene.collection.objects.link(obj)


def add_face(obj, front: int) -> None:
    """Ojos, cejas, nariz y orejas a una cara que era una bola lisa."""
    lo, hi = _bounds([v.co for v in obj.data.vertices])
    mid, half = (lo + hi) / 2, (hi - lo) / 2
    skin = obj.data.materials[0]
    dark = models.material("ojos_cara", models.srgb("#1b1f2a"))
    brow = models.material("cejas_cara", models.srgb("#5c3a22"))

    def at(x, y, z):
        return (mid.x + x * half.x, mid.y + front * y * half.y, mid.z + z * half.z)

    def size(x, y, z):
        return (x * half.x, y * half.y, z * half.z)

    for x in (-0.38, 0.38):
        _dab("ojo_cara", at(x, 0.9, 0.1), size(0.14, 0.12, 0.18), dark, obj)
        _dab("ceja_cara", at(x, 0.86, 0.36), size(0.24, 0.13, 0.08), brow, obj)
        _dab("oreja_cara", at(x * 2.65, -0.02, 0.05), size(0.12, 0.22, 0.28), skin, obj)
    _dab("nariz_cara", at(0, 1.02, -0.12), size(0.14, 0.2, 0.2), skin, obj)


CORNERS = "rincones"


def _around(count):
    """Direcciones repartidas por la media esfera de encima (más juntas cuanto más de frente)."""
    out = []
    for k in range(count):
        z = math.sqrt(1 - (k + 0.5) / count)
        a = k * math.pi * (3 - math.sqrt(5))
        out.append((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z))
    return out


def bake_corners(objects, reach: float, rays=20) -> None:
    """Apunta en cada vértice cuánto lo tapa lo que tiene cerca (en la pose de reposo): los rincones
    salen oscuros sin gastar tiempo ni meter grano en cada fotograma."""
    bpy.context.view_layer.update()
    vertices, faces, spans = [], [], []
    for obj in objects:
        base, world = len(vertices), obj.matrix_world
        vertices += [world @ v.co for v in obj.data.vertices]
        faces += [[base + i for i in f.vertices] for f in obj.data.polygons]
        spans.append((obj, base))
    tree = BVHTree.FromPolygons(vertices, faces)
    fan = _around(rays)
    for obj, base in spans:
        mesh = obj.data
        if CORNERS in mesh.color_attributes:
            continue
        layer = mesh.color_attributes.new(CORNERS, "FLOAT_COLOR", "POINT")
        turn = obj.matrix_world.to_3x3().inverted_safe().transposed()
        values = np.ones(len(mesh.vertices) * 4, dtype=np.float32)
        for k, v in enumerate(mesh.vertices):
            normal = (turn @ v.normal).normalized()
            side = normal.orthogonal().normalized()
            other = normal.cross(side)
            start = vertices[base + k] + normal * reach * 0.04
            open_ = 0.0
            for x, y, z in fan:
                _, _, _, d = tree.ray_cast(start, side * x + other * y + normal * z, reach)
                open_ += 1 if d is None else (d / reach) ** 0.7 * 0.8
            values[k * 4 : k * 4 + 3] = 0.34 + 0.66 * min(1.0, open_ / rays * 1.08)
        layer.data.foreach_set("color", values)


def light(scene) -> None:
    """Sol cálido con sombra y, sin sombra, el azul del cielo, un relleno desde la cámara y una luz
    de contra que separa la figura del suelo."""
    for obj in scene.objects:
        if obj.type != "LIGHT":
            continue
        if obj.name.startswith("sol"):
            obj.data.energy = 3.5
            obj.data.color = (1.0, 0.95, 0.86)
            obj.data.angle = math.radians(5)
        else:
            obj.data.energy = 1.1
    for name, energy, color, tilt, spin in (
        ("cielo", 0.55, (0.66, 0.78, 1.0), 0, 0),
        ("contra", 1.3, (0.8, 0.88, 1.0), -62, 20),
    ):
        extra = bpy.data.objects.new(name, bpy.data.lights.new(name, "SUN"))
        extra.data.energy = energy
        extra.data.color = color
        extra.data.use_shadow = False
        extra.rotation_euler = Euler((math.radians(tilt), 0, math.radians(spin)))
        scene.collection.objects.link(extra)


def finish_scene(scene, root, front=1, unit=1.0, still=False) -> None:
    """Viste todos los modelos de la escena. `front`, hacia dónde miran en sus coordenadas (+1 los
    glTF, -1 los de código); `unit`, lo que mide una casilla; `still`, si no se mueve (edificios)."""
    for obj in [o for o in scene.objects if o.type == "MESH"]:
        round_mesh(obj, front, 0.07 if still else 0.2)
        if part(obj.name) == "cara":
            add_face(obj, front)
        for mat in obj.data.materials:
            dress_material(mat, root if still else None, 1.0 if still else unit)
    bake_corners([o for o in scene.objects if o.type == "MESH"], 0.2 if still else 0.1)
    light(scene)
