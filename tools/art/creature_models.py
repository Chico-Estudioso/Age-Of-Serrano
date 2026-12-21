"""Modelos low poly de las criaturas del templo de cada raza (docs/CONTENIDO_NUEVO.md).

Mismas reglas que models.py: cada modelo crea sus piezas bajo `root` y devuelve pose(anim,
fotograma, total); solo se mueven los vacíos (huesos), 1 casilla = 1 unidad, mira hacia -Y
y su izquierda queda en +X. Son grandes: se modelan a su tamaño de verdad, con el vacío
"root" escalado como los héroes. No mejoran con el equipo: no llevan "metal".

- Quejo (Sergones): un gigante con armadura de placas y un martillo de guerra.
- Cerberin (Lohloboh): un lobo enorme de tres cabezas con collares de pinchos.
- Sevillista (Querberos): un demonio rojo y blanco con alas, cuernos y cola.
- Antropomorfo (Sevix): un ser de cristal con forma de persona que dispara rayos.
"""

import math

from hero_models import _grow, _human
from models import _walk_legs, box, cylinder, empty, ico, material, srgb
from race_models import (
    _alien_palette,
    _cult_palette,
    _fx,
    _gun_pose,
    _horns,
    _melee_pose,
    _tilted,
    _wolf_head,
    _wolf_palette,
)

# Como los héroes grandes (Trofollo, Yeti): más no cabe en la celda de 136 del atlas.
GIANT = 1.45


def quejo(root):
    """Quejo (Sergones): un gigante con armadura de placas, sobreveste del equipo, yelmo cerrado con
    cresta y un martillo de guerra enorme; cada tres golpes aturde."""
    _grow(root, GIANT)
    skin = material("piel", srgb("#f0c8a0"))
    plate = material("placas", srgb("#737a8c"))
    plate_light = material("placas_claras", srgb("#a3a9b8"))
    iron = material("hierro_oscuro", srgb("#4a5162"))
    team = material("sobreveste_equipo", (1, 1, 1), team=True)
    leather = material("cuero", srgb("#5c3a22"))
    wood = material("mango", srgb("#8a5a35"))
    gold = material("remaches", srgb("#c9a032"))
    hips, legs, arms, head = _human(root, skin, plate, iron, iron, None, broad=1.45)
    # La sobreveste, el cinto con hebilla y el faldar de placas.
    box("sobreveste", (0.36, 0.25, 0.27), (0, 0, 0.13), team, hips)
    box("peto", (0.26, 0.04, 0.2), (0, -0.13, 0.17), plate_light, hips)
    box("cinto", (0.38, 0.26, 0.05), (0, 0, 0.0), leather, hips)
    box("hebilla", (0.06, 0.03, 0.045), (0, -0.135, 0.0), gold, hips)
    box("faldar", (0.32, 0.23, 0.11), (0, 0, -0.07), plate_light, hips)
    # El yelmo cerrado con la visera y una cresta del equipo.
    box("yelmo", (0.18, 0.18, 0.17), (0, 0, 0.03), plate_light, head)
    box("visera", (0.14, 0.02, 0.025), (0, -0.092, 0.03), iron, head)
    box("cresta", (0.035, 0.19, 0.08), (0, 0.01, 0.15), team, head)
    # Hombreras y guanteletes; grebas en las piernas.
    for k, arm in enumerate(arms):
        ico(f"hombrera_{k}", 0.1, (0, 0, 0.01), plate_light, arm).scale = (1.0, 1.0, 0.7)
        box(f"guantelete_{k}", (0.12, 0.12, 0.08), (0, 0, -0.22), plate_light, arm)
    for k, leg in enumerate(legs):
        box(f"greba_{k}", (0.14, 0.15, 0.12), (0, -0.01, -0.24), plate_light, leg)
    # El martillo en la derecha: mango largo y una cabeza de hierro con la boca dorada.
    hammer = empty("martillo", (0, -0.03, -0.27), arms[1])
    cylinder("mango_martillo", 0.022, 0.34, (0, 0, -0.05), wood, hammer, segments=6)
    box("cabeza_martillo", (0.12, 0.24, 0.13), (0, 0, -0.21), iron, hammer)
    for k, y in enumerate((-0.125, 0.125)):
        box(f"boca_martillo_{k}", (0.13, 0.02, 0.14), (0, y, -0.21), gold, hammer)
    return _melee_pose(hips, legs, arms, 0.40)


