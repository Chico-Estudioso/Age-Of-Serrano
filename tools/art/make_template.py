"""Genera la plantilla de personaje: un humano de cajas con skin al estilo Minecraft.

Escribe en art/<id>/modelo/:
  - skin.png (64 x 64, distribución de una skin de Minecraft), solo si no existe;
  - <id>.bbmodel: proyecto de Blockbench con las cajas, la skin y las animaciones;
  - <id>.gltf + <id>.bin: lo mismo exportado a glTF, que es lo que lee el render.

El color de equipo se pinta en magenta. Animaciones: "andar" y "reposo".
Coordenadas como en Blockbench: píxeles, Y hacia arriba y el personaje mirando al
norte (-Z); por eso su asset.json lleva "rotation": 180.

La skin se puede repintar con cualquier editor de píxeles sin volver a ejecutar
este script: el glTF solo apunta a skin.png.

Uso (con bpy, ver docs/ART_PIPELINE.md): python tools/art/make_template.py [--id aldeano]
"""

import argparse
import base64
import json
import math
import sys
import uuid
from pathlib import Path

import bpy  # antes que bmesh: es bpy quien lo registra
import bmesh
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SKIN = 64

# (nombre, desde, hasta, pivote, origen en la skin), en píxeles de Blockbench.
# Mirando al norte (-Z), la derecha del personaje queda al este (+X).
PARTS = [
    ("cabeza", (-4, 24, -4), (4, 32, 4), (0, 24, 0), (0, 0)),
    ("cuerpo", (-4, 12, -2), (4, 24, 2), (0, 24, 0), (16, 16)),
    ("brazo_der", (4, 12, -2), (8, 24, 2), (6, 22, 0), (40, 16)),
    ("brazo_izq", (-8, 12, -2), (-4, 24, 2), (-6, 22, 0), (32, 48)),
    ("pierna_der", (0, 0, -2), (4, 12, 2), (2, 12, 0), (0, 16)),
    ("pierna_izq", (-4, 0, -2), (0, 12, 2), (-2, 12, 0), (16, 48)),
]

# Animaciones: grados de giro sobre el eje X por pieza en cada clave (segundos).
ANIMATIONS = {
    "andar": {
        "length": 0.8,
        "keys": [
            (0.0, {"pierna_der": 30, "pierna_izq": -30, "brazo_der": -25, "brazo_izq": 25}),
            (0.4, {"pierna_der": -30, "pierna_izq": 30, "brazo_der": 25, "brazo_izq": -25}),
            (0.8, {"pierna_der": 30, "pierna_izq": -30, "brazo_der": -25, "brazo_izq": 25}),
        ],
    },
    "reposo": {
        "length": 1.0,
        "keys": [
            (0.0, {"brazo_der": 0, "brazo_izq": 0, "cabeza": 0}),
            (0.5, {"brazo_der": -4, "brazo_izq": -4, "cabeza": 3}),
            (1.0, {"brazo_der": 0, "brazo_izq": 0, "cabeza": 0}),
        ],
    },
}


def box_uv(origin, size):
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


def face_corners(a, b):
    """Esquinas de cada cara vistas desde fuera: abajo-izq, abajo-der, arriba-der, arriba-izq."""
    x0, y0, z0 = a
    x1, y1, z1 = b
    return {
        "north": [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)],
        "south": [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
        "east": [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)],
        "west": [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)],
        "up": [(x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)],
        "down": [(x1, y0, z1), (x0, y0, z1), (x0, y0, z0), (x1, y0, z0)],
    }


def to_blender(p):
    """Píxeles de Blockbench (Y arriba) a unidades de Blender (Z arriba), como hace glTF."""
    x, y, z = p
    return (x / 16, -z / 16, y / 16)


def paint_skin(path: Path) -> None:
    """Skin de ejemplo: piel, pelo, túnica de equipo (magenta), calzas y botas."""
    img = np.zeros((SKIN, SKIN, 4), dtype=np.uint8)

    def fill(rect, rgb):
        x0, y0, x1, y1 = rect
        img[y0:y1, x0:x1, :3] = rgb
        img[y0:y1, x0:x1, 3] = 255

    skin, hair, eyes = (214, 168, 106), (92, 58, 34), (27, 31, 42)
    team, team_dark = (255, 0, 255), (176, 0, 176)
    pants, boots, belt = (74, 81, 98), (59, 36, 22), (138, 90, 53)
    head = box_uv((0, 0), (8, 8, 8))
    for face, rect in head.items():
        fill(rect, hair if face in ("up", "south") else skin)
    fx, fy = head["north"][:2]
    fill((fx, fy, fx + 8, fy + 2), hair)  # flequillo
    fill((fx + 1, fy + 4, fx + 3, fy + 5), eyes)
    fill((fx + 5, fy + 4, fx + 7, fy + 5), eyes)
    for face in ("east", "west"):
        x, y = head[face][:2]
        fill((x, y, x + 8, y + 3), hair)
    for face, rect in box_uv((16, 16), (8, 12, 4)).items():
        fill(rect, team)
        x0, y0, x1, y1 = rect
        if face not in ("up", "down"):
            fill((x0, y0 + 9, x1, y0 + 10), belt)  # cinturón
            fill((x0, y0 + 10, x1, y1), team_dark)  # faldón
    for origin in ((40, 16), (32, 48)):
        for face, rect in box_uv(origin, (4, 12, 4)).items():
            x0, y0, x1, y1 = rect
            fill(rect, team if face == "up" else skin)
            if face not in ("up", "down"):
                fill((x0, y0, x1, y0 + 5), team)  # manga
    for origin in ((0, 16), (16, 48)):
        for face, rect in box_uv(origin, (4, 12, 4)).items():
            x0, y0, x1, y1 = rect
            fill(rect, boots if face == "down" else pants)
            if face not in ("up", "down"):
                fill((x0, y0 + 8, x1, y1), boots)
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(img, "RGBA").save(path)


