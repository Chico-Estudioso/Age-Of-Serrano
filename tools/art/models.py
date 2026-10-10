"""Modelos low-poly propios, construidos por código en Blender.

Cada modelo es una función que crea los objetos bajo un "root" y devuelve
una función pose(animación, fotograma, total) que coloca las piezas.
Unidades: 1 casilla = 1 unidad de Blender. El modelo mira hacia -Y.
Los materiales con la propiedad "team" se pintan con el color del equipo.
"""

import math

import bmesh
import bpy

_materials: dict[str, bpy.types.Material] = {}


def material(name: str, rgb: tuple[float, float, float], team: bool = False) -> bpy.types.Material:
    if name in _materials:
        return _materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    # Los miembros del equipo se renderizan en gris neutro: el color se tiñe en el juego.
    color = (0.8, 0.8, 0.8) if team else rgb
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = 1.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.0
    mat["team"] = team
    _materials[name] = mat
    return mat


def srgb(hex_color: str) -> tuple[float, float, float]:
    """Convierte #rrggbb (sRGB) a color lineal de Blender."""
    out = []
    for i in (1, 3, 5):
        c = int(hex_color[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2])


def _object(name: str, bm: bmesh.types.BMesh, mat, parent, location) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    obj.location = location
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)
    return obj


