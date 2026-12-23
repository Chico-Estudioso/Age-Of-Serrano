"""Modelos low poly de las tropas de élite de cada raza, las de la fortaleza (docs/CONTENIDO_NUEVO.md).

Mismas reglas que models.py: cada modelo crea sus piezas bajo `root` y devuelve pose(anim,
fotograma, total); solo se mueven los vacíos (huesos), 1 casilla = 1 unidad, mira hacia -Y
y su izquierda queda en +X. Son algo más grandes que la tropa normal (como los héroes) y no
mejoran con el equipo: no llevan "metal".

- Buen Bull (Sergones): un caballero con armadura dorada montado en un toro negro.
- Carcelero de Bestias (Lohloboh): un hombre lobo enorme con cadenas, un manojo de llaves y un
  mangual de cadena.
- Poseido (Querberos): un cultista poseído, encorvado, con los ojos encendidos y un aura morada.
- Phosmiko (Sevix): un extraterrestre con una túnica y un bastón de fósforo verde que dispara bolas
  de luz.
"""

import math

import rig
from hero_models import HERO, _grow
from models import box, cylinder, empty, ico, material, srgb
from race_models import (
    _alien,
    _alien_palette,
    _alien_suit,
    _antenna_bob,
    _cult_palette,
    _cultist,
    _fx,
    _horns,
    _seated_rider,
    _tail_wag,
    _tilted,
    _werewolf,
    _wolf_gear,
    _wolf_palette,
)


