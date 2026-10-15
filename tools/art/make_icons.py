"""Genera los iconos de los recursos y la población: art/iconos/<id>.png (24 x 24).

Cada icono es un modelo pequeño renderizado con la misma luz, paleta y contorno
que los sprites del juego. Solo escribe los que faltan, para no pisar los que se
hayan retocado a mano (con --force, los rehace todos).

Uso (con bpy instalado, ver docs/ART_PIPELINE.md):
  python tools/art/make_icons.py [--force] [--only oro]
"""

import argparse
import math
import sys
import tempfile
from pathlib import Path

import bpy  # noqa: F401  (antes que models: carga bmesh)
from mathutils import Euler, Vector
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import models  # noqa: E402
import postprocess  # noqa: E402
import render  # noqa: E402
from models import box, cylinder, ico, material, srgb  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "art" / "iconos"
SIZE = 24


def gold(root):
    light = material("oro_claro", srgb("#f0d870"))
    mid = material("oro", srgb("#c9a032"))
    dark = material("oro_oscuro", srgb("#8a6a1e"))
    tones = (light, mid, dark, mid, light)
    for k, (r, x, y, z) in enumerate(
        [(0.32, -0.28, 0.1, 0.22), (0.3, 0.3, -0.05, 0.2), (0.28, 0.02, 0.35, 0.2), (0.3, 0.0, -0.3, 0.2),
         (0.3, 0.02, 0.04, 0.55)]
    ):
        nugget = ico(f"pepita_{k}", r, (x, y, z), tones[k], root)
        nugget.rotation_euler = (k * 0.7, k * 1.1, k * 0.4)
        nugget.scale = (1.0, 0.85, 0.75)


def wood(root):
    bark = material("corteza", srgb("#8a5a35"))
    ring = material("anillo", srgb("#d4a86a"))
    for k, (x, z) in enumerate([(-0.27, 0.25), (0.27, 0.25), (0.0, 0.7)]):
        cylinder(f"tronco_{k}", 0.25, 1.2, (x, 0, z), bark, root, segments=8, axis="Y")
        for side, y in (("a", -0.6), ("b", 0.6)):
            cylinder(f"corte_{k}_{side}", 0.2, 0.03, (x, y, z), ring, root, segments=8, axis="Y")


def food(root):
    meat = material("carne_asada", srgb("#9b2c2c"))
    crust = material("carne_dorada", srgb("#d0503a"))
    bone = material("hueso", srgb("#f4f1e8"))
    piece = ico("muslo", 0.42, (-0.12, 0, 0.42), crust, root)
    piece.scale = (1.25, 0.9, 0.85)
    inner = ico("muslo_dentro", 0.36, (-0.05, 0.05, 0.36), meat, root)
    inner.scale = (1.2, 0.95, 0.85)
    cylinder("hueso", 0.07, 0.6, (0.5, 0, 0.36), bone, root, segments=6, axis="Y")
    for k, y in enumerate((-0.07, 0.07)):
        ico(f"rotula_{k}", 0.09, (0.82, y, 0.36), bone, root)


def people(root):
    skin = material("piel", srgb("#f0c8a0"))
    hair = material("pelo", srgb("#5c3a22"))
    tunic = material("tunica", srgb("#4a7fb5"))
    cylinder("hombros", 0.42, 0.45, (0, 0, 0.22), tunic, root, segments=10, radius_top=0.3)
    ico("cabeza", 0.27, (0, 0, 0.72), skin, root)
    pelo = ico("pelo", 0.28, (0, 0.04, 0.78), hair, root)
    pelo.scale = (1.0, 1.0, 0.85)


ICONS = {"oro": gold, "madera": wood, "comida": food, "poblacion": people}


def fit_camera(scene, ss: int) -> None:
    """Cámara isométrica del juego, encuadrando todo lo que hay en la escena."""
    cam = bpy.data.objects.new("camara", bpy.data.cameras.new("camara"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    cam.rotation_euler = Euler((math.radians(60), 0, math.radians(45)))
    view = cam.rotation_euler.to_matrix()
    right, up = view @ Vector((1, 0, 0)), view @ Vector((0, 1, 0))
    bpy.context.view_layer.update()
    points = [
        obj.matrix_world @ Vector(corner)
        for obj in scene.objects
        if obj.type == "MESH"
        for corner in obj.bound_box
    ]
    xs = [p.dot(right) for p in points]
    ys = [p.dot(up) for p in points]
    center = right * (min(xs) + max(xs)) / 2 + up * (min(ys) + max(ys)) / 2
    forward = view @ Vector((0, 0, -1))
    cam.location = center - forward * 20
    cam.data.clip_end = 100
    # Un píxel de margen por lado para el contorno.
    cam.data.ortho_scale = max(max(xs) - min(xs), max(ys) - min(ys)) * SIZE / (SIZE - 3)
    scene.render.resolution_x = SIZE * ss
    scene.render.resolution_y = SIZE * ss
    scene.render.resolution_percentage = 100


def make(icon_id: str, build, target: Path) -> None:
    scene = render.reset_scene()
    root = models.empty("root", (0, 0, 0), None)
    build(root)
    # El hueso va a lo largo de X: models.cylinder solo sabe tumbarlo en Y.
    for obj in scene.objects:
        if obj.name.startswith("hueso"):
            obj.rotation_euler = (0, 0, math.radians(90))
    ss = render.CONFIG["supersample"]
    fit_camera(scene, ss)
    with tempfile.TemporaryDirectory() as tmp:
        color = Path(tmp) / "color.png"
        scene.render.filepath = str(color)
        bpy.ops.render.render(write_still=True)
        on, off = render.mask_materials()
        for obj in scene.objects:
            if obj.type == "MESH":
                for slot in range(len(obj.data.materials)):
                    obj.data.materials[slot] = off
        mask = Path(tmp) / "mask.png"
        scene.render.filepath = str(mask)
        scene.cycles.samples = 4
        bpy.ops.render.render(write_still=True)
        base, _team = postprocess.process_frame(color, mask, ss, "negro")
    target.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(base, "RGBA").save(target, optimize=True)
    print(f"{icon_id}: {target.relative_to(ROOT)}")


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="rehace también los que ya existen")
    parser.add_argument("--only", default=None, help="id de un único icono")
    args = parser.parse_args(argv)
    for icon_id, build in ICONS.items():
        if args.only and icon_id != args.only:
            continue
        target = OUT / f"{icon_id}.png"
        if target.exists() and not args.force:
            print(f"{icon_id}: ya existe (con --force se rehace)")
            continue
        make(icon_id, build, target)


if __name__ == "__main__":
    main()
