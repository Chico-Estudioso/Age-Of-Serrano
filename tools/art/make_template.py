"""Genera las plantillas de cajas con skin al estilo Minecraft (tools/art/templates.py).

Para cada plantilla escribe en art/<id>/modelo/:
  - skin.png: la skin de ejemplo, solo si no existe (nunca pisa lo que se haya pintado);
  - guia.png: la skin en grande con el nombre de cada caja y cara, para saber qué se pinta dónde;
  - <id>.bbmodel: proyecto de Blockbench con las cajas, la skin y las animaciones;
  - <id>.gltf + <id>.bin: lo mismo exportado a glTF, que es lo que lee el render.

El color de equipo se pinta en magenta. Coordenadas como en Blockbench: píxeles,
Y hacia arriba y el modelo mirando al norte (-Z); por eso su asset.json lleva
"rotation": 180.

La skin se puede repintar con cualquier editor de píxeles sin volver a ejecutar
este script: el glTF solo apunta a skin.png.

Uso (con bpy, ver docs/ART_PIPELINE.md):
  python tools/art/make_template.py            (todas)
  python tools/art/make_template.py --id arbol (solo una)
"""

import argparse
import base64
import json
import math
import sys
import unicodedata
import uuid
from pathlib import Path

import bpy  # antes que bmesh: es bpy quien lo registra
import bmesh
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from templates import FACE_NAMES, TEMPLATES, VISIBLE_FIXED, Skin, Template, box_uv, example_skin  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]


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


def build_blender(template: Template, uvs: dict, skin_size, skin_path: Path, name: str) -> None:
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

    width, height = skin_size
    root = bpy.data.objects.new(name, None)
    scene.collection.objects.link(root)
    objects = {}
    pivots = {}
    for part in template.parts:
        rects = box_uv(uvs[part.name], part.size)
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        px, py, pz = to_blender(part.origin)
        for face_name, corners in face_corners(part.start, part.end).items():
            verts = []
            for corner in corners:
                x, y, z = to_blender(corner)
                verts.append(bm.verts.new((x - px, y - py, z - pz)))
            face = bm.faces.new(verts)
            x0, y0, x1, y1 = rects[face_name]
            for loop, (u, v) in zip(face.loops, [(x0, y1), (x1, y1), (x1, y0), (x0, y0)]):
                loop[uv_layer].uv = (u / width, 1 - v / height)
        mesh = bpy.data.meshes.new(part.name)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(part.name, mesh)
        obj.data.materials.append(mat)
        if part.parent:
            # Cuelga de su pieza madre: se coloca respecto a su punto de giro.
            qx, qy, qz = pivots[part.parent]
            obj.location = (px - qx, py - qy, pz - qz)
            obj.parent = objects[part.parent]
        else:
            obj.location = (px, py, pz)
            obj.parent = root
        scene.collection.objects.link(obj)
        objects[part.name] = obj
        pivots[part.name] = (px, py, pz)

    for anim, spec in template.animations.items():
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