def buen_bull(root):
    """Buen Bull (Sergones): un caballero con armadura dorada y un yelmo con penacho del equipo,
    montado en un toro negro con cuernos grandes y la gualdrapa del equipo; lleva una lanza."""
    _grow(root, 1.15)
    coat = material("pelaje_toro", srgb("#1b1f2a"))
    coat_light = material("pelaje_toro_claro", srgb("#2e3442"))
    horn = material("cuernos_toro", srgb("#f4f1e8"))
    nose = material("morro_toro", srgb("#5c3a22"))
    hoof = material("pezunas", srgb("#0f1218"))
    team = material("gualdrapa_equipo", (1, 1, 1), team=True)
    gold = material("armadura_dorada", srgb("#c9a032"))
    gold_dark = material("armadura_dorada_oscura", srgb("#8a6a1e"))
    leather = material("cuero", srgb("#5c3a22"))
    skin = material("piel", srgb("#f0c8a0"))
    wood = material("asta_lanza", srgb("#8a5a35"))
    steel = material("punta_lanza", srgb("#d5d9e0"))

    # El toro: cuerpo macizo, giba, patas cortas y recias.
    body = ico("cuerpo", 1.0, (0, 0.03, 0.5), coat, root)
    body.scale = (0.18, 0.36, 0.17)
    hump = ico("giba", 1.0, (0, -0.14, 0.62), coat, root)
    hump.scale = (0.15, 0.14, 0.1)
    legs = []
    for name, y in (("delantera", -0.2), ("trasera", 0.26)):
        for side, x in (("der", -0.1), ("izq", 0.1)):
            pivot = empty(f"pata_{name}_{side}", (x, y, 0.42), root)
            cylinder(f"pata_{name}_{side}_m", 0.045, 0.38, (0, 0, -0.19), coat, pivot, segments=5, radius_top=0.06)
            box(f"pezuna_{name}_{side}", (0.07, 0.08, 0.05), (0, -0.005, -0.39), hoof, pivot)
            legs.append(pivot)
    neck = empty("cuello", (0, -0.3, 0.56), root)
    box("cuello_m", (0.17, 0.16, 0.16), (0, -0.05, 0.0), coat, neck)
    head = empty("cabeza_toro", (0, -0.15, -0.02), neck)
    box("craneo_toro", (0.16, 0.16, 0.15), (0, -0.04, 0.0), coat, head)
    box("morro", (0.12, 0.08, 0.09), (0, -0.14, -0.04), nose, head)
    ico("anilla", 0.02, (0, -0.18, -0.07), gold, head)
    for side, x in (("der", -1), ("izq", 1)):
        base = cylinder(f"cuerno_{side}", 0.03, 0.14, (0.1 * x, -0.02, 0.06), horn, head, segments=5, radius_top=0.02)
        _tilted(base, y=-75 * x)
        tip = cylinder(f"punta_cuerno_{side}", 0.02, 0.1, (0.19 * x, -0.04, 0.12), horn, head, segments=4,
                       radius_top=0.0)
        _tilted(tip, x=-15, y=-20 * x)
    tail = empty("cola", (0, 0.39, 0.55), root)
    _tilted(box("cola_m", (0.03, 0.03, 0.26), (0, 0.04, -0.12), coat_light, tail), x=20)
    ico("borla_cola", 0.035, (0, 0.08, -0.25), coat_light, tail)
    # La gualdrapa del equipo y la silla.
    box("gualdrapa", (0.4, 0.34, 0.14), (0, 0.04, 0.6), team, root)
    box("borde_gualdrapa", (0.41, 0.35, 0.03), (0, 0.04, 0.53), gold_dark, root)
    box("silla", (0.22, 0.24, 0.05), (0, 0.04, 0.69), leather, root)

    # El caballero: armadura dorada, yelmo con visera y penacho del equipo, capa del equipo.
    rider, arms = _seated_rider(root, 0.72, gold, gold_dark, gold_dark)
    box("peto_dorado", (0.17, 0.03, 0.16), (0, -0.075, 0.17), gold, rider)
    box("faja_equipo", (0.22, 0.14, 0.04), (0, 0, 0.06), team, rider)
    _tilted(box("capa", (0.22, 0.02, 0.3), (0, 0.08, 0.1), team, rider), x=-8)
    head_r = empty("cabeza_jinete", (0, 0, 0.3), rider)
    ico("cara", 0.07, (0, 0, 0.04), skin, head_r)
    box("yelmo", (0.15, 0.15, 0.15), (0, 0, 0.07), gold, head_r)
    box("visera", (0.12, 0.02, 0.03), (0, -0.076, 0.06), gold_dark, head_r)
    box("penacho", (0.03, 0.14, 0.1), (0, 0.02, 0.18), team, head_r)
    for k, arm in enumerate(arms):
        ico(f"hombrera_{k}", 0.055, (0, 0, 0.0), gold, arm).scale = (1.0, 1.0, 0.7)
        ico(f"guantelete_{k}", 0.035, (0, 0, -0.22), gold_dark, arm)
    # La lanza en la derecha: asta larga y punta.
    lance = empty("lanza", (0, -0.03, -0.22), arms[1])
    cylinder("asta", 0.016, 0.46, (0, 0, -0.08), wood, lance, segments=5)
    tip = cylinder("punta", 0.03, 0.1, (0, 0, -0.35), steel, lance, segments=4, radius_top=0.0)
    _tilted(tip, x=180)
    box("banderola", (0.02, 0.08, 0.06), (0, 0.04, -0.26), team, lance)
    mount = rig.Beast(root, legs, neck, tail)
    return rig.rider_pose(rig.Rider(rider, arms, root, mount), lance=lance, stride=0.17)


