"""Los detalles del suelo: matas, flores, matorrales, piedras… que `src/render/scatter.ts` reparte
por el mapa. Un solo modelo: cada "animación" es una clase de detalle y cada fotograma, una variante.
"""

import math
import random

from models import _limb, cylinder, empty, ico, material, poly, srgb

GREENS = ("#7cb858", "#98cc6a", "#bce084")
DRY = ("#b09a5c", "#cdb676", "#e6d49a")


def _blades(name, rng, mats, bone, count, spread, low, high, lean=0.6, width=0.026):
    """Una mata: hojas largas que salen juntas y se abren al subir, en una malla por color."""
    meshes = [([], []) for _ in mats]
    for _ in range(count):
        points, faces = rng.choice(meshes)
        out, away = rng.uniform(0, 2 * math.pi), spread * math.sqrt(rng.random())
        x, y = away * math.cos(out), away * math.sin(out)
        tall = rng.uniform(low, high)
        bend = tall * lean * rng.uniform(0.5, 1.2)
        dx, dy = math.cos(out + rng.uniform(-0.6, 0.6)), math.sin(out + rng.uniform(-0.6, 0.6))
        # Cada hoja mira hacia la cámara: de canto no se vería.
        sx, sy = width * 0.71, width * 0.71
        n = len(points)
        points += [
            (x - sx, y - sy, 0),
            (x + sx, y + sy, 0),
            (x + dx * bend * 0.35 - sx * 0.8, y + dy * bend * 0.35 - sy * 0.8, tall * 0.6),
            (x + dx * bend * 0.35 + sx * 0.8, y + dy * bend * 0.35 + sy * 0.8, tall * 0.6),
            (x + dx * bend, y + dy * bend, tall),
        ]
        faces += [[n, n + 1, n + 3, n + 2], [n + 2, n + 3, n + 4]]
    for k, (points, faces) in enumerate(meshes):
        if points:
            poly(f"hoja_{name}_{k}", points, faces, mats[k], bone)


def _grass(k, rng, bone, c):
    _blades(f"mata{k}", rng, c["green"], bone, 26 + 6 * k, 0.09 + 0.02 * k, 0.08, 0.2 + 0.05 * (k % 2))
    if k > 1:
        _blades(f"mata{k}b", rng, c["green"], _at(bone, k, 0.17, -0.1), 14, 0.06, 0.08, 0.18)


def _dry_grass(k, rng, bone, c):
    _blades(f"seca{k}", rng, c["dry"], bone, 18 + 5 * k, 0.07 + 0.02 * k, 0.1, 0.24, lean=0.8, width=0.02)


def _fern(k, rng, bone, c):
    """Helecho: frondas en arco, con las hojitas cada vez más cortas hacia la punta."""
    for f in range(7 + k):
        turn = 2 * math.pi * f / (7 + k) + rng.uniform(-0.2, 0.2)
        length = rng.uniform(0.2, 0.28)
        points, faces = [], []
        for s in range(1, 9):
            t = s / 8
            r, z = length * t, 0.02 + 0.17 * math.sin(t * 2.2)
            half = 0.075 * (1.05 - t) + 0.012
            cx, cy = r * math.cos(turn), r * math.sin(turn)
            nx, ny = -math.sin(turn), math.cos(turn)
            back = length * 0.13
            for side in (-1, 1):
                n = len(points)
                points += [
                    (cx - back * math.cos(turn), cy - back * math.sin(turn), z),
                    (cx + side * half * nx, cy + side * half * ny, z - 0.012),
                    (cx + 0.012 * math.cos(turn), cy + 0.012 * math.sin(turn), z + 0.004),
                ]
                faces.append([n, n + 1, n + 2])
        poly(f"hoja_fronda{k}_{f}", points, faces, c["green"][1 + f % 2], bone)


def _flowers(k, rng, bone, c):
    _blades(f"flor{k}", rng, c["green"], bone, 16, 0.15, 0.06, 0.14)
    petals = c["petals"][k % len(c["petals"])]
    for f in range(9):
        out, away = rng.uniform(0, 2 * math.pi), 0.19 * math.sqrt(rng.random())
        x, y, z = away * math.cos(out), away * math.sin(out), rng.uniform(0.11, 0.21)
        cylinder(f"tallo{k}_{f}", 0.008, z, (x, y, z / 2), c["green"][1], bone, segments=5)
        head = ico(f"petalos{k}_{f}", 1.0, (x, y, z), petals, bone)
        head.scale = (0.032, 0.032, 0.018)
        ico(f"centro{k}_{f}", 0.013, (x + 0.006, y - 0.006, z + 0.016), c["heart"], bone)


def _bush(k, rng, bone, c):
    shape = (
        ((0, 0, 0.15, 0.17), (0.15, 0.03, 0.1, 0.12), (-0.13, -0.05, 0.1, 0.11)),
        ((0.02, 0, 0.13, 0.15), (-0.12, 0.05, 0.1, 0.11)),
        ((-0.05, 0.02, 0.18, 0.18), (0.13, -0.04, 0.12, 0.14), (0.02, -0.13, 0.08, 0.1), (-0.19, -0.05, 0.08, 0.1)),
    )[k]
    for b, (x, y, z, r) in enumerate(shape):
        ball = ico(f"mata_arbusto{k}_{b}", 1.0, (x, y, z), c["bush"][(b + k) % 2], bone)
        ball.scale = (r, r, r * 0.88)
    _blades(f"arbusto{k}", rng, c["green"], bone, 12, 0.2, 0.06, 0.13)