def bbmodel(template: Template, uvs: dict, skin_size, name: str, skin_path: Path) -> dict:
    """Proyecto de Blockbench (modelo genérico, UV de caja) con las mismas cajas y animaciones."""
    elements, groups, bones = [], {}, {}
    for part in template.parts:
        cube_id, group_id = stable_id(name, part.name, "cubo"), stable_id(name, part.name, "grupo")
        elements.append(
            {
                "name": part.name,
                "box_uv": True,
                "rescale": False,
                "locked": False,
                "from": list(part.start),
                "to": list(part.end),
                "autouv": 0,
                "color": 0,
                "origin": list(part.origin),
                "uv_offset": list(uvs[part.name]),
                "faces": {f: {"uv": list(r), "texture": 0} for f, r in box_uv(uvs[part.name], part.size).items()},
                "type": "cube",
                "uuid": cube_id,
            }
        )
        groups[part.name] = {
            "name": part.name,
            "origin": list(part.origin),
            "color": 0,
            "uuid": group_id,
            "export": True,
            "isOpen": True,
            "locked": False,
            "visibility": True,
            "autouv": 0,
            "children": [cube_id],
        }
        bones[part.name] = group_id
    # Las piezas que cuelgan de otra van dentro de su grupo, como los huesos de Blockbench.
    outliner = []
    for part in template.parts:
        if part.parent:
            groups[part.parent]["children"].append(groups[part.name])
        else:
            outliner.append(groups[part.name])
    animations = []
    for anim, spec in template.animations.items():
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
    width, height = skin_size
    data = base64.b64encode(skin_path.read_bytes()).decode("ascii")
    return {
        "meta": {"format_version": "4.10", "model_format": "free", "box_uv": True},
        "name": name,
        "resolution": {"width": width, "height": height},
        "elements": elements,
        "outliner": outliner,
        "textures": [
            {
                "name": "skin.png",
                "relative_path": "skin.png",
                "id": "0",
                "width": width,
                "height": height,
                "uv_width": width,
                "uv_height": height,
                "render_mode": "default",
                "uuid": stable_id(name, "skin"),
                "source": f"data:image/png;base64,{data}",
            }
        ],
        "animations": animations,
    }


def _font(size: int) -> tuple[ImageFont.ImageFont, bool]:
    """Una fuente con tildes y eñes si la hay; si no, la de Pillow (sin tildes)."""
    for name in ("DejaVuSans-Bold.ttf", "arialbd.ttf", "Arial Bold.ttf", "Arial.ttf", "Helvetica.ttc"):
        try:
            return ImageFont.truetype(name, size), True
        except OSError:
            continue
    return ImageFont.load_default(size=size), False