def carcelero_de_bestias(root):
    """Carcelero de Bestias (Lohloboh): un hombre lobo enorme con peto de cuero claveteado, cadenas
    cruzadas al pecho, un manojo de llaves al cinto y un mangual de cadena con una bola de pinchos."""
    _grow(root, HERO)
    c = _wolf_palette()
    iron = material("hierro", srgb("#4a5162"))
    iron_light = material("hierro_claro", srgb("#737a8c"))
    brass = material("llaves", srgb("#c9a032"))
    hips, legs, arms, tail = _werewolf(root, c)
    _wolf_gear(hips, arms, c)
    # Peto claveteado y las cadenas cruzadas.
    box("peto", (0.26, 0.04, 0.2), (0, -0.12, 0.16), c["leather"], hips)
    for k, (x, z) in enumerate(((-0.07, 0.2), (0.07, 0.2), (-0.07, 0.11), (0.07, 0.11))):
        ico(f"clavo_{k}", 0.015, (x, -0.145, z), iron_light, hips)
    for k, angle in enumerate((35, -35)):
        chain = box(f"cadena_pecho_{k}", (0.035, 0.03, 0.4), (0, -0.14, 0.16), iron, hips)
        _tilted(chain, y=angle)
    # Las llaves y unos grilletes al cinto.
    ring = cylinder("aro_llaves", 0.035, 0.01, (0.15, -0.1, -0.02), brass, hips, segments=6, axis="Y")
    _tilted(ring, z=20)
    for k, x in enumerate((0.13, 0.16, 0.18)):
        box(f"llave_{k}", (0.012, 0.012, 0.07), (x, -0.1, -0.07), brass, hips)
    cylinder("grillete", 0.04, 0.02, (-0.15, -0.08, -0.03), iron, hips, segments=6, axis="Y")
    # El mangual en la derecha: mango, cadena y la bola de pinchos.
    flail = empty("mangual", (0, -0.03, -0.27), arms[1])
    box("mango_mangual", (0.03, 0.03, 0.12), (0, 0, -0.03), c["leather"], flail)
    box("cadena_mangual", (0.02, 0.02, 0.14), (0, 0, -0.15), iron, flail)
    ico("bola", 0.06, (0, 0, -0.25), iron, flail)
    for k, (x, y, z) in enumerate(((0.06, 0, -0.25), (-0.06, 0, -0.25), (0, 0.06, -0.25), (0, -0.06, -0.25),
                                   (0, 0, -0.31))):
        spike = cylinder(f"pincho_{k}", 0.012, 0.04, (x, y, z), iron_light, flail, segments=4, radius_top=0.0)
        _tilted(spike, x=90 if y else (180 if z < -0.3 else 0), y=90 if x else 0)
    # Una cadena suelta con un grillete en la izquierda.
    box("cadena_mano", (0.02, 0.02, 0.16), (0, -0.02, -0.36), iron, arms[0])
    cylinder("grillete_mano", 0.035, 0.02, (0, -0.02, -0.45), iron_light, arms[0], segments=6, axis="Y")
    # El mangual cuelga de su cadena.
    return rig.swing_pose(rig.Body(hips, legs, arms, 0.42), _tail_wag(tail), heavy=True, guard=-20, tool=flail)


def poseido(root):
    """Poseido (Querberos): un cultista poseído, sin capucha y encorvado, con la piel agrietada, los
    ojos encendidos, cuernos largos, garras y un aura morada que se enciende al golpear (roba vida)."""
    _grow(root, HERO)
    c = _cult_palette()
    crack = material("grietas", srgb("#f0d870"))
    aura = material("aura_morada", srgb("#5e4a6e"))
    aura_core = material("aura_centro", srgb("#d0503a"))
    claw = material("garras", srgb("#1b1f2a"))
    hips, legs, arms, head = _cultist(root, c, hooded=False)
    # Jirones de la túnica (del equipo) y las grietas brillantes en la piel.
    cylinder("jirones", 0.165, 0.1, (0, 0, -0.22), c["robe"], hips, segments=6, radius_top=0.16)
    for k, (x, z, a) in enumerate(((0.06, 0.22, 30), (-0.05, 0.12, -25), (0.0, 0.28, 70))):
        _tilted(box(f"grieta_{k}", (0.012, 0.01, 0.1), (x, -0.13, z), crack, hips), y=a)
    _horns(head, c, 0.1, 0.06, size=1.5, up=10)
    for k, arm in enumerate(arms):
        for j, dx in enumerate((-0.02, 0.0, 0.02)):
            nail = cylinder(f"garra_{k}_{j}", 0.009, 0.05, (dx, -0.02, -0.31), claw, arm, segments=4, radius_top=0.0)
            _tilted(nail, x=200)

    def make_aura(bone):
        ico("aura_m", 0.11, (0, 0, 0), aura, bone)
        ico("aura_centro", 0.05, (0, -0.06, 0), aura_core, bone)

    glow = _fx("aura", hips, (0, -0.05, 0.2), make_aura)

    def extra(anim: str, frame: int, total: int) -> None:
        # La cabeza le tiembla.
        head.rotation_euler.y += math.radians(6) * rig.wave(frame / total, 3)
        glow.scale = (0, 0, 0)
        if anim == "atacar":
            u = frame / total
            if 0.5 <= u < 0.95:
                grow = math.sin(math.pi * (u - 0.5) / 0.45) * 1.2
                glow.scale = (grow, grow, grow)

    body = rig.Body(hips, legs, arms, 0.40)
    # Encorvado hacia delante.
    body.stoop = 14
    return rig.claws_pose(body, extra)


