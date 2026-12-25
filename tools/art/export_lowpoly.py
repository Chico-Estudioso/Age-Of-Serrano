"""Pasa un modelo low poly de tools/art/models.py a Blockbench, para editarlo a mano.

Escribe en art/<id>/modelo/:
  - <id>.bbmodel: proyecto de Blockbench (modelo genérico) con las mallas, los huesos
    (grupos que giran), las animaciones y una textura de un solo color por cada color;
  - <id>.gltf: lo mismo en glTF, con todo dentro del archivo: es lo que lee el render;
y cambia art/<id>/asset.json para que el render lea ese glTF. A partir de ahí manda lo que
se haga en Blockbench: el modelo de models.py solo es el punto de partida.

Medidas como en Blockbench: píxeles, Y hacia arriba y el modelo mirando al norte (-Z).
1 casilla = 64 píxeles, así que en glTF (16 píxeles por unidad) el asset lleva "scale": 0.25
y, por mirar al norte, "rotation": 180. El color de equipo es la textura magenta.

No pisa un modelo que ya exista: con --force lo rehace desde models.py y se pierde lo editado.

Uso (con bpy, ver docs/ART_PIPELINE.md):
  python tools/art/export_lowpoly.py --id aldeano [--force]
  python tools/art/export_lowpoly.py --all [--force]
  python tools/art/export_lowpoly.py --plantilla   (docs/artistas/plantilla-low-poly.bbmodel)
"""

import argparse
import base64
import io
import json
import math
import sys
import tempfile
import uuid
from pathlib import Path

import bpy  # antes que bmesh y models: es bpy quien registra bmesh
import bmesh
from mathutils import Euler, Matrix, Quaternion, Vector
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import models  # noqa: E402
from assets import ART, ROOT, load_assets  # noqa: E402

PX = 64  # píxeles de Blockbench por casilla
UNIT = 16  # píxeles por unidad de glTF (lo que usa Blockbench al exportar)
TEXTURE = 16  # cada color es una textura de 16 x 16 de ese color
# Magenta del equipo: el render lo cambia por un gris igual que el de los modelos de código.
TEAM = (231, 0, 231)

# De Blender (Z arriba, el modelo mira a -Y) a Blockbench (Y arriba, mira al norte, -Z).
TO_BB = Matrix(((-1, 0, 0), (0, 0, 1), (0, 1, 0)))
# De Blockbench a Blender, igual que al importar un glTF de Blockbench (el giro lo pone asset.json).
FROM_BB = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))


def stable_id(*parts: str) -> str:
    """Identificador fijo para que el .bbmodel no cambie cada vez que se genera."""
    return str(uuid.uuid5(uuid.NAMESPACE_URL, "/".join(parts)))


def face_corners(a, b):
    """Esquinas de cada cara de una caja vistas desde fuera: abajo-izq, abajo-der, arriba-der, arriba-izq."""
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


def r(values, digits=4):
    return [round(v, digits) + 0.0 for v in values]


def srgb_hex(mat: bpy.types.Material) -> tuple[int, int, int]:
    """Color sRGB de 8 bits de un material de models.py (el inverso de models.srgb)."""
    if mat.get("team"):
        return TEAM
    out = []
    for c in mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value[:3]:
        s = c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
        out.append(round(min(max(s, 0.0), 1.0) * 255))
    return (out[0], out[1], out[2])


def texture_png(rgb: tuple[int, int, int]) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGBA", (TEXTURE, TEXTURE), (*rgb, 255)).save(buffer, format="PNG")
    return buffer.getvalue()


def bb_point(v: Vector) -> Vector:
    return (TO_BB @ v) * PX


def bb_rotation(euler: Euler) -> list[float]:
    """Giro de Blender a Blockbench (grados; Blockbench gira en orden ZYX, como el XYZ de Blender)."""
    matrix = TO_BB @ euler.to_matrix() @ TO_BB.transposed()
    return [math.degrees(a) for a in matrix.to_euler("XYZ")]


def planar(face) -> bool:
    """¿Están todos los vértices de la cara en el mismo plano?"""
    a, b, c = (v.co for v in face.verts[:3])
    normal = (b - a).cross(c - a)
    if normal.length < 1e-9:
        return False
    normal.normalize()
    return all(abs((v.co - a).dot(normal)) < 1e-4 for v in face.verts[3:])


def bones_of(root) -> list:
    """Los huesos (vacíos de models.py) de padres a hijos, en orden alfabético."""
    out = []

    def walk(obj):
        for child in sorted(obj.children, key=lambda o: o.name):
            if child.type == "EMPTY":
                out.append(child)
            walk(child)

    walk(root)
    return out


