"""Modelos low poly propios, construidos por código en Blender: unidades, animales y recursos.

Son el punto de partida: export_lowpoly.py los pasa a Blockbench (art/<id>/modelo/) y desde
ahí se editan a mano; el render lee lo que se exporta de Blockbench.

Cada modelo es una función que crea los objetos bajo un "root" y devuelve
una función pose(animación, fotograma, total) que coloca las piezas. Solo se mueven
los vacíos (huesos); para esconder algo, se pone su vacío a escala 0.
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
    elif axis == "X":
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=_rot_y(math.pi / 2))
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


def _rot_y(angle):
    from mathutils import Matrix

    return Matrix.Rotation(angle, 3, "Y")


def soldier(root):
    """Soldado de infantería con espada y escudo (unos 0,86 de alto).

    Cota de malla (del metal de sus mejoras) con un tabardo del equipo encima
    (`_footman`), casco con nasal y el escudo pintado del equipo.
    """
    skin = material("piel", srgb("#f0c8a0"))
    tunic = material("tunica_equipo", (1, 1, 1), team=True)
    trousers = material("calzas", srgb("#5c3a22"))
    metal = material("metal", srgb("#a3a9b8"))
    mail = material("malla", srgb("#737a8c"))
    wood = material("madera", srgb("#8a5a35"))
    boots = material("botas", srgb("#3b2416"))
    gold = material("oro", srgb("#c9a032"))

    hips, legs, arms = _footman(root, tunic, trousers, skin, boots, metal, body=mail, nasal=True)
    _painted_shield(arms[0], 0.13, wood, tunic, metal)
    box("hoja", (0.025, 0.025, 0.26), (0, -0.03, -0.38), metal, arms[1], offset=(0, -0.08, 0))
    box("guarda", (0.09, 0.03, 0.025), (0, -0.03, -0.26), gold, arms[1], offset=(0, -0.08, 0))

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            swing = math.radians(28) * math.sin(phase)
            legs[0].rotation_euler = (swing, 0, 0)
            legs[1].rotation_euler = (-swing, 0, 0)
            arms[0].rotation_euler = (-swing * 0.4, 0, 0)
            arms[1].rotation_euler = (swing * 0.8, 0, 0)
            hips.location.z = 0.40 + 0.02 * abs(math.sin(phase))
        elif anim == "atacar":
            # Levanta la espada por encima de la cabeza despacio y la baja de golpe,
            # con el escudo por delante y un pie adelantado.
            u = frame / total
            raise_, strike = math.radians(-150), math.radians(-35)
            if u < 0.6:
                sword = raise_ + (strike - raise_) * (1 - u / 0.6)
            else:
                sword = strike + (raise_ - strike) * (1 - (u - 0.6) / 0.4)
            legs[0].rotation_euler = (math.radians(14), 0, 0)
            legs[1].rotation_euler = (math.radians(-14), 0, 0)
            arms[0].rotation_euler = (math.radians(-40), 0, math.radians(-10))
            arms[1].rotation_euler = (sword, 0, math.radians(8))
            hips.location.z = 0.39
        else:
            for limb in (*legs, *arms):
                limb.rotation_euler = (0, 0, 0)
            arms[1].rotation_euler = (math.radians(4) * math.sin(phase), 0, 0)
            hips.location.z = 0.40 + 0.006 * math.sin(phase)

    return pose


def _footman(root, tunic, trousers, skin, boots, helmet, crest=None, body=None, nasal=False, cross=True):
    """Cuerpo de infantería: devuelve la cadera, las piernas y los brazos (izq, der).

    Debajo, `body` (la cota de malla, un jubón…) en el torso y la parte de arriba de
    las mangas; encima, un tabardo del color del equipo delante y detrás, con un
    ribete dorado abajo y, con `cross`, una cruz en el pecho. Brazales de cuero,
    cinturón con hebilla y botas con vuelta. Con `nasal`, el casco lleva aro y nasal.
    """
    body = body or tunic
    leather = material("cuero", srgb("#8a5a35"))
    belt = material("cinturon", srgb("#3b2416"))
    gold = material("oro", srgb("#c9a032"))
    hips = empty("cadera", (0, 0, 0.40), root)
    legs = []
    for side, x in (("izq", -0.065), ("der", 0.065)):
        pivot = empty(f"pierna_{side}", (x, 0, 0.40), root)
        box(f"muslo_{side}", (0.09, 0.1, 0.30), (0, 0, 0), trousers, pivot, offset=(0, 0, -0.15))
        box(f"bota_{side}", (0.1, 0.13, 0.13), (0, -0.01, -0.335), boots, pivot)
        box(f"vuelta_{side}", (0.11, 0.14, 0.03), (0, -0.005, -0.27), leather, pivot)
        legs.append(pivot)
    box("torso", (0.26, 0.16, 0.30), (0, 0, 0.15), body, hips)
    box("faldon", (0.27, 0.17, 0.09), (0, 0, -0.035), body, hips)
    # Tabardo: un paño delante y otro detrás, unidos por los hombros.
    for name, y in (("delante", -0.085), ("detras", 0.085)):
        box(f"tabardo_{name}", (0.2, 0.02, 0.39), (0, y, 0.105), tunic, hips)
        box(f"ribete_{name}", (0.205, 0.025, 0.035), (0, y * 1.02, -0.075), gold, hips)
    box("tabardo_hombros", (0.2, 0.19, 0.02), (0, 0, 0.305), tunic, hips)
    if cross:
        box("cruz_v", (0.035, 0.024, 0.11), (0, -0.089, 0.165), gold, hips)
        box("cruz_h", (0.09, 0.024, 0.03), (0, -0.089, 0.185), gold, hips)
    box("cinturon", (0.28, 0.2, 0.04), (0, 0, 0.02), belt, hips)
    box("hebilla", (0.05, 0.02, 0.045), (0, -0.105, 0.02), gold, hips)
    ico("cabeza", 0.085, (0, 0, 0.39), skin, hips)
    cylinder("casco", 0.095, 0.08, (0, 0, 0.45), helmet, hips, segments=8, radius_top=0.05)
    if nasal:
        cylinder("aro_casco", 0.1, 0.022, (0, 0, 0.415), helmet, hips, segments=8)
        box("nasal", (0.022, 0.02, 0.075), (0, -0.095, 0.385), helmet, hips)
    if crest:
        box("cresta", (0.025, 0.16, 0.05), (0, 0.01, 0.51), crest, hips)
    arms = []
    # Mira hacia -Y, así que su izquierda queda en +X.
    for side, x in (("izq", 0.165), ("der", -0.165)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        box(f"manga_{side}", (0.08, 0.085, 0.13), (0, 0, 0), body, pivot, offset=(0, 0, -0.06))
        box(f"brazal_{side}", (0.085, 0.09, 0.13), (0, 0, 0), leather, pivot, offset=(0, 0, -0.185))
        ico(f"mano_{side}", 0.04, (0, 0, -0.27), skin, pivot)
        arms.append(pivot)
    return hips, legs, arms


def _painted_shield(arm, radius, wood, paint, metal):
    """Escudo redondo en el brazo izquierdo: borde de madera, cara del color del equipo y umbo."""
    cylinder("escudo", radius, 0.03, (0.03, -0.07, -0.15), wood, arm, axis="Y", segments=8)
    cylinder("cara_escudo", radius * 0.8, 0.035, (0.03, -0.075, -0.15), paint, arm, axis="Y", segments=8)
    cylinder("umbo", radius * 0.3, 0.035, (0.03, -0.095, -0.15), metal, arm, axis="Y", segments=6)


def _walk(hips, legs, arms, phase, arm_swing=(0.4, 0.8)):
    swing = math.radians(28) * math.sin(phase)
    legs[0].rotation_euler = (swing, 0, 0)
    legs[1].rotation_euler = (-swing, 0, 0)
    arms[0].rotation_euler = (-swing * arm_swing[0], 0, 0)
    arms[1].rotation_euler = (swing * arm_swing[1], 0, 0)
    hips.location.z = 0.40 + 0.02 * abs(math.sin(phase))


def _stand(hips, legs, arms, phase):
    for limb in (*legs, *arms):
        limb.rotation_euler = (0, 0, 0)
    hips.location.z = 0.40 + 0.006 * math.sin(phase)


def spearman(root):
    """Lancero: lanza larga, escudo pintado y casco con cresta (contra la caballería).

    Viste como el soldado: cota de malla y tabardo del equipo.
    """
    skin = material("piel", srgb("#f0c8a0"))
    tunic = material("tunica_equipo", (1, 1, 1), team=True)
    trousers = material("calzas", srgb("#5c3a22"))
    metal = material("metal", srgb("#a3a9b8"))
    wood = material("madera", srgb("#8a5a35"))
    boots = material("botas", srgb("#3b2416"))
    crest = material("cresta", srgb("#9b2c2c"))

    mail = material("malla", srgb("#737a8c"))
    hips, legs, arms = _footman(root, tunic, trousers, skin, boots, metal, crest, body=mail, nasal=True)
    _painted_shield(arms[0], 0.12, wood, tunic, metal)
    # La lanza cuelga de la mano derecha; su hueso la pone de pie o apuntando al frente.
    spear = empty("lanza", (0, -0.02, -0.27), arms[1])
    cylinder("asta", 0.014, 0.85, (0, 0, 0.02), wood, spear, segments=5)
    cylinder("punta", 0.03, 0.1, (0, 0, 0.49), metal, spear, segments=4, radius_top=0.0)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            _walk(hips, legs, arms, phase, arm_swing=(0.4, 0.25))
            spear.rotation_euler = (-arms[1].rotation_euler[0], 0, 0)
        elif anim == "atacar":
            # Lanza al frente, en horizontal: el brazo la empuja hacia delante de golpe y la recoge.
            u = frame / total
            push = math.sin(math.pi * min(1.0, u / 0.5)) if u < 0.5 else 0.0
            arm = math.radians(-20 - 30 * push)
            legs[0].rotation_euler = (math.radians(16), 0, 0)
            legs[1].rotation_euler = (math.radians(-14), 0, 0)
            arms[0].rotation_euler = (math.radians(-35), 0, math.radians(-10))
            arms[1].rotation_euler = (arm, 0, 0)
            spear.rotation_euler = (math.radians(90) - arm, 0, 0)
            hips.location.z = 0.39
        else:
            _stand(hips, legs, arms, phase)
            spear.rotation_euler = (0, 0, 0)

    return pose


def archer(root):
    """Arquero: capucha, arco en la mano izquierda y aljaba a la espalda (contra la infantería).

    Jubón de cuero claro y tabardo del equipo, sin cruz.
    """
    skin = material("piel", srgb("#f0c8a0"))
    tunic = material("tunica_equipo", (1, 1, 1), team=True)
    trousers = material("calzas", srgb("#5c3a22"))
    hood = material("capucha", srgb("#2f5a2e"))
    wood = material("madera", srgb("#8a5a35"))
    boots = material("botas", srgb("#3b2416"))
    feather = material("pluma", srgb("#f4f1e8"))

    jerkin = material("jubon", srgb("#b07d4a"))
    hips, legs, arms = _footman(root, tunic, trousers, skin, boots, hood, body=jerkin, cross=False)
    box("aljaba", (0.07, 0.06, 0.26), (0.06, 0.1, 0.2), wood, hips)
    for k, x in enumerate((0.04, 0.08)):
        box(f"flecha_aljaba_{k}", (0.015, 0.015, 0.06), (x, 0.1, 0.36), feather, hips)
    # Arco en la mano izquierda: su hueso lo mantiene de pie aunque el brazo se levante.
    bow = empty("arco", (0, -0.02, -0.27), arms[0])
    box("empunadura", (0.025, 0.025, 0.12), (0, 0, 0), wood, bow)
    upper = box("pala_arriba", (0.02, 0.02, 0.2), (0, 0.03, 0.15), wood, bow)
    upper.rotation_euler = (math.radians(-22), 0, 0)
    lower = box("pala_abajo", (0.02, 0.02, 0.2), (0, 0.03, -0.15), wood, bow)
    lower.rotation_euler = (math.radians(22), 0, 0)
    # Flecha en la mano derecha: solo se ve al disparar.
    arrow = empty("flecha", (0, 0, -0.27), arms[1])
    box("flecha_asta", (0.012, 0.3, 0.012), (0, -0.12, 0), wood, arrow)
    box("flecha_pluma", (0.03, 0.05, 0.03), (0, 0.02, 0), feather, arrow)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        arrow.scale = (1, 1, 1) if anim == "atacar" else (0, 0, 0)
        if anim == "andar":
            _walk(hips, legs, arms, phase)
            bow.rotation_euler = (-arms[0].rotation_euler[0], 0, 0)
        elif anim == "atacar":
            # Levanta el arco, tensa la cuerda con la derecha hacia atrás y suelta.
            u = frame / total
            draw = min(1.0, u / 0.7)
            legs[0].rotation_euler = (math.radians(10), 0, 0)
            legs[1].rotation_euler = (math.radians(-10), 0, 0)
            arms[0].rotation_euler = (math.radians(-85), 0, math.radians(-15))
            arms[1].rotation_euler = (math.radians(-85 + 25 * draw), 0, math.radians(30 - 20 * draw))
            bow.rotation_euler = (math.radians(85), 0, 0)
            arrow.scale = (1, 1, 1) if u < 0.75 else (0, 0, 0)
            hips.location.z = 0.40
        else:
            _stand(hips, legs, arms, phase)
            bow.rotation_euler = (0, 0, 0)

    return pose


def horseman(root):
    """Jinete: caballo y jinete con espada (contra los arqueros)."""
    coat = material("pelaje_caballo", srgb("#5c3a22"))
    mane = material("crin", srgb("#3b2416"))
    hoof = material("cascos", srgb("#2e3442"))
    skin = material("piel", srgb("#f0c8a0"))
    tunic = material("tunica_equipo", (1, 1, 1), team=True)
    metal = material("metal", srgb("#a3a9b8"))
    leather = material("cuero", srgb("#8a5a35"))
    boots = material("botas", srgb("#3b2416"))
    trousers = material("calzas", srgb("#5c3a22"))
    mail = material("malla", srgb("#737a8c"))
    belt = material("cinturon", srgb("#3b2416"))
    gold = material("oro", srgb("#c9a032"))

    # Caballo: cuerpo redondo y patas recias, la cruz a la altura del pecho de un hombre.
    body = ico("cuerpo", 1.0, (0, 0.02, 0.6), coat, root)
    body.scale = (0.15, 0.36, 0.17)
    legs = []
    for name, y in (("delantera", -0.22), ("trasera", 0.26)):
        for side, x in (("der", -0.08), ("izq", 0.08)):
            pivot = empty(f"pata_{name}_{side}", (x, y, 0.5), root)
            cylinder(f"pata_{name}_{side}_m", 0.035, 0.46, (0, 0, -0.23), coat, pivot, segments=5, radius_top=0.045)
            box(f"casco_{name}_{side}", (0.06, 0.07, 0.05), (0, -0.005, -0.46), hoof, pivot)
            legs.append(pivot)
    neck = empty("cuello", (0, -0.28, 0.68), root)
    cylinder("cuello_m", 0.075, 0.32, (0, -0.07, 0.12), coat, neck, segments=6, radius_top=0.06)
    box("crin_m", (0.035, 0.1, 0.3), (0, 0.0, 0.14), mane, neck)
    head = empty("cabeza_caballo", (0, -0.14, 0.27), neck)
    skull = ico("craneo", 1.0, (0, -0.09, -0.03), coat, head)
    skull.scale = (0.07, 0.15, 0.075)
    for side, x in (("der", -0.04), ("izq", 0.04)):
        ear = cylinder(f"oreja_{side}", 0.02, 0.07, (x, 0.0, 0.08), coat, head, segments=4, radius_top=0.004)
        ear.rotation_euler = (math.radians(-10), 0, 0)
    tail = empty("cola", (0, 0.37, 0.66), root)
    tail_m = box("cola_m", (0.04, 0.05, 0.3), (0, 0.06, -0.12), mane, tail)
    tail_m.rotation_euler = (math.radians(25), 0, 0)
    box("silla", (0.22, 0.24, 0.05), (0, 0.02, 0.77), leather, root)
    box("manta", (0.32, 0.26, 0.1), (0, 0.02, 0.71), tunic, root)

    # Jinete sentado: piernas a los lados del caballo y el torso encima.
    # Cota de malla con un tabardo del equipo encima (como el soldado), calzas y botas.
    rider = empty("jinete", (0, 0.02, 0.8), root)
    for side, x in (("izq", -0.14), ("der", 0.14)):
        box(f"pierna_jinete_{side}", (0.06, 0.15, 0.07), (x, -0.05, 0.0), trousers, rider)
        box(f"bota_jinete_{side}", (0.06, 0.07, 0.13), (x * 1.05, -0.1, -0.1), boots, rider)
    box("torso_jinete", (0.21, 0.13, 0.25), (0, 0, 0.15), mail, rider)
    for name, y in (("delante", -0.07), ("detras", 0.07)):
        box(f"tabardo_{name}", (0.16, 0.02, 0.3), (0, y, 0.12), tunic, rider)
        box(f"ribete_{name}", (0.165, 0.025, 0.03), (0, y * 1.03, -0.015), gold, rider)
    box("tabardo_hombros", (0.16, 0.16, 0.02), (0, 0, 0.27), tunic, rider)
    box("cinturon_jinete", (0.22, 0.15, 0.035), (0, 0, 0.06), belt, rider)
    box("hebilla", (0.04, 0.02, 0.04), (0, -0.085, 0.06), gold, rider)
    ico("cabeza_jinete", 0.075, (0, 0, 0.35), skin, rider)
    cylinder("casco_jinete", 0.083, 0.07, (0, 0, 0.41), metal, rider, segments=8, radius_top=0.042)
    cylinder("aro_casco", 0.088, 0.02, (0, 0, 0.38), metal, rider, segments=8)
    box("nasal", (0.02, 0.02, 0.065), (0, -0.083, 0.355), metal, rider)
    arms = []
    for side, x in (("izq", 0.14), ("der", -0.14)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.25), rider)
        box(f"manga_{side}", (0.07, 0.075, 0.11), (0, 0, 0), mail, pivot, offset=(0, 0, -0.05))
        box(f"brazal_{side}", (0.072, 0.078, 0.11), (0, 0, 0), leather, pivot, offset=(0, 0, -0.16))
        ico(f"mano_{side}", 0.034, (0, 0, -0.23), skin, pivot)
        arms.append(pivot)
    box("hoja", (0.02, 0.02, 0.24), (0, -0.03, -0.33), metal, arms[1], offset=(0, -0.07, 0))
    box("guarda", (0.075, 0.03, 0.02), (0, -0.03, -0.23), gold, arms[1], offset=(0, -0.07, 0))

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        arms[0].rotation_euler = (math.radians(-40), 0, 0)
        if anim == "andar":
            # Al trote: patas en diagonal, el cuello cabecea y el jinete bota.
            _walk_legs(legs, phase, 26)
            neck.rotation_euler = (math.radians(6) * math.sin(phase * 2), 0, 0)
            tail.rotation_euler = (math.radians(12) * math.sin(phase), 0, 0)
            rider.location.z = 0.8 + 0.02 * abs(math.sin(phase))
            arms[1].rotation_euler = (math.radians(-20), 0, 0)
        elif anim == "atacar":
            # Tajo de lado: la espada barre por delante a la altura del hombro.
            u = frame / total
            sweep = (1 - u / 0.6) if u < 0.6 else (u - 0.6) / 0.4
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            neck.rotation_euler = (math.radians(-4), 0, 0)
            tail.rotation_euler = (0, 0, 0)
            rider.location.z = 0.8
            arms[1].rotation_euler = (math.radians(-80), 0, math.radians(-40 + 90 * sweep))
        else:
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            neck.rotation_euler = (math.radians(5) * (1 - math.cos(phase)) / 2, 0, 0)
            tail.rotation_euler = (math.radians(8) * math.sin(phase), 0, 0)
            rider.location.z = 0.8
            arms[1].rotation_euler = (math.radians(-20), 0, 0)

    return pose


def villager(root):
    """Aldeano con sombrero de paja (unos 0,84 de alto).

    Túnica del color del equipo con el bajo oscuro, sobre una camisa de lino que
    asoma por el cuello y las mangas; cinto de cuerda con una bolsa, calzas, botas
    y una cinta en el sombrero.
    """
    skin = material("piel", srgb("#f0c8a0"))
    tunic = material("tunica_equipo", (1, 1, 1), team=True)
    linen = material("lino", srgb("#f4f1e8"))
    trousers = material("calzas_aldeano", srgb("#5c3a22"))
    hem = material("bajo", srgb("#3b2416"))
    rope = material("cuerda", srgb("#b07d4a"))
    pouch = material("bolsa", srgb("#8a5a35"))
    hair = material("pelo", srgb("#5c3a22"))
    straw = material("paja", srgb("#d4a86a"))
    band = material("cinta", srgb("#9b2c2c"))
    boots = material("botas", srgb("#3b2416"))
    wood = material("madera", srgb("#8a5a35"))
    metal = material("metal", srgb("#a3a9b8"))

    hips = empty("cadera", (0, 0, 0.36), root)
    legs = []
    for side, x in (("izq", -0.055), ("der", 0.055)):
        pivot = empty(f"pierna_{side}", (x, 0, 0.36), root)
        cylinder(f"pierna_{side}_m", 0.045, 0.3, (0, 0, -0.15), trousers, pivot, segments=6, radius_top=0.05)
        box(f"pie_{side}", (0.08, 0.12, 0.08), (0, -0.02, -0.31), boots, pivot)
        legs.append(pivot)
    cylinder("faldon", 0.15, 0.16, (0, 0, 0.0), tunic, hips, segments=7, radius_top=0.12)
    cylinder("bajo", 0.153, 0.03, (0, 0, -0.068), hem, hips, segments=7)
    cylinder("torso", 0.115, 0.24, (0, 0, 0.19), tunic, hips, segments=7, radius_top=0.135)
    cylinder("cuello", 0.075, 0.035, (0, 0, 0.315), linen, hips, segments=7)
    box("escote", (0.05, 0.03, 0.07), (0, -0.115, 0.27), linen, hips)
    cylinder("cinto", 0.127, 0.03, (0, 0, 0.08), rope, hips, segments=7)
    box("bolsa", (0.05, 0.06, 0.07), (0.13, -0.02, 0.03), pouch, hips)
    head = empty("cabeza", (0, 0, 0.33), hips)
    ico("cara", 0.08, (0, 0, 0.06), skin, head)
    ico("pelo", 0.083, (0, 0.012, 0.075), hair, head)
    cylinder("ala", 0.16, 0.025, (0, 0, 0.12), straw, head, segments=8)
    cylinder("copa", 0.08, 0.07, (0, 0, 0.16), straw, head, segments=8, radius_top=0.05)
    cylinder("cinta_sombrero", 0.078, 0.022, (0, 0, 0.145), band, head, segments=8)
    arms = []
    # Mira hacia -Y, así que su izquierda queda en +X.
    for side, x in (("izq", 0.15), ("der", -0.15)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        cylinder(f"hombro_{side}", 0.047, 0.08, (0, 0, -0.03), tunic, pivot, segments=6)
        cylinder(f"manga_{side}", 0.04, 0.17, (0, 0, -0.155), linen, pivot, segments=6, radius_top=0.042)
        ico(f"mano_{side}", 0.038, (0, 0, -0.26), skin, pivot)
        arms.append(pivot)
    # Azada en la mano derecha: solo se ve trabajando (en las demás animaciones, a escala 0).
    tool = empty("azada", (0, 0, -0.26), arms[1])
    cylinder("mango", 0.018, 0.34, (0, 0, -0.04), wood, tool, segments=5)
    box("hoja_azada", (0.05, 0.11, 0.03), (0, -0.055, -0.2), metal, tool)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        tool.scale = (1, 1, 1) if anim == "trabajar" else (0, 0, 0)
        head.rotation_euler = (0, 0, 0)
        if anim == "andar":
            swing = math.radians(26) * math.sin(phase)
            legs[0].rotation_euler = (swing, 0, 0)
            legs[1].rotation_euler = (-swing, 0, 0)
            arms[0].rotation_euler = (-swing * 0.7, 0, math.radians(-6))
            arms[1].rotation_euler = (swing * 0.7, 0, math.radians(6))
            hips.location.z = 0.36 + 0.015 * abs(math.sin(phase))
        elif anim == "trabajar":
            # Los dos brazos levantan la azada por delante y la bajan de golpe.
            t = (math.cos(phase) + 1) / 2
            lift = -math.radians(25 + 80 * t)
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            arms[0].rotation_euler = (lift, 0, math.radians(-25))
            arms[1].rotation_euler = (lift, 0, math.radians(25))
            head.rotation_euler = (math.radians(8 + 6 * (1 - t)), 0, 0)
            hips.location.z = 0.36
        else:
            for limb in legs:
                limb.rotation_euler = (0, 0, 0)
            breath = math.radians(4) * math.sin(phase)
            arms[0].rotation_euler = (breath, 0, math.radians(-6))
            arms[1].rotation_euler = (breath, 0, math.radians(6))
            head.rotation_euler = (math.radians(3) * max(0.0, math.sin(phase)), 0, 0)
            hips.location.z = 0.36 + 0.004 * math.sin(phase)

    return pose


def _quadruped_legs(root, hip_z, length, spread, front, back, mat, hoof):
    """Cuatro patas finas con pezuña; devuelve los pivotes (delantera der/izq, trasera der/izq)."""
    pivots = []
    for name, y in (("delantera", front), ("trasera", back)):
        for side, x in (("der", -spread), ("izq", spread)):
            pivot = empty(f"pata_{name}_{side}", (x, y, hip_z), root)
            cylinder(f"pata_{name}_{side}_m", 0.024, length, (0, 0, -length / 2), mat, pivot, segments=5, radius_top=0.03)
            box(f"pezuna_{name}_{side}", (0.035, 0.04, 0.03), (0, -0.005, -length), hoof, pivot)
            pivots.append(pivot)
    return pivots


def _walk_legs(legs, phase, angle):
    swing = math.radians(angle) * math.sin(phase)
    fr, fl, br, bl = legs
    fr.rotation_euler = (swing, 0, 0)
    bl.rotation_euler = (swing, 0, 0)
    fl.rotation_euler = (-swing, 0, 0)
    br.rotation_euler = (-swing, 0, 0)


def deer(root):
    """Ciervo con cuerna (unos 0,8 de alto con la cuerna)."""
    hide = material("pelaje_ciervo", srgb("#b07d4a"))
    dark = material("pelaje_oscuro", srgb("#8d5a40"))
    light = material("pelaje_claro", srgb("#d4a86a"))
    antler = material("cuerna", srgb("#d5d9e0"))
    hoof = material("pezuna", srgb("#3b2416"))
    nose = material("hocico", srgb("#1b1f2a"))

    body = ico("cuerpo", 1.0, (0, 0, 0.36), hide, root)
    body.scale = (0.09, 0.22, 0.1)
    belly = ico("vientre", 1.0, (0, 0.01, 0.31), light, root)
    belly.scale = (0.07, 0.17, 0.06)
    legs = _quadruped_legs(root, 0.3, 0.28, 0.045, -0.14, 0.15, dark, hoof)
    neck = empty("cuello", (0, -0.17, 0.41), root)
    cylinder("cuello_m", 0.04, 0.2, (0, -0.04, 0.09), hide, neck, segments=6, radius_top=0.03)
    head = empty("cabeza", (0, -0.08, 0.19), neck)
    skull = ico("craneo", 1.0, (0, -0.05, 0.02), hide, head)
    skull.scale = (0.045, 0.085, 0.045)
    ico("nariz", 0.018, (0, -0.13, 0.01), nose, head)
    for side, x in (("der", -0.04), ("izq", 0.04)):
        ear = cylinder(f"oreja_{side}", 0.018, 0.06, (x * 1.4, 0.0, 0.06), dark, head, segments=4, radius_top=0.004)
        ear.rotation_euler = (0, math.copysign(math.radians(40), -x), 0)
        main = cylinder(f"cuerna_{side}", 0.008, 0.2, (x, 0.0, 0.15), antler, head, segments=4, radius_top=0.005)
        main.rotation_euler = (math.radians(-12), math.copysign(math.radians(20), -x), 0)
        for k, (z, dy) in enumerate(((0.12, -0.04), (0.19, -0.03))):
            tine = cylinder(f"punta_{side}_{k}", 0.006, 0.07, (x * 1.6, dy, z), antler, head, segments=4, radius_top=0.003)
            tine.rotation_euler = (math.radians(-50), 0, 0)
    tail = empty("cola", (0, 0.21, 0.42), root)
    ico("cola_m", 0.03, (0, 0.02, -0.01), light, tail)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            _walk_legs(legs, phase, 28)
            neck.rotation_euler = (math.radians(4) * math.sin(phase * 2), 0, 0)
            tail.rotation_euler = (0, 0, 0)
        else:
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            neck.rotation_euler = (math.radians(6) * (1 - math.cos(phase)) / 2, 0, 0)
            tail.rotation_euler = (math.radians(-20) * (1 - math.cos(phase)) / 2, 0, 0)

    return pose


def goat(root):
    """Cabra blanca con cuernos y barba (unos 0,47 de alto)."""
    wool = material("lana", srgb("#f4f1e8"))
    grey = material("lana_gris", srgb("#d5d9e0"))
    horn = material("cuerno", srgb("#4a5162"))
    hoof = material("pezuna", srgb("#3b2416"))
    nose = material("hocico", srgb("#1b1f2a"))

    body = ico("cuerpo", 1.0, (0, 0, 0.26), wool, root)
    body.scale = (0.08, 0.16, 0.08)
    legs = _quadruped_legs(root, 0.21, 0.19, 0.04, -0.1, 0.1, grey, hoof)
    head = empty("cabeza", (0, -0.15, 0.3), root)
    skull = ico("craneo", 1.0, (0, -0.04, 0.02), wool, head)
    skull.scale = (0.045, 0.07, 0.05)
    ico("nariz", 0.016, (0, -0.11, 0.0), nose, head)
    beard = cylinder("barba", 0.018, 0.05, (0, -0.08, -0.04), grey, head, segments=4, radius_top=0.004)
    beard.rotation_euler = (math.pi, 0, 0)
    for side, x in (("der", -0.025), ("izq", 0.025)):
        h = cylinder(f"cuerno_{side}", 0.012, 0.08, (x, 0.02, 0.08), horn, head, segments=4, radius_top=0.004)
        h.rotation_euler = (math.radians(35), 0, 0)
        ear = cylinder(f"oreja_{side}", 0.015, 0.05, (x * 2.2, 0.0, 0.04), grey, head, segments=4, radius_top=0.004)
        ear.rotation_euler = (0, math.copysign(math.radians(70), -x), 0)
    tail = empty("cola", (0, 0.16, 0.3), root)
    ico("cola_m", 0.022, (0, 0.01, 0.0), wool, tail)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            _walk_legs(legs, phase, 25)
            head.rotation_euler = (math.radians(3) * math.sin(phase * 2), 0, 0)
        else:
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            # Pasta: baja la cabeza y la vuelve a subir.
            graze = (1 - math.cos(phase)) / 2
            head.rotation_euler = (math.radians(35) * graze, 0, 0)

    return pose


def _still(anim: str, frame: int, total: int) -> None:
    """Lo que no se mueve."""


def tree(root):
    """Árbol de hoja: tronco y una copa de varias bolas facetadas (unos 1,7 de alto)."""
    bark = material("corteza", srgb("#5c3a22"))
    leaf_a = material("hoja", srgb("#4a7f3a"))
    leaf_b = material("hoja_oscura", srgb("#2f5a2e"))
    cylinder("tronco", 0.085, 0.8, (0, 0, 0.4), bark, root, segments=6, radius_top=0.05)
    crown = [
        (0.40, 0, 0, 0.95),
        (0.3, -0.27, -0.05, 1.02),
        (0.3, 0.28, 0.12, 1.0),
        (0.31, 0.2, -0.1, 1.22),
        (0.29, -0.17, 0.13, 1.25),
        (0.26, 0.02, 0.02, 1.47),
    ]
    for k, (r, x, y, z) in enumerate(crown):
        ico(f"copa_{k}", r, (x, y, z), leaf_a if k % 2 == 0 else leaf_b, root)
    return _still


def _limb(name, start, tilt, azimuth, length, radius, radius_top, mat, parent):
    """Rama recta desde `start`, inclinada `tilt` sobre la vertical hacia `azimuth`; devuelve su punta."""
    direction = (
        math.sin(tilt) * math.cos(azimuth),
        math.sin(tilt) * math.sin(azimuth),
        math.cos(tilt),
    )
    center = tuple(s + d * length / 2 for s, d in zip(start, direction))
    obj = cylinder(name, radius, length, center, mat, parent, segments=5, radius_top=radius_top)
    obj.rotation_euler = (0, tilt, azimuth)
    return tuple(s + d * length for s, d in zip(start, direction))


def dead_tree(root):
    """Árbol seco de Surtur: tronco quemado, ramas desnudas y ceniza al pie (unos 1,5 de alto)."""
    bark = material("corteza_quemada", srgb("#3b2416"))
    bark_light = material("corteza_seca", srgb("#5c3a22"))
    ash = material("ceniza", srgb("#4a5162"))
    cylinder("tronco", 0.13, 1.1, (0, 0, 0.55), bark, root, segments=6, radius_top=0.06)
    mound = ico("ceniza", 0.22, (0, 0, 0.02), ash, root)
    mound.scale = (1.3, 1.3, 0.25)
    for k, azimuth in enumerate((0.5, 2.6, 4.5)):
        start = (0.08 * math.cos(azimuth), 0.08 * math.sin(azimuth), 0.08)
        _limb(f"raiz_{k}", start, math.radians(72), azimuth, 0.26, 0.06, 0.03, bark, root)
    # (altura en el tronco, inclinación, hacia dónde, largo) y una ramita en la punta,
    # repartidas alrededor para que se vean desde cualquier lado.
    branches = [
        (0.55, 58, 0.0, 0.5, 30, 0.5, 0.24),
        (0.68, 50, 1.25, 0.48, 25, 1.9, 0.22),
        (0.8, 52, 2.5, 0.48, 28, 2.0, 0.22),
        (0.92, 46, 3.75, 0.44, 26, 4.3, 0.2),
        (1.0, 44, 5.0, 0.42, 30, 5.6, 0.2),
        (1.08, 12, 0.6, 0.32, 40, 2.8, 0.18),
    ]
    for k, (z, tilt, azimuth, length, twig_tilt, twig_azimuth, twig_length) in enumerate(branches):
        mat = bark if k % 2 == 0 else bark_light
        tip = _limb(f"rama_{k}", (0, 0, z), math.radians(tilt), azimuth, length, 0.065, 0.035, mat, root)
        _limb(f"ramita_{k}", tip, math.radians(twig_tilt), twig_azimuth, twig_length, 0.035, 0.022, mat, root)
    return _still


def _crystal(name, start, tilt, azimuth, length, radius, mat, parent):
    """Un cristal: un prisma de 6 caras desde `start`, inclinado `tilt` hacia `azimuth`, que acaba en punta."""
    direction = (
        math.sin(tilt) * math.cos(azimuth),
        math.sin(tilt) * math.sin(azimuth),
        math.cos(tilt),
    )
    body = length * 0.72
    tip = length - body
    for part, (offset, depth, r0, r1) in enumerate(((0.0, body, radius, radius * 0.92), (body, tip, radius * 0.92, 0.004))):
        center = tuple(s + d * (offset + depth / 2) for s, d in zip(start, direction))
        obj = cylinder(f"{name}_{part}", r0, depth, center, mat, parent, segments=6, radius_top=r1)
        obj.rotation_euler = (0, tilt, azimuth)


def crystals(root):
    """Cristales del Yacimiento del 4 (1 x 1): un racimo de cristales azules y violetas que salen de unas rocas (adorno, sin color de equipo)."""
    rock = material("roca_yacimiento", srgb("#737a8c"))
    rock_dark = material("roca_yacimiento_oscura", srgb("#4a5162"))
    blue = material("cristal_azul", srgb("#4a7fb5"))
    light = material("cristal_claro", srgb("#8cc0e8"))
    violet = material("cristal_violeta", srgb("#5e4a6e"))
    for k, (r, x, y, z, mat) in enumerate(((0.26, -0.12, 0.08, 0.08, rock), (0.2, 0.16, -0.1, 0.06, rock_dark), (0.16, 0.05, 0.22, 0.05, rock_dark))):
        obj = ico(f"roca_{k}", r, (x, y, z), mat, root)
        obj.scale = (1.1, 1.0, 0.55)
        obj.rotation_euler = (k * 0.7, k * 0.4, k * 1.1)
    # (dónde sale, inclinación, hacia dónde, largo, grosor, color): el grande en medio y los demás abiertos.
    shards = [
        ((0.0, 0.0, 0.1), 6, 0.3, 0.95, 0.11, light),
        ((0.08, -0.06, 0.08), 28, 5.6, 0.62, 0.08, blue),
        ((-0.1, 0.05, 0.08), 32, 2.6, 0.66, 0.085, violet),
        ((0.06, 0.12, 0.06), 38, 1.3, 0.48, 0.07, blue),
        ((-0.06, -0.12, 0.06), 40, 4.2, 0.44, 0.065, light),
        ((0.18, 0.02, 0.04), 55, 0.1, 0.34, 0.055, violet),
        ((-0.2, -0.02, 0.04), 58, 3.3, 0.3, 0.05, blue),
    ]
    for k, (start, tilt, azimuth, length, radius, mat) in enumerate(shards):
        _crystal(f"cristal_{k}", start, math.radians(tilt), azimuth, length, radius, mat, root)
    return _still


def gold_mine(root):
    """Mina de oro de 2 x 2: un montón de rocas con pepitas de oro."""
    # Grises neutros: con la luz, uno azulado acabaría en el azul claro de la paleta.
    rock = material("roca", srgb("#787878"))
    rock_light = material("roca_clara", srgb("#9a9a9a"))
    rock_dark = material("roca_oscura", srgb("#555555"))
    gold = material("oro", srgb("#f0d870"))
    gold_dark = material("oro_oscuro", srgb("#c9a032"))
    rocks = [
        (0.42, -0.35, -0.3, 0.2, rock), (0.38, 0.4, -0.25, 0.18, rock_dark), (0.4, -0.3, 0.4, 0.2, rock_dark),
        (0.36, 0.35, 0.38, 0.18, rock), (0.45, 0.0, 0.05, 0.38, rock_light), (0.3, -0.05, -0.5, 0.12, rock_light),
    ]
    for k, (r, x, y, z, mat) in enumerate(rocks):
        obj = ico(f"roca_{k}", r, (x, y, z), mat, root)
        obj.scale = (1.0, 0.9, 0.65)
        obj.rotation_euler = (k * 0.6, k * 0.9, k * 0.3)
    nuggets = [
        (0.1, -0.25, -0.55, 0.32), (0.09, 0.3, -0.48, 0.28), (0.11, -0.05, -0.2, 0.62), (0.08, -0.55, -0.1, 0.35),
        (0.09, 0.15, 0.1, 0.66), (0.08, 0.55, 0.05, 0.3),
    ]
    for k, (r, x, y, z) in enumerate(nuggets):
        ico(f"pepita_{k}", r, (x, y, z), gold if k % 2 == 0 else gold_dark, root)
    return _still


def berry_bush(root):
    """Arbusto de bayas: bolas verdes facetadas con bayas rojas."""
    leaf = material("hoja_arbusto", srgb("#4a7f3a"))
    leaf_dark = material("hoja_arbusto_oscura", srgb("#2f5a2e"))
    berry = material("baya", srgb("#d0503a"))
    berry_dark = material("baya_oscura", srgb("#9b2c2c"))
    big = 1.3
    for k, (r, x, y, z) in enumerate([(0.24, -0.12, 0.05, 0.2), (0.22, 0.14, 0.08, 0.2), (0.22, 0.0, -0.14, 0.2), (0.2, 0.0, 0.02, 0.36)]):
        ico(f"mata_{k}", r * big, (x * big, y * big, z * big), leaf if k % 2 == 0 else leaf_dark, root)
    spots = [
        (-0.2, -0.15, 0.3), (0.05, -0.33, 0.25), (0.28, -0.1, 0.27), (-0.32, 0.0, 0.18), (0.2, -0.25, 0.12),
        (-0.08, -0.28, 0.4), (0.15, -0.08, 0.48), (-0.18, 0.12, 0.4), (0.33, 0.15, 0.2), (0.0, -0.36, 0.1),
    ]
    for k, (x, y, z) in enumerate(spots):
        ico(f"baya_{k}", 0.045, (x * big, y * big, z * big), berry if k % 3 else berry_dark, root)
    return _still


def meat(root):
    """Carne de un animal cazado: un trozo rojo con su hueso."""
    flesh = material("carne", srgb("#9b2c2c"))
    fat = material("grasa", srgb("#f0c8a0"))
    bone = material("hueso", srgb("#f4f1e8"))
    chunk = ico("trozo", 1.0, (0, 0, 0.1), flesh, root)
    chunk.scale = (0.22, 0.16, 0.1)
    ico("grasa", 0.07, (-0.1, -0.06, 0.17), fat, root)
    stick = cylinder("hueso", 0.025, 0.3, (0.22, 0, 0.1), bone, root, segments=5, axis="Y")
    stick.rotation_euler = (0, 0, math.radians(90))
    for k, y in enumerate((-0.03, 0.03)):
        ico(f"rotula_{k}", 0.035, (0.37, y, 0.1), bone, root)
    return _still


def _prism(name, outline, z0, z1, mat, parent):
    """Prisma: el contorno (x, y) en el suelo, de la altura z0 a la z1."""
    n = len(outline)
    verts = [(x, y, z0) for x, y in outline] + [(x, y, z1) for x, y in outline]
    faces = [list(range(n)), list(range(2 * n - 1, n - 1, -1))]
    faces += [[k, (k + 1) % n, n + (k + 1) % n, n + k] for k in range(n)]
    return poly(name, verts, faces, mat, parent)


def fishing_boat(root):
    """Barco pesquero: casco de madera, mástil con vela del color del equipo y una pértiga con red."""
    hull_dark = material("casco", srgb("#5c3a22"))
    plank = material("cubierta", srgb("#b07d4a"))
    wood = material("madera", srgb("#8a5a35"))
    sail = material("vela_equipo", (1, 1, 1), team=True)
    rope = material("red", srgb("#d4a86a"))

    boat = empty("casco", (0, 0, 0), root)
    w = 0.2
    top = [(0, -0.48), (w, -0.22), (w, 0.32), (w * 0.8, 0.42), (-w * 0.8, 0.42), (-w, 0.32), (-w, -0.22)]
    bottom = [(0, -0.36), (w * 0.55, -0.16), (w * 0.55, 0.28), (w * 0.45, 0.36), (-w * 0.45, 0.36), (-w * 0.55, 0.28),
              (-w * 0.55, -0.16)]
    n = len(top)
    verts = [(x, y, 0.0) for x, y in bottom] + [(x, y, 0.2) for x, y in top]
    faces = [list(range(n - 1, -1, -1)), list(range(n, 2 * n))]
    faces += [[k, (k + 1) % n, n + (k + 1) % n, n + k] for k in range(n)]
    poly("casco_m", verts, faces, hull_dark, boat)
    inner = [(x * 0.85, y * 0.88) for x, y in top]
    _prism("cubierta", inner, 0.16, 0.2, plank, boat)
    cylinder("mastil", 0.016, 0.62, (0, -0.06, 0.5), wood, boat, segments=5)
    # Vela triangular con grosor, en el plano del mástil (mira hacia delante).
    poly(
        "vela",
        [(-0.006, -0.05, 0.78), (0.006, -0.05, 0.78), (-0.006, -0.05, 0.27), (0.006, -0.05, 0.27),
         (-0.006, 0.28, 0.3), (0.006, 0.28, 0.3)],
        [[0, 2, 4], [1, 5, 3], [0, 1, 3, 2], [2, 3, 5, 4], [4, 5, 1, 0]],
        sail,
        boat,
    )
    box("botavara", (0.02, 0.34, 0.02), (0, 0.11, 0.28), wood, boat)
    # Pértiga con la red a babor (+X): se mueve al pescar.
    pole = empty("pertiga", (0.12, 0.3, 0.22), boat)
    box("pertiga_m", (0.34, 0.025, 0.025), (0.17, 0, 0.08), wood, pole)
    net = ico("red_m", 0.07, (0.34, 0, 0.02), rope, pole)
    net.scale = (1.0, 1.0, 0.8)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        pole.rotation_euler = (0, 0, 0)
        if anim == "andar":
            boat.rotation_euler = (math.radians(4) * math.sin(phase), 0, 0)
            boat.location.z = 0.012 * math.sin(phase * 2)
        elif anim == "trabajar":
            # Baja la red al agua y la sube.
            t = (1 - math.cos(phase)) / 2
            pole.rotation_euler = (0, math.radians(10 + 40 * t), 0)
            boat.rotation_euler = (0, math.radians(3) * t, 0)
            boat.location.z = 0.008 * math.sin(phase)
        else:
            boat.rotation_euler = (math.radians(2) * math.sin(phase), 0, 0)
            boat.location.z = 0.008 * math.sin(phase)

    return pose


def war_galley(root):
    """Galera de guerra: casco largo, vela cuadrada del color del equipo, remos y escudos en la borda."""
    hull_dark = material("casco", srgb("#5c3a22"))
    plank = material("cubierta", srgb("#b07d4a"))
    wood = material("madera", srgb("#8a5a35"))
    sail = material("vela_equipo", (1, 1, 1), team=True)
    metal = material("metal", srgb("#a3a9b8"))
    shield = material("escudos", srgb("#9b2c2c"))

    boat = empty("casco", (0, 0, 0), root)
    w = 0.26
    top = [(0, -0.72), (w, -0.38), (w, 0.44), (w * 0.8, 0.6), (-w * 0.8, 0.6), (-w, 0.44), (-w, -0.38)]
    bottom = [(0, -0.56), (w * 0.55, -0.28), (w * 0.55, 0.4), (w * 0.45, 0.52), (-w * 0.45, 0.52),
              (-w * 0.55, 0.4), (-w * 0.55, -0.28)]
    n = len(top)
    verts = [(x, y, 0.0) for x, y in bottom] + [(x, y, 0.24) for x, y in top]
    faces = [list(range(n - 1, -1, -1)), list(range(n, 2 * n))]
    faces += [[k, (k + 1) % n, n + (k + 1) % n, n + k] for k in range(n)]
    poly("casco_m", verts, faces, hull_dark, boat)
    inner = [(x * 0.85, y * 0.9) for x, y in top]
    _prism("cubierta", inner, 0.2, 0.24, plank, boat)
    # Espolón de metal en la proa y castillo en la popa.
    cylinder("espolon", 0.04, 0.16, (0, -0.76, 0.08), metal, boat, segments=4, axis="Y", radius_top=0.0)
    box("castillo", (0.36, 0.26, 0.14), (0, 0.42, 0.31), wood, boat)
    for k, y in enumerate((-0.25, 0.0, 0.25)):
        for side, x in (("der", -w), ("izq", w)):
            cylinder(f"escudo_{side}_{k}", 0.055, 0.02, (x * 1.02, y, 0.26), shield, boat, segments=6, axis="Y").rotation_euler = (0, 0, math.radians(90))
    # Mástil con vela cuadrada.
    cylinder("mastil", 0.022, 0.85, (0, -0.08, 0.62), wood, boat, segments=5)
    box("verga", (0.62, 0.025, 0.025), (0, -0.1, 0.98), wood, boat)
    box("vela", (0.56, 0.012, 0.42), (0, -0.11, 0.76), sail, boat)
    # Remos a cada lado: se mueven al navegar.
    oars = []
    for side, x, sign in (("der", -w, -1), ("izq", w, 1)):
        pivot = empty(f"remos_{side}", (x, 0.0, 0.22), boat)
        for k, y in enumerate((-0.2, 0.05, 0.3)):
            box(f"remo_{side}_{k}", (0.36, 0.02, 0.02), (sign * 0.16, y, -0.08), wood, pivot)
        oars.append((pivot, sign))

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            boat.rotation_euler = (math.radians(3) * math.sin(phase), 0, 0)
            boat.location.z = 0.012 * math.sin(phase * 2)
            for pivot, sign in oars:
                pivot.rotation_euler = (0, sign * math.radians(12) * math.sin(phase), math.radians(18) * math.cos(phase))
        else:
            boat.rotation_euler = (math.radians(2) * math.sin(phase), 0, 0)
            boat.location.z = 0.008 * math.sin(phase)
            for pivot, _ in oars:
                pivot.rotation_euler = (0, 0, 0)

    return pose


def dock(root):
    """Muelle de 2 x 2: tarima de tablas sobre postes, una caseta, barriles y la bandera."""
    plank = material("tablas", srgb("#b07d4a"))
    plank_dark = material("tablas_oscuras", srgb("#8a5a35"))
    post = material("postes", srgb("#5c3a22"))
    wall = material("pared", srgb("#d4a86a"))
    roof = material("tejado", srgb("#9b2c2c"))
    flag = material("bandera_equipo", (1, 1, 1), team=True)
    metal = material("aros", srgb("#4a5162"))

    # Cabe en sus 2 x 2 casillas con margen: los postes de las esquinas no se salen del dibujo.
    for k, x in enumerate((-0.62, -0.31, 0.0, 0.31, 0.62)):
        box(f"tabla_{k}", (0.3, 1.6, 0.06), (x, 0, 0.14), plank if k % 2 == 0 else plank_dark, root)
    for k, (x, y) in enumerate([(-0.74, -0.74), (0.74, -0.74), (-0.74, 0.74), (0.74, 0.74), (0, -0.74), (0, 0.74)]):
        cylinder(f"poste_{k}", 0.055, 0.32, (x, y, 0.06), post, root, segments=6)
    # Caseta en la esquina de atrás a la izquierda (en pantalla, al fondo).
    box("caseta", (0.62, 0.62, 0.42), (-0.5, 0.5, 0.38), wall, root)
    poly(
        "tejado_caseta",
        [(-0.86, 0.14, 0.59), (-0.14, 0.14, 0.59), (-0.14, 0.86, 0.59), (-0.86, 0.86, 0.59), (-0.5, 0.5, 0.86)],
        [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]],
        roof,
        root,
    )
    box("puerta_caseta", (0.18, 0.02, 0.28), (-0.5, 0.19, 0.31), post, root)
    for k, (x, y) in enumerate([(0.45, 0.55), (0.62, 0.32), (0.3, 0.3)]):
        cylinder(f"barril_{k}", 0.1, 0.2, (x, y, 0.27), plank_dark, root, segments=7)
        cylinder(f"aro_{k}", 0.104, 0.03, (x, y, 0.3), metal, root, segments=7)
    cylinder("mastil_bandera", 0.022, 0.95, (0.72, -0.72, 0.62), post, root, segments=5)
    box("bandera", (0.02, 0.3, 0.18), (0.72, -0.57, 0.98), flag, root)
    box("noray", (0.12, 0.12, 0.1), (0.75, -0.2, 0.22), post, root)
    return _still


def barracks(root):
    """Cuartel de 3 x 3: nave de madera sobre zócalo de piedra, patio con muñeco de prácticas y armas, y la bandera."""
    stone = material("piedra", srgb("#737a8c"))
    stone_dark = material("piedra_oscura", srgb("#4a5162"))
    wall = material("pared", srgb("#d4a86a"))
    beam = material("vigas", srgb("#5c3a22"))
    roof = material("tejado", srgb("#9b2c2c"))
    roof_dark = material("tejado_oscuro", srgb("#5a1a1e"))
    plank = material("tablas", srgb("#b07d4a"))
    straw = material("paja", srgb("#d4a86a"))
    metal = material("metal", srgb("#a3a9b8"))
    flag = material("bandera_equipo", (1, 1, 1), team=True)

    # Cabe en sus 3 x 3 casillas con margen.
    box("suelo_patio", (2.7, 2.7, 0.05), (0, 0, 0.025), stone_dark, root)
    # Nave alargada al fondo (en pantalla, arriba): zócalo de piedra, paredes y tejado a dos aguas.
    box("zocalo", (2.5, 1.3, 0.2), (0, 0.6, 0.12), stone, root)
    box("nave", (2.3, 1.1, 0.6), (0, 0.6, 0.52), wall, root)
    for k, x in enumerate((-1.1, -0.37, 0.37, 1.1)):
        box(f"pilar_{k}", (0.1, 1.14, 0.62), (x, 0.6, 0.53), beam, root)
    poly(
        "tejado",
        [(-1.3, -0.05, 0.82), (1.3, -0.05, 0.82), (1.3, 1.25, 0.82), (-1.3, 1.25, 0.82), (-1.3, 0.6, 1.3), (1.3, 0.6, 1.3)],
        [[0, 1, 5, 4], [2, 3, 4, 5], [0, 4, 3], [1, 2, 5]],
        roof,
        root,
    )
    box("cumbrera", (2.64, 0.08, 0.06), (0, 0.6, 1.31), roof_dark, root)
    box("puerta", (0.4, 0.04, 0.42), (0, 0.03, 0.43), beam, root)
    for k, x in enumerate((-0.8, 0.8)):
        box(f"ventana_{k}", (0.24, 0.04, 0.16), (x, 0.03, 0.6), beam, root)
    # Patio delante: valla baja, muñeco de prácticas de paja y un armero con lanzas.
    for k, x in enumerate((-1.25, -0.6, 0.6, 1.25)):
        cylinder(f"poste_valla_{k}", 0.04, 0.3, (x, -1.25, 0.18), beam, root, segments=5)
    box("valla_izq", (0.75, 0.04, 0.05), (-0.93, -1.25, 0.26), plank, root)
    box("valla_der", (0.75, 0.04, 0.05), (0.93, -1.25, 0.26), plank, root)
    cylinder("muneco_poste", 0.03, 0.55, (-0.7, -0.6, 0.32), beam, root, segments=5)
    cylinder("muneco_cuerpo", 0.12, 0.28, (-0.7, -0.6, 0.45), straw, root, segments=7)
    ico("muneco_cabeza", 0.08, (-0.7, -0.6, 0.66), straw, root)
    box("muneco_brazos", (0.42, 0.05, 0.05), (-0.7, -0.6, 0.52), beam, root)
    box("armero", (0.5, 0.08, 0.06), (0.75, -0.55, 0.42), beam, root)
    for k, x in enumerate((0.58, 0.72, 0.86)):
        cylinder(f"lanza_armero_{k}", 0.015, 0.7, (x, -0.58, 0.4), plank, root, segments=4)
        cylinder(f"punta_armero_{k}", 0.025, 0.08, (x, -0.58, 0.79), metal, root, segments=4, radius_top=0.0)
    cylinder("mastil_bandera", 0.03, 1.5, (1.2, 0.0, 0.85), beam, root, segments=5)
    box("bandera", (0.03, 0.42, 0.26), (1.2, 0.21, 1.42), flag, root)
    return _still


def cursed_gates(root):
    """Puertas malditas de 3 x 3: dos pilares de basalto con cuernos, una calavera en el dintel y el portal del inframundo ardiendo entre ellos."""
    basalt = material("basalto", srgb("#3a3440"))
    basalt_light = material("basalto_claro", srgb("#5a5260"))
    bone = material("hueso", srgb("#e8dcc0"))
    bone_dark = material("hueso_oscuro", srgb("#b0a080"))
    fire_out = material("portal_borde", srgb("#9b1c1c"))
    fire = material("portal", srgb("#e0561c"))
    fire_in = material("portal_centro", srgb("#f0d870"))
    ember = material("grieta_ardiente", srgb("#e0561c"))
    banner = material("estandarte_equipo", (1, 1, 1), team=True)

    # Losa de basalto agrietada, con las grietas encendidas.
    box("losa", (2.7, 2.7, 0.08), (0, 0, 0.04), basalt, root)
    for k, (x, y, w, d) in enumerate(((-0.6, -0.8, 0.9, 0.05), (0.7, -0.5, 0.05, 0.8), (0.2, 0.9, 1.1, 0.05))):
        box(f"grieta_{k}", (w, d, 0.02), (x, y, 0.085), ember, root)
    box("escalon", (2.2, 0.5, 0.1), (0, -0.35, 0.13), basalt_light, root)
    # Dos pilares con capitel y, encima, un cuerno curvado hacia fuera.
    for k, x in enumerate((-0.95, 0.95)):
        box(f"pilar_{k}", (0.42, 0.42, 1.9), (x, 0.2, 1.03), basalt, root)
        box(f"basa_{k}", (0.56, 0.56, 0.16), (x, 0.2, 0.16), basalt_light, root)
        box(f"capitel_{k}", (0.54, 0.54, 0.14), (x, 0.2, 1.98), basalt_light, root)
        side = -1 if x < 0 else 1
        tip = _limb(f"cuerno_{k}", (x, 0.2, 2.05), math.radians(40), 0 if side > 0 else math.pi, 0.7, 0.17, 0.08, bone, root)
        _limb(f"punta_cuerno_{k}", tip, math.radians(-10), 0 if side > 0 else math.pi, 0.4, 0.08, 0.0, bone_dark, root)
        box(f"estandarte_{k}", (0.3, 0.03, 0.6), (x, -0.03, 1.25), banner, root)
    # Dintel con la calavera en medio, los ojos encendidos.
    box("dintel", (2.36, 0.44, 0.26), (0, 0.2, 2.18), basalt, root)
    skull = ico("calavera", 1.0, (0, -0.05, 2.22), bone, root)
    skull.scale = (0.3, 0.24, 0.27)
    for k, x in enumerate((-0.08, 0.08)):
        box(f"ojo_{k}", (0.07, 0.04, 0.05), (x, -0.22, 2.25), fire_in, root)
    box("mandibula", (0.22, 0.12, 0.06), (0, -0.12, 2.06), bone_dark, root)
    # El portal: tres capas, del borde oscuro al centro claro, como si ardiera.
    box("portal_borde", (1.5, 0.06, 1.78), (0, 0.22, 1.02), fire_out, root)
    box("portal", (1.26, 0.06, 1.56), (0, 0.18, 1.0), fire, root)
    box("portal_centro", (0.7, 0.06, 1.0), (0, 0.14, 0.9), fire_in, root)
    # Dientes de hueso a los pies del portal y dos braseros delante.
    for k, x in enumerate((-0.6, -0.3, 0.0, 0.3, 0.6)):
        cylinder(f"diente_{k}", 0.06, 0.22, (x, -0.02, 0.28), bone, root, segments=5, radius_top=0.0)
    for k, x in enumerate((-1.0, 1.0)):
        cylinder(f"brasero_{k}", 0.16, 0.18, (x, -0.95, 0.17), basalt_light, root, segments=6, radius_top=0.2)
        fire_ball = ico(f"llama_{k}", 1.0, (x, -0.95, 0.34), fire, root)
        fire_ball.scale = (0.14, 0.14, 0.18)
    return _still


def great_flamethrower(root):
    """Gran lanzallamas de 3 x 3: un carro de guerra con un depósito de cobre, el horno detrás, el fuelle encima y una boca de dragón que escupe fuego hacia delante."""
    wood = material("madera_carro", srgb("#5c4330"))
    wood_dark = material("madera_carro_oscura", srgb("#3a2a1e"))
    copper = material("cobre", srgb("#d47c3a"))
    copper_light = material("cobre_claro", srgb("#f0a860"))
    iron = material("hierro", srgb("#3a3c44"))
    leather = material("cuero_fuelle", srgb("#7a5030"))
    ember = material("brasas", srgb("#e0561c"))
    flame = material("llama", srgb("#e8501c"))
    flame_in = material("llama_centro", srgb("#f8b030"))
    banner = material("estandarte_equipo", (1, 1, 1), team=True)

    # El carro: plataforma de tablones y cuatro ruedas de radios gruesos.
    box("plataforma", (1.9, 2.3, 0.14), (0, 0.1, 0.42), wood, root)
    for k, y in enumerate((-0.85, 0.15, 1.05)):
        box(f"travesano_{k}", (2.05, 0.14, 0.1), (0, y, 0.34), wood_dark, root)
    for k, (x, y) in enumerate(((-1.0, -0.65), (1.0, -0.65), (-1.0, 0.85), (1.0, 0.85))):
        cylinder(f"rueda_{k}", 0.36, 0.14, (x, y, 0.36), wood_dark, root, segments=10, axis="X")
        cylinder(f"buje_{k}", 0.1, 0.2, (x, y, 0.36), iron, root, segments=6, axis="X")
    # El depósito: un barril de cobre tumbado, con aros de hierro.
    cylinder("deposito", 0.52, 1.3, (0, 0.25, 1.0), copper, root, segments=12, axis="Y")
    for k, y in enumerate((-0.3, 0.25, 0.8)):
        cylinder(f"aro_{k}", 0.55, 0.08, (0, y, 1.0), iron, root, segments=12, axis="Y")
    cylinder("tapa", 0.18, 0.12, (0, 0.25, 1.56), copper_light, root, segments=8)
    # Detrás, el horno con las brasas a la vista y su chimenea.
    box("horno", (0.9, 0.55, 0.6), (0, 1.05, 0.79), iron, root)
    box("brasas", (0.5, 0.05, 0.22), (0, 0.77, 0.72), ember, root)
    cylinder("chimenea", 0.11, 0.7, (0.25, 1.1, 1.42), iron, root, segments=6)
    # Encima, el fuelle de cuero entre dos tablas.
    box("fuelle_abajo", (0.55, 0.7, 0.05), (-0.25, 0.45, 1.58), wood, root)
    box("fuelle", (0.48, 0.62, 0.16), (-0.25, 0.45, 1.68), leather, root)
    box("fuelle_arriba", (0.55, 0.7, 0.05), (-0.25, 0.45, 1.79), wood, root)
    # La boca: un caño de cobre que sale hacia delante y termina en una cabeza de dragón.
    cylinder("cano", 0.14, 1.0, (0, -0.75, 1.0), copper_light, root, segments=8, axis="Y")
    head = ico("cabeza_dragon", 1.0, (0, -1.35, 1.04), copper, root)
    head.scale = (0.34, 0.38, 0.28)
    box("mandibula_dragon", (0.38, 0.4, 0.08), (0, -1.45, 0.84), copper_light, root)
    for k, x in enumerate((-0.14, 0.14)):
        _limb(f"cuerno_dragon_{k}", (x, -1.22, 1.24), math.radians(35), math.pi / 2, 0.38, 0.07, 0.0, iron, root)
        box(f"ojo_dragon_{k}", (0.08, 0.05, 0.06), (x * 0.8, -1.68, 1.14), ember, root)
    # El fuego que le sale de la boca.
    fire = ico("llama", 1.0, (0, -1.9, 0.98), flame, root)
    fire.scale = (0.3, 0.38, 0.24)
    fire_in = ico("llama_centro", 1.0, (0, -2.02, 0.98), flame_in, root)
    fire_in.scale = (0.17, 0.22, 0.14)
    # El estandarte del equipo detrás, en su mástil, y unas cajas de aceite.
    cylinder("mastil", 0.04, 1.6, (-0.75, 1.15, 1.25), wood_dark, root, segments=5)
    box("estandarte", (0.03, 0.42, 0.55), (-0.75, 0.92, 1.68), banner, root)
    for k, (x, y) in enumerate(((0.7, 0.85), (0.7, 0.45))):
        box(f"caja_aceite_{k}", (0.3, 0.3, 0.26), (x, y, 0.62), wood if k else wood_dark, root)
    return _still


def cult_totem(root):
    """Tótem del culto querbero de 2 x 2: un poste tallado sobre un montón de piedras, con una calavera de lobo de ojos rojos arriba (los de los lobos controlados), huesos colgando de un travesaño y dos velas."""
    stone = material("piedra_totem", srgb("#2e3442"))
    stone_light = material("piedra_totem_clara", srgb("#4a5162"))
    wood = material("madera_totem", srgb("#3b2416"))
    wood_light = material("madera_totem_clara", srgb("#5c3a22"))
    red = material("pintura_roja", srgb("#9b2c2c"))
    red_dark = material("aros_rojos", srgb("#5a1a1e"))
    bone = material("hueso", srgb("#f4f1e8"))
    bone_dark = material("hueso_oscuro", srgb("#d4a86a"))
    eyes = material("ojos_rojos", srgb("#d0503a"))
    flame = material("llama_vela", srgb("#f0d870"))
    cloth = material("tiras_equipo", (1, 1, 1), team=True)

    # Un montón de piedras oscuras, con huesos tirados por encima.
    for k, (r, x, y, z, mat) in enumerate(
        (
            (0.42, 0.0, 0.05, 0.1, stone),
            (0.3, -0.38, -0.2, 0.07, stone_light),
            (0.28, 0.36, -0.22, 0.07, stone),
            (0.3, 0.3, 0.38, 0.07, stone_light),
            (0.26, -0.34, 0.36, 0.06, stone),
        )
    ):
        obj = ico(f"piedra_{k}", r, (x, y, z), mat, root)
        obj.scale = (1.15, 1.0, 0.5)
        obj.rotation_euler = (k * 0.5, k * 0.3, k * 0.9)
    for k, (x, y, turn) in enumerate(((-0.45, -0.5, 0.3), (0.5, 0.05, -0.6), (-0.1, -0.62, 1.2))):
        b = cylinder(f"hueso_suelo_{k}", 0.035, 0.36, (x, y, 0.14), bone, root, segments=5, axis="Y")
        b.rotation_euler = (0, 0, turn)
    # El poste tallado, con aros rojos y marcas pintadas delante.
    cylinder("poste", 0.14, 1.6, (0, 0.05, 0.95), wood, root, segments=8)
    for k, z in enumerate((0.45, 0.85, 1.25)):
        cylinder(f"aro_{k}", 0.17, 0.09, (0, 0.05, z), red_dark, root, segments=8)
    for k, z in enumerate((0.65, 1.05)):
        box(f"marca_{k}", (0.16, 0.03, 0.12), (0, -0.09, z), red, root)
        box(f"marca_ojo_{k}", (0.05, 0.03, 0.05), (0, -0.1, z + 0.1), bone, root)
    # El travesaño, con huesos y tiras del color del equipo colgando.
    box("travesano", (1.0, 0.1, 0.1), (0, 0.05, 1.5), wood_light, root)
    for k, x in enumerate((-0.44, 0.44)):
        box(f"tira_{k}", (0.12, 0.02, 0.42), (x, 0.0, 1.24), cloth, root)
    for k, (x, length) in enumerate(((-0.24, 0.26), (0.24, 0.3), (0.0, 0.2))):
        cylinder(f"cuerda_{k}", 0.012, 0.1, (x, -0.02, 1.4), wood_light, root, segments=4)
        cylinder(f"hueso_colgado_{k}", 0.03, length, (x, -0.02, 1.35 - length / 2), bone_dark if k == 2 else bone, root, segments=5)
    # Arriba, la calavera de lobo mirando hacia delante, con los ojos encendidos.
    skull = ico("craneo", 1.0, (0, 0.06, 1.9), bone, root)
    skull.scale = (0.24, 0.26, 0.2)
    snout = ico("hocico", 1.0, (0, -0.2, 1.84), bone, root)
    snout.scale = (0.12, 0.22, 0.1)
    box("mandibula", (0.16, 0.24, 0.05), (0, -0.2, 1.74), bone_dark, root)
    for k, x in enumerate((-0.09, 0.09)):
        box(f"ojo_{k}", (0.08, 0.05, 0.06), (x, -0.13, 1.95), eyes, root)
        cylinder(f"oreja_{k}", 0.07, 0.18, (x * 1.5, 0.1, 2.1), bone_dark, root, segments=4, radius_top=0.0)
        cylinder(f"colmillo_{k}", 0.025, 0.1, (x * 0.6, -0.36, 1.74), bone, root, segments=4, radius_top=0.0)
    # Dos velas delante, en las piedras.
    for k, x in enumerate((-0.5, 0.5)):
        cylinder(f"vela_{k}", 0.05, 0.2, (x, -0.42, 0.24), bone_dark, root, segments=6)
        light = ico(f"llama_{k}", 1.0, (x, -0.42, 0.39), flame, root)
        light.scale = (0.05, 0.05, 0.08)
    # Hecho a la medida de una casilla: se agranda entero para que llene sus 2 x 2.
    for obj in root.children:
        obj.location = obj.location * 1.5
        obj.scale = obj.scale * 1.5
    return _still


def teleporter(root):
    """Teletransportador sevix de 3 x 3: una plataforma de seis lados con un anillo de pie, el portal de energía azul dentro, dos postes con luces amarillas y placas del equipo, y conductos por el suelo."""
    hull = material("casco_sevix", srgb("#2e3442"))
    metal = material("metal", srgb("#a3a9b8"))
    suit = material("anillo_morado", srgb("#5e4a6e"))
    suit_light = material("anillo_morado_claro", srgb("#7a6390"))
    energy = material("energia", srgb("#8cc0e8"))
    energy_light = material("energia_clara", srgb("#cfe6f8"))
    core = material("nucleo_portal", srgb("#f4f1e8"))
    light = material("luces", srgb("#f0d870"))
    team = material("placas_equipo", (1, 1, 1), team=True)

    # La plataforma: seis lados de casco oscuro, un aro de metal encima y el borde del equipo.
    cylinder("plataforma", 1.42, 0.16, (0, 0, 0.08), hull, root, segments=6)
    cylinder("borde_equipo", 1.44, 0.05, (0, 0, 0.1), team, root, segments=6)
    cylinder("aro_metal", 1.2, 0.05, (0, 0, 0.18), metal, root, segments=6)
    cylinder("suelo_portal", 1.05, 0.03, (0, 0, 0.21), hull, root, segments=6)
    box("escalon", (1.2, 0.36, 0.1), (0, -1.2, 0.05), metal, root)
    # El anillo, de pie y mirando hacia delante: doce piezas moradas con remaches de metal.
    ring_z, ring_r = 1.25, 0.92
    pieces = 12
    for k in range(pieces):
        a = 2 * math.pi * k / pieces
        x, z = ring_r * math.cos(a), ring_z + ring_r * math.sin(a)
        piece = box(f"anillo_{k}", (0.5, 0.24, 0.2), (x, 0.1, z), suit if k % 2 else suit_light, root)
        piece.rotation_euler = (0, -a + math.pi / 2, 0)
        if k % 3 == 0:
            rivet = box(f"remache_{k}", (0.18, 0.28, 0.12), (x * 1.06, 0.1, ring_z + (z - ring_z) * 1.06), metal, root)
            rivet.rotation_euler = (0, -a + math.pi / 2, 0)
    # La base del anillo, que lo sujeta a la plataforma.
    box("pie_anillo", (0.8, 0.4, 0.2), (0, 0.1, 0.32), metal, root)
    # El portal: un disco de energía, más claro hacia el centro, con el núcleo blanco.
    cylinder("portal", 0.8, 0.05, (0, 0.1, ring_z), energy, root, segments=12, axis="Y")
    cylinder("portal_claro", 0.52, 0.06, (0, 0.08, ring_z), energy_light, root, segments=12, axis="Y")
    cylinder("portal_centro", 0.22, 0.07, (0, 0.06, ring_z), core, root, segments=10, axis="Y")
    # Dos postes a los lados del anillo, con placas del equipo y una luz amarilla arriba.
    for k, x in enumerate((-1.2, 1.2)):
        cylinder(f"poste_{k}", 0.1, 1.5, (x, 0.1, 0.95), metal, root, segments=6, radius_top=0.06)
        box(f"placa_{k}", (0.06, 0.22, 0.4), (x, -0.02, 0.85), team, root)
        ico(f"luz_{k}", 0.1, (x, 0.1, 1.75), light, root)
        # El conducto de energía, del poste al pie del anillo.
        x0, x1 = x * 0.92, math.copysign(0.4, x)
        box(f"conducto_{k}", (abs(x0 - x1), 0.08, 0.04), ((x0 + x1) / 2, -0.12, 0.23), energy, root)
    # Luces pequeñas en el borde de la plataforma, delante.
    for k in range(5):
        x = -0.8 + 0.4 * k
        ico(f"luz_borde_{k}", 0.05, (x, -1.08, 0.2), light, root)
    return _still


def observatory(root):
    """Observatorio viejo de 3 x 3: una torre redonda de piedra sobre una plataforma con escalones, una cúpula de cobre verdoso con su rendija y el telescopio asomando, y un mástil con la bandera del equipo (la señal)."""
    stone = material("piedra_observatorio", srgb("#a3a9b8"))
    stone_dark = material("piedra_oscura", srgb("#737a8c"))
    stone_light = material("piedra_clara", srgb("#d5d9e0"))
    copper = material("cobre_verdoso", srgb("#4a7f3a"))
    copper_light = material("cobre_claro", srgb("#6fae4f"))
    brass = material("laton", srgb("#c9a032"))
    dark = material("hueco", srgb("#1b1f2a"))
    wood = material("madera_mastil", srgb("#5c3a22"))
    team = material("bandera_equipo", (1, 1, 1), team=True)

    # La plataforma de piedra, con los escalones delante y losas sueltas.
    box("plataforma", (2.8, 2.8, 0.22), (0, 0, 0.11), stone_dark, root)
    box("losas", (2.6, 2.6, 0.04), (0, 0, 0.24), stone, root)
    for k, (w, y, z) in enumerate(((1.3, -1.55, 0.06), (1.1, -1.42, 0.16))):
        box(f"escalon_{k}", (w, 0.26, 0.12), (0, y, z), stone_light, root)
    # La torre: redonda, con dos franjas de piedra más oscura.
    cylinder("torre", 0.95, 1.9, (0, 0.15, 1.21), stone, root, segments=12, radius_top=0.88)
    cylinder("zocalo", 1.02, 0.24, (0, 0.15, 0.38), stone_dark, root, segments=12)
    cylinder("franja", 0.93, 0.1, (0, 0.15, 1.3), stone_dark, root, segments=12)
    cylinder("cornisa", 1.0, 0.14, (0, 0.15, 2.2), stone_light, root, segments=12)
    # La puerta, con su arco, y dos ventanas estrechas.
    box("puerta", (0.42, 0.1, 0.62), (0, -0.82, 0.62), dark, root)
    box("arco", (0.58, 0.12, 0.12), (0, -0.82, 0.98), stone_light, root)
    for k, (x, z) in enumerate(((-0.5, 1.55), (0.5, 1.55), (0, 1.85))):
        box(f"ventana_{k}", (0.12, 0.1, 0.3), (x, -0.78 + abs(x) * 0.25, z), dark, root)
    # La cúpula: tres anillos de cobre que se cierran, con una rendija y el telescopio.
    cylinder("cupula_1", 0.9, 0.3, (0, 0.15, 2.42), copper, root, segments=12, radius_top=0.78)
    cylinder("cupula_2", 0.78, 0.28, (0, 0.15, 2.71), copper_light, root, segments=12, radius_top=0.55)
    cylinder("cupula_3", 0.55, 0.22, (0, 0.15, 2.96), copper, root, segments=12, radius_top=0.2)
    box("rendija", (0.22, 0.5, 0.62), (0.18, -0.42, 2.7), dark, root)
    tube = cylinder("telescopio", 0.1, 1.0, (0.3, -0.62, 2.95), brass, root, segments=8, radius_top=0.08, axis="Y")
    tube.rotation_euler = (math.radians(35), 0, math.radians(-15))
    ico("lente", 0.09, (0.42, -1.0, 3.22), brass, root)
    # El mástil con la bandera del equipo: la señal, a un lado de la cúpula.
    cylinder("mastil", 0.05, 1.3, (-0.62, 0.5, 2.85), wood, root, segments=6)
    box("bandera", (0.06, 0.62, 0.36), (-0.62, 0.16, 3.3), team, root)
    ico("pomo", 0.07, (-0.62, 0.5, 3.52), brass, root)
    # Piedras caídas y escombros: es viejo.
    for k, (x, y, sx, sy, sz, rot) in enumerate(
        (
            (1.05, -0.9, 0.34, 0.24, 0.2, 20),
            (-1.1, -0.7, 0.28, 0.3, 0.18, -35),
            (1.15, 0.85, 0.4, 0.22, 0.16, 50),
            (-0.95, 1.05, 0.22, 0.22, 0.14, 10),
        )
    ):
        rock = box(f"piedra_caida_{k}", (sx, sy, sz), (x, y, 0.24 + sz / 2), stone_light if k % 2 else stone, root)
        rock.rotation_euler = (0, 0, math.radians(rot))
    return _still


def watch_tower(root):
    """Torre de vigilancia de 2 x 2: un fuste cuadrado de piedra con esquinas más claras, saeteras y la puerta, un adarve de madera con almenas sobre jabalcones, un tejado a cuatro aguas sobre cuatro postes y la bandera del equipo arriba."""
    stone = material("piedra_torre", srgb("#a3a9b8"))
    stone_dark = material("piedra_oscura", srgb("#737a8c"))
    stone_light = material("piedra_clara", srgb("#d5d9e0"))
    dark = material("hueco", srgb("#1b1f2a"))
    wood = material("madera_torre", srgb("#5c3a22"))
    plank = material("tablas", srgb("#b07d4a"))
    roof = material("tejado", srgb("#9b2c2c"))
    roof_dark = material("tejado_oscuro", srgb("#5a1a1e"))
    flame = material("llama_brasero", srgb("#f0d870"))
    team = material("bandera_equipo", (1, 1, 1), team=True)

    # El zócalo y el fuste, algo más estrecho arriba, con las esquinas de piedra clara.
    box("zocalo", (1.7, 1.7, 0.22), (0, 0, 0.11), stone_dark, root)
    shaft = cylinder("fuste", 0.6 * math.sqrt(2), 1.95, (0, 0, 1.19), stone, root, segments=4, radius_top=0.52 * math.sqrt(2))
    shaft.rotation_euler = (0, 0, math.radians(45))
    for k, z in enumerate((0.45, 0.95, 1.45, 1.9)):
        half = 0.6 - (z - 0.22) * 0.04
        for j, (x, y) in enumerate(((-half, -half), (half, -half), (-half, half), (half, half))):
            box(f"esquina_{k}_{j}", (0.2, 0.2, 0.22), (x, y, z), stone_light, root)
    box("franja", (1.12, 1.12, 0.08), (0, 0, 1.2), stone_dark, root)
    # La puerta con su dintel y las saeteras delante y a los lados.
    box("puerta", (0.34, 0.08, 0.52), (0, -0.59, 0.48), dark, root)
    box("dintel", (0.48, 0.1, 0.1), (0, -0.6, 0.78), stone_light, root)
    for k, (x, y, z, w, d) in enumerate(
        (
            (0, -0.56, 1.55, 0.08, 0.06),
            (-0.56, 0, 1.0, 0.06, 0.08),
            (0.56, 0, 1.0, 0.06, 0.08),
            (-0.54, 0, 1.7, 0.06, 0.08),
            (0.54, 0, 1.7, 0.06, 0.08),
        )
    ):
        box(f"saetera_{k}", (w, d, 0.26), (x, y, z), dark, root)
    # El adarve de madera, que vuela sobre el fuste con jabalcones, y las almenas.
    box("adarve", (1.5, 1.5, 0.12), (0, 0, 2.2), plank, root)
    for k, (x, y) in enumerate(((0, -0.56), (0, 0.56), (-0.56, 0), (0.56, 0))):
        brace = box(f"jabalcon_{k}", (0.08, 0.08, 0.36), (x * 1.12, y * 1.12, 2.0), wood, root)
        brace.rotation_euler = (math.radians(35) * (1 if y < 0 else -1 if y > 0 else 0), math.radians(35) * (-1 if x < 0 else 1 if x > 0 else 0), 0)
    for k, t in enumerate((-0.6, -0.2, 0.2, 0.6)):
        box(f"almena_frente_{k}", (0.18, 0.1, 0.2), (t, -0.7, 2.36), stone_light, root)
        box(f"almena_fondo_{k}", (0.18, 0.1, 0.2), (t, 0.7, 2.36), stone, root)
        box(f"almena_izq_{k}", (0.1, 0.18, 0.2), (-0.7, t, 2.36), stone, root)
        box(f"almena_der_{k}", (0.1, 0.18, 0.2), (0.7, t, 2.36), stone_light, root)
    # Cuatro postes y el tejado a cuatro aguas, con un brasero encendido debajo.
    for k, (x, y) in enumerate(((-0.6, -0.6), (0.6, -0.6), (-0.6, 0.6), (0.6, 0.6))):
        box(f"poste_{k}", (0.09, 0.09, 0.6), (x, y, 2.56), wood, root)
    eaves = cylinder("alero", 0.88 * math.sqrt(2), 0.08, (0, 0, 2.9), roof_dark, root, segments=4)
    eaves.rotation_euler = (0, 0, math.radians(45))
    top = cylinder("tejado", 0.85 * math.sqrt(2), 1.0, (0, 0, 3.44), roof, root, segments=4, radius_top=0.0)
    top.rotation_euler = (0, 0, math.radians(45))
    cylinder("brasero", 0.14, 0.12, (0.3, -0.3, 2.32), stone_dark, root, segments=6, radius_top=0.18)
    light = ico("llama", 1.0, (0.3, -0.3, 2.45), flame, root)
    light.scale = (0.1, 0.1, 0.12)
    # La bandera del equipo en lo alto.
    cylinder("mastil", 0.035, 0.6, (0, 0, 4.15), wood, root, segments=5)
    box("bandera", (0.04, 0.44, 0.26), (0, 0.24, 4.3), team, root)
    return _still


def _standing_horse(root, name, location, coat, mane, hoof, blaze):
    """Un caballo quieto, como el del jinete pero sin silla, mirando al frente: cuerpo, patas, cuello, cabeza y cola."""
    horse = empty(name, location, root)
    body = ico(f"{name}_cuerpo", 1.0, (0, 0.02, 0.6), coat, horse)
    body.scale = (0.15, 0.36, 0.17)
    for leg, y in (("delantera", -0.22), ("trasera", 0.26)):
        for side, x in (("der", -0.08), ("izq", 0.08)):
            cylinder(f"{name}_pata_{leg}_{side}", 0.035, 0.46, (x, y, 0.27), coat, horse, segments=5, radius_top=0.045)
            box(f"{name}_casco_{leg}_{side}", (0.06, 0.07, 0.05), (x, y - 0.005, 0.04), hoof, horse)
    neck = cylinder(f"{name}_cuello", 0.075, 0.34, (0, -0.33, 0.82), coat, horse, segments=6, radius_top=0.06)
    neck.rotation_euler = (math.radians(-25), 0, 0)
    box(f"{name}_crin", (0.035, 0.1, 0.32), (0, -0.3, 0.84), mane, horse).rotation_euler = (math.radians(-25), 0, 0)
    skull = ico(f"{name}_cabeza", 1.0, (0, -0.48, 0.95), coat, horse)
    skull.scale = (0.07, 0.15, 0.075)
    box(f"{name}_lucero", (0.03, 0.12, 0.02), (0, -0.52, 1.01), blaze, horse)
    for side, x in (("der", -0.04), ("izq", 0.04)):
        cylinder(f"{name}_oreja_{side}", 0.02, 0.07, (x, -0.4, 1.04), coat, horse, segments=4, radius_top=0.004)
    tail = box(f"{name}_cola", (0.04, 0.05, 0.3), (0, 0.42, 0.55), mane, horse)
    tail.rotation_euler = (math.radians(25), 0, 0)
    return horse


def stable(root):
    """Establo de 3 x 3: una cuadra larga de madera al fondo, con tejado de una sola agua, tres boxes y un caballo asomado, un corral con valla delante con otro caballo, un abrevadero, balas de heno y la bandera del equipo."""
    stone = material("piedra", srgb("#737a8c"))
    earth = material("tierra_corral", srgb("#8a6a45"))
    dark = material("hueco", srgb("#2e2418"))
    wall = material("pared", srgb("#d4a86a"))
    beam = material("vigas", srgb("#5c3a22"))
    plank = material("tablas", srgb("#b07d4a"))
    roof = material("tejado", srgb("#9b2c2c"))
    roof_dark = material("tejado_oscuro", srgb("#5a1a1e"))
    hay = material("heno", srgb("#e0c060"))
    water = material("agua", srgb("#3f7fbf"))
    coat = material("pelaje_caballo", srgb("#5c3a22"))
    coat_light = material("pelaje_claro", srgb("#c9a074"))
    mane = material("crin", srgb("#3b2416"))
    hoof = material("cascos", srgb("#2e3442"))
    blaze = material("lucero", srgb("#f2efe6"))
    flag = material("bandera_equipo", (1, 1, 1), team=True)

    # El corral de tierra, que cabe en sus 3 x 3 casillas con margen.
    box("suelo_corral", (2.7, 2.7, 0.05), (0, 0, 0.025), earth, root)
    # La cuadra al fondo (en pantalla, arriba): zócalo de piedra, pared trasera y laterales,
    # el interior oscuro y tres boxes con su puerta baja; el del centro, abierto, con un caballo.
    box("zocalo", (2.5, 1.0, 0.14), (0, 0.75, 0.1), stone, root)
    box("interior", (2.3, 0.8, 0.7), (0, 0.8, 0.5), dark, root)
    box("pared_fondo", (2.4, 0.1, 0.9), (0, 1.2, 0.6), wall, root)
    for k, x in enumerate((-1.18, 1.18)):
        box(f"pared_lado_{k}", (0.1, 0.9, 0.8), (x, 0.78, 0.55), wall, root)
    for k, x in enumerate((-1.18, -0.4, 0.4, 1.18)):
        box(f"poste_{k}", (0.1, 0.1, 0.78), (x, 0.33, 0.55), beam, root)
    for k, x in enumerate((-0.4, 0.4)):
        box(f"separacion_{k}", (0.06, 0.8, 0.5), (x, 0.75, 0.42), plank, root)
    for k, x in enumerate((-0.79, 0.79)):
        box(f"media_puerta_{k}", (0.7, 0.05, 0.34), (x, 0.32, 0.34), plank, root)
        box(f"cruz_puerta_{k}", (0.7, 0.06, 0.05), (x, 0.3, 0.34), beam, root)
    box("viga_frente", (2.46, 0.12, 0.1), (0, 0.33, 0.96), beam, root)
    # Tejado de una sola agua: alto en la pared del fondo y bajo delante.
    poly(
        "tejado",
        [(-1.32, 0.12, 0.98), (1.32, 0.12, 0.98), (1.32, 1.32, 1.38), (-1.32, 1.32, 1.38)],
        [[0, 1, 2, 3]],
        roof,
        root,
    )
    box("alero", (2.66, 0.06, 0.08), (0, 0.12, 0.96), roof_dark, root)
    for k, x in enumerate((-1.32, 1.32)):
        poly(f"hastial_{k}", [(x, 0.12, 0.98), (x, 1.32, 1.38), (x, 1.32, 0.98)], [[0, 1, 2]], roof_dark, root)
    # El caballo del box del centro asoma la cabeza por encima de la puerta.
    neck = cylinder("cuello_box", 0.075, 0.3, (0, 0.42, 0.62), coat_light, root, segments=6, radius_top=0.06)
    neck.rotation_euler = (math.radians(-30), 0, 0)
    head = ico("cabeza_box", 1.0, (0, 0.24, 0.72), coat_light, root)
    head.scale = (0.07, 0.15, 0.075)
    box("lucero_box", (0.03, 0.12, 0.02), (0, 0.2, 0.78), blaze, root)
    box("crin_box", (0.035, 0.1, 0.28), (0, 0.46, 0.66), mane, root).rotation_euler = (math.radians(-30), 0, 0)
    # El corral delante: valla de dos travesaños con la entrada en el centro.
    for k, x in enumerate((-1.25, -0.8, -0.35, 0.35, 0.8, 1.25)):
        cylinder(f"poste_valla_{k}", 0.035, 0.34, (x, -1.25, 0.2), beam, root, segments=5)
    for side, x0, x1 in (("izq", -1.25, -0.35), ("der", 0.35, 1.25)):
        for k, z in enumerate((0.2, 0.32)):
            box(f"travesano_{side}_{k}", (x1 - x0, 0.04, 0.04), ((x0 + x1) / 2, -1.25, z), plank, root)
    for side, x in (("izq", -1.25), ("der", 1.25)):
        for k, y in enumerate((-0.8, -0.35, 0.1)):
            cylinder(f"poste_lado_{side}_{k}", 0.035, 0.34, (x, y, 0.2), beam, root, segments=5)
        for k, z in enumerate((0.2, 0.32)):
            box(f"travesano_lado_{side}_{k}", (0.04, 1.35, 0.04), (x, -0.57, z), plank, root)
    # Un caballo suelto en el corral y el abrevadero.
    _standing_horse(root, "caballo", (-0.4, -0.45, 0.05), coat, mane, hoof, blaze)
    box("abrevadero", (0.62, 0.24, 0.18), (0.72, -0.35, 0.14), beam, root)
    box("agua_abrevadero", (0.54, 0.16, 0.02), (0.72, -0.35, 0.23), water, root)
    # Balas de heno junto a la cuadra, una encima de otra.
    for k, (x, y, z) in enumerate(((0.65, 0.05, 0.14), (0.98, 0.05, 0.14), (0.82, 0.07, 0.33))):
        box(f"heno_{k}", (0.3, 0.22, 0.19), (x, y, z), hay, root)
    box("heno_suelto", (0.3, 0.25, 0.05), (-0.85, 0.05, 0.07), hay, root)
    # La bandera del equipo, en la esquina de la cuadra.
    cylinder("mastil_bandera", 0.03, 1.4, (1.22, 1.22, 1.1), beam, root, segments=5)
    box("bandera", (0.03, 0.42, 0.26), (1.22, 1.0, 1.66), flag, root)
    return _still


def archery_range(root):
    """Campo de tiro de 3 x 3: tres dianas de paja con sus anillos delante de un terraplén al fondo, flechas clavadas, la línea de tiro de tablas delante, un cobertizo con arcos colgados y aljabas, y la bandera del equipo."""
    grass = material("hierba_campo", srgb("#6f8f3f"))
    earth = material("tierra", srgb("#8a6a45"))
    earth_dark = material("tierra_oscura", srgb("#5c4630"))
    beam = material("vigas", srgb("#5c3a22"))
    plank = material("tablas", srgb("#b07d4a"))
    roof = material("tejado", srgb("#9b2c2c"))
    roof_dark = material("tejado_oscuro", srgb("#5a1a1e"))
    straw = material("paja", srgb("#d4a86a"))
    white = material("diana_blanca", srgb("#f2efe6"))
    red = material("diana_roja", srgb("#c0392b"))
    gold = material("diana_oro", srgb("#e0b030"))
    fletch = material("plumas", srgb("#f2efe6"))
    leather = material("cuero", srgb("#8a5a35"))
    flag = material("bandera_equipo", (1, 1, 1), team=True)

    # El campo de hierba con un camino de tierra hasta las dianas.
    box("suelo_campo", (2.7, 2.7, 0.05), (0, 0, 0.025), grass, root)
    box("camino", (2.2, 1.5, 0.02), (0.1, 0.1, 0.055), earth, root)
    # El terraplén del fondo, que para las flechas que no aciertan.
    poly(
        "terraplen",
        [(-1.3, 0.95, 0.05), (1.3, 0.95, 0.05), (1.3, 1.3, 0.55), (-1.3, 1.3, 0.55), (-1.3, 1.32, 0.05), (1.3, 1.32, 0.05)],
        [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2]],
        earth_dark,
        root,
    )
    # Tres dianas de paja sobre su caballete, mirando a la línea de tiro (y a la cámara).
    for k, x in enumerate((-0.75, 0.1, 0.95)):
        for j, dx in enumerate((-0.14, 0.14)):
            leg = cylinder(f"pata_diana_{k}_{j}", 0.025, 0.6, (x + dx, 0.88, 0.3), beam, root, segments=4)
            leg.rotation_euler = (math.radians(-12), 0, 0)
        cylinder(f"diana_{k}", 0.27, 0.12, (x, 0.82, 0.56), straw, root, segments=10, axis="Y")
        for ring, (radius, mat) in enumerate(((0.22, white), (0.16, red), (0.1, white), (0.05, gold))):
            cylinder(f"anillo_{k}_{ring}", radius, 0.01, (x, 0.755 - ring * 0.004, 0.56), mat, root, segments=10, axis="Y")
    # Flechas clavadas en las dianas y en el terraplén.
    for k, (x, y, z) in enumerate(((-0.7, 0.72, 0.6), (0.16, 0.72, 0.5), (0.06, 0.72, 0.58), (1.0, 0.72, 0.62), (-0.3, 1.0, 0.25), (0.55, 1.0, 0.3))):
        shaft = cylinder(f"flecha_{k}", 0.008, 0.26, (x, y - 0.12, z), beam, root, segments=3, axis="Y")
        shaft.rotation_euler = (math.radians(8), 0, 0)
        box(f"pluma_{k}", (0.03, 0.05, 0.03), (x, y - 0.25, z + 0.015), fletch, root)
    # La línea de tiro, delante: unas tablas en el suelo y los postes de la cuerda.
    box("linea_tiro", (2.0, 0.08, 0.03), (0.1, -0.55, 0.07), plank, root)
    for k, x in enumerate((-0.9, 1.1)):
        cylinder(f"poste_linea_{k}", 0.03, 0.36, (x, -0.55, 0.22), beam, root, segments=5)
    box("cuerda_linea", (2.0, 0.015, 0.015), (0.1, -0.55, 0.38), straw, root)
    # El cobertizo de la izquierda: cuatro postes y un tejadillo, con arcos colgados y aljabas.
    for k, (x, y) in enumerate(((-1.25, -1.2), (-0.65, -1.2), (-1.25, -0.75), (-0.65, -0.75))):
        box(f"poste_cobertizo_{k}", (0.08, 0.08, 0.7), (x, y, 0.4), beam, root)
    poly(
        "tejadillo",
        [(-1.33, -1.3, 0.72), (-0.57, -1.3, 0.72), (-0.57, -0.65, 0.86), (-1.33, -0.65, 0.86)],
        [[0, 1, 2, 3]],
        roof,
        root,
    )
    box("alero_cobertizo", (0.8, 0.05, 0.06), (-0.95, -1.3, 0.7), roof_dark, root)
    box("armero", (0.6, 0.05, 0.06), (-0.95, -0.76, 0.5), beam, root)
    for k, x in enumerate((-1.12, -0.95, -0.78)):
        bow = cylinder(f"arco_{k}", 0.012, 0.42, (x, -0.79, 0.36), beam, root, segments=3)
        bow.rotation_euler = (0, math.radians(8 * (k - 1)), 0)
        box(f"cuerda_arco_{k}", (0.006, 0.006, 0.38), (x + 0.04, -0.79, 0.36), straw, root)
    for k, x in enumerate((-1.1, -0.82)):
        cylinder(f"aljaba_{k}", 0.06, 0.24, (x, -1.0, 0.17), leather, root, segments=6)
        for j, dx in enumerate((-0.02, 0.02)):
            box(f"plumas_aljaba_{k}_{j}", (0.02, 0.02, 0.06), (x + dx, -1.0, 0.32), fletch, root)
    # Un tonel con más flechas junto a la línea y la bandera del equipo, en la esquina.
    cylinder("tonel", 0.12, 0.26, (0.9, -0.95, 0.18), plank, root, segments=8)
    for j, dx in enumerate((-0.04, 0.0, 0.04)):
        cylinder(f"flecha_tonel_{j}", 0.008, 0.2, (0.9 + dx, -0.95, 0.38), beam, root, segments=3)
    cylinder("mastil_bandera", 0.03, 1.4, (1.2, 1.15, 0.75), beam, root, segments=5)
    box("bandera", (0.03, 0.42, 0.26), (1.2, 0.93, 1.32), flag, root)
    return _still


def smithy(root):
    """Herrería de 3 x 3: un taller de piedra abierto por delante con tejado a dos aguas, la fragua con sus brasas y una chimenea alta, el yunque sobre un tocón, la piedra de afilar, el barril de templar, un armero con espadas y lanzas, un montón de carbón y la bandera del equipo."""
    stone = material("piedra", srgb("#737a8c"))
    stone_dark = material("piedra_oscura", srgb("#4a4f5c"))
    floor = material("losas", srgb("#8f8a80"))
    dark = material("hueco", srgb("#2e2418"))
    beam = material("vigas", srgb("#5c3a22"))
    plank = material("tablas", srgb("#b07d4a"))
    roof = material("tejado", srgb("#9b2c2c"))
    roof_dark = material("tejado_oscuro", srgb("#5a1a1e"))
    ember = material("brasas", srgb("#ff7a1a"))
    glow = material("brasas_vivas", srgb("#ffd34a"))
    iron = material("hierro", srgb("#3b3f48"))
    steel = material("acero", srgb("#c4ccd6"))
    coal = material("carbon", srgb("#1e1e22"))
    water = material("agua", srgb("#3f7fbf"))
    flag = material("bandera_equipo", (1, 1, 1), team=True)

    # El patio de losas, que cabe en sus 3 x 3 casillas con margen.
    box("suelo_patio", (2.7, 2.7, 0.05), (0, 0, 0.025), floor, root)
    # El taller al fondo (en pantalla, arriba): pared trasera y laterales de piedra, el suelo y el
    # fondo oscuros (para que se vea lo de dentro) y dos pilares de madera delante que aguantan el tejado.
    box("zocalo", (2.5, 1.1, 0.12), (0, 0.7, 0.09), stone_dark, root)
    box("suelo_taller", (2.3, 0.9, 0.02), (0, 0.75, 0.16), dark, root)
    box("fondo_taller", (2.3, 0.06, 0.75), (0, 1.13, 0.52), dark, root)
    box("pared_fondo", (2.4, 0.12, 0.95), (0, 1.2, 0.6), stone, root)
    for k, x in enumerate((-1.18, 1.18)):
        box(f"pared_lado_{k}", (0.12, 1.0, 0.85), (x, 0.72, 0.55), stone, root)
    for k, x in enumerate((-0.45, 0.45)):
        box(f"pilar_{k}", (0.1, 0.1, 0.8), (x, 0.24, 0.55), beam, root)
    box("viga_frente", (2.46, 0.12, 0.1), (0, 0.24, 0.98), beam, root)
    # Tejado a dos aguas, con la cumbrera de izquierda a derecha.
    poly(
        "tejado_delante",
        [(-1.32, 0.1, 1.0), (1.32, 0.1, 1.0), (1.32, 0.72, 1.36), (-1.32, 0.72, 1.36)],
        [[0, 1, 2, 3]],
        roof,
        root,
    )
    poly(
        "tejado_detras",
        [(-1.32, 0.72, 1.36), (1.32, 0.72, 1.36), (1.32, 1.3, 1.0), (-1.32, 1.3, 1.0)],
        [[0, 1, 2, 3]],
        roof_dark,
        root,
    )
    box("alero", (2.66, 0.06, 0.08), (0, 0.1, 0.98), roof_dark, root)
    for k, x in enumerate((-1.32, 1.32)):
        poly(f"hastial_{k}", [(x, 0.1, 1.0), (x, 0.72, 1.36), (x, 1.3, 1.0)], [[0, 1, 2]], stone, root)
    # La fragua, dentro a la derecha: el hogar de piedra con las brasas y la campana.
    box("hogar", (0.7, 0.6, 0.4), (0.62, 0.7, 0.25), stone_dark, root)
    box("brasas", (0.5, 0.4, 0.04), (0.62, 0.68, 0.47), ember, root)
    box("brasas_vivas", (0.26, 0.22, 0.03), (0.6, 0.64, 0.5), glow, root)
    poly(
        "campana",
        [(0.3, 0.6, 0.85), (0.94, 0.6, 0.85), (0.94, 1.12, 0.85), (0.3, 1.12, 0.85), (0.5, 0.82, 1.1), (0.74, 0.82, 1.1), (0.74, 1.04, 1.1), (0.5, 1.04, 1.1)],
        [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]],
        stone,
        root,
    )
    # La chimenea alta, que sale por el tejado.
    box("chimenea", (0.26, 0.24, 1.0), (0.62, 0.94, 1.55), stone, root)
    box("boca_chimenea", (0.3, 0.28, 0.06), (0.62, 0.94, 2.06), stone_dark, root)
    # El fuelle, junto al hogar.
    poly("fuelle", [(0.12, 0.62, 0.3), (0.26, 0.7, 0.3), (0.26, 0.94, 0.3), (0.12, 1.0, 0.3)], [[0, 1, 2, 3]], plank, root)
    # El yunque sobre su tocón, en el patio delante del taller.
    cylinder("toco", 0.16, 0.3, (0.1, -0.2, 0.2), beam, root, segments=8)
    box("yunque_pie", (0.12, 0.1, 0.12), (0.1, -0.2, 0.41), iron, root)
    box("yunque", (0.34, 0.14, 0.09), (0.12, -0.2, 0.51), iron, root)
    poly("pico_yunque", [(0.29, -0.27, 0.47), (0.29, -0.13, 0.47), (0.29, -0.2, 0.555), (0.42, -0.2, 0.51)], [[0, 1, 3], [1, 2, 3], [2, 0, 3]], iron, root)
    # La espada al rojo encima del yunque y el martillo apoyado.
    box("hoja_al_rojo", (0.26, 0.04, 0.015), (0.08, -0.2, 0.565), ember, root)
    hammer = cylinder("mango_martillo", 0.014, 0.28, (-0.12, -0.24, 0.2), beam, root, segments=4)
    hammer.rotation_euler = (0, math.radians(30), 0)
    box("cabeza_martillo", (0.06, 0.08, 0.05), (-0.18, -0.24, 0.32), iron, root)
    # La piedra de afilar, a la izquierda: una rueda en su bastidor.
    for j, y in enumerate((-0.48, -0.28)):
        box(f"bastidor_{j}", (0.05, 0.04, 0.32), (-0.72, y, 0.2), beam, root)
    cylinder("piedra_afilar", 0.17, 0.08, (-0.72, -0.38, 0.32), stone, root, segments=10, axis="Y")
    box("manivela", (0.03, 0.12, 0.03), (-0.72, -0.56, 0.32), iron, root)
    # El barril de templar con su agua, a la derecha.
    cylinder("barril", 0.16, 0.32, (0.9, -0.3, 0.2), plank, root, segments=8)
    for j, z in enumerate((0.1, 0.3)):
        cylinder(f"aro_barril_{j}", 0.165, 0.025, (0.9, -0.3, z), iron, root, segments=8)
    cylinder("agua_barril", 0.14, 0.02, (0.9, -0.3, 0.36), water, root, segments=8)
    # El armero de la izquierda, dentro del taller: espadas y lanzas apoyadas en un travesaño.
    box("armero", (0.75, 0.05, 0.06), (-0.68, 0.36, 0.58), beam, root)
    for k, x in enumerate((-0.96, -0.82, -0.68)):
        box(f"espada_{k}", (0.03, 0.015, 0.42), (x, 0.4, 0.33), steel, root)
        box(f"guarda_{k}", (0.09, 0.02, 0.02), (x, 0.4, 0.55), iron, root)
    for k, x in enumerate((-0.5, -0.38)):
        cylinder(f"asta_lanza_{k}", 0.012, 0.75, (x, 0.42, 0.45), beam, root, segments=4)
        poly(f"punta_lanza_{k}", [(x - 0.03, 0.42, 0.82), (x + 0.03, 0.42, 0.82), (x, 0.42, 0.95)], [[0, 1, 2]], steel, root)
    # Un escudo redondo colgado en la pared del fondo.
    cylinder("escudo_pared", 0.17, 0.03, (-0.3, 1.12, 0.6), iron, root, segments=10, axis="Y")
    cylinder("umbo", 0.05, 0.03, (-0.3, 1.09, 0.6), steel, root, segments=6, axis="Y")
    # El montón de carbón y unos lingotes delante a la derecha.
    ico("carbon_0", 1.0, (0.72, -0.95, 0.08), coal, root).scale = (0.22, 0.16, 0.1)
    ico("carbon_1", 1.0, (0.98, -0.9, 0.07), coal, root).scale = (0.14, 0.12, 0.07)
    for k, (x, z) in enumerate(((-0.25, 0.08), (-0.1, 0.08), (-0.18, 0.13))):
        box(f"lingote_{k}", (0.12, 0.06, 0.05), (x, -0.9, z), iron, root)
    # La bandera del equipo, en la esquina del taller.
    cylinder("mastil_bandera", 0.03, 1.4, (-1.22, 1.22, 1.1), beam, root, segments=5)
    box("bandera", (0.03, 0.42, 0.26), (-1.22, 1.0, 1.66), flag, root)
    return _still


def _awning(name, x0, x1, y0, y1, z_back, z_front, stripes, mats, parent):
    """Toldo inclinado de rayas, de x0 a x1: alto atrás (y1) y bajo delante (y0)."""
    width = (x1 - x0) / stripes
    for k in range(stripes):
        a, b = x0 + k * width, x0 + (k + 1) * width
        poly(
            f"{name}_{k}",
            [(a, y0, z_front), (b, y0, z_front), (b, y1, z_back), (a, y1, z_back)],
            [[0, 1, 2, 3]],
            mats[k % len(mats)],
            parent,
        )


def market(root):
    """Mercado de 3 x 3: una plaza empedrada con tres puestos de madera y toldos de rayas (uno con el color del equipo), cajas de fruta y de pan, sacos de grano, troncos apilados, un cofre de oro con su balanza, toneles y la bandera del equipo."""
    paving = material("empedrado", srgb("#a39a88"))
    paving_dark = material("empedrado_oscuro", srgb("#7d7566"))
    beam = material("vigas", srgb("#5c3a22"))
    plank = material("tablas", srgb("#b07d4a"))
    cloth = material("toldo_blanco", srgb("#f2efe6"))
    cloth_red = material("toldo_rojo", srgb("#c0392b"))
    cloth_green = material("toldo_verde", srgb("#3f8f4a"))
    team = material("toldo_equipo", (1, 1, 1), team=True)
    apple = material("manzanas", srgb("#d64535"))
    orange = material("naranjas", srgb("#f0a030"))
    bread = material("pan", srgb("#c98a3e"))
    sack = material("sacos", srgb("#d9c49a"))
    log = material("troncos", srgb("#8a5a35"))
    log_end = material("corte_tronco", srgb("#e0b878"))
    gold = material("oro", srgb("#e8c34a"))
    iron = material("hierro", srgb("#3b3f48"))
    flag = material("bandera_equipo", (1, 1, 1), team=True)

    # La plaza empedrada, con un borde más oscuro.
    box("suelo_plaza", (2.7, 2.7, 0.05), (0, 0, 0.025), paving_dark, root)
    box("plaza", (2.5, 2.5, 0.02), (0, 0, 0.06), paving, root)

    def stall(name, x, y, mats, goods):
        """Un puesto: mostrador, cuatro postes, el toldo de rayas y lo que vende encima."""
        for k, (dx, dy) in enumerate(((-0.38, -0.22), (0.38, -0.22), (-0.38, 0.28), (0.38, 0.28))):
            box(f"{name}_poste_{k}", (0.06, 0.06, 0.78), (x + dx, y + dy, 0.45), beam, root)
        box(f"{name}_mostrador", (0.82, 0.36, 0.3), (x, y - 0.06, 0.22), plank, root)
        box(f"{name}_tablero", (0.88, 0.42, 0.04), (x, y - 0.06, 0.39), beam, root)
        _awning(f"{name}_toldo", x - 0.48, x + 0.48, y - 0.36, y + 0.34, 0.95, 0.78, 4, mats, root)
        goods(x, y - 0.06, 0.41)

    def fruit(x, y, z):
        for k in range(6):
            mat = apple if k % 2 == 0 else orange
            ico(f"fruta_{x:.1f}_{k}", 0.055, (x - 0.25 + (k % 3) * 0.12, y - 0.07 + (k // 3) * 0.13, z + 0.05), mat, root)
        box(f"cesta_{x:.1f}", (0.22, 0.2, 0.08), (x + 0.24, y, z + 0.04), plank, root)
        for k in range(3):
            ico(f"fruta_cesta_{x:.1f}_{k}", 0.05, (x + 0.18 + k * 0.06, y, z + 0.1), apple, root)

    def loaves(x, y, z):
        for k in range(4):
            loaf = ico(f"pan_{k}", 1.0, (x - 0.27 + k * 0.18, y, z + 0.05), bread, root)
            loaf.scale = (0.075, 0.12, 0.05)

    def coins(x, y, z):
        box("cofre", (0.26, 0.18, 0.14), (x - 0.2, y, z + 0.07), plank, root)
        box("cofre_oro", (0.22, 0.14, 0.03), (x - 0.2, y, z + 0.15), gold, root)
        # La balanza: un pie, la cruz y dos platillos.
        box("balanza_pie", (0.03, 0.03, 0.26), (x + 0.18, y, z + 0.13), iron, root)
        box("balanza_cruz", (0.3, 0.02, 0.02), (x + 0.18, y, z + 0.26), iron, root)
        for j, dx in enumerate((-0.13, 0.13)):
            cylinder(f"platillo_{j}", 0.06, 0.015, (x + 0.18 + dx, y, z + 0.17), gold, root, segments=8)

    # Los tres puestos: el del fondo con el toldo del equipo y el oro; a los lados, la fruta y el pan.
    stall("puesto_fondo", 0.15, 0.7, [team, cloth], coins)
    stall("puesto_izq", -0.75, -0.2, [cloth_red, cloth], fruit)
    stall("puesto_der", 0.85, -0.35, [cloth_green, cloth], loaves)
    # Sacos de grano y troncos apilados en la plaza, para vender.
    for k, (x, y) in enumerate(((-1.05, 0.75), (-0.8, 0.95), (-1.05, 1.05))):
        ico(f"saco_{k}", 1.0, (x, y, 0.16), sack, root).scale = (0.13, 0.11, 0.15)
    for k, (y, z) in enumerate(((-1.0, 0.13), (-0.86, 0.13), (-0.93, 0.25))):
        cylinder(f"tronco_{k}", 0.065, 0.6, (-0.1, y, z), log, root, segments=6, axis="X")
        for j, dx in enumerate((-0.301, 0.301)):
            cylinder(f"corte_{k}_{j}", 0.06, 0.005, (-0.1 + dx, y, z), log_end, root, segments=6, axis="X")
    # Toneles junto al puesto de la derecha.
    for k, (x, y) in enumerate(((1.15, 0.35), (1.15, 0.65))):
        cylinder(f"tonel_{k}", 0.13, 0.3, (x, y, 0.2), plank, root, segments=8)
        cylinder(f"aro_tonel_{k}", 0.135, 0.025, (x, y, 0.28), iron, root, segments=8)
    # La bandera del equipo, en la esquina del fondo.
    cylinder("mastil_bandera", 0.03, 1.4, (1.2, 1.2, 0.75), beam, root, segments=5)
    box("bandera", (0.03, 0.42, 0.26), (1.2, 0.98, 1.32), flag, root)
    return _still


def settlement(root):
    """Asentamiento abandonado de 3 x 3: losas de piedra rotas, restos de muros, una columna caída y escombros, sin color de equipo."""
    stone = material("piedra_vieja", srgb("#8a8478"))
    stone_light = material("piedra_vieja_clara", srgb("#a8a090"))
    stone_dark = material("piedra_vieja_oscura", srgb("#5e5a52"))
    moss = material("musgo", srgb("#4a7f3a"))
    earth = material("tierra_vieja", srgb("#8a6a45"))

    # Suelo de tierra con losas sueltas (no todas: unas faltan y otras están hundidas).
    box("suelo", (2.7, 2.7, 0.03), (0, 0, 0.015), earth, root)
    slabs = 0
    for j in range(4):
        for i in range(4):
            if (i, j) in ((0, 3), (2, 1), (3, 0), (3, 3)):
                continue
            x = -1.0 + i * 0.66
            y = -1.0 + j * 0.66
            h = 0.06 if (i + j) % 3 else 0.04
            box(f"losa_{slabs}", (0.6, 0.6, h), (x, y, 0.03 + h / 2), stone if (i + 2 * j) % 3 else stone_light, root)
            slabs += 1
    # Restos de muros al fondo y a la izquierda (en pantalla, arriba): tramos de distinta altura.
    walls = [
        ((-1.15, 0.6), (0.3, 0.9, 0.32)), ((-1.15, -0.45), (0.3, 0.6, 0.18)), ((-0.55, 1.15), (0.7, 0.3, 0.4)),
        ((0.45, 1.15), (0.6, 0.3, 0.22)), ((1.12, 1.12), (0.32, 0.32, 0.5)),
    ]
    for k, ((x, y), (w, d, h)) in enumerate(walls):
        box(f"muro_{k}", (w, d, h), (x, y, 0.03 + h / 2), stone_dark if k % 2 else stone, root)
        box(f"musgo_{k}", (w * 0.7, d * 0.7, 0.03), (x, y, 0.045 + h), moss, root)
    # Una columna en pie, rota, y otra caída en el suelo.
    cylinder("columna", 0.13, 0.62, (0.95, -0.2, 0.34), stone_light, root, segments=7)
    cylinder("columna_caida", 0.12, 0.85, (0.15, -0.7, 0.16), stone_light, root, segments=7, axis="Y")
    root.children[-1].rotation_euler = (0, 0, 1.1)
    # Escombros y alguna mata.
    rubble = [(-0.6, -0.95, 0.09), (0.55, 0.35, 0.08), (-0.3, 0.45, 0.1), (1.05, -0.95, 0.07), (-0.95, 1.0, 0.09)]
    for k, (x, y, r) in enumerate(rubble):
        obj = ico(f"escombro_{k}", r, (x, y, 0.06 + r * 0.5), stone_dark if k % 2 else stone, root)
        obj.scale = (1.0, 0.85, 0.6)
    for k, (x, y) in enumerate([(-0.75, 0.1), (0.3, 0.85), (0.85, 0.55)]):
        ico(f"mata_{k}", 0.1, (x, y, 0.1), moss, root)
    return _still


def fish(root):
    """Banco de peces: ondas en el agua y unos peces saltando."""
    ripple = material("onda", srgb("#8cc0e8"))
    ripple_dark = material("onda_oscura", srgb("#4a7fb5"))
    scale = material("escamas", srgb("#d5d9e0"))
    back = material("lomo", srgb("#4a5162"))
    cylinder("onda_1", 0.36, 0.02, (0, 0, 0.01), ripple_dark, root, segments=10)
    cylinder("onda_2", 0.26, 0.03, (0, 0, 0.02), ripple, root, segments=10)
    cylinder("onda_3", 0.16, 0.04, (0, 0, 0.03), ripple_dark, root, segments=8)
    for k, (x, y, z, turn, tilt) in enumerate([(-0.14, -0.04, 0.2, 30, -35), (0.15, 0.1, 0.3, -50, 25),
                                               (0.02, -0.2, 0.12, 100, -15)]):
        body = ico(f"pez_{k}", 1.0, (x, y, z), scale, root)
        body.scale = (0.06, 0.17, 0.075)
        body.rotation_euler = (math.radians(tilt), 0, math.radians(turn))
        top = ico(f"aleta_{k}", 1.0, (x, y, z + 0.05), back, root)
        top.scale = (0.035, 0.1, 0.04)
        top.rotation_euler = (math.radians(tilt), 0, math.radians(turn))
    return _still


MODELS = {
    "spearman": spearman,
    "archer": archer,
    "horseman": horseman,
    "barracks": barracks,
    "cursed_gates": cursed_gates,
    "great_flamethrower": great_flamethrower,
    "cult_totem": cult_totem,
    "teleporter": teleporter,
    "observatory": observatory,
    "watch_tower": watch_tower,
    "stable": stable,
    "archery_range": archery_range,
    "smithy": smithy,
    "market": market,
    "fishing_boat": fishing_boat,
    "war_galley": war_galley,
    "dock": dock,
    "fish": fish,
    "soldier": soldier,
    "villager": villager,
    "deer": deer,
    "goat": goat,
    "tree": tree,
    "dead_tree": dead_tree,
    "crystals": crystals,
    "gold_mine": gold_mine,
    "berry_bush": berry_bush,
    "meat": meat,
    "settlement": settlement,
}

# Las tropas de las otras razas, el Pistolero, los héroes, Milo, las murallas, las mascotas, el
# asedio, la fortaleza, el templo con sus sanadores y las criaturas, y las tropas de élite, en sus
# archivos (al final: usan lo de arriba).
import creature_models  # noqa: E402
import elite_models  # noqa: E402
import fortress_models  # noqa: E402
import hero_models  # noqa: E402
import pet_models  # noqa: E402
import race_models  # noqa: E402
import siege_models  # noqa: E402
import temple_models  # noqa: E402
import wall_models  # noqa: E402

MODELS.update(race_models.MODELS)
MODELS.update(hero_models.MODELS)
MODELS.update(wall_models.MODELS)
MODELS.update(pet_models.MODELS)
MODELS.update(siege_models.MODELS)
MODELS.update(fortress_models.MODELS)
MODELS.update(temple_models.MODELS)
MODELS.update(creature_models.MODELS)
MODELS.update(elite_models.MODELS)
