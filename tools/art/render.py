"""Renderiza los assets de art/<id>/asset.json a PNG por dirección y fotograma.

Cámara ortográfica fija en isométrica 2:1 (inclinación 60°, giro 45°). Para cada
fotograma saca dos imágenes a resolución x`supersample`:
  - <n>.color.png: color con luz y fondo transparente.
  - <n>.mask.png: máscaras: en rojo, el color del equipo; en verde, el metal de las armas y la armadura.

Antes de dibujar, viste cada modelo (finish.py): formas redondeadas, texturas y luz.

Uso (con bpy instalado, ver docs/ART_PIPELINE.md):
  python tools/art/render.py [--out art-source/renders] [--scale 1] [--only soldado]
También funciona dentro de Blender: blender -b -P tools/art/render.py -- [opciones]
"""

import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import finish  # noqa: E402
import gltf  # noqa: E402
import models  # noqa: E402
from assets import ART, load_assets  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
CONFIG = json.loads((ROOT / "tools/art/config.json").read_text(encoding="utf-8"))

# Giro del modelo (grados) para que mire hacia cada dirección de pantalla.
FACING = {"S": 45, "SO": 0, "O": -45, "NO": -90, "N": -135, "NE": -180, "E": 135, "SE": 90}


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default=str(ROOT / "art-source/renders"))
    parser.add_argument("--scale", type=float, default=1.0, help="multiplica el tamaño de celda")
    parser.add_argument("--only", default=None, help="id de un único asset")
    return parser.parse_args(argv)


def reset_scene() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    models._materials.clear()
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    # Solo hay luz directa y cada píxel sale de 16 (supersample): con 8 muestras no queda grano que
    # la cuantización a paleta convierta en moteado, y va unas cuatro veces más rápido.
    scene.cycles.samples = 8
    scene.cycles.use_denoising = False
    scene.cycles.use_adaptive_sampling = False
    # Entre fotogramas solo se mueven los huesos: lo demás de la escena se aprovecha.
    scene.render.use_persistent_data = True
    scene.cycles.max_bounces = 2
    scene.cycles.filter_width = 1.0
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"

    world = bpy.data.worlds.new("mundo")
    world.use_nodes = True
    # Sin luz ambiente: da degradados que la paleta convierte en bandas.
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.0
    scene.world = world

    # Luz principal desde arriba a la izquierda de la pantalla, con sombras.
    sun = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
    sun.data.energy = 3.2
    sun.data.angle = math.radians(2)
    sun.rotation_euler = Euler((math.radians(40), 0, math.radians(-20)))
    scene.collection.objects.link(sun)
    # Relleno suave desde la cámara y sin sombras: cada cara queda de un tono plano.
    fill = bpy.data.objects.new("relleno", bpy.data.lights.new("relleno", "SUN"))
    fill.data.energy = 1.4
    fill.data.use_shadow = False
    fill.rotation_euler = Euler((math.radians(60), 0, math.radians(45)))
    scene.collection.objects.link(fill)
    return scene