def bone_of(obj, root):
    parent = obj.parent
    while parent is not None and parent is not root and parent.type != "EMPTY":
        parent = parent.parent
    return None if parent is root else parent


def capture(asset: dict, model: str) -> dict:
    """Construye el modelo de models.py y lo describe como Blockbench: huesos, mallas y animaciones."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    models._materials.clear()
    root = models.empty("root", (0, 0, 0), None)
    pose = models.MODELS[model](root)
    bpy.context.view_layer.update()

    bones = bones_of(root)
    meshes = sorted((o for o in root.children_recursive if o.type == "MESH"), key=lambda o: o.name)
    rest = {b.name: (b.location.copy(), b.rotation_euler.copy(), b.scale.copy()) for b in bones}
    for b in bones:
        if any(abs(a) > 1e-9 for a in b.rotation_euler) or any(abs(s - 1) > 1e-9 for s in b.scale):
            raise SystemExit(f"{asset['id']}: el hueso «{b.name}» tiene que empezar sin giro y a escala 1")
    still = {m.name: m.matrix_basis.copy() for m in meshes}

    textures, texture_index = [], {}
    elements = []
    for obj in meshes:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        # Blockbench solo tiene caras de 3 y 4 vértices. Las de 4 que no son planas se
        # parten aquí: si no, Blockbench y Blender las partirían por diagonales distintas.
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4 or not planar(f)])
        bm.verts.index_update()
        origin = bb_point(obj.matrix_world.translation)
        world = obj.matrix_world
        vertices = {f"v{k}": r(bb_point(world @ v.co) - origin) for k, v in enumerate(bm.verts)}
        faces = {}
        for k, face in enumerate(bm.faces):
            mat = obj.data.materials[face.material_index]
            if mat.name not in texture_index:
                texture_index[mat.name] = len(textures)
                textures.append((mat.name, srgb_hex(mat)))
            keys = [f"v{v.index}" for v in face.verts]
            corners = [(0, 0), (TEXTURE, 0), (TEXTURE, TEXTURE), (0, TEXTURE)]
            if len(keys) == 3:
                corners = [(0, 0), (TEXTURE, 0), (TEXTURE / 2, TEXTURE)]
            faces[f"f{k}"] = {
                "uv": {key: list(uv) for key, uv in zip(keys, corners)},
                "vertices": keys,
                "texture": texture_index[mat.name],
            }
        bm.free()
        bone = bone_of(obj, root)
        elements.append(
            {"name": obj.name, "origin": r(origin), "bone": bone.name if bone else None, "vertices": vertices, "faces": faces}
        )

    groups = []
    for b in bones:
        parent = bone_of(b, root)
        groups.append(
            {"name": b.name, "origin": r(bb_point(b.matrix_world.translation)), "parent": parent.name if parent else None}
        )

    animations = []
    for anim, spec in asset["animations"].items():
        frames, fps = spec["frames"], spec["fps"]
        samples = {b.name: [] for b in bones}
        for b in bones:
            b.location, b.rotation_euler, b.scale = rest[b.name]
        for frame in range(frames):
            pose(anim, frame, frames)
            for b in bones:
                samples[b.name].append((b.location.copy(), b.rotation_euler.copy(), b.scale.copy()))
            for obj in meshes:
                if obj.matrix_basis != still[obj.name] or obj.hide_render:
                    raise SystemExit(
                        f"{asset['id']}: «{obj.name}» se mueve o se esconde en «{anim}»; "
                        "en models.py solo se pueden animar los vacíos (huesos)"
                    )
        tracks = {}
        for b in bones:
            loc0, _, _ = rest[b.name]
            # El último fotograma repite el primero: la animación es un bucle.
            keys = samples[b.name] + samples[b.name][:1]
            channels = {}
            if any((loc - loc0).length > 1e-6 for loc, _, _ in keys):
                channels["position"] = [r(TO_BB @ (loc - loc0) * PX) for loc, _, _ in keys]
            if any(abs(a) > 1e-6 for _, rot, _ in keys for a in rot):
                channels["rotation"] = [r(bb_rotation(rot), 3) for _, rot, _ in keys]
            if any(abs(s - 1) > 1e-6 for _, _, scale in keys for s in scale):
                channels["scale"] = [r((scale.x, scale.z, scale.y)) for _, _, scale in keys]
            if channels:
                tracks[b.name] = channels
        if tracks:
            animations.append({"name": anim, "fps": fps, "length": frames / fps, "frames": frames, "tracks": tracks})

    return {"textures": textures, "elements": elements, "groups": groups, "animations": animations}


def bbmodel(asset_id: str, model: dict) -> dict:
    """El proyecto de Blockbench (formato 5.0, modelo genérico con mallas)."""
    uuid = {g["name"]: stable_id(asset_id, g["name"], "grupo") for g in model["groups"]}
    elements = []
    children = {g["name"]: [] for g in model["groups"]}
    top = []
    for k, el in enumerate(model["elements"]):
        el_id = stable_id(asset_id, el["name"], "malla")
        elements.append(
            {
                "name": el["name"],
                "color": k % 8,
                "origin": el["origin"],
                "rotation": [0, 0, 0],
                "export": True,
                "visibility": True,
                "locked": False,
                "render_order": "default",
                "allow_mirror_modeling": True,
                "vertices": el["vertices"],
                "faces": el["faces"],
                "type": "mesh",
                "uuid": el_id,
            }
        )
        (children[el["bone"]] if el["bone"] else top).append(el_id)
    groups = [
        {
            "name": g["name"],
            "origin": g["origin"],
            "rotation": [0, 0, 0],
            "color": 0,
            "uuid": uuid[g["name"]],
            "export": True,
            "mirror_uv": False,
            "isOpen": True,
            "locked": False,
            "visibility": True,
            "autouv": 0,
        }
        for g in model["groups"]
    ]

    def node(name: str) -> dict:
        subgroups = [node(g["name"]) for g in model["groups"] if g["parent"] == name]
        return {"uuid": uuid[name], "isOpen": True, "children": children[name] + subgroups}

    outliner = [node(g["name"]) for g in model["groups"] if g["parent"] is None] + top
    textures = [
        {
            "name": f"{name}.png",
            "id": str(k),
            "width": TEXTURE,
            "height": TEXTURE,
            "uv_width": TEXTURE,
            "uv_height": TEXTURE,
            "render_mode": "default",
            "render_sides": "auto",
            "internal": True,
            "saved": False,
            "visible": True,
            "uuid": stable_id(asset_id, name, "textura"),
            "source": "data:image/png;base64," + base64.b64encode(texture_png(rgb)).decode("ascii"),
        }
        for k, (name, rgb) in enumerate(model["textures"])
    ]
    animations = []
    for anim in model["animations"]:
        animators = {}
        for bone, channels in anim["tracks"].items():
            keyframes = []
            for channel, values in channels.items():
                for k, value in enumerate(values):
                    keyframes.append(
                        {
                            "channel": channel,
                            "data_points": [{"x": value[0], "y": value[1], "z": value[2]}],
                            "uuid": stable_id(asset_id, anim["name"], bone, channel, str(k)),
                            "time": round(k / anim["fps"], 4),
                            "color": -1,
                            "interpolation": "linear",
                        }
                    )
            animators[uuid[bone]] = {"name": bone, "type": "bone", "keyframes": keyframes}
        animations.append(
            {
                "uuid": stable_id(asset_id, anim["name"]),
                "name": anim["name"],
                "loop": "loop",
                "override": False,
                "length": round(anim["length"], 4),
                "snapping": anim["fps"],
                "selected": False,
                "anim_time_update": "",
                "blend_weight": "",
                "start_delay": "",
                "loop_delay": "",
                "animators": animators,
            }
        )
    return {
        "meta": {"format_version": "5.0", "model_format": "free", "box_uv": False},
        "name": asset_id,
        "model_identifier": "",
        "visible_box": [1, 1, 0],
        "resolution": {"width": TEXTURE, "height": TEXTURE},
        "elements": elements,
        "groups": groups,
        "outliner": outliner,
        "textures": textures,
        "animations": animations,
    }


def to_blender(p) -> Vector:
    return (FROM_BB @ Vector(p)) / UNIT


def rotation_to_blender(degrees) -> Quaternion:
    matrix = Euler([math.radians(a) for a in degrees], "XYZ").to_matrix()
    return (FROM_BB @ matrix @ FROM_BB.transposed()).to_quaternion()


def export_gltf(model: dict, folder: Path, target: Path) -> None:
    """Monta en Blender lo mismo que exportaría Blockbench y lo guarda en un .gltf autocontenido."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    # 120 fotogramas por segundo: las claves a 4, 6, 8, 10 o 12 fps caen en fotogramas enteros.
    scene.render.fps = 120
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"

    materials = []
    for name, rgb in model["textures"]:
        png = folder / f"{name}.png"
        png.write_bytes(texture_png(rgb))
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        bsdf = nodes["Principled BSDF"]
        bsdf.inputs["Roughness"].default_value = 1.0
        bsdf.inputs["Metallic"].default_value = 0.0
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(png))
        tex.interpolation = "Closest"
        mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        materials.append(mat)

    objects, origins = {}, {}
    for g in model["groups"]:
        obj = bpy.data.objects.new(g["name"], None)
        scene.collection.objects.link(obj)
        parent = g["parent"]
        base = origins[parent] if parent else (0, 0, 0)
        obj.location = to_blender([a - b for a, b in zip(g["origin"], base)])
        obj.rotation_mode = "QUATERNION"
        if parent:
            obj.parent = objects[parent]
        objects[g["name"]], origins[g["name"]] = obj, g["origin"]

    for el in model["elements"]:
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        verts = {key: bm.verts.new(to_blender(p)) for key, p in el["vertices"].items()}
        used = sorted({face["texture"] for face in el["faces"].values()})
        for face in el["faces"].values():
            f = bm.faces.new([verts[key] for key in face["vertices"]])
            f.material_index = used.index(face["texture"])
            for loop, key in zip(f.loops, face["vertices"]):
                u, v = face["uv"][key]
                loop[uv_layer].uv = (u / TEXTURE, 1 - v / TEXTURE)
        mesh = bpy.data.meshes.new(el["name"])
        bm.to_mesh(mesh)
        bm.free()
        for index in used:
            mesh.materials.append(materials[index])
        obj = bpy.data.objects.new(el["name"], mesh)
        scene.collection.objects.link(obj)
        base = origins[el["bone"]] if el["bone"] else (0, 0, 0)
        obj.location = to_blender([a - b for a, b in zip(el["origin"], base)])
        if el["bone"]:
            obj.parent = objects[el["bone"]]

    for anim in model["animations"]:
        for bone, channels in anim["tracks"].items():
            obj = objects[bone]
            rest = obj.location.copy()
            obj.animation_data_create()
            action = bpy.data.actions.new(f"{anim['name']}_{bone}")
            obj.animation_data.action = action
            for k in range(anim["frames"] + 1):
                frame = 1 + k / anim["fps"] * scene.render.fps
                if "position" in channels:
                    obj.location = rest + to_blender(channels["position"][k])
                    obj.keyframe_insert("location", frame=frame)
                if "rotation" in channels:
                    obj.rotation_quaternion = rotation_to_blender(channels["rotation"][k])
                    obj.keyframe_insert("rotation_quaternion", frame=frame)
                if "scale" in channels:
                    x, y, z = channels["scale"][k]
                    obj.scale = (x, z, y)
                    obj.keyframe_insert("scale", frame=frame)
            track = obj.animation_data.nla_tracks.new()
            track.name = anim["name"]
            track.strips.new(anim["name"], 1, action)
            # Silenciada: si no, el exportador toma como reposo la mezcla de las animaciones.
            track.mute = True
            obj.animation_data.action = None
            obj.location, obj.scale = rest, (1, 1, 1)
            obj.rotation_quaternion = (1, 0, 0, 0)

    out = folder / "modelo.gltf"
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLTF_SEPARATE",
        export_animations=bool(model["animations"]),
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=False,
        # Una pista que no cambia (la azada a escala 0 al andar) también cuenta.
        export_optimize_animation_keep_anim_object=True,
        export_image_format="AUTO",
    )
    # Todo dentro del .gltf (como lo exporta Blockbench): un solo archivo que mover.
    gltf = json.loads(out.read_text(encoding="utf-8"))
    for item, mime in ((b, "application/octet-stream") for b in gltf.get("buffers", [])):
        item["uri"] = f"data:{mime};base64," + base64.b64encode((folder / item["uri"]).read_bytes()).decode("ascii")
    for image in gltf.get("images", []):
        if "uri" in image:
            data = base64.b64encode((folder / image["uri"]).read_bytes()).decode("ascii")
            image["uri"] = f"data:image/png;base64,{data}"
    target.write_text(json.dumps(gltf, ensure_ascii=False) + "\n", encoding="utf-8")


