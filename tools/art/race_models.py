"""Modelos low poly de las tropas de las otras razas y del Pistolero (docs/RACES_DESIGN.md, apartado 3).

Mismas reglas que models.py: cada modelo crea sus piezas bajo `root` y devuelve pose(anim,
fotograma, total); solo se mueven los vacíos (huesos), 1 casilla = 1 unidad, mira hacia -Y
y su izquierda queda en +X. Las armas, cascos y escudos de las que mejoran con el equipo
(infantería, contra caballería y caballería) llevan el material "metal".

- Lohloboh: hombres lobo marrones, con taparrabos y manto del color del equipo.
- Querberos: cultistas del infierno, con túnica del color del equipo, capucha oscura y cuernos.
- Sevix: extraterrestres verdes de cabeza grande, con traje morado y placas del color del equipo.
"""

import math

from models import _prism, _walk_legs, box, cylinder, empty, ico, material, poly, srgb


# --- Poses comunes -------------------------------------------------------------------------


def _walk_at(hips, legs, arms, phase, base, arm_swing=(0.4, 0.8), stride=28):
    swing = math.radians(stride) * math.sin(phase)
    legs[0].rotation_euler = (swing, 0, 0)
    legs[1].rotation_euler = (-swing, 0, 0)
    arms[0].rotation_euler = (-swing * arm_swing[0], 0, 0)
    arms[1].rotation_euler = (swing * arm_swing[1], 0, 0)
    hips.location.z = base + 0.02 * abs(math.sin(phase))


def _stand_at(hips, legs, arms, phase, base):
    for limb in (*legs, *arms):
        limb.rotation_euler = (0, 0, 0)
    hips.location.z = base + 0.006 * math.sin(phase)


def _melee_pose(hips, legs, arms, base, extra=None):
    """Como el soldado: levanta el arma por encima de la cabeza y la baja de golpe."""

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, base)
        elif anim == "atacar":
            u = frame / total
            raise_, strike = math.radians(-150), math.radians(-35)
            if u < 0.6:
                weapon = raise_ + (strike - raise_) * (1 - u / 0.6)
            else:
                weapon = strike + (raise_ - strike) * (1 - (u - 0.6) / 0.4)
            legs[0].rotation_euler = (math.radians(14), 0, 0)
            legs[1].rotation_euler = (math.radians(-14), 0, 0)
            arms[0].rotation_euler = (math.radians(-40), 0, math.radians(-10))
            arms[1].rotation_euler = (weapon, 0, math.radians(8))
            hips.location.z = base - 0.01
        else:
            _stand_at(hips, legs, arms, phase, base)
            arms[1].rotation_euler = (math.radians(4) * math.sin(phase), 0, 0)
        if extra:
            extra(anim, frame, total)

    return pose


def _spear_pose(hips, legs, arms, spear, base, extra=None):
    """Como el lancero: lanza de pie al andar y al frente, empujando, al atacar."""

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, base, arm_swing=(0.4, 0.25))
            spear.rotation_euler = (-arms[1].rotation_euler[0], 0, 0)
        elif anim == "atacar":
            u = frame / total
            push = math.sin(math.pi * min(1.0, u / 0.5)) if u < 0.5 else 0.0
            arm = math.radians(-20 - 30 * push)
            legs[0].rotation_euler = (math.radians(16), 0, 0)
            legs[1].rotation_euler = (math.radians(-14), 0, 0)
            arms[0].rotation_euler = (math.radians(-35), 0, math.radians(-10))
            arms[1].rotation_euler = (arm, 0, 0)
            spear.rotation_euler = (math.radians(90) - arm, 0, 0)
            hips.location.z = base - 0.01
        else:
            _stand_at(hips, legs, arms, phase, base)
            spear.rotation_euler = (0, 0, 0)
        if extra:
            extra(anim, frame, total)

    return pose


def _bow_pose(hips, legs, arms, bow, arrow, base, extra=None):
    """Como el arquero: levanta el arco, tensa con la derecha y suelta."""

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        arrow.scale = (1, 1, 1) if anim == "atacar" else (0, 0, 0)
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, base)
            bow.rotation_euler = (-arms[0].rotation_euler[0], 0, 0)
        elif anim == "atacar":
            u = frame / total
            draw = min(1.0, u / 0.7)
            legs[0].rotation_euler = (math.radians(10), 0, 0)
            legs[1].rotation_euler = (math.radians(-10), 0, 0)
            arms[0].rotation_euler = (math.radians(-85), 0, math.radians(-15))
            arms[1].rotation_euler = (math.radians(-85 + 25 * draw), 0, math.radians(30 - 20 * draw))
            bow.rotation_euler = (math.radians(85), 0, 0)
            arrow.scale = (1, 1, 1) if u < 0.75 else (0, 0, 0)
            hips.location.z = base
        else:
            _stand_at(hips, legs, arms, phase, base)
            bow.rotation_euler = (0, 0, 0)
        if extra:
            extra(anim, frame, total)

    return pose


def _gun_pose(hips, legs, arms, flash, base, smoke=None, extra=None):
    """Arma de fuego o de rayos en la derecha: apunta al frente, dispara (fogonazo) y retrocede."""

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        flash.scale = (0, 0, 0)
        if smoke is not None:
            smoke.scale = (0, 0, 0)
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, base, arm_swing=(0.6, 0.3))
        elif anim == "atacar":
            u = frame / total
            # Apunta (0 a 0,3), dispara con un golpe hacia arriba y vuelve a apuntar.
            kick = math.sin(math.pi * (u - 0.3) / 0.3) if 0.3 <= u < 0.6 else 0.0
            legs[0].rotation_euler = (math.radians(12), 0, 0)
            legs[1].rotation_euler = (math.radians(-10), 0, 0)
            arms[0].rotation_euler = (math.radians(10), 0, math.radians(-8))
            arms[1].rotation_euler = (math.radians(-88 - 22 * kick), 0, math.radians(4))
            if 0.3 <= u < 0.45:
                flash.scale = (1, 1, 1)
            if smoke is not None and 0.4 <= u < 0.8:
                grow = 0.7 + 0.6 * (u - 0.4) / 0.4
                smoke.scale = (grow, grow, grow)
            hips.location.z = base
        else:
            _stand_at(hips, legs, arms, phase, base)
            arms[1].rotation_euler = (math.radians(3) * math.sin(phase), 0, 0)
        if extra:
            extra(anim, frame, total)

    return pose


def _rider_pose(mount_legs, neck, tail, rider, arms, rider_z, weapon_rest=-20, extra=None):
    """Como el jinete: la montura trota, el jinete bota y al atacar barre con el arma de lado."""

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        arms[0].rotation_euler = (math.radians(-40), 0, 0)
        if anim == "andar":
            if mount_legs:
                _walk_legs(mount_legs, phase, 26)
            if neck is not None:
                neck.rotation_euler = (math.radians(6) * math.sin(phase * 2), 0, 0)
            if tail is not None:
                tail.rotation_euler = (math.radians(12) * math.sin(phase), 0, 0)
            rider.location.z = rider_z + 0.02 * abs(math.sin(phase))
            arms[1].rotation_euler = (math.radians(weapon_rest), 0, 0)
        elif anim == "atacar":
            u = frame / total
            sweep = (1 - u / 0.6) if u < 0.6 else (u - 0.6) / 0.4
            for leg in mount_legs:
                leg.rotation_euler = (0, 0, 0)
            if neck is not None:
                neck.rotation_euler = (math.radians(-8) * (1 - sweep), 0, 0)
            if tail is not None:
                tail.rotation_euler = (0, 0, 0)
            rider.location.z = rider_z
            arms[1].rotation_euler = (math.radians(-80), 0, math.radians(-40 + 90 * sweep))
        else:
            for leg in mount_legs:
                leg.rotation_euler = (0, 0, 0)
            if neck is not None:
                neck.rotation_euler = (math.radians(5) * (1 - math.cos(phase)) / 2, 0, 0)
            if tail is not None:
                tail.rotation_euler = (math.radians(8) * math.sin(phase), 0, 0)
            rider.location.z = rider_z
            arms[1].rotation_euler = (math.radians(weapon_rest), 0, 0)
        if extra:
            extra(anim, frame, total)

    return pose


def _boat_pose(boat, oars=(), extra=None):
    """Como la galera: se mece y, al navegar, reman (si tiene remos)."""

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
        if extra:
            extra(anim, frame, total)

    return pose