def build_blender(skin_path: Path, name: str) -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 24
    mat = bpy.data.materials.new("skin")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 1.0
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(skin_path))
    tex.interpolation = "Closest"  # pixel art: sin suavizar
    mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

    root = bpy.data.objects.new(name, None)
    scene.collection.objects.link(root)
    objects = {}
    for part, a, b, pivot, origin in PARTS:
        size = tuple(b[i] - a[i] for i in range(3))
        rects = box_uv(origin, size)
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        px, py, pz = to_blender(pivot)
        for face_name, corners in face_corners(a, b).items():
            verts = []
            for corner in corners:
                x, y, z = to_blender(corner)
                verts.append(bm.verts.new((x - px, y - py, z - pz)))
            face = bm.faces.new(verts)
            x0, y0, x1, y1 = rects[face_name]
            for loop, (u, v) in zip(face.loops, [(x0, y1), (x1, y1), (x1, y0), (x0, y0)]):
                loop[uv_layer].uv = (u / SKIN, 1 - v / SKIN)
        mesh = bpy.data.meshes.new(part)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(part, mesh)
        obj.data.materials.append(mat)
        obj.location = (px, py, pz)
        obj.parent = root
        scene.collection.objects.link(obj)
        objects[part] = obj

    for anim, spec in ANIMATIONS.items():
        for part in {p for _, pose in spec["keys"] for p in pose}:
            obj = objects[part]
            obj.animation_data_create()
            action = bpy.data.actions.new(f"{anim}_{part}")
            obj.animation_data.action = action
            for t, pose in spec["keys"]:
                obj.rotation_euler = (math.radians(pose.get(part, 0)), 0, 0)
                obj.keyframe_insert("rotation_euler", frame=1 + t * scene.render.fps)
            track = obj.animation_data.nla_tracks.new()
            track.name = anim
            track.strips.new(anim, 1, action)
            obj.animation_data.action = None
            obj.rotation_euler = (0, 0, 0)


def stable_id(*parts: str) -> str:
    """Identificador fijo para que el .bbmodel no cambie cada vez que se genera."""
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "/".join(parts)))


def bbmodel(name: str, skin_path: Path) -> dict:
    """Proyecto de Blockbench (modelo genérico, UV de caja) con las mismas cajas y animaciones."""
    elements, outliner, bones = [], [], {}
    for part, a, b, pivot, origin in PARTS:
        size = tuple(b[i] - a[i] for i in range(3))
        cube_id, group_id = stable_id(name, part, "cubo"), stable_id(name, part, "grupo")
        elements.append(
            {
                "name": part,
                "box_uv": True,
                "rescale": False,
                "locked": False,
                "from": list(a),
                "to": list(b),
                "autouv": 0,
                "color": 0,
                "origin": list(pivot),
                "uv_offset": list(origin),
                "faces": {f: {"uv": list(r), "texture": 0} for f, r in box_uv(origin, size).items()},
                "type": "cube",
                "uuid": cube_id,
            }
        )
        outliner.append(
            {
                "name": part,
                "origin": list(pivot),
                "color": 0,
                "uuid": group_id,
                "export": True,
                "isOpen": True,
                "locked": False,
                "visibility": True,
                "autouv": 0,
                "children": [cube_id],
            }
        )
        bones[part] = group_id
    animations = []
    for anim, spec in ANIMATIONS.items():
        animators = {}
        for part in sorted({p for _, pose in spec["keys"] for p in pose}):
            keyframes = [
                {
                    "channel": "rotation",
                    "data_points": [{"x": str(pose.get(part, 0)), "y": "0", "z": "0"}],
                    "uuid": stable_id(name, anim, part, str(t)),
                    "time": t,
                    "color": -1,
                    "interpolation": "linear",
                }
                for t, pose in spec["keys"]
            ]
            animators[bones[part]] = {"name": part, "type": "bone", "keyframes": keyframes}
        animations.append(
            {
                "uuid": stable_id(name, anim),
                "name": anim,
                "loop": "loop",
                "override": False,
                "length": spec["length"],
                "snapping": 24,
                "animators": animators,
            }
        )
    data = base64.b64encode(skin_path.read_bytes()).decode("ascii")
    return {
        "meta": {"format_version": "4.10", "model_format": "free", "box_uv": True},
        "name": name,
        "resolution": {"width": SKIN, "height": SKIN},
        "elements": elements,
        "outliner": outliner,
        "textures": [
            {
                "name": "skin.png",
                "relative_path": "skin.png",
                "id": "0",
                "width": SKIN,
                "height": SKIN,
                "uv_width": SKIN,
                "uv_height": SKIN,
                "render_mode": "default",
                "uuid": stable_id(name, "skin"),
                "source": f"data:image/png;base64,{data}",
            }
        ],
        "animations": animations,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--id", default="aldeano")
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    args = parser.parse_args(argv)
    folder = ROOT / "art" / args.id / "modelo"
    skin_path = folder / "skin.png"
    if not skin_path.exists():
        paint_skin(skin_path)

    build_blender(skin_path, args.id)
    bpy.ops.export_scene.gltf(
        filepath=str(folder / f"{args.id}.gltf"),
        export_format="GLTF_SEPARATE",
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_image_format="AUTO",
    )
    (folder / f"{args.id}.bbmodel").write_text(
        json.dumps(bbmodel(args.id, skin_path), indent=1, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(f"{args.id}: {folder.relative_to(ROOT)} (.gltf, .bbmodel y skin.png)")


if __name__ == "__main__":
    main()