def cerberin(root):
    """Cerberin (Lohloboh): un lobo enorme de tres cabezas, con un collar de pinchos en cada cuello
    y la manta del equipo al lomo; muerde con las tres, una tras otra."""
    _grow(root, GIANT)
    c = _wolf_palette()
    body_z = 0.42
    body = ico("cuerpo", 1.0, (0, 0.02, body_z), c["fur"], root)
    body.scale = (0.17, 0.34, 0.16)
    chest = ico("pecho", 1.0, (0, -0.2, body_z + 0.02), c["fur"], root)
    chest.scale = (0.18, 0.15, 0.17)
    belly = ico("vientre", 1.0, (0, 0.02, body_z - 0.07), c["fur_light"], root)
    belly.scale = (0.12, 0.26, 0.08)
    ridge = ico("lomo", 1.0, (0, 0.0, body_z + 0.11), c["fur_dark"], root)
    ridge.scale = (0.07, 0.3, 0.05)
    # La manta del equipo al lomo, con el borde de cuero.
    box("manta", (0.3, 0.26, 0.03), (0, 0.03, body_z + 0.15), c["team"], root)
    box("borde_manta", (0.31, 0.03, 0.12), (0, -0.1, body_z + 0.1), c["leather"], root)
    box("borde_manta_atras", (0.31, 0.03, 0.12), (0, 0.16, body_z + 0.1), c["leather"], root)
    for side, x in (("der", -0.155), ("izq", 0.155)):
        box(f"faldon_manta_{side}", (0.03, 0.24, 0.14), (x, 0.03, body_z + 0.07), c["team"], root)
    # Patas gruesas, con garras.
    legs = []
    hip_z = body_z - 0.04
    for name, y in (("delantera", -0.2), ("trasera", 0.22)):
        for side, x in (("der", -0.11), ("izq", 0.11)):
            pivot = empty(f"pata_{name}_{side}", (x, y, hip_z), root)
            box(f"muslo_{name}_{side}", (0.09, 0.11, 0.2), (0, 0, -0.1), c["fur"], pivot)
            box(f"canilla_{name}_{side}", (0.065, 0.075, 0.18), (0, 0.01, -0.27), c["fur_dark"], pivot)
            box(f"zarpa_{name}_{side}", (0.08, 0.11, 0.04), (0, -0.02, -hip_z + 0.02), c["fur_dark"], pivot)
            box(f"garras_{name}_{side}", (0.07, 0.03, 0.025), (0, -0.08, -hip_z + 0.012), c["claw"], pivot)
            legs.append(pivot)
    fr, fl, br, bl = legs
    # Tres cuellos, abiertos en abanico, cada uno con su cabeza y su collar.
    necks = []
    for k, (x, y, z, yaw) in enumerate(((0.0, -0.3, 0.13, 0), (0.16, -0.24, 0.05, 42), (-0.16, -0.24, 0.05, -42))):
        neck = empty(f"cuello_{k}", (x, y, body_z + z), root)
        neck_m = box(f"cuello_m_{k}", (0.1, 0.18, 0.11), (0, -0.07, 0.04), c["fur"], neck)
        _tilted(neck_m, x=-25)
        collar = cylinder(f"collar_{k}", 0.068, 0.04, (0, -0.06, 0.04), c["team"], neck, segments=8, axis="Y")
        _tilted(collar, x=-25)
        for j, (sx, sz) in enumerate(((0.07, 0.04), (-0.07, 0.04), (0.0, 0.11))):
            spike = cylinder(f"pincho_{k}_{j}", 0.014, 0.05, (sx, -0.06, sz), c["claw"], neck, segments=4,
                             radius_top=0.0)
            _tilted(spike, y=math.copysign(70, -sx) if sx else 0)
        _wolf_head(neck, c, (0, -0.17, 0.12), size=1.1 if k == 0 else 1.0)
        necks.append((neck, yaw))
    tail = empty("cola", (0, 0.34, body_z + 0.06), root)
    tail_m = cylinder("cola_m", 0.05, 0.34, (0, 0.13, 0.04), c["fur"], tail, segments=6, radius_top=0.02)
    _tilted(tail_m, x=-70)
    ico("punta_cola", 0.035, (0, 0.27, 0.1), c["fur_dark"], tail)

    def bite(u, start):
        """Lo que se adelanta una cabeza al morder: arranca en `start` y dura 0,35 del ciclo."""
        t = (u - start) / 0.35
        return math.sin(math.pi * t) if 0 <= t < 1 else 0.0

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        tail.rotation_euler = (0, 0, math.radians(8) * math.sin(phase))
        root_z = 0.0
        if anim == "andar":
            _walk_legs(legs, phase, 30)
            for k, (neck, yaw) in enumerate(necks):
                neck.rotation_euler = (math.radians(5) * math.sin(phase * 2 + k), 0, math.radians(yaw))
            tail.rotation_euler = (0, 0, math.radians(18) * math.sin(phase))
        elif anim == "atacar":
            u = frame / total
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            fr.rotation_euler = (math.radians(-10), 0, 0)
            fl.rotation_euler = (math.radians(-10), 0, 0)
            for k, (neck, yaw) in enumerate(necks):
                lunge = bite(u, (0.0, 0.25, 0.45)[k])
                neck.rotation_euler = (math.radians(-35) * lunge + math.radians(10) * (1 - lunge), 0,
                                       math.radians(yaw * (1 - 0.4 * lunge)))
            root_z = -0.01
        else:
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            for k, (neck, yaw) in enumerate(necks):
                neck.rotation_euler = (math.radians(4) * math.sin(phase + 2 * k), 0,
                                       math.radians(yaw + 6 * math.sin(phase + k)))
        br.location.z = hip_z + root_z
        bl.location.z = hip_z + root_z

    return pose