def _fx(name, parent, location, make):
    """Un efecto (fogonazo, humo, rayo) dentro de su propio hueso, que es lo que se escala para
    enseñarlo o esconderlo: en estos modelos solo se animan los vacíos. Empieza escondido."""
    bone = empty(name, location, parent)
    make(bone)
    return bone


def _tilted(obj, x=0.0, y=0.0, z=0.0):
    obj.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
    return obj


def _hull(boat, w, front, back, height, dark, deck):
    """Casco de barco como el de la galera: proa en punta hacia -Y y popa recta."""
    top = [(0, front), (w, front * 0.53), (w, back * 0.73), (w * 0.8, back), (-w * 0.8, back), (-w, back * 0.73),
           (-w, front * 0.53)]
    bottom = [(0, front * 0.78), (w * 0.55, front * 0.39), (w * 0.55, back * 0.67), (w * 0.45, back * 0.87),
              (-w * 0.45, back * 0.87), (-w * 0.55, back * 0.67), (-w * 0.55, front * 0.39)]
    n = len(top)
    verts = [(x, y, 0.0) for x, y in bottom] + [(x, y, height) for x, y in top]
    faces = [list(range(n - 1, -1, -1)), list(range(n, 2 * n))]
    faces += [[k, (k + 1) % n, n + (k + 1) % n, n + k] for k in range(n)]
    poly("casco_m", verts, faces, dark, boat)
    _prism("cubierta", [(x * 0.85, y * 0.9) for x, y in top], height - 0.04, height, deck, boat)


def _oars(boat, w, ys, mat):
    oars = []
    for side, x, sign in (("der", -w, -1), ("izq", w, 1)):
        pivot = empty(f"remos_{side}", (x, 0.0, 0.22), boat)
        for k, y in enumerate(ys):
            box(f"remo_{side}_{k}", (0.36, 0.02, 0.02), (sign * 0.16, y, -0.08), mat, pivot)
        oars.append((pivot, sign))
    return oars


def _mount(root, coat, hoof, z, length, girth, leg_len, team, saddle, thick=0.035):
    """Montura de cuatro patas (lobo, caballo del infierno): devuelve patas, cuello, cabeza y cola."""
    body = ico("cuerpo", 1.0, (0, 0.02, z), coat, root)
    body.scale = (girth, length, girth * 1.1)
    legs = []
    for name, y in (("delantera", -length * 0.62), ("trasera", length * 0.7)):
        for side, x in (("der", -girth * 0.55), ("izq", girth * 0.55)):
            pivot = empty(f"pata_{name}_{side}", (x, y, z - 0.1), root)
            cylinder(f"pata_{name}_{side}_m", thick, leg_len, (0, 0, -leg_len / 2), coat, pivot, segments=5,
                     radius_top=thick * 1.37)
            box(f"pie_{name}_{side}", (thick * 1.7, thick * 2, 0.05), (0, -0.01, -leg_len), hoof, pivot)
            legs.append(pivot)
    box("manta", (girth * 2.1, 0.26, 0.1), (0, 0.02, z + girth * 0.75), team, root)
    box("silla", (0.22, 0.24, 0.05), (0, 0.02, z + girth * 1.05), saddle, root)
    neck = empty("cuello", (0, -length * 0.8, z + 0.08), root)
    head = empty("cabeza_montura", (0, -0.12, 0.2), neck)
    tail = empty("cola", (0, length * 1.02, z + 0.06), root)
    return legs, neck, head, tail


def _seated_rider(root, z, cloth, legs_mat, boots):
    """Jinete sentado (piernas a los lados): devuelve su vacío y los brazos (izq, der)."""
    rider = empty("jinete", (0, 0.02, z), root)
    for side, x in (("izq", -0.14), ("der", 0.14)):
        box(f"pierna_jinete_{side}", (0.06, 0.15, 0.07), (x, -0.05, 0.0), legs_mat, rider)
        box(f"bota_jinete_{side}", (0.06, 0.07, 0.13), (x * 1.05, -0.1, -0.1), boots, rider)
    box("torso_jinete", (0.21, 0.13, 0.25), (0, 0, 0.15), cloth, rider)
    arms = []
    for side, x in (("izq", 0.14), ("der", -0.14)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.25), rider)
        box(f"manga_{side}", (0.065, 0.07, 0.22), (0, 0, 0), cloth, pivot, offset=(0, 0, -0.1))
        arms.append(pivot)
    return rider, arms


# --- Lohloboh: hombres lobo -----------------------------------------------------------------

def _wolf_palette():
    return {
        "fur": material("pelaje_lobo", srgb("#8a5a35")),
        "fur_dark": material("pelaje_lobo_oscuro", srgb("#5c3a22")),
        "fur_light": material("pelaje_lobo_claro", srgb("#d4a86a")),
        "nose": material("hocico_lobo", srgb("#1b1f2a")),
        "eye": material("ojos_lobo", srgb("#f0d870")),
        # Tono hueso, no blanco: los grises claros son los del metal que tiñe la mejora de equipo.
        "claw": material("garras", srgb("#d4a86a")),
        "team": material("manto_equipo", (1, 1, 1), team=True),
        "leather": material("cuero_lobo", srgb("#3b2416")),
    }


def _wolf_head(parent, c, location, size=1.0):
    """Cabeza de lobo con hocico, orejas de punta y ojos amarillos."""
    head = empty("cabeza", location, parent)
    skull = ico("craneo", 1.0, (0, 0, 0.05 * size), c["fur"], head)
    skull.scale = (0.095 * size, 0.1 * size, 0.09 * size)
    box("hocico", (0.07 * size, 0.12 * size, 0.06 * size), (0, -0.11 * size, 0.03 * size), c["fur"], head)
    box("mandibula", (0.06 * size, 0.1 * size, 0.025 * size), (0, -0.1 * size, -0.005 * size), c["fur_light"], head)
    ico("nariz", 0.022 * size, (0, -0.175 * size, 0.05 * size), c["nose"], head)
    for side, x in (("der", -0.05), ("izq", 0.05)):
        ear = cylinder(f"oreja_{side}", 0.032 * size, 0.09 * size, (x * size, 0.02 * size, 0.15 * size), c["fur_dark"],
                       head, segments=4, radius_top=0.0)
        _tilted(ear, x=-8, y=math.copysign(18, -x))
        ico(f"ojo_{side}", 0.014 * size, (x * 0.7 * size, -0.085 * size, 0.085 * size), c["eye"], head)
    return head