def box(name, size, location, mat, parent, offset=(0.0, 0.0, 0.0)):
    """Caja de tamaño (x, y, z); `offset` desplaza la malla respecto a su pivote."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x = v.co.x * size[0] + offset[0]
        v.co.y = v.co.y * size[1] + offset[1]
        v.co.z = v.co.z * size[2] + offset[2]
    return _object(name, bm, mat, parent, location)


def cylinder(name, radius, depth, location, mat, parent, segments=8, radius_top=None, axis="Z"):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        segments=segments,
        radius1=radius,
        radius2=radius if radius_top is None else radius_top,
        depth=depth,
    )
    if axis == "Y":
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=_rot_x(math.pi / 2))
    return _object(name, bm, mat, parent, location)


def ico(name, radius, location, mat, parent):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=radius)
    return _object(name, bm, mat, parent, location)


def poly(name, verts, faces, mat, parent, location=(0.0, 0.0, 0.0)):
    bm = bmesh.new()
    bverts = [bm.verts.new(v) for v in verts]
    for f in faces:
        bm.faces.new([bverts[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _object(name, bm, mat, parent, location)


def empty(name, location, parent):
    obj = bpy.data.objects.new(name, None)
    obj.location = location
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _rot_x(angle):
    from mathutils import Matrix

    return Matrix.Rotation(angle, 3, "X")


def soldier(root):
    """Soldado de infantería con espada y escudo (unos 0,86 de alto)."""
    skin = material("piel", srgb("#f0c8a0"))
    tunic = material("tunica_equipo", (1, 1, 1), team=True)
    trousers = material("calzas", srgb("#5c3a22"))
    metal = material("metal", srgb("#a3a9b8"))
    wood = material("madera", srgb("#8a5a35"))
    boots = material("botas", srgb("#3b2416"))

    hips = empty("cadera", (0, 0, 0.40), root)
    legs = []
    for side, x in (("izq", -0.065), ("der", 0.065)):
        pivot = empty(f"pierna_{side}", (x, 0, 0.40), root)
        box(f"muslo_{side}", (0.09, 0.1, 0.30), (0, 0, 0), trousers, pivot, offset=(0, 0, -0.15))
        box(f"bota_{side}", (0.1, 0.13, 0.1), (0, -0.01, -0.35), boots, pivot)
        legs.append(pivot)

    box("torso", (0.26, 0.16, 0.30), (0, 0, 0.15), tunic, hips)
    box("cinturon", (0.27, 0.17, 0.04), (0, 0, 0.02), trousers, hips)
    ico("cabeza", 0.085, (0, 0, 0.39), skin, hips)
    cylinder("casco", 0.095, 0.08, (0, 0, 0.45), metal, hips, segments=8, radius_top=0.05)

    arms = []
    # Mira hacia -Y, así que su izquierda queda en +X.
    for side, x in (("izq", 0.165), ("der", -0.165)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        box(f"manga_{side}", (0.075, 0.08, 0.26), (0, 0, 0), tunic, pivot, offset=(0, 0, -0.12))
        ico(f"mano_{side}", 0.04, (0, 0, -0.27), skin, pivot)
        arms.append(pivot)

    cylinder("escudo", 0.13, 0.03, (0.03, -0.07, -0.15), wood, arms[0], axis="Y", segments=8)
    cylinder("umbo", 0.04, 0.035, (0.03, -0.09, -0.15), metal, arms[0], axis="Y", segments=6)
    box("hoja", (0.025, 0.025, 0.26), (0, -0.03, -0.38), metal, arms[1], offset=(0, -0.08, 0))
    box("guarda", (0.09, 0.03, 0.025), (0, -0.03, -0.26), wood, arms[1], offset=(0, -0.08, 0))

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            swing = math.radians(28) * math.sin(phase)
            legs[0].rotation_euler = (swing, 0, 0)
            legs[1].rotation_euler = (-swing, 0, 0)
            arms[0].rotation_euler = (-swing * 0.4, 0, 0)
            arms[1].rotation_euler = (swing * 0.8, 0, 0)
            hips.location.z = 0.40 + 0.02 * abs(math.sin(phase))
        else:
            for limb in (*legs, *arms):
                limb.rotation_euler = (0, 0, 0)
            arms[1].rotation_euler = (math.radians(4) * math.sin(phase), 0, 0)
            hips.location.z = 0.40 + 0.006 * math.sin(phase)

    return pose


def house(root):
    """Casa de 2 x 2 casillas con tejado a dos aguas y bandera del equipo."""
    stone = material("piedra", srgb("#737a8c"))
    plaster = material("enlucido", srgb("#d4a86a"))
    roof = material("tejado", srgb("#9b2c2c"))
    wood = material("madera_oscura", srgb("#5c3a22"))
    dark = material("hueco", srgb("#1b1f2a"))
    flag = material("bandera_equipo", (1, 1, 1), team=True)

    box("zocalo", (1.5, 1.5, 0.12), (0, 0, 0.06), stone, root)
    box("muros", (1.36, 1.36, 0.56), (0, 0, 0.40), plaster, root)
    z0, apex, half = 0.68, 1.18, 0.8
    poly(
        "tejado",
        [(-half, -half, z0), (half, -half, z0), (half, half, z0), (-half, half, z0), (-half, 0, apex), (half, 0, apex)],
        [(0, 1, 5, 4), (2, 3, 4, 5)],
        roof,
        root,
    )
    poly(
        "hastiales",
        [(-0.68, -0.68, z0), (-0.68, 0.68, z0), (-0.68, 0, apex - 0.06), (0.68, -0.68, z0), (0.68, 0.68, z0), (0.68, 0, apex - 0.06)],
        [(0, 1, 2), (3, 5, 4)],
        plaster,
        root,
    )
    box("puerta", (0.26, 0.04, 0.36), (0.28, -0.69, 0.30), wood, root)
    box("ventana", (0.04, 0.22, 0.18), (0.69, -0.25, 0.46), dark, root)
    box("ventana2", (0.04, 0.22, 0.18), (0.69, 0.3, 0.46), dark, root)
    box("chimenea", (0.16, 0.16, 0.36), (-0.35, 0.3, 1.0), stone, root)
    cylinder("mastil", 0.02, 0.9, (0.78, -0.78, 0.7), wood, root, segments=6)
    box("bandera", (0.03, 0.34, 0.2), (0.78, -0.6, 1.02), flag, root)

    def pose(anim: str, frame: int, total: int) -> None:  # noqa: ARG001 - estática
        return None

    return pose


MODELS = {"soldier": soldier, "house": house}