def setup_camera(scene, cell_w: int, cell_h: int, anchor, ss: int, scale: float) -> None:
    """El encuadre sale de la celda base; `scale` solo sube la resolución (más píxeles por casilla)."""
    cam = bpy.data.objects.new("camara", bpy.data.cameras.new("camara"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    cam.rotation_euler = Euler((math.radians(60), 0, math.radians(45)))
    view = cam.rotation_euler.to_matrix() @ Vector((0, 0, -1))
    cam.location = -view * 20
    cam.data.clip_end = 100

    px_per_unit = CONFIG["tileWidth"] / math.sqrt(2)
    longest = max(cell_w, cell_h)
    cam.data.ortho_scale = longest / px_per_unit
    # Desplaza el encuadre para que el origen (los pies) caiga en el ancla.
    cam.data.shift_x = -(anchor[0] - 0.5) * cell_w / longest
    cam.data.shift_y = (anchor[1] - 0.5) * cell_h / longest

    scene.render.resolution_x = round(cell_w * scale) * ss
    scene.render.resolution_y = round(cell_h * scale) * ss
    scene.render.resolution_percentage = 100


def frame_objects(scene) -> None:
    """Dibuja solo el recuadro que ocupa la figura: lo vacío también cuesta tiempo. El resultado es
    el mismo, porque la imagen sigue midiendo lo que la celda."""
    bpy.context.view_layer.update()
    camera = scene.camera
    spots = [
        world_to_camera_view(scene, camera, obj.matrix_world @ Vector(corner))
        for obj in scene.objects
        if obj.type == "MESH" and not obj.hide_render
        for corner in obj.bound_box
    ]
    render = scene.render
    render.use_border = True
    render.use_crop_to_border = False
    margin_x, margin_y = 4 / render.resolution_x, 4 / render.resolution_y
    render.border_min_x = max(0.0, min(s.x for s in spots) - margin_x)
    render.border_max_x = min(1.0, max(s.x for s in spots) + margin_x)
    render.border_min_y = max(0.0, min(s.y for s in spots) - margin_y)
    render.border_max_y = min(1.0, max(s.y for s in spots) + margin_y)


def mask_materials():
    on = bpy.data.materials.new("mascara_on")
    off = bpy.data.materials.new("mascara_off")
    metal = bpy.data.materials.new("mascara_metal")
    for mat, value in ((on, (1, 0, 0, 1)), (off, (0, 0, 0, 1)), (metal, (0, 1, 0, 1))):
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        nodes.clear()
        emission = nodes.new("ShaderNodeEmission")
        emission.inputs["Color"].default_value = value
        output = nodes.new("ShaderNodeOutputMaterial")
        mat.node_tree.links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return on, off, metal


def render_asset(asset: dict, out_dir: Path, scale: float) -> int:
    scene = reset_scene()
    ss = CONFIG["supersample"]
    cell_w, cell_h = asset["cell"]
    setup_camera(scene, cell_w, cell_h, asset["anchor"], ss, scale)
    root = models.empty("root", (0, 0, 0), None)
    source = asset["source"]
    if source["kind"] == "gltf":
        pose = gltf.load(asset, ART, root)
        # Solo luz directa: las caras grandes de una textura plana quedan de un tono
        # sin el grano de los rebotes, que la paleta convertiría en moteado.
        scene.cycles.max_bounces = 0
    else:
        pose = models.MODELS[source["model"]](root)
    is_gltf = source["kind"] == "gltf"
    finish.finish_scene(
        scene,
        root,
        front=1 if is_gltf else -1,
        unit=source.get("scale", 1.0) if is_gltf else 1.0,
        still=asset["type"] != "unit",
    )
    directions = asset.get("directions", CONFIG["directions"])

    jobs = []
    for anim, spec in asset["animations"].items():
        for direction in directions:
            for frame in range(spec["frames"]):
                jobs.append((anim, spec["frames"], direction, frame))

    def run(kind: str) -> None:
        for anim, total, direction, frame in jobs:
            facing = asset.get("fixedFacing", FACING[direction])
            root.rotation_euler = (0, 0, math.radians(facing))
            pose(anim, frame, total)
            frame_objects(scene)
            target = out_dir / asset["id"] / anim / direction / f"{frame}.{kind}.png"
            target.parent.mkdir(parents=True, exist_ok=True)
            scene.render.filepath = str(target)
            bpy.ops.render.render(write_still=True)

    run("color")

    # Segunda pasada: máscaras del equipo y del metal, con materiales emisivos y sin luz.
    on, off, metal = mask_materials()
    for obj in scene.objects:
        if obj.type != "MESH":
            continue
        for slot, mat in enumerate(obj.data.materials):
            if mat is not None and mat.get("team_mask"):
                obj.data.materials[slot] = gltf.mask_material(mat, off)
            else:
                shiny = mat is not None and mat.get("acero")
                obj.data.materials[slot] = on if mat is not None and mat.get("team") else metal if shiny else off
    scene.cycles.samples = 4
    scene.cycles.use_denoising = False
    run("mask")
    return len(jobs)


def main() -> None:
    args = parse_args()
    out_dir = Path(args.out)
    for asset in load_assets():
        if args.only and asset["id"] != args.only:
            continue
        if asset["source"]["kind"] == "sprites":
            # Los assets dibujados a mano no se renderizan.
            continue
        count = render_asset(asset, out_dir, args.scale)
        print(f"{asset['id']}: {count} fotogramas x 2 pasadas -> {out_dir / asset['id']}")


if __name__ == "__main__":
    main()