def _werewolf(root, c, base=0.42):
    """Hombre lobo de pie, un poco encorvado: devuelve la cadera, las piernas, los brazos y la cola."""
    hips = empty("cadera", (0, 0, base), root)
    legs = []
    for side, x in (("izq", -0.075), ("der", 0.075)):
        pivot = empty(f"pierna_{side}", (x, 0, base), root)
        box(f"muslo_{side}", (0.11, 0.13, 0.22), (0, 0, -0.11), c["fur"], pivot)
        box(f"canilla_{side}", (0.08, 0.09, 0.16), (0, 0.03, -0.29), c["fur_dark"], pivot)
        box(f"pata_{side}", (0.1, 0.15, 0.05), (0, -0.02, -base + 0.025), c["fur_dark"], pivot)
        legs.append(pivot)
    torso = box("torso", (0.3, 0.2, 0.3), (0, 0, 0.16), c["fur"], hips)
    _tilted(torso, x=10)
    pecho = box("pecho", (0.2, 0.03, 0.18), (0, -0.115, 0.17), c["fur_light"], hips)
    _tilted(pecho, x=10)
    box("cinturon", (0.31, 0.21, 0.07), (0, 0, 0.02), c["team"], hips)
    box("taparrabos", (0.13, 0.03, 0.15), (0, -0.11, -0.06), c["team"], hips)
    box("taparrabos_atras", (0.13, 0.03, 0.12), (0, 0.11, -0.05), c["team"], hips)
    box("manto", (0.36, 0.23, 0.07), (0, 0.01, 0.3), c["team"], hips)
    _wolf_head(hips, c, (0, -0.06, 0.35), size=1.15)
    arms = []
    for side, x in (("izq", 0.185), ("der", -0.185)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        box(f"brazo_{side}_m", (0.09, 0.1, 0.27), (0, 0, 0), c["fur"], pivot, offset=(0, 0, -0.12))
        ico(f"mano_{side}", 0.048, (0, 0, -0.28), c["fur_dark"], pivot)
        box(f"garras_{side}", (0.06, 0.03, 0.03), (0, -0.045, -0.3), c["claw"], pivot)
        arms.append(pivot)
    tail = empty("cola", (0, 0.11, 0.02), hips)
    cola = cylinder("cola_m", 0.055, 0.32, (0, 0.11, -0.11), c["fur"], tail, segments=6, radius_top=0.02)
    _tilted(cola, x=-135)
    return hips, legs, arms, tail


def _wolf_gear(hips, arms, c, bracers=True):
    """Detalle de las tropas lobo: tahalí y brazales de cuero, collar de garras, broche del manto y
    taparrabos con el borde oscuro (el color del equipo sigue en el manto y el taparrabos)."""
    strap = box("tahali", (0.045, 0.225, 0.34), (0, 0, 0.16), c["leather"], hips)
    strap.rotation_euler = (math.radians(10), math.radians(-35), 0)
    box("borde_taparrabos", (0.135, 0.034, 0.03), (0, -0.112, -0.12), c["leather"], hips)
    box("borde_taparrabos_atras", (0.135, 0.034, 0.03), (0, 0.112, -0.095), c["leather"], hips)
    ico("broche_manto", 0.03, (0.1, -0.12, 0.3), c["claw"], hips)
    for k, x in enumerate((-0.055, 0.0, 0.055)):
        tooth = cylinder(f"garra_collar_{k}", 0.014, 0.04, (x, -0.135, 0.255), c["claw"], hips, segments=4,
                         radius_top=0.0)
        tooth.rotation_euler = (math.radians(180), 0, 0)
    if bracers:
        for k, arm in enumerate(arms):
            box(f"brazal_{k}", (0.1, 0.11, 0.07), (0, 0, -0.2), c["leather"], arm)


def _tail_wag(tail):
    def extra(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        tail.rotation_euler = (0, 0, math.radians(18 if anim == "andar" else 8) * math.sin(phase))

    return extra


def can(root):
    """Can (infantería): hombre lobo con un hacha y brazaletes de metal."""
    c = _wolf_palette()
    metal = material("metal", srgb("#a3a9b8"))
    wood = material("madera", srgb("#8a5a35"))
    hips, legs, arms, tail = _werewolf(root, c)
    _wolf_gear(hips, arms, c, bracers=False)
    for k, arm in enumerate(arms):
        box(f"brazalete_{k}", (0.1, 0.11, 0.06), (0, 0, -0.18), metal, arm)
    box("mango", (0.03, 0.03, 0.32), (0, -0.05, -0.42), wood, arms[1])
    poly(
        "hoja_hacha",
        [(-0.015, -0.06, -0.47), (0.015, -0.06, -0.47), (-0.015, -0.2, -0.43), (0.015, -0.2, -0.43),
         (-0.015, -0.2, -0.61), (0.015, -0.2, -0.61), (-0.015, -0.06, -0.57), (0.015, -0.06, -0.57)],
        [[0, 2, 4, 6], [1, 7, 5, 3], [0, 1, 3, 2], [2, 3, 5, 4], [4, 5, 7, 6], [6, 7, 1, 0]],
        metal,
        arms[1],
    )
    return _melee_pose(hips, legs, arms, 0.42, _tail_wag(tail))


def colmillo_alto(root):
    """Colmillo Alto (contra caballería): hombre lobo con lanza de hueso y punta de metal como un colmillo."""
    c = _wolf_palette()
    metal = material("metal", srgb("#a3a9b8"))
    bone = material("hueso", srgb("#d4a86a"))
    hips, legs, arms, tail = _werewolf(root, c)
    _wolf_gear(hips, arms, c)
    box("hombrera", (0.13, 0.13, 0.06), (0, 0, 0.02), metal, arms[0])
    spear = empty("lanza", (0, -0.02, -0.28), arms[1])
    cylinder("asta", 0.016, 0.9, (0, 0, 0.04), bone, spear, segments=5)
    cylinder("punta", 0.034, 0.14, (0, 0, 0.56), metal, spear, segments=4, radius_top=0.0)
    box("banderin", (0.012, 0.09, 0.12), (0, 0.05, 0.38), c["team"], spear)
    return _spear_pose(hips, legs, arms, spear, 0.42, _tail_wag(tail))


def colmillar(root):
    """Colmillar (a distancia): hombre lobo con arco de cuerno y aljaba de piel."""
    c = _wolf_palette()
    horn = material("cuerno_arco", srgb("#f4f1e8"))
    feather = material("pluma_roja", srgb("#9b2c2c"))
    wood = material("madera", srgb("#8a5a35"))
    hips, legs, arms, tail = _werewolf(root, c)
    _wolf_gear(hips, arms, c)
    box("aljaba", (0.08, 0.07, 0.26), (0.07, 0.12, 0.2), c["leather"], hips)
    for k, x in enumerate((0.05, 0.09)):
        box(f"flecha_aljaba_{k}", (0.016, 0.016, 0.07), (x, 0.12, 0.37), feather, hips)
    bow = empty("arco", (0, -0.02, -0.28), arms[0])
    box("empunadura", (0.03, 0.03, 0.12), (0, 0, 0), c["leather"], bow)
    _tilted(box("pala_arriba", (0.024, 0.024, 0.22), (0, 0.035, 0.16), horn, bow), x=-24)
    _tilted(box("pala_abajo", (0.024, 0.024, 0.22), (0, 0.035, -0.16), horn, bow), x=24)
    arrow = empty("flecha", (0, 0, -0.28), arms[1])
    box("flecha_asta", (0.012, 0.3, 0.012), (0, -0.12, 0), wood, arrow)
    box("flecha_pluma", (0.03, 0.05, 0.03), (0, 0.02, 0), feather, arrow)
    return _bow_pose(hips, legs, arms, bow, arrow, 0.42, _tail_wag(tail))


def jinete_de_caos(root):
    """Jinete de Caos (caballería): hombre lobo con una cuchilla, a lomos de un lobo enorme y negro."""
    c = _wolf_palette()
    metal = material("metal", srgb("#a3a9b8"))
    coat = material("pelaje_huargo", srgb("#2e3442"))
    paw = material("patas_huargo", srgb("#1b1f2a"))
    red_eye = material("ojos_rojos", srgb("#d0503a"))
    legs, neck, head, tail = _mount(root, coat, paw, 0.4, 0.32, 0.19, 0.28, c["team"], c["leather"], thick=0.06)
    # Lomo peludo: una cresta de pelo a lo largo de la espalda.
    box("crin_lomo", (0.06, 0.4, 0.06), (0, 0.04, 0.6), paw, root)
    neck.location = (0, -0.28, 0.48)
    cylinder("cuello_m", 0.11, 0.18, (0, -0.04, 0.04), coat, neck, segments=6, radius_top=0.1)
    head.location = (0, -0.1, 0.06)
    skull = ico("craneo_huargo", 1.0, (0, -0.02, 0.0), coat, head)
    skull.scale = (0.12, 0.13, 0.11)
    box("hocico_huargo", (0.09, 0.15, 0.08), (0, -0.16, -0.03), coat, head)
    box("colmillos_huargo", (0.07, 0.03, 0.03), (0, -0.2, -0.08), c["claw"], head)
    ico("nariz_huargo", 0.026, (0, -0.24, -0.0), paw, head)
    for side, x in (("der", -0.06), ("izq", 0.06)):
        _tilted(cylinder(f"oreja_huargo_{side}", 0.04, 0.11, (x, 0.04, 0.12), coat, head, segments=4, radius_top=0.0),
                x=-12, y=math.copysign(15, -x))
        ico(f"ojo_huargo_{side}", 0.018, (x * 0.75, -0.1, 0.05), red_eye, head)
    _tilted(cylinder("cola_huargo", 0.07, 0.32, (0, 0.12, -0.06), coat, tail, segments=6, radius_top=0.025), x=-115)

    rider, arms = _seated_rider(root, 0.64, c["fur"], c["fur"], c["fur_dark"])
    box("manto_jinete", (0.25, 0.16, 0.06), (0, 0, 0.27), c["team"], rider)
    ico("broche_manto_jinete", 0.028, (0.08, -0.085, 0.27), c["claw"], rider)
    box("faja_jinete", (0.215, 0.135, 0.05), (0, 0, 0.06), c["team"], rider)
    strap = box("tahali_jinete", (0.04, 0.14, 0.27), (0, 0, 0.15), c["leather"], rider)
    strap.rotation_euler = (0, math.radians(-35), 0)
    for k, arm in enumerate(arms):
        box(f"brazal_jinete_{k}", (0.072, 0.077, 0.06), (0, 0, -0.17), c["leather"], arm)
    _wolf_head(rider, c, (0, -0.03, 0.33), size=0.85)
    for arm in arms:
        ico(f"zarpa_{arm.name}", 0.04, (0, 0, -0.23), c["fur_dark"], arm)
    poly(
        "cuchilla",
        [(-0.012, -0.03, -0.24), (0.012, -0.03, -0.24), (-0.012, -0.16, -0.3), (0.012, -0.16, -0.3),
         (-0.012, -0.12, -0.5), (0.012, -0.12, -0.5), (-0.012, -0.03, -0.46), (0.012, -0.03, -0.46)],
        [[0, 2, 4, 6], [1, 7, 5, 3], [0, 1, 3, 2], [2, 3, 5, 4], [4, 5, 7, 6], [6, 7, 1, 0]],
        metal,
        arms[1],
    )
    return _rider_pose(legs, neck, tail, rider, arms, 0.66)


def barco_lohloboh(root):
    """Barco Lohloboh: galera de madera oscura con mascarón de cabeza de lobo, pieles y escudos de cuero."""
    c = _wolf_palette()
    hull_dark = material("casco_lobo", srgb("#3b2416"))
    plank = material("cubierta", srgb("#8a5a35"))
    wood = material("madera_oscura", srgb("#5c3a22"))
    shield = material("escudos_cuero", srgb("#b07d4a"))
    boat = empty("casco", (0, 0, 0), root)
    w = 0.26
    _hull(boat, w, -0.72, 0.6, 0.24, hull_dark, plank)
    # Mascarón: cuello curvo y cabeza de lobo en la proa.
    _tilted(cylinder("cuello_mascaron", 0.05, 0.26, (0, -0.74, 0.32), hull_dark, boat, segments=6, radius_top=0.04), x=25)
    _wolf_head(boat, c, (0, -0.82, 0.45), size=1.1)
    for k, y in enumerate((-0.25, 0.0, 0.25)):
        for side, x in (("der", -w), ("izq", w)):
            _tilted(cylinder(f"escudo_{side}_{k}", 0.055, 0.02, (x * 1.02, y, 0.26), shield, boat, segments=6, axis="Y"),
                    z=90)
    box("pieles_popa", (0.34, 0.2, 0.08), (0, 0.42, 0.27), c["fur"], boat)
    cylinder("mastil", 0.022, 0.85, (0, -0.08, 0.62), wood, boat, segments=5)
    box("verga", (0.62, 0.025, 0.025), (0, -0.1, 0.98), wood, boat)
    box("vela", (0.56, 0.012, 0.42), (0, -0.11, 0.76), c["team"], boat)
    # Una franja de piel sobre la vela: se distingue de la galera de lejos.
    box("vela_piel", (0.56, 0.016, 0.07), (0, -0.115, 0.93), c["fur_dark"], boat)
    oars = _oars(boat, w, (-0.2, 0.05, 0.3), wood)
    return _boat_pose(boat, oars)


# --- Querberos: cultistas del infierno ------------------------------------------------------

def _cult_palette():
    return {
        "robe": material("tunica_equipo", (1, 1, 1), team=True),
        "hood": material("capucha_oscura", srgb("#5a1a1e")),
        "skin": material("piel_infernal", srgb("#d0503a")),
        "horn": material("cuernos", srgb("#d4a86a")),
        "eye": material("ojos_brasa", srgb("#f0d870")),
        "under": material("ropa_negra", srgb("#1b1f2a")),
        "rope": material("cordon", srgb("#c9a032")),
    }


def _horns(parent, c, z, spread, size=1.0, up=30, y=0.0):
    for side, x in (("der", -spread), ("izq", spread)):
        base = cylinder(f"cuerno_{side}", 0.025 * size, 0.09 * size, (x, y, z), c["horn"], parent, segments=5,
                        radius_top=0.012 * size)
        _tilted(base, x=-10, y=math.copysign(up + 25, -x))
        tip = cylinder(f"cuerno_punta_{side}", 0.012 * size, 0.07 * size, (x * 1.55, y, z + 0.07 * size), c["horn"],
                       parent, segments=4, radius_top=0.0)
        _tilted(tip, x=-10, y=math.copysign(up - 20, -x))


def _cultist(root, c, hooded=True, base=0.40):
    """Cultista con túnica del color del equipo: devuelve la cadera, las piernas, los brazos y la cabeza."""
    hips = empty("cadera", (0, 0, base), root)
    legs = []
    for side, x in (("izq", -0.06), ("der", 0.06)):
        pivot = empty(f"pierna_{side}", (x, 0, base), root)
        box(f"muslo_{side}", (0.08, 0.09, 0.3), (0, 0, -0.15), c["under"], pivot)
        box(f"pie_{side}", (0.09, 0.13, 0.08), (0, -0.01, -0.36), c["under"], pivot)
        legs.append(pivot)
    cylinder("faldon", 0.16, 0.24, (0, 0, -0.08), c["robe"], hips, segments=8, radius_top=0.125)
    if hooded:
        cylinder("torso", 0.125, 0.26, (0, 0, 0.17), c["robe"], hips, segments=8, radius_top=0.145)
    else:
        cylinder("torso", 0.125, 0.26, (0, 0, 0.17), c["skin"], hips, segments=8, radius_top=0.15)
    cylinder("cordon", 0.13, 0.035, (0, 0, 0.04), c["rope"], hips, segments=8)
    head = empty("cabeza", (0, 0, 0.35), hips)
    ico("cara", 0.082, (0, 0, 0.05), c["skin"], head)
    for side, x in (("der", -0.03), ("izq", 0.03)):
        ico(f"ojo_{side}", 0.014, (x, -0.072, 0.065), c["eye"], head)
    if hooded:
        # Capucha de monje, redonda y caída hacia atrás; la cara asoma por delante.
        hood = ico("capucha", 1.0, (0, 0.025, 0.065), c["hood"], head)
        hood.scale = (0.105, 0.105, 0.1)
        box("capucha_espalda", (0.17, 0.07, 0.14), (0, 0.075, -0.02), c["hood"], head)
        _horns(head, c, 0.1, 0.085, size=0.8)
    else:
        _horns(head, c, 0.08, 0.07, size=1.25, up=40)
    arms = []
    for side, x in (("izq", 0.16), ("der", -0.16)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        sleeve = c["robe"] if hooded else c["skin"]
        cylinder(f"manga_{side}", 0.042, 0.25, (0, 0, -0.12), sleeve, pivot, segments=6,
                 radius_top=0.05 if hooded else 0.045)
        ico(f"mano_{side}", 0.04, (0, 0, -0.27), c["skin"], pivot)
        arms.append(pivot)
    return hips, legs, arms, head


def _cult_vestments(hips, arms, c, hooded=True):
    """Detalle de la túnica de las tropas del culto: bajo y puños oscuros, estola por delante con un
    medallón, y el cordón dorado con las borlas colgando (el color del equipo sigue en la túnica)."""
    cylinder("bajo", 0.164, 0.045, (0, 0, -0.18), c["hood"], hips, segments=8, radius_top=0.158)
    stole = box("estola_faldon", (0.07, 0.02, 0.23), (0, -0.152, -0.085), c["hood"], hips)
    stole.rotation_euler = (math.radians(-8.3), 0, 0)
    for k, x in enumerate((-0.06, 0.06)):
        cylinder(f"borla_{k}", 0.011, 0.11, (x, -0.142, -0.02), c["rope"], hips, segments=4)
        ico(f"nudo_borla_{k}", 0.02, (x, -0.146, -0.08), c["rope"], hips)
    if not hooded:
        return
    top = box("estola", (0.07, 0.02, 0.26), (0, -0.147, 0.17), c["hood"], hips)
    top.rotation_euler = (math.radians(4.4), 0, 0)
    ico("medallon", 0.028, (0, -0.162, 0.22), c["rope"], hips)
    for k, arm in enumerate(arms):
        cylinder(f"puno_{k}", 0.053, 0.045, (0, 0, -0.222), c["hood"], arm, segments=6)


def acolito_despertado(root):
    """Acólito Despertado (infantería): cultista encapuchado con una hoz y una rodela con pinchos."""
    c = _cult_palette()
    metal = material("metal", srgb("#a3a9b8"))
    wood = material("mango_negro", srgb("#3b2416"))
    hips, legs, arms, _ = _cultist(root, c)
    _cult_vestments(hips, arms, c)
    cylinder("rodela", 0.1, 0.03, (0.03, -0.07, -0.16), c["hood"], arms[0], axis="Y", segments=6)
    cylinder("pincho_rodela", 0.03, 0.08, (0.03, -0.11, -0.16), metal, arms[0], axis="Y", segments=4, radius_top=0.0)
    box("mango_hoz", (0.025, 0.025, 0.24), (0, -0.04, -0.38), wood, arms[1])
    poly(
        "hoja_hoz",
        [(-0.012, -0.04, -0.5), (0.012, -0.04, -0.5), (-0.012, -0.2, -0.47), (0.012, -0.2, -0.47),
         (-0.012, -0.24, -0.38), (0.012, -0.24, -0.38), (-0.012, -0.2, -0.44), (0.012, -0.2, -0.44),
         (-0.012, -0.05, -0.46), (0.012, -0.05, -0.46)],
        [[0, 2, 6, 8], [1, 9, 7, 3], [2, 4, 6], [3, 7, 5], [0, 1, 3, 2], [2, 3, 5, 4], [4, 5, 7, 6], [6, 7, 9, 8],
         [8, 9, 1, 0]],
        metal,
        arms[1],
    )
    return _melee_pose(hips, legs, arms, 0.40)


def sangriento(root):
    """Sangriento (contra caballería): demonio de piel roja y grandes cuernos, con hombreras y un tridente."""
    c = _cult_palette()
    metal = material("metal", srgb("#a3a9b8"))
    wood = material("asta_negra", srgb("#3b2416"))
    hips, legs, arms, _ = _cultist(root, c, hooded=False)
    _cult_vestments(hips, arms, c, hooded=False)
    for k, arm in enumerate(arms):
        box(f"hombrera_{k}", (0.11, 0.12, 0.05), (0, 0, 0.02), metal, arm)
        cylinder(f"pincho_hombrera_{k}", 0.02, 0.06, (0, 0, 0.07), metal, arm, segments=4, radius_top=0.0)
    box("bandolera", (0.03, 0.27, 0.27), (0, 0, 0.17), c["robe"], hips).rotation_euler = (0, math.radians(35), 0)
    spear = empty("lanza", (0, -0.02, -0.27), arms[1])
    cylinder("asta", 0.015, 0.86, (0, 0, 0.03), wood, spear, segments=5)
    box("travesano", (0.14, 0.022, 0.022), (0, 0, 0.47), metal, spear)
    for k, x in enumerate((-0.06, 0.0, 0.06)):
        cylinder(f"diente_{k}", 0.016, 0.12 if x == 0 else 0.09, (x, 0, 0.54 if x == 0 else 0.52), metal, spear,
                 segments=4, radius_top=0.0)
    return _spear_pose(hips, legs, arms, spear, 0.40)


def blodpum(root):
    """BlodPum (a distancia): cultista que lanza frascos de sangre que revientan; lleva más a la cintura."""
    c = _cult_palette()
    glass = material("frasco", srgb("#9b2c2c"))
    cork = material("tapon", srgb("#b07d4a"))
    hips, legs, arms, _ = _cultist(root, c)
    _cult_vestments(hips, arms, c)
    for k, x in enumerate((-0.09, 0.0, 0.09)):
        ico(f"frasco_cinto_{k}", 0.035, (x, -0.13, 0.0), glass, hips)
    flask = empty("frasco", (0, -0.02, -0.29), arms[1])
    ico("frasco_m", 0.045, (0, 0, -0.02), glass, flask)
    cylinder("tapon_m", 0.015, 0.03, (0, 0, 0.03), cork, flask, segments=5)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        flask.scale = (1, 1, 1)
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, 0.40, arm_swing=(0.5, 0.4))
        elif anim == "atacar":
            # Echa el brazo atrás con el frasco y lo lanza por encima del hombro.
            u = frame / total
            if u < 0.45:
                arm = math.radians(55 * u / 0.45)
            elif u < 0.65:
                arm = math.radians(55 - 205 * (u - 0.45) / 0.2)
            else:
                arm = math.radians(-150 + 150 * (u - 0.65) / 0.35)
            flask.scale = (1, 1, 1) if u < 0.6 else (0, 0, 0)
            legs[0].rotation_euler = (math.radians(14), 0, 0)
            legs[1].rotation_euler = (math.radians(-12), 0, 0)
            arms[0].rotation_euler = (math.radians(-30), 0, math.radians(-12))
            arms[1].rotation_euler = (arm, 0, math.radians(10))
            hips.location.z = 0.39
        else:
            _stand_at(hips, legs, arms, phase, 0.40)

    return pose


def portaplagas(root):
    """PortaPlagas (caballería): cultista con un incensario de la peste, sobre un caballo negro de crin de fuego."""
    c = _cult_palette()
    metal = material("metal", srgb("#a3a9b8"))
    coat = material("pelaje_negro", srgb("#1b1f2a"))
    fire = material("crin_fuego", srgb("#d0503a"))
    hoof = material("cascos_brasa", srgb("#5a1a1e"))
    plague = material("humo_peste", srgb("#a5d16e"))
    legs, neck, head, tail = _mount(root, coat, hoof, 0.6, 0.36, 0.15, 0.46, c["robe"], c["hood"])
    cylinder("cuello_m", 0.075, 0.32, (0, -0.07, 0.12), coat, neck, segments=6, radius_top=0.06)
    box("crin_m", (0.035, 0.1, 0.3), (0, 0.0, 0.14), fire, neck)
    skull = ico("craneo", 1.0, (0, -0.09, 0.04), coat, head)
    skull.scale = (0.07, 0.15, 0.075)
    for side, x in (("der", -0.035), ("izq", 0.035)):
        ico(f"ojo_caballo_{side}", 0.014, (x * 1.4, -0.1, 0.07), c["eye"], head)
    _horns(head, c, 0.1, 0.035, size=0.7, up=10)
    _tilted(box("cola_m", (0.04, 0.05, 0.3), (0, 0.06, -0.12), fire, tail), x=25)

    rider, arms = _seated_rider(root, 0.8, c["robe"], c["under"], c["under"])
    box("estola_jinete", (0.06, 0.016, 0.25), (0, -0.072, 0.15), c["hood"], rider)
    ico("medallon_jinete", 0.026, (0, -0.085, 0.2), c["rope"], rider)
    box("cordon_jinete", (0.215, 0.135, 0.03), (0, 0, 0.06), c["rope"], rider)
    for k, arm in enumerate(arms):
        box(f"puno_jinete_{k}", (0.072, 0.077, 0.045), (0, 0, -0.19), c["hood"], arm)
    head_r = empty("cabeza_jinete", (0, 0, 0.33), rider)
    ico("cara_jinete", 0.072, (0, 0, 0.02), c["skin"], head_r)
    hood_r = ico("capucha_jinete", 1.0, (0, 0.02, 0.045), c["hood"], head_r)
    hood_r.scale = (0.092, 0.092, 0.088)
    box("capucha_jinete_espalda", (0.15, 0.06, 0.12), (0, 0.065, -0.02), c["hood"], head_r)
    for side, x in (("der", -0.026), ("izq", 0.026)):
        ico(f"ojo_jinete_{side}", 0.012, (x, -0.063, 0.035), c["eye"], head_r)
    for arm in arms:
        ico(f"mano_{arm.name}", 0.034, (0, 0, -0.23), c["skin"], arm)
    # Incensario colgando de una cadena: la bola de metal echa humo verde.
    box("cadena", (0.012, 0.012, 0.14), (0, -0.02, -0.3), metal, arms[1])
    ico("incensario", 0.055, (0, -0.02, -0.4), metal, arms[1])
    smoke = ico("humo", 0.05, (0, -0.02, -0.33), plague, arms[1])
    smoke.scale = (1.2, 1.2, 0.7)
    return _rider_pose(legs, neck, tail, rider, arms, 0.8)


def carro_del_totem(root):
    """Carro del tótem (pieza del M15): un acólito tira de un carro de dos ruedas con un tótem del culto
    encima, de los que llevan atada a la gemela de Elma. No ataca; las ruedas giran al andar."""
    c = _cult_palette()
    wood = material("madera_carro", srgb("#5c3a22"))
    wood_dark = material("madera_carro_oscura", srgb("#3b2416"))
    iron = material("hierro_carro", srgb("#2e3442"))
    bone = material("hueso_carro", srgb("#f4f1e8"))
    red = material("aros_rojos_carro", srgb("#5a1a1e"))
    eyes = material("ojos_rojos_carro", srgb("#d0503a"))

    cart = empty("carro", (0, 0.18, 0), root)
    box("plataforma", (0.5, 0.62, 0.06), (0, 0, 0.32), wood, cart)
    for side, x in (("izq", 0.24), ("der", -0.24)):
        box(f"baranda_{side}", (0.03, 0.62, 0.1), (x, 0, 0.4), wood_dark, cart)
        # Paños del color del equipo colgando por los lados.
        box(f"pano_{side}", (0.012, 0.44, 0.16), (x * 1.1, 0, 0.27), c["robe"], cart)
    box("trasera", (0.5, 0.03, 0.1), (0, 0.3, 0.4), wood_dark, cart)
    wheels = []
    for side, x in (("izq", 0.29), ("der", -0.29)):
        wheel = empty(f"rueda_{side}", (x, 0.04, 0.2), cart)
        cylinder(f"llanta_{side}", 0.2, 0.05, (0, 0, 0), iron, wheel, axis="X", segments=10)
        cylinder(f"rueda_m_{side}", 0.17, 0.055, (0, 0, 0), wood, wheel, axis="X", segments=10)
        cylinder(f"buje_{side}", 0.05, 0.07, (0, 0, 0), iron, wheel, axis="X", segments=6)
        for k in range(2):
            spoke = box(f"radio_{side}_{k}", (0.06, 0.03, 0.32), (0, 0, 0), wood_dark, wheel)
            spoke.rotation_euler = (math.radians(90 * k), 0, 0)
        wheels.append(wheel)
    for side, x in (("izq", 0.13), ("der", -0.13)):
        box(f"vara_{side}", (0.03, 0.45, 0.03), (x, -0.5, 0.33), wood_dark, cart)

    # El tótem, encima: el poste con aros rojos y la calavera de lobo de ojos encendidos.
    cylinder("poste", 0.06, 0.62, (0, 0.06, 0.66), wood_dark, cart, segments=6)
    for k, z in enumerate((0.48, 0.68)):
        cylinder(f"aro_{k}", 0.075, 0.04, (0, 0.06, z), red, cart, segments=6)
    box("travesano", (0.34, 0.04, 0.04), (0, 0.06, 0.86), wood, cart)
    for k, x in enumerate((-0.15, 0.15)):
        box(f"tira_{k}", (0.05, 0.012, 0.16), (x, 0.04, 0.76), c["robe"], cart)
    skull = ico("craneo", 1.0, (0, 0.05, 1.03), bone, cart)
    skull.scale = (0.1, 0.11, 0.085)
    snout = ico("hocico", 1.0, (0, -0.05, 1.0), bone, cart)
    snout.scale = (0.05, 0.09, 0.045)
    for k, x in enumerate((-0.04, 0.04)):
        box(f"ojo_{k}", (0.035, 0.02, 0.025), (x, -0.02, 1.05), eyes, cart)
        cylinder(f"oreja_{k}", 0.03, 0.08, (x * 1.5, 0.08, 1.11), bone, cart, segments=4, radius_top=0.0)
    # Cadenas que bajan del travesaño, donde va atada la prisionera.
    for k, x in enumerate((-0.1, 0.1)):
        box(f"cadena_{k}", (0.014, 0.014, 0.42), (x, 0.0, 0.58), iron, cart)

    # Un acólito encapuchado entre las varas, tirando del carro.
    puller = empty("acolito", (0, -0.62, 0), root)
    hips, legs, arms, _ = _cultist(puller, c, base=0.38)
    _cult_vestments(hips, arms, c)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, 0.38)
            for wheel in wheels:
                wheel.rotation_euler = (-phase / 2, 0, 0)
            cart.location.z = 0.008 * abs(math.sin(phase))
        else:
            _stand_at(hips, legs, arms, phase, 0.38)
            for wheel in wheels:
                wheel.rotation_euler = (0, 0, 0)
            cart.location.z = 0.0
        for arm in arms:
            arm.rotation_euler = (math.radians(30), 0, 0)

    return pose


def barco_querberos(root):
    """Barco Querberos: casco negro con cuernos en la proa, una calavera y faroles rojos."""
    c = _cult_palette()
    hull = material("casco_negro", srgb("#1b1f2a"))
    deck = material("cubierta_roja", srgb("#5a1a1e"))
    wood = material("madera_negra", srgb("#3b2416"))
    lantern = material("farol", srgb("#d0503a"))
    bone = c["horn"]
    boat = empty("casco", (0, 0, 0), root)
    w = 0.26
    _hull(boat, w, -0.72, 0.6, 0.24, hull, deck)
    # Calavera con cuernos en la proa.
    ico("calavera", 0.075, (0, -0.74, 0.32), bone, boat)
    for side, x in (("der", -0.05), ("izq", 0.05)):
        ico(f"cuenca_{side}", 0.02, (x * 0.6, -0.8, 0.33), hull, boat)
    _horns(boat, c, 0.38, 0.06, size=1.6, up=20, y=-0.74)
    for k, y in enumerate((-0.3, 0.3)):
        for side, x in (("der", -w), ("izq", w)):
            cylinder(f"poste_farol_{side}_{k}", 0.012, 0.14, (x * 0.9, y, 0.31), wood, boat, segments=4)
            ico(f"farol_{side}_{k}", 0.035, (x * 0.9, y, 0.4), lantern, boat)
    box("castillo", (0.36, 0.26, 0.14), (0, 0.42, 0.31), wood, boat)
    cylinder("mastil", 0.022, 0.85, (0, -0.08, 0.62), wood, boat, segments=5)
    box("verga", (0.62, 0.025, 0.025), (0, -0.1, 0.98), wood, boat)
    # Vela rasgada: dos paños del color del equipo con un hueco en medio.
    box("vela_izq", (0.25, 0.012, 0.42), (0.155, -0.11, 0.76), c["robe"], boat)
    box("vela_der", (0.25, 0.012, 0.42), (-0.155, -0.11, 0.76), c["robe"], boat)
    box("vela_centro", (0.06, 0.012, 0.2), (0, -0.11, 0.87), c["robe"], boat)
    oars = _oars(boat, w, (-0.2, 0.05, 0.3), wood)
    return _boat_pose(boat, oars)


# --- Sevix: extraterrestres -----------------------------------------------------------------

def _alien_palette():
    return {
        "skin": material("piel_verde", srgb("#6fae4f")),
        "skin_light": material("piel_verde_clara", srgb("#a5d16e")),
        "suit": material("traje_morado", srgb("#5e4a6e")),
        "team": material("placas_equipo", (1, 1, 1), team=True),
        "eye": material("ojos_negros", srgb("#0f1218")),
        "tip": material("antena", srgb("#f0d870")),
        "boots": material("botas_negras", srgb("#1b1f2a")),
        "energy": material("energia", srgb("#8cc0e8")),
    }


def _alien_head(parent, c, location, size=1.0):
    """Cabeza grande con ojos negros enormes y dos antenas."""
    head = empty("cabeza", location, parent)
    skull = ico("craneo", 1.0, (0, 0, 0.07 * size), c["skin"], head)
    skull.scale = (0.1 * size, 0.1 * size, 0.125 * size)
    ico("barbilla", 0.05 * size, (0, -0.02 * size, -0.01 * size), c["skin"], head)
    for side, x in (("der", -0.045), ("izq", 0.045)):
        eye = ico(f"ojo_{side}", 1.0, (x * size, -0.085 * size, 0.07 * size), c["eye"], head)
        eye.scale = (0.032 * size, 0.02 * size, 0.045 * size)
        eye.rotation_euler = (0, math.copysign(math.radians(25), -x), 0)
        stalk = cylinder(f"antena_{side}", 0.008 * size, 0.12 * size, (x * 0.7 * size, 0.01, 0.23 * size), c["skin_light"],
                         head, segments=4)
        _tilted(stalk, y=math.copysign(22, -x))
        ico(f"punta_antena_{side}", 0.02 * size, (x * 1.2 * size, 0.01, 0.29 * size), c["tip"], head)
    return head


def _alien(root, c, base=0.40):
    """Extraterrestre delgado de traje morado con placas del equipo: devuelve la cadera, piernas, brazos y cabeza."""
    hips = empty("cadera", (0, 0, base), root)
    legs = []
    for side, x in (("izq", -0.055), ("der", 0.055)):
        pivot = empty(f"pierna_{side}", (x, 0, base), root)
        cylinder(f"pierna_{side}_m", 0.035, 0.3, (0, 0, -0.15), c["suit"], pivot, segments=6, radius_top=0.045)
        box(f"bota_{side}", (0.08, 0.12, 0.08), (0, -0.015, -0.36), c["boots"], pivot)
        legs.append(pivot)
    cylinder("torso", 0.09, 0.27, (0, 0, 0.14), c["suit"], hips, segments=8, radius_top=0.13)
    box("peto", (0.2, 0.04, 0.15), (0, -0.1, 0.19), c["team"], hips)
    box("espaldar", (0.2, 0.04, 0.15), (0, 0.1, 0.19), c["team"], hips)
    cylinder("cinturon", 0.1, 0.04, (0, 0, 0.02), c["boots"], hips, segments=8)
    ico("hebilla", 0.025, (0, -0.1, 0.02), c["energy"], hips)
    head = _alien_head(hips, c, (0, 0, 0.32))
    arms = []
    for side, x in (("izq", 0.155), ("der", -0.155)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        hombrera = ico(f"hombrera_{side}", 1.0, (0, 0, 0.0), c["team"], pivot)
        hombrera.scale = (0.06, 0.07, 0.04)
        cylinder(f"manga_{side}", 0.03, 0.24, (0, 0, -0.12), c["suit"], pivot, segments=6, radius_top=0.035)
        ico(f"mano_{side}", 0.035, (0, 0, -0.26), c["skin"], pivot)
        arms.append(pivot)
    return hips, legs, arms, head


def _alien_suit(hips, legs, arms, c):
    """Detalle del traje de las tropas Sevix: cuello y guantes negros, rodilleras del equipo y un
    núcleo de energía en el peto (el color del equipo sigue en el peto, el espaldar y las hombreras)."""
    cylinder("cuello_traje", 0.065, 0.035, (0, 0, 0.29), c["boots"], hips, segments=8)
    ico("nucleo", 0.03, (0, -0.125, 0.2), c["energy"], hips)
    box("franja_peto", (0.2, 0.045, 0.025), (0, -0.1, 0.12), c["boots"], hips)
    for k, leg in enumerate(legs):
        box(f"rodillera_{k}", (0.075, 0.03, 0.06), (0, -0.045, -0.17), c["team"], leg)
    for k, arm in enumerate(arms):
        cylinder(f"guante_{k}", 0.04, 0.04, (0, 0, -0.235), c["boots"], arm, segments=6)


def _antenna_bob(head):
    def extra(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        head.rotation_euler = (math.radians(3) * math.sin(phase * (2 if anim == "andar" else 1)), 0, 0)

    return extra


def sixseven(root):
    """SixSeven (infantería): extraterrestre con espada de energía y escudo hexagonal."""
    c = _alien_palette()
    metal = material("metal", srgb("#a3a9b8"))
    hips, legs, arms, head = _alien(root, c)
    _alien_suit(hips, legs, arms, c)
    cylinder("escudo", 0.12, 0.03, (0.03, -0.07, -0.15), metal, arms[0], axis="Y", segments=6)
    cylinder("nucleo_escudo", 0.05, 0.035, (0.03, -0.09, -0.15), c["energy"], arms[0], axis="Y", segments=6)
    box("empunadura", (0.03, 0.03, 0.08), (0, -0.03, -0.3), metal, arms[1])
    box("guarda", (0.09, 0.03, 0.025), (0, -0.03, -0.34), metal, arms[1])
    box("hoja_energia", (0.03, 0.03, 0.28), (0, -0.03, -0.49), c["energy"], arms[1])
    return _melee_pose(hips, legs, arms, 0.40, _antenna_bob(head))


def punta_asteroidal(root):
    """Punta Asteroidal (contra caballería): extraterrestre con una lanza de metal rematada en un asteroide."""
    c = _alien_palette()
    metal = material("metal", srgb("#a3a9b8"))
    rock = material("asteroide", srgb("#5e4a6e"))
    glow = material("grietas", srgb("#f0d870"))
    hips, legs, arms, head = _alien(root, c)
    _alien_suit(hips, legs, arms, c)
    spear = empty("lanza", (0, -0.02, -0.26), arms[1])
    cylinder("asta", 0.014, 0.8, (0, 0, 0.0), metal, spear, segments=5)
    cylinder("punta", 0.03, 0.12, (0, 0, 0.54), metal, spear, segments=4, radius_top=0.0)
    rock_m = ico("roca", 0.07, (0, 0, 0.44), rock, spear)
    rock_m.scale = (1.0, 0.9, 1.15)
    for k, (x, y, z) in enumerate(((0.05, -0.03, 0.45), (-0.04, -0.05, 0.42), (0.0, 0.06, 0.47))):
        ico(f"grieta_{k}", 0.018, (x, y, z), glow, spear)
    return _spear_pose(hips, legs, arms, spear, 0.40, _antenna_bob(head))


def orbital(root):
    """Orbital (a distancia): extraterrestre con pistola de rayos y dos esferas que le giran alrededor."""
    c = _alien_palette()
    gun_mat = material("pistola_rayos", srgb("#2c4f7c"))
    hips, legs, arms, head = _alien(root, c)
    _alien_suit(hips, legs, arms, c)
    gun = empty("pistola", (0, 0, -0.27), arms[1])
    box("culata", (0.04, 0.05, 0.08), (0, 0.0, 0.0), gun_mat, gun)
    cylinder("canon", 0.025, 0.14, (0, -0.02, -0.1), gun_mat, gun, segments=6)
    for k, z in enumerate((-0.07, -0.12)):
        cylinder(f"anillo_{k}", 0.034, 0.015, (0, -0.02, z), c["energy"], gun, segments=6)
    flash = _fx("rayo", gun, (0, -0.02, -0.21), lambda b: ico("rayo_m", 0.05, (0, 0, 0), c["energy"], b))
    orbit = empty("orbita", (0, 0, 0.32), hips)
    for k, angle in enumerate((0, 180)):
        a = math.radians(angle)
        ico(f"esfera_{k}", 0.032, (0.22 * math.cos(a), 0.22 * math.sin(a), 0.05 * (1 if k else -1)), c["tip"], orbit)

    def spin(anim: str, frame: int, total: int) -> None:
        orbit.rotation_euler = (0, 0, 2 * math.pi * frame / total * (0.5 if anim == "reposo" else 1))
        _antenna_bob(head)(anim, frame, total)

    return _gun_pose(hips, legs, arms, flash, 0.40, extra=spin)


def ocno(root):
    """OCNO (caballería): extraterrestre en un platillo que flota, con una lanza de energía."""
    c = _alien_palette()
    metal = material("metal", srgb("#a3a9b8"))
    hull = material("platillo", srgb("#2e3442"))
    dome = material("cupula", srgb("#8cc0e8"))
    disc = empty("platillo", (0, 0, 0.42), root)
    cylinder("disco", 0.31, 0.1, (0, 0, 0), hull, disc, segments=10, radius_top=0.24)
    cylinder("panza", 0.18, 0.08, (0, 0, -0.08), hull, disc, segments=10, radius_top=0.29)
    cylinder("borde_equipo", 0.315, 0.04, (0, 0, -0.02), c["team"], disc, segments=10)
    for k in range(6):
        a = 2 * math.pi * k / 6
        ico(f"luz_{k}", 0.025, (0.27 * math.cos(a), 0.27 * math.sin(a), 0.04), c["tip"], disc)
    ico("propulsor", 0.08, (0, 0, -0.14), c["energy"], disc).scale = (1.0, 1.0, 0.5)
    # Parabrisas curvo por delante del jinete.
    _tilted(box("parabrisas", (0.2, 0.02, 0.1), (0, -0.16, 0.1), dome, disc), x=-25)

    rider = empty("jinete", (0, 0, 0.1), disc)
    for side, x in (("izq", -0.07), ("der", 0.07)):
        cylinder(f"pierna_jinete_{side}", 0.035, 0.12, (x, 0, 0.06), c["suit"], rider, segments=6)
    cylinder("torso_jinete", 0.08, 0.24, (0, 0, 0.24), c["suit"], rider, segments=8, radius_top=0.12)
    box("peto_jinete", (0.18, 0.04, 0.13), (0, -0.09, 0.27), c["team"], rider)
    ico("nucleo_jinete", 0.026, (0, -0.115, 0.28), c["energy"], rider)
    cylinder("cuello_jinete", 0.06, 0.03, (0, 0, 0.375), c["boots"], rider, segments=8)
    head = _alien_head(rider, c, (0, 0, 0.4), size=0.9)
    arms = []
    for side, x in (("izq", 0.14), ("der", -0.14)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.33), rider)
        cylinder(f"manga_{side}", 0.03, 0.22, (0, 0, -0.11), c["suit"], pivot, segments=6, radius_top=0.035)
        ico(f"mano_{side}", 0.034, (0, 0, -0.24), c["skin"], pivot)
        arms.append(pivot)
    box("hoja_lanza", (0.025, 0.025, 0.22), (0, -0.03, -0.35), metal, arms[1], offset=(0, -0.07, 0))
    box("filo_energia", (0.03, 0.03, 0.12), (0, -0.03, -0.51), c["energy"], arms[1], offset=(0, -0.07, 0))

    rider_pose = _rider_pose([], None, None, rider, arms, 0.1)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        rider_pose(anim, frame, total)
        # Flota: sube y baja y, al avanzar, se inclina hacia delante.
        disc.location.z = 0.42 + 0.025 * math.sin(phase)
        tilt = math.radians(8) if anim == "andar" else 0.0
        disc.rotation_euler = (tilt, math.radians(2) * math.sin(phase), 0)
        head.rotation_euler = (math.radians(2) * math.sin(phase), 0, 0)

    return pose


def barco_sevix(root):
    """Barco Sevix: nave plana que se desliza sobre el agua, con una aleta del equipo y un motor brillante."""
    c = _alien_palette()
    hull = material("casco_nave", srgb("#5e4a6e"))
    deck = material("cubierta_nave", srgb("#2e3442"))
    boat = empty("casco", (0, 0, 0), root)
    w = 0.24
    _hull(boat, w, -0.76, 0.56, 0.2, hull, deck)
    for k, y in enumerate((-0.3, -0.1, 0.1, 0.3)):
        for side, x in (("der", -w), ("izq", w)):
            _tilted(cylinder(f"ventana_{side}_{k}", 0.03, 0.02, (x * 1.0, y, 0.13), c["energy"], boat, segments=6,
                             axis="Y"), z=90)
    cylinder("cabina", 0.14, 0.12, (0, -0.25, 0.25), c["energy"], boat, segments=8, radius_top=0.07)
    # Aleta alta del color del equipo, en lugar de vela.
    poly(
        "aleta",
        [(-0.012, -0.05, 0.22), (0.012, -0.05, 0.22), (-0.012, 0.4, 0.22), (0.012, 0.4, 0.22), (-0.012, 0.3, 0.85),
         (0.012, 0.3, 0.85)],
        [[0, 2, 4], [1, 5, 3], [0, 1, 3, 2], [2, 3, 5, 4], [4, 5, 1, 0]],
        c["team"],
        boat,
    )
    for side, x in (("der", -0.13), ("izq", 0.13)):
        cylinder(f"motor_{side}", 0.06, 0.14, (x, 0.58, 0.12), deck, boat, segments=8, axis="Y")
    engine = empty("llama", (0, 0.68, 0.12), boat)
    for side, x in (("der", -0.13), ("izq", 0.13)):
        cylinder(f"llama_{side}", 0.045, 0.12, (x, 0.04, 0), c["energy"], engine, segments=6, axis="Y",
                 radius_top=0.0)
    for k in range(3):
        ico(f"luz_{k}", 0.025, (0, -0.55 + 0.25 * k, 0.24), c["tip"], boat)

    def flicker(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        s = (1.0 + 0.3 * math.sin(phase * 2)) if anim == "andar" else 0.6
        engine.scale = (1.0, s, 1.0)

    return _boat_pose(boat, (), flicker)


# --- Sergones: el Pistolero -----------------------------------------------------------------

def pistolero(root):
    """Pistolero (Sergones, a distancia): sombrero de ala ancha, casaca del equipo y pistola de chispa."""
    skin = material("piel", srgb("#f0c8a0"))
    coat = material("casaca_equipo", (1, 1, 1), team=True)
    trousers = material("calzas", srgb("#5c3a22"))
    boots = material("botas", srgb("#3b2416"))
    hat = material("sombrero", srgb("#3b2416"))
    band = material("cinta_sombrero", srgb("#c9a032"))
    iron = material("hierro", srgb("#2e3442"))
    wood = material("culata", srgb("#8a5a35"))
    fire = material("fogonazo", srgb("#f0d870"))
    smoke_mat = material("humo", srgb("#d5d9e0"))
    belt = material("cinto", srgb("#3b2416"))
    facing = material("vueltas", srgb("#1b1f2a"))
    linen = material("camisa", srgb("#f4f1e8"))
    gold = material("botones", srgb("#c9a032"))

    hips = empty("cadera", (0, 0, 0.40), root)
    legs = []
    for side, x in (("izq", -0.065), ("der", 0.065)):
        pivot = empty(f"pierna_{side}", (x, 0, 0.40), root)
        box(f"muslo_{side}", (0.09, 0.1, 0.30), (0, 0, -0.15), trousers, pivot)
        box(f"bota_{side}", (0.1, 0.13, 0.14), (0, -0.01, -0.33), boots, pivot)
        legs.append(pivot)
    box("torso", (0.25, 0.16, 0.3), (0, 0, 0.15), coat, hips)
    # Faldones de la casaca, por detrás y a los lados.
    box("faldon", (0.26, 0.04, 0.2), (0, 0.075, -0.07), coat, hips)
    box("cinto", (0.26, 0.17, 0.04), (0, 0, 0.02), belt, hips)
    # Casaca con vueltas oscuras, botones dorados y chorrera de camisa; faldones ribeteados.
    for side, x in (("izq", 0.055), ("der", -0.055)):
        box(f"vuelta_{side}", (0.05, 0.012, 0.25), (x, -0.084, 0.16), facing, hips)
    for k, z in enumerate((0.1, 0.16, 0.22)):
        ico(f"boton_{k}", 0.014, (0.03, -0.088, z), gold, hips)
    box("chorrera", (0.07, 0.02, 0.08), (0, -0.087, 0.27), linen, hips)
    box("bajo_faldon", (0.265, 0.045, 0.035), (0, 0.075, -0.155), facing, hips)
    ico("hebilla", 0.022, (0, -0.088, 0.02), gold, hips)
    box("bandolera", (0.03, 0.17, 0.3), (0, 0, 0.15), belt, hips).rotation_euler = (0, math.radians(-30), 0)
    ico("cabeza", 0.085, (0, 0, 0.39), skin, hips)
    cylinder("ala", 0.17, 0.02, (0, 0, 0.46), hat, hips, segments=10)
    cylinder("copa", 0.085, 0.09, (0, 0, 0.51), hat, hips, segments=8, radius_top=0.07)
    cylinder("cinta", 0.087, 0.02, (0, 0, 0.48), band, hips, segments=8)
    arms = []
    for side, x in (("izq", 0.16), ("der", -0.16)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        box(f"manga_{side}", (0.075, 0.08, 0.26), (0, 0, 0), coat, pivot, offset=(0, 0, -0.12))
        box(f"puno_{side}", (0.082, 0.087, 0.06), (0, 0, -0.22), facing, pivot)
        ico(f"mano_{side}", 0.04, (0, 0, -0.27), skin, pivot)
        arms.append(pivot)
    # Pistola en la derecha: el cañón sigue al brazo (abajo al andar, al frente al disparar).
    gun = empty("pistola", (0, 0, -0.28), arms[1])
    box("culata_m", (0.035, 0.07, 0.05), (0, 0.02, 0.01), wood, gun)
    cylinder("canon", 0.018, 0.16, (0, -0.015, -0.09), iron, gun, segments=6)
    flash = _fx("fogonazo", gun, (0, -0.015, -0.2), lambda b: ico("fogonazo_m", 0.05, (0, 0, 0), fire, b))
    smoke = _fx("humo", gun, (0, -0.015, -0.26), lambda b: ico("humo_m", 0.06, (0, 0, 0), smoke_mat, b))
    return _gun_pose(hips, legs, arms, flash, 0.40, smoke=smoke)


MODELS = {
    "can": can,
    "colmillo_alto": colmillo_alto,
    "colmillar": colmillar,
    "jinete_de_caos": jinete_de_caos,
    "barco_lohloboh": barco_lohloboh,
    "acolito_despertado": acolito_despertado,
    "sangriento": sangriento,
    "carro_del_totem": carro_del_totem,
    "blodpum": blodpum,
    "portaplagas": portaplagas,
    "barco_querberos": barco_querberos,
    "sixseven": sixseven,
    "punta_asteroidal": punta_asteroidal,
    "orbital": orbital,
    "ocno": ocno,
    "barco_sevix": barco_sevix,
    "pistolero": pistolero,
}