def sevillista(root):
    """Sevillista (Querberos): un demonio rojo con la camiseta blanca de franjas rojas, alas del color
    del equipo, cuernos grandes y cola de punta; al golpear se le enciende un brillo de sangre (se cura
    con el daño que hace)."""
    _grow(root, GIANT)
    c = _cult_palette()
    white = material("camiseta_blanca", srgb("#f4f1e8"))
    red = material("franjas_rojas", srgb("#9b2c2c"))
    dark = c["under"]
    claw = material("garras_demonio", srgb("#1b1f2a"))
    blood = material("brillo_sangre", srgb("#d0503a"))
    blood_core = material("brillo_sangre_centro", srgb("#f0d870"))
    base = 0.42
    hips = empty("cadera", (0, 0, base), root)
    legs = []
    for side, x in (("izq", -0.08), ("der", 0.08)):
        pivot = empty(f"pierna_{side}", (x, 0, base), root)
        box(f"muslo_{side}", (0.1, 0.12, 0.2), (0, 0, -0.1), c["skin"], pivot)
        shin = box(f"canilla_{side}", (0.07, 0.08, 0.17), (0, 0.04, -0.27), c["skin"], pivot)
        _tilted(shin, x=12)
        box(f"pezuna_{side}", (0.09, 0.12, 0.05), (0, -0.01, -base + 0.025), dark, pivot)
        legs.append(pivot)
    # El pantalón rojo y la camiseta blanca con franjas rojas y el cuello rojo.
    box("calzon", (0.27, 0.19, 0.12), (0, 0, -0.03), red, hips)
    box("torso", (0.32, 0.2, 0.3), (0, 0, 0.17), white, hips)
    for k, x in enumerate((-0.1, 0.0, 0.1)):
        box(f"franja_{k}", (0.035, 0.205, 0.3), (x, 0, 0.17), red, hips)
    box("cuello", (0.16, 0.12, 0.04), (0, 0, 0.33), red, hips)
    # La cabeza: cara roja, ojos de brasa, colmillos y unos cuernos grandes.
    head = empty("cabeza", (0, -0.02, 0.42), hips)
    face = ico("cara", 1.0, (0, 0, 0.03), c["skin"], head)
    face.scale = (0.1, 0.095, 0.1)
    box("mandibula", (0.1, 0.07, 0.04), (0, -0.05, -0.04), c["skin"], head)
    for side, x in (("der", -0.035), ("izq", 0.035)):
        ico(f"ojo_{side}", 0.017, (x, -0.085, 0.05), c["eye"], head)
        fang = cylinder(f"colmillo_{side}", 0.01, 0.04, (x * 0.8, -0.085, -0.045), c["horn"], head, segments=4,
                        radius_top=0.0)
        _tilted(fang, x=180)
    _horns(head, c, 0.09, 0.08, size=1.7, up=35)
    # Las alas del equipo, abiertas a la espalda, con los huesos oscuros.
    wings = []
    for side, x in (("izq", 1), ("der", -1)):
        wing = empty(f"ala_{side}", (0.06 * x, 0.1, 0.26), hips)
        bone = box(f"hueso_ala_{side}", (0.34, 0.025, 0.025), (0.17 * x, 0.0, 0.12), dark, wing)
        _tilted(bone, y=-25 * x)
        membrane = box(f"membrana_{side}", (0.3, 0.015, 0.26), (0.16 * x, 0.005, -0.01), c["robe"], wing)
        _tilted(membrane, y=-10 * x)
        cylinder(f"garfio_ala_{side}", 0.012, 0.05, (0.32 * x, 0.0, 0.2), claw, wing, segments=4, radius_top=0.0)
        wings.append((wing, x))
    _tilted(box("cola_m", (0.04, 0.04, 0.3), (0, 0.17, -0.12), c["skin"], hips), x=-55)
    tip = cylinder("punta_cola", 0.04, 0.07, (0, 0.3, -0.21), dark, hips, segments=3, radius_top=0.0)
    _tilted(tip, x=-125)
    arms = []
    for side, x in (("izq", 0.2), ("der", -0.2)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.28), hips)
        box(f"manga_{side}", (0.11, 0.11, 0.09), (0, 0, -0.02), white, pivot)
        box(f"brazo_{side}_m", (0.09, 0.1, 0.25), (0, 0, 0), c["skin"], pivot, offset=(0, 0, -0.13))
        ico(f"mano_{side}", 0.055, (0, 0, -0.29), c["skin"], pivot)
        for j, dx in enumerate((-0.03, 0.0, 0.03)):
            nail = cylinder(f"garra_{side}_{j}", 0.011, 0.06, (dx, -0.03, -0.34), claw, pivot, segments=4,
                            radius_top=0.0)
            _tilted(nail, x=200)
        arms.append(pivot)

    def make_glow(bone_):
        ico("sangre_m", 0.07, (0, 0, 0), blood, bone_)
        ico("sangre_centro", 0.035, (0, -0.03, 0), blood_core, bone_)

    glow = _fx("brillo_sangre", hips, (0, -0.16, 0.18), make_glow)

    def extra(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        flap = math.radians(18 if anim == "andar" else 8) * math.sin(phase)
        for wing, x in wings:
            wing.rotation_euler = (0, 0, x * (math.radians(20) + flap))
        glow.scale = (0, 0, 0)
        if anim == "atacar":
            u = frame / total
            if 0.5 <= u < 0.9:
                grow = math.sin(math.pi * (u - 0.5) / 0.4)
                glow.scale = (grow, grow, grow)

    return _melee_pose(hips, legs, arms, base, extra=extra)


def antropomorfo(root):
    """Antropomorfo (Sevix): un ser de cristal azul con forma de persona, con placas del equipo y un
    núcleo de energía; dispara rayos desde la mano derecha."""
    _grow(root, GIANT)
    c = _alien_palette()
    crystal = material("cristal", srgb("#8cc0e8"))
    crystal_mid = material("cristal_medio", srgb("#4a7fb5"))
    crystal_deep = material("cristal_hondo", srgb("#2c4f7c"))
    core = material("nucleo_rayo", srgb("#f0d870"))
    base = 0.42
    hips = empty("cadera", (0, 0, base), root)
    legs = []
    for side, x in (("izq", -0.07), ("der", 0.07)):
        pivot = empty(f"pierna_{side}", (x, 0, base), root)
        cylinder(f"muslo_{side}", 0.06, 0.22, (0, 0, -0.11), crystal_mid, pivot, segments=4, radius_top=0.075)
        cylinder(f"canilla_{side}", 0.04, 0.18, (0, 0, -0.3), crystal_deep, pivot, segments=4, radius_top=0.06)
        cylinder(f"pie_{side}", 0.06, 0.04, (0, -0.02, -base + 0.02), crystal_deep, pivot, segments=4)
        legs.append(pivot)
    # El tronco: dos pirámides de cristal (ancho en los hombros), con las placas del equipo.
    cylinder("vientre", 0.08, 0.16, (0, 0, 0.06), crystal_mid, hips, segments=5, radius_top=0.15)
    cylinder("pecho", 0.15, 0.18, (0, 0, 0.23), crystal, hips, segments=5, radius_top=0.1)
    box("placa_pecho", (0.18, 0.03, 0.1), (0, -0.13, 0.22), c["team"], hips)
    box("placa_espalda", (0.18, 0.03, 0.1), (0, 0.13, 0.22), c["team"], hips)
    box("cinto", (0.2, 0.18, 0.04), (0, 0, 0.0), c["team"], hips)
    ico("nucleo", 0.045, (0, -0.15, 0.22), core, hips)
    # Esquirlas que le salen de los hombros y de la espalda.
    for k, (x, y, z, tx, ty, r, h) in enumerate((
        (0.14, 0.03, 0.38, -10, -30, 0.05, 0.24), (-0.14, 0.03, 0.38, -10, 30, 0.05, 0.24),
        (0.06, 0.11, 0.36, 30, -12, 0.045, 0.22), (-0.06, 0.11, 0.36, 30, 12, 0.045, 0.22),
        (0.0, 0.13, 0.22, 55, 0, 0.04, 0.18), (0.09, 0.1, 0.12, 50, -30, 0.03, 0.13),
        (-0.09, 0.1, 0.12, 50, 30, 0.03, 0.13),
    )):
        shard = cylinder(f"esquirla_{k}", r, h, (x, y, z), crystal, hips, segments=4, radius_top=0.0)
        _tilted(shard, x=tx, y=ty)
    for k, x in enumerate((-0.07, 0.07)):
        facet = cylinder(f"faceta_{k}", 0.04, 0.12, (x, -0.11, 0.1), crystal, hips, segments=4, radius_top=0.0)
        _tilted(facet, x=-15)
    # La cabeza: un octaedro de cristal con un ojo encendido.
    head = empty("cabeza", (0, 0, 0.43), hips)
    cylinder("cabeza_arriba", 0.09, 0.1, (0, 0, 0.05), crystal, head, segments=4, radius_top=0.0)
    cylinder("cabeza_abajo", 0.0, 0.1, (0, 0, -0.05), crystal, head, segments=4, radius_top=0.09)
    ico("ojo", 0.03, (0, -0.065, 0.0), core, head)
    for k, x in enumerate((-0.07, 0.07)):
        horn = cylinder(f"pua_cabeza_{k}", 0.025, 0.12, (x, 0.0, 0.07), crystal_mid, head, segments=4, radius_top=0.0)
        _tilted(horn, y=math.copysign(35, -x))
    arms = []
    for side, x in (("izq", 0.19), ("der", -0.19)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.3), hips)
        cylinder(f"hombro_{side}", 0.06, 0.08, (0, 0, 0.0), c["team"], pivot, segments=4)
        cylinder(f"brazo_{side}_m", 0.04, 0.24, (0, 0, -0.13), crystal_mid, pivot, segments=4, radius_top=0.05)
        cylinder(f"mano_{side}", 0.045, 0.07, (0, 0, -0.28), crystal, pivot, segments=4, radius_top=0.02)
        spike = cylinder(f"pua_brazo_{side}", 0.03, 0.12, (0, 0.04, -0.12), crystal, pivot, segments=4, radius_top=0.0)
        _tilted(spike, x=150)
        arms.append(pivot)
    ico("palma_rayo", 0.028, (0, -0.02, -0.31), core, arms[1])

    def make_ray(bone):
        # Corto: el rayo de verdad es el proyectil; esto es el fogonazo (y así no se sale de la celda).
        box("rayo", (0.06, 0.06, 0.18), (0, 0, -0.09), core, bone)
        ico("destello", 0.09, (0, 0, 0.0), core, bone)
        ico("punta_rayo", 0.055, (0, 0, -0.18), crystal, bone)

    ray = _fx("rayo_m", arms[1], (0, 0, -0.33), make_ray)

    def bob(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        head.rotation_euler = (0, 0, math.radians(10) * math.sin(phase))

    return _gun_pose(hips, legs, arms, ray, base, extra=bob)


MODELS = {
    "quejo": quejo,
    "cerberin": cerberin,
    "sevillista": sevillista,
    "antropomorfo": antropomorfo,
}
