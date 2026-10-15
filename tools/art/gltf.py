"""Modelos glTF (por ejemplo, exportados de Blockbench) para el render.

- La textura puede llevar el color de equipo pintado en magenta: para el color se
  cambia por gris (el juego lo tiñe) y se saca una máscara para la pasada de equipo.
- Cada animación del glTF llega como una pista NLA con su nombre; se reproduce una
  y se silencian las demás. Antes de cada pose se vuelve a la pose de reposo, para
  que lo que no se mueve en una animación no herede la pose de otra.
"""

import math
from pathlib import Path

import bpy
import numpy as np

import models


def is_team(rgba: np.ndarray) -> np.ndarray:
    """Magenta con margen, igual que tools/art/image.ts (valores de 0 a 1)."""
    r, g, b = rgba[..., 0], rgba[..., 1], rgba[..., 2]
    high = np.maximum(r, b)
    low = np.minimum(r, b)
    return (high >= 48 / 255) & (g <= low * 0.35) & (high - low <= high * 0.25)


def _team_images(image: bpy.types.Image) -> tuple[bpy.types.Image, bpy.types.Image] | None:
    """Copia de la textura con el magenta en gris y máscara del equipo; None si no hay magenta."""
    w, h = image.size
    pixels = np.array(image.pixels[:], dtype=np.float32).reshape(h, w, 4)
    team = is_team(pixels)
    if not team.any():
        return None
    color = pixels.copy()
    gray = (pixels[..., 0] + pixels[..., 2]) / 2
    for c in range(3):
        color[..., c] = np.where(team, gray, pixels[..., c])
    mask = np.zeros_like(pixels)
    mask[..., :3] = team[..., None]
    mask[..., 3] = pixels[..., 3]
    out = []
    for suffix, data, space in (("color", color, "sRGB"), ("equipo", mask, "Non-Color")):
        img = bpy.data.images.new(f"{image.name}.{suffix}", w, h, alpha=True)
        img.colorspace_settings.name = space
        img.pixels = data.ravel()
        out.append(img)
    return out[0], out[1]


def _prepare_materials(objects) -> None:
    """Texturas nítidas (pixel art) y color de equipo: gris en el color, máscara aparte."""
    done = set()
    for obj in objects:
        if obj.type != "MESH":
            continue
        for mat in obj.data.materials:
            if mat is None or mat.name in done or not mat.use_nodes:
                continue
            done.add(mat.name)
            for node in mat.node_tree.nodes:
                if node.type != "TEX_IMAGE" or node.image is None:
                    continue
                node.interpolation = "Closest"
                images = _team_images(node.image)
                if images:
                    node.image = images[0]
                    mat["team_mask"] = images[1].name
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            if bsdf:
                # Mate y sin brillo, aunque el glTF diga otra cosa (Blockbench exporta a medio metal).
                bsdf.inputs["Metallic"].default_value = 0.0
                bsdf.inputs["Roughness"].default_value = 1.0
                if "Specular IOR Level" in bsdf.inputs:
                    bsdf.inputs["Specular IOR Level"].default_value = 0.0


def mask_material(mat: bpy.types.Material, off: bpy.types.Material) -> bpy.types.Material:
    """Material emisivo con la máscara de equipo de `mat` (o `off` si no tiene equipo)."""
    name = mat.get("team_mask")
    if not name:
        return off
    masked = bpy.data.materials.new(f"{mat.name}.mascara")
    masked.use_nodes = True
    nodes = masked.node_tree.nodes
    nodes.clear()
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images[name]
    tex.interpolation = "Closest"
    emission = nodes.new("ShaderNodeEmission")
    transparent = nodes.new("ShaderNodeBsdfTransparent")
    mix = nodes.new("ShaderNodeMixShader")
    output = nodes.new("ShaderNodeOutputMaterial")
    links = masked.node_tree.links
    links.new(tex.outputs["Color"], emission.inputs["Color"])
    links.new(tex.outputs["Alpha"], mix.inputs["Fac"])
    links.new(transparent.outputs["BSDF"], mix.inputs[1])
    links.new(emission.outputs["Emission"], mix.inputs[2])
    links.new(mix.outputs["Shader"], output.inputs["Surface"])
    return masked