def guide(template: Template, uvs: dict, skin_size, skin_path: Path, name: str, out: Path) -> None:
    """La skin ampliada con el nombre de cada caja y cara. En lo que no gira (edificios,
    árboles…), las caras que nunca se ven en el juego salen oscurecidas."""
    width, height = skin_size
    zoom = max(4, 1024 // width)
    skin = Image.open(skin_path).convert("RGBA").resize((width * zoom, height * zoom), Image.NEAREST)
    checker = Image.new("RGBA", skin.size, (200, 200, 200, 255))
    draw_checker = ImageDraw.Draw(checker)
    for y in range(0, skin.size[1], zoom):
        for x in range(0, skin.size[0], zoom):
            if (x // zoom + y // zoom) % 2:
                draw_checker.rectangle((x, y, x + zoom - 1, y + zoom - 1), fill=(225, 225, 225, 255))
    image = Image.alpha_composite(checker, skin)
    shade = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw_shade = ImageDraw.Draw(shade)
    small, accents = _font(max(11, min(16, zoom * 2)))
    big, _ = _font(max(13, min(20, zoom * 3)))

    def text(s: str) -> str:
        if accents:
            return s
        return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii")

    faces, names, numbered = [], [], []
    for part in template.parts:
        w, h, d = part.size
        for face, (x0, y0, x1, y1) in box_uv(uvs[part.name], part.size).items():
            if x1 <= x0 or y1 <= y0:
                continue
            box = (x0 * zoom, y0 * zoom, x1 * zoom - 1, y1 * zoom - 1)
            if template.fixed and face not in VISIBLE_FIXED:
                draw_shade.rectangle(box, fill=(20, 24, 32, 170))
            faces.append((box, text(FACE_NAMES[face])))
        u, v = uvs[part.name]
        label = text(part.name.replace("_", " "))
        # El nombre va en la esquina vacía de la cruz si cabe; si no, un número y la lista abajo.
        if big.getlength(label) + 6 <= (d + w) * zoom and d * zoom >= big.size + 4:
            names.append(((u * zoom + 3, v * zoom + 2), label))
        else:
            numbered.append(((u * zoom + 1, v * zoom + d * zoom - small.size - 2), label))
    image = Image.alpha_composite(image, shade)
    draw = ImageDraw.Draw(image)
    for box, word in faces:
        draw.rectangle(box, outline=(15, 18, 24, 255), width=1)
        if box[2] - box[0] >= draw.textlength(word, font=small) + 6 and box[3] - box[1] >= small.size + 4:
            center = ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)
            draw.text(center, word, font=small, fill=(255, 255, 255, 255), anchor="mm",
                      stroke_width=2, stroke_fill=(15, 18, 24, 255))
    for (x, y), word in names:
        draw.text((x, y), word, font=big, fill=(255, 230, 120, 255), stroke_width=2, stroke_fill=(15, 18, 24, 255))
    for k, ((x, y), _) in enumerate(numbered, start=1):
        draw.text((x, y), str(k), font=small, fill=(255, 230, 120, 255), stroke_width=2, stroke_fill=(15, 18, 24, 255))

    lines = [
        f"{name}: skin de {width} x {height} píxeles. Cada caja se despliega en una cruz:",
        "arriba y abajo en la fila de encima; delante, los lados y detrás debajo.",
        "Lo magenta se pinta del color de cada jugador.",
    ]
    if template.fixed:
        lines.append("Lo oscurecido no se ve en el juego: no hace falta pintarlo.")
    # Lista de las piezas numeradas, en líneas que quepan a lo ancho.
    entries = [f"{k} = {label}" for k, (_, label) in enumerate(numbered, start=1)]
    line = ""
    for entry in entries:
        candidate = f"{line}   {entry}" if line else entry
        if small.getlength(text(candidate)) > image.width - 16:
            lines.append(line)
            candidate = entry
        line = candidate
    if line:
        lines.append(line)
    line_h = small.size + 6
    legend = Image.new("RGBA", (image.width, line_h * len(lines) + 12), (27, 31, 42, 255))
    draw_legend = ImageDraw.Draw(legend)
    for k, line in enumerate(lines):
        draw_legend.text((8, 6 + k * line_h), text(line), font=small, fill=(244, 241, 232, 255))
    sheet = Image.new("RGBA", (image.width, image.height + legend.height))
    sheet.paste(image, (0, 0))
    sheet.paste(legend, (0, image.height))
    sheet.convert("RGB").save(out, optimize=True)


def make(template_id: str) -> None:
    template, _ = TEMPLATES[template_id]
    skin = Skin(template)
    folder = ROOT / "art" / template_id / "modelo"
    folder.mkdir(parents=True, exist_ok=True)
    skin_path = folder / "skin.png"
    if not skin_path.exists():
        Image.fromarray(example_skin(template_id), "RGBA").save(skin_path)
    size = Image.open(skin_path).size
    if size != skin.size:
        raise SystemExit(
            f"{template_id}: skin.png mide {size[0]} x {size[1]} y la plantilla espera "
            f"{skin.size[0]} x {skin.size[1]}. Bórrala para generar una nueva o ajusta la plantilla."
        )

    build_blender(template, skin.uvs, skin.size, skin_path, template_id)
    bpy.ops.export_scene.gltf(
        filepath=str(folder / f"{template_id}.gltf"),
        export_format="GLTF_SEPARATE",
        export_animations=bool(template.animations),
        export_animation_mode="NLA_TRACKS",
        export_image_format="AUTO",
    )
    (folder / f"{template_id}.bbmodel").write_text(
        json.dumps(bbmodel(template, skin.uvs, skin.size, template_id, skin_path), indent=1, ensure_ascii=False)
        + "\n",
        encoding="utf-8",
    )
    guide(template, skin.uvs, skin.size, skin_path, template_id, folder / "guia.png")
    print(f"{template_id}: {folder.relative_to(ROOT)} (.gltf, .bbmodel, skin.png y guia.png)")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--id", default=None, help="solo esta plantilla (por defecto, todas)")
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    args = parser.parse_args(argv)
    if args.id and args.id not in TEMPLATES:
        raise SystemExit(f"No hay plantilla «{args.id}». Hay: {', '.join(TEMPLATES)}")
    for template_id in [args.id] if args.id else TEMPLATES:
        make(template_id)


if __name__ == "__main__":
    main()