def export(asset: dict, model_name: str, force: bool) -> None:
    folder = ART / asset["id"] / "modelo"
    project = folder / f"{asset['id']}.bbmodel"
    target = folder / f"{asset['id']}.gltf"
    if (project.exists() or target.exists()) and not force:
        print(f"{asset['id']}: ya tiene modelo de Blockbench (con --force se rehace desde models.py)")
        return
    model = capture(asset, model_name)
    folder.mkdir(parents=True, exist_ok=True)
    project.write_text(json.dumps(bbmodel(asset["id"], model), indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    with tempfile.TemporaryDirectory() as tmp:
        export_gltf(model, Path(tmp), target)

    asset["source"] = {
        "kind": "gltf",
        "file": f"modelo/{asset['id']}.gltf",
        "scale": UNIT / PX,
        "rotation": 180,
        "model": model_name,
    }
    (ART / asset["id"] / "asset.json").write_text(asset_json(asset), encoding="utf-8")
    print(f"{asset['id']}: {folder.relative_to(ROOT)} (.bbmodel y .gltf); asset.json lee el glTF")


def _inline(value) -> str:
    if isinstance(value, dict):
        return "{ " + ", ".join(f"{json.dumps(k)}: {_inline(v)}" for k, v in value.items()) + " }"
    if isinstance(value, list):
        return "[" + ", ".join(_inline(v) for v in value) + "]"
    return json.dumps(value, ensure_ascii=False)


def asset_json(asset: dict, width: int = 100) -> str:
    """asset.json con el estilo de las demás fichas (lo que quepa en una línea, en una línea)."""

    def field(key, value, indent: int) -> str:
        pad = " " * indent
        line = f"{pad}{json.dumps(key)}: {_inline(value)}"
        if len(line) + 1 <= width or not isinstance(value, dict):
            return line
        inner = ",\n".join(field(k, v, indent + 2) for k, v in value.items())
        return f"{pad}{json.dumps(key)}: {{\n{inner}\n{pad}}}"

    return "{\n" + ",\n".join(field(k, v, 2) for k, v in asset.items()) + "\n}\n"


PLANTILLA = ROOT / "docs" / "artistas" / "plantilla-low-poly.bbmodel"


def template() -> None:
    """Proyecto vacío para un modelo nuevo: los colores de la paleta como texturas y una base de 2 x 2."""
    palette = json.loads((ROOT / "tools/art/palette.json").read_text(encoding="utf-8"))
    textures = [("equipo", TEAM)] + [
        (color[1:], tuple(int(color[i : i + 2], 16) for i in (1, 3, 5))) for color in palette["colors"]
    ]
    half = PX  # 2 x 2 casillas: de -64 a 64
    vertices, faces = {}, {}
    for k, corners in enumerate(face_corners((-half, 0, -half), (half, 4, half)).values()):
        keys = []
        for corner in corners:
            key = next((v for v, p in vertices.items() if p == list(corner)), None)
            if key is None:
                key = f"v{len(vertices)}"
                vertices[key] = list(corner)
            keys.append(key)
        corners_uv = [(0, TEXTURE), (TEXTURE, TEXTURE), (TEXTURE, 0), (0, 0)]
        faces[f"f{k}"] = {"uv": dict(zip(keys, corners_uv)), "vertices": keys, "texture": 1 + palette["colors"].index("#737a8c")}
    model = {
        "textures": textures,
        "elements": [{"name": "base_2x2", "origin": [0, 0, 0], "bone": None, "vertices": vertices, "faces": faces}],
        "groups": [],
        "animations": [],
    }
    PLANTILLA.write_text(json.dumps(bbmodel("plantilla", model), indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"plantilla: {PLANTILLA.relative_to(ROOT)}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--id", default=None, help="id del asset")
    parser.add_argument("--all", action="store_true", help="todos los assets que salen de models.py")
    parser.add_argument("--force", action="store_true", help="rehace el modelo aunque ya exista")
    parser.add_argument("--plantilla", action="store_true", help=f"rehace {PLANTILLA.relative_to(ROOT)}")
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    args = parser.parse_args(argv)
    if args.plantilla:
        template()
        return
    if not args.id and not args.all:
        parser.error("indica --id <asset>, --all o --plantilla")
    found = False
    for asset in load_assets():
        if args.id and asset["id"] != args.id:
            continue
        model_name = asset["source"].get("model")
        if asset["source"]["kind"] not in ("procedural", "gltf") or not model_name:
            if args.id:
                raise SystemExit(f"{asset['id']}: no sale de un modelo de models.py")
            continue
        if model_name not in models.MODELS:
            raise SystemExit(f"{asset['id']}: no hay modelo «{model_name}» en models.py")
        found = True
        export(asset, model_name, args.force)
    if args.id and not found:
        raise SystemExit(f"No hay asset «{args.id}» en art/")


if __name__ == "__main__":
    main()