def _dry_bush(k, rng, bone, c):
    """Ramas secas que salen del mismo pie."""
    for b in range(9 + 3 * k):
        turn, tilt = rng.uniform(0, 2 * math.pi), math.radians(rng.uniform(28, 75))
        tip = _limb(f"rama{k}_{b}", (0, 0, 0), tilt, turn, rng.uniform(0.12, 0.2), 0.014, 0.009, c["twig"][b % 2], bone)
        _limb(f"ramita{k}_{b}", tip, tilt + rng.uniform(-0.3, 0.6), turn + rng.uniform(-0.7, 0.7), rng.uniform(0.06, 0.12), 0.009, 0.003, c["twig"][b % 2], bone)


def _stones(k, rng, bone, c, mats, green=True):
    shape = (
        ((0, 0, 0.1), (0.14, -0.06, 0.055), (-0.1, -0.11, 0.04)),
        ((0, 0.02, 0.07), (0.11, 0.04, 0.05)),
        ((-0.06, 0.04, 0.12), (0.1, 0.0, 0.085), (0.03, -0.13, 0.05), (-0.17, -0.06, 0.045)),
        ((0, 0, 0.05), (0.09, -0.05, 0.035), (-0.07, -0.06, 0.03), (0.02, -0.12, 0.025)),
    )[k]
    for b, (x, y, r) in enumerate(shape):
        stone = ico(f"roca_suelta{k}_{b}", 1.0, (x, y, r * 0.45), mats[b % len(mats)], bone)
        stone.scale = (r * rng.uniform(1.0, 1.3), r, r * rng.uniform(0.65, 0.85))
    if green:
        _blades(f"piedra{k}", rng, c["green"], bone, 9, 0.17, 0.05, 0.12)


def _stump(k, rng, bone, c):
    """Tocón quemado, con la madera astillada."""
    cylinder(f"tocon{k}", 0.085, 0.13 + 0.05 * k, (0, 0, 0.065 + 0.025 * k), c["burnt"], bone, segments=8, radius_top=0.068)
    for b in range(6):
        turn = b * 1.05
        _limb(f"astilla{k}_{b}", (0.05 * math.cos(turn), 0.05 * math.sin(turn), 0.12 + 0.05 * k), math.radians(8), turn, rng.uniform(0.03, 0.1), 0.018, 0.003, c["burnt"], bone)
    for b in range(3):
        turn = b * 2.1 + 0.4
        _limb(f"raiz{k}_{b}", (0.05 * math.cos(turn), 0.05 * math.sin(turn), 0.04), math.radians(104), turn, 0.13, 0.03, 0.008, c["burnt"], bone)


def _at(bone, k, x, y):
    return empty(f"{bone.name}_lado{k}", (x, y, 0), bone)


def ground_details(root):
    """Detalles del suelo: matas de hierba, helechos, flores, arbustos, piedras, hierba y ramas secas, escoria y tocones quemados."""
    c = {
        "green": [material(f"hierba_{k}", srgb(h)) for k, h in enumerate(GREENS)],
        "dry": [material(f"hierba_seca_{k}", srgb(h)) for k, h in enumerate(DRY)],
        "bush": [material("hoja_arbusto", srgb("#5a9038")), material("hoja_arbusto_clara", srgb("#74aa4a"))],
        "petals": [
            material("petalo_blanco", srgb("#f4f1e8")),
            material("petalo_rojo", srgb("#d8432e")),
            material("petalo_violeta", srgb("#9a6fd0")),
            material("petalo_amarillo", srgb("#f0c83c")),
        ],
        "heart": material("polen", srgb("#f0c83c")),
        "twig": [material("madera_rama", srgb("#7a5a3a")), material("madera_rama_clara", srgb("#9a7a52"))],
        "stone": [material("roca", srgb("#8a867e")), material("roca_clara", srgb("#a8a298"))],
        "slag": [material("roca_escoria", srgb("#3a3638")), material("roca_escoria_clara", srgb("#565054"))],
        "burnt": material("madera_quemada", srgb("#2e2624")),
    }
    kinds = {
        "hierba": (_grass, 4),
        "helecho": (_fern, 2),
        "flores": (_flowers, 4),
        "arbusto": (_bush, 3),
        "piedras": (lambda *a: _stones(*a, c["stone"]), 4),
        "hierba-seca": (_dry_grass, 3),
        "ramas": (_dry_bush, 2),
        "guijarros": (lambda *a: _stones(*a, c["stone"], False), 4),
        "escoria": (lambda *a: _stones(*a, c["slag"], False), 4),
        "tocon": (_stump, 2),
    }
    bones = {}
    for name, (make, count) in kinds.items():
        for k in range(count):
            bone = empty(f"{name}_{k}", (0, 0, 0), root)
            make(k, random.Random(f"{name}{k}"), bone, c)
            bones[name, k] = bone

    def pose(anim: str, frame: int, total: int) -> None:
        for key, bone in bones.items():
            shown = 1.0 if key == (anim, frame) else 0.0
            bone.scale = (shown, shown, shown)

    return pose


MODELS = {"ground_details": ground_details}