def phosmiko(root):
    """Phosmiko (Sevix): un extraterrestre con túnica larga del equipo, una capucha con cresta y un
    bastón con una seta de fósforo verde que brilla; dispara bolas de luz que estallan."""
    _grow(root, HERO)
    c = _alien_palette()
    phosphor = material("fosforo", srgb("#a5d16e"))
    phosphor_core = material("fosforo_centro", srgb("#f0d870"))
    staff_mat = material("baston", srgb("#5e4a6e"))
    hips, legs, arms, head = _alien(root, c)
    _alien_suit(hips, legs, arms, c)
    # La túnica larga y el cuello alto.
    cylinder("tunica", 0.17, 0.26, (0, 0, -0.1), c["team"], hips, segments=8, radius_top=0.11)
    cylinder("bajo_tunica", 0.175, 0.04, (0, 0, -0.22), c["suit"], hips, segments=8)
    box("cuello_alto", (0.22, 0.05, 0.12), (0, 0.08, 0.3), c["suit"], hips)
    # Manchas de fósforo en la piel de la cabeza.
    for k, (x, z) in enumerate(((0.05, 0.13), (-0.06, 0.08), (0.0, 0.17))):
        ico(f"mancha_{k}", 0.018, (x, -0.06, z), phosphor, head)
    # El bastón en la izquierda, con la seta de fósforo arriba.
    staff = empty("baston", (0, -0.03, -0.26), arms[0])
    cylinder("baston_m", 0.016, 0.8, (0, 0, 0.12), staff_mat, staff, segments=5)
    cap = ico("seta", 1.0, (0, 0, 0.55), phosphor, staff)
    cap.scale = (0.08, 0.08, 0.05)
    ico("seta_centro", 0.03, (0, -0.04, 0.53), phosphor_core, staff)

    def make_bolt(bone):
        ico("bola_luz", 0.07, (0, 0, 0), phosphor, bone)
        ico("bola_centro", 0.04, (0, -0.03, 0), phosphor_core, bone)

    bolt = _fx("bola_fosforo", arms[1], (0, 0, -0.33), make_bolt)
    body = rig.Body(hips, legs, arms, 0.40)

    def keep_up(anim: str, frame: int, total: int) -> None:
        # El bastón, de pie en la izquierda.
        u = frame / total
        _antenna_bob(head)(anim, frame, total)
        body.hand(0, 0.3, 0.42, -0.58 + 0.04 * rig.wave(u, 2 if anim == "andar" else 1))
        body.aim(staff, 5 + 3 * rig.wave(u))

    return rig.gun_pose(body, bolt, extra=keep_up)


MODELS = {
    "buen_bull": buen_bull,
    "carcelero_de_bestias": carcelero_de_bestias,
    "poseido": poseido,
    "phosmiko": phosmiko,
}