# Pose de reposo de cada objeto importado, tal como viene en el glTF.
_rest: dict = {}


class glTF2ImportUserExtension:  # noqa: N801 (nombre que busca el importador de Blender)
    """Ganchos del importador de glTF de Blender para quedarse con la pose de reposo.

    Al crear las animaciones, el importador deja los objetos en la pose de una de ellas.
    Si se tomara esa como reposo, lo que no se anima en otra animación (la azada escondida,
    por ejemplo) se quedaría como en la primera. Los ganchos se llaman con el glTF al final.
    """

    is_critical = True  # si un gancho falla, que falle la importación y no se ignore

    def gather_import_scene_after_nodes_hook(self, gltf_scene, blender_scene, gltf) -> None:
        for vnode in gltf.vnodes.values():
            obj = getattr(vnode, "blender_object", None)
            if obj is not None:
                _rest[obj.name] = obj.matrix_basis.copy()

    def gather_import_animations(self, animations, options, gltf) -> None:
        options.restore_first_anim = False


def _register_import_hook() -> None:
    """El importador busca los ganchos en los complementos activos: este módulo se apunta como uno."""
    addons = bpy.context.preferences.addons
    if __name__ not in addons:
        addons.new().module = __name__


def load(asset: dict, art_dir: Path, root):
    """Importa el glTF del asset bajo `root` y devuelve pose(animación, fotograma, total)."""
    source = asset["source"]
    path = art_dir / asset["id"] / source["file"]
    if not path.exists():
        raise SystemExit(f"{asset['id']}: no existe {path}")
    holder = models.empty("modelo", (0, 0, 0), root)
    holder.rotation_euler = (0, 0, math.radians(source.get("rotation", 0)))
    scale = source.get("scale", 1.0)
    holder.scale = (scale, scale, scale)

    before = set(bpy.data.objects)
    _register_import_hook()
    _rest.clear()
    bpy.ops.import_scene.gltf(filepath=str(path))
    imported = [obj for obj in bpy.data.objects if obj not in before]
    for obj in imported:
        if obj.parent is None:
            obj.parent = holder
    _prepare_materials(imported)

    if imported and not _rest:
        raise SystemExit(f"{asset['id']}: el importador de glTF no ha llamado al gancho de la pose de reposo")
    rest = {obj.name: _rest.get(obj.name, obj.matrix_basis).copy() for obj in imported}
    ranges: dict[str, tuple[float, float]] = {}
    for obj in imported:
        data = obj.animation_data
        if not data:
            continue
        data.action = None
        for track in data.nla_tracks:
            for strip in track.strips:
                start, end = ranges.get(track.name, (strip.frame_start, strip.frame_end))
                ranges[track.name] = (min(start, strip.frame_start), max(end, strip.frame_end))

    names = source.get("animations", {})
    scene = bpy.context.scene

    def pose(anim: str, frame: int, total: int) -> None:
        name = names.get(anim, anim)
        if ranges and name not in ranges:
            raise SystemExit(
                f"{asset['id']}: el glTF no tiene la animación «{name}» "
                f"(tiene: {', '.join(sorted(ranges))}). Ponle ese nombre en Blockbench "
                f"o indícalo en asset.json: \"animations\": {{\"{anim}\": \"...\"}}"
            )
        for obj in imported:
            obj.matrix_basis = rest[obj.name]
            data = obj.animation_data
            if data:
                for track in data.nla_tracks:
                    track.mute = track.name != name
        if name in ranges:
            start, end = ranges[name]
            # Animación en bucle: fotogramas repartidos sin repetir el último (igual al primero).
            f = start + (end - start) * frame / total
            scene.frame_set(int(f), subframe=f - int(f))
        else:
            scene.frame_set(scene.frame_current)

    return pose
