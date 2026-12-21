"""Modelos low poly del templo y de los sanadores de cada raza (docs/CONTENIDO_NUEVO.md).

Mismas reglas que models.py: cada modelo crea sus piezas bajo `root` y devuelve pose(anim,
fotograma, total); solo se mueven los vacíos (huesos), 1 casilla = 1 unidad, mira hacia -Y
y su izquierda queda en +X. Los sanadores no mejoran con el equipo: no llevan "metal".

- Sanitas (Sergones): sanitario con túnica de lino, banda del equipo, bolsa de vendas y bastón.
- Üngüentista (Lohloboh): hombre lobo con mandil, un tarro de ungüento y botes en el cinto.
- Matasanos (Querberos): cultista encapuchado con máscara de pico y un incensario de humo rojo.
- Nebuloso (Sevix): extraterrestre con un orbe de nebulosa flotando entre las manos.

Al curar (la animación "atacar") levantan las manos y se enciende el brillo de la cura.
"""

import math

from models import _still, box, cylinder, empty, ico, material, poly, srgb
from race_models import (
    _alien,
    _alien_palette,
    _alien_suit,
    _antenna_bob,
    _cult_palette,
    _cult_vestments,
    _cultist,
    _fx,
    _stand_at,
    _tail_wag,
    _tilted,
    _walk_at,
    _werewolf,
    _wolf_gear,
    _wolf_palette,
)


def _heal_pose(hips, legs, arms, glow, base, idle_glow=0.0, extra=None):
    """Curando: levanta las dos manos hacia delante y el brillo crece y se apaga; andando o
    parado, el brillo queda en `idle_glow` (0: escondido)."""

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        glow.scale = (idle_glow, idle_glow, idle_glow)
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, base)
        elif anim == "atacar":
            u = frame / total
            lift = math.sin(math.pi * u)
            legs[0].rotation_euler = (math.radians(8), 0, 0)
            legs[1].rotation_euler = (math.radians(-8), 0, 0)
            arms[0].rotation_euler = (math.radians(-45 - 55 * lift), 0, math.radians(-12))
            arms[1].rotation_euler = (math.radians(-35 - 50 * lift), 0, math.radians(12))
            grow = max(idle_glow, 0.5 + 0.8 * lift)
            glow.scale = (grow, grow, grow)
            hips.location.z = base + 0.01 * lift
        else:
            _stand_at(hips, legs, arms, phase, base)
            arms[0].rotation_euler = (math.radians(3) * math.sin(phase), 0, 0)
        if extra:
            extra(anim, frame, total)

    return pose


def sanitas(root):
    """Sanitas (Sergones): sanitario con túnica de lino, banda del equipo cruzada, bolsa de vendas,
    bastón y una luz verde en la mano al curar."""
    skin = material("piel", srgb("#f0c8a0"))
    linen = material("tunica_lino", srgb("#f4f1e8"))
    trousers = material("calzas", srgb("#8a5a35"))
    boots = material("botas", srgb("#3b2416"))
    hair = material("pelo", srgb("#5c3a22"))
    team = material("banda_equipo", (1, 1, 1), team=True)
    leather = material("bolsa", srgb("#b07d4a"))
    bandage = material("vendas", srgb("#d5d9e0"))
    wood = material("baston", srgb("#8a5a35"))
    light = material("luz_cura", srgb("#a5d16e"))
    light_core = material("luz_cura_centro", srgb("#f0d870"))

    base = 0.40
    hips = empty("cadera", (0, 0, base), root)
    legs = []
    for side, x in (("izq", -0.065), ("der", 0.065)):
        pivot = empty(f"pierna_{side}", (x, 0, base), root)
        box(f"muslo_{side}", (0.09, 0.1, 0.3), (0, 0, -0.15), trousers, pivot)
        box(f"bota_{side}", (0.1, 0.13, 0.12), (0, -0.01, -0.34), boots, pivot)
        legs.append(pivot)
    box("torso", (0.25, 0.16, 0.3), (0, 0, 0.15), linen, hips)
    # La túnica larga hasta la rodilla, con el bajo y el cinto del color del equipo.
    cylinder("faldon", 0.15, 0.22, (0, 0, -0.08), linen, hips, segments=8, radius_top=0.13)
    cylinder("bajo", 0.153, 0.04, (0, 0, -0.17), team, hips, segments=8)
    box("cinto", (0.26, 0.17, 0.04), (0, 0, 0.02), team, hips)
    band = box("banda", (0.05, 0.175, 0.32), (0, 0, 0.15), team, hips)
    band.rotation_euler = (0, math.radians(30), 0)
    # La bolsa de vendas a la cadera, con un rollo de venda asomando.
    box("bolsa_m", (0.07, 0.12, 0.11), (-0.15, 0.0, -0.02), leather, hips)
    cylinder("rollo_venda", 0.025, 0.08, (-0.15, -0.02, 0.06), bandage, hips, segments=6, axis="X")
    ico("cabeza", 0.085, (0, 0, 0.39), skin, hips)
    cap = ico("pelo_m", 1.0, (0, 0.02, 0.43), hair, hips)
    cap.scale = (0.088, 0.088, 0.06)
    arms = []
    for side, x in (("izq", 0.16), ("der", -0.16)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        box(f"manga_{side}", (0.075, 0.08, 0.26), (0, 0, 0), linen, pivot, offset=(0, 0, -0.12))
        box(f"venda_brazo_{side}", (0.08, 0.085, 0.04), (0, 0, -0.2), bandage, pivot)
        ico(f"mano_{side}", 0.04, (0, 0, -0.27), skin, pivot)
        arms.append(pivot)
    # El bastón en la derecha, con un nudo y una tira del equipo.
    staff = empty("baston", (0, -0.02, -0.27), arms[1])
    cylinder("baston_m", 0.016, 0.82, (0, 0, 0.12), wood, staff, segments=5)
    ico("nudo_baston", 0.03, (0, 0, 0.54), wood, staff)
    box("tira_baston", (0.035, 0.02, 0.1), (0, -0.02, 0.44), team, staff)

    def make_glow(bone):
        ico("luz_m", 0.07, (0, 0, 0), light, bone)
        ico("luz_centro", 0.035, (0, -0.02, 0), light_core, bone)

    glow = _fx("luz", arms[0], (0, -0.04, -0.34), make_glow)
    return _heal_pose(hips, legs, arms, glow, base)


def unguentista(root):
    """Üngüentista (Lohloboh): hombre lobo con mandil de cuero, un tarro de ungüento verde en la
    mano, botes en el cinto y un vaho verde al curar."""
    c = _wolf_palette()
    apron = material("mandil", srgb("#b07d4a"))
    pot = material("tarro", srgb("#8a5a35"))
    ointment = material("unguento", srgb("#a5d16e"))
    blue = material("bote_azul", srgb("#4a7fb5"))
    cork = material("corcho", srgb("#d4a86a"))
    hips, legs, arms, tail = _werewolf(root, c)
    _wolf_gear(hips, arms, c, bracers=False)
    # El mandil por delante, atado con una correa al cuello.
    apron_m = box("mandil_m", (0.24, 0.03, 0.34), (0, -0.135, 0.07), apron, hips)
    _tilted(apron_m, x=6)
    box("bolsillo_mandil", (0.12, 0.035, 0.07), (0, -0.155, 0.0), c["leather"], hips)
    box("correa_mandil", (0.2, 0.03, 0.03), (0, -0.12, 0.25), c["leather"], hips)
    # Botes en el cinto.
    for k, (x, mat) in enumerate(((0.13, blue), (-0.13, ointment), (0.17, ointment))):
        cylinder(f"bote_{k}", 0.025, 0.07, (x, -0.06 + 0.05 * k, 0.0), mat, hips, segments=6)
        cylinder(f"corcho_{k}", 0.016, 0.02, (x, -0.06 + 0.05 * k, 0.045), cork, hips, segments=5)
    # El tarro de ungüento en la izquierda, abierto, y una espátula de hueso en la derecha.
    cylinder("tarro_m", 0.05, 0.08, (0, -0.05, -0.3), pot, arms[0], segments=7)
    cylinder("unguento_m", 0.045, 0.02, (0, -0.05, -0.255), ointment, arms[0], segments=7)
    box("espatula", (0.02, 0.02, 0.14), (0, -0.04, -0.33), cork, arms[1])

    def make_glow(bone):
        ico("vaho", 0.075, (0, 0, 0), ointment, bone)
        ico("vaho_alto", 0.045, (0.02, 0, 0.07), ointment, bone)

    glow = _fx("vaho_cura", arms[0], (0, -0.05, -0.2), make_glow)
    return _heal_pose(hips, legs, arms, glow, 0.42, extra=_tail_wag(tail))


def matasanos(root):
    """Matasanos (Querberos): cultista encapuchado con máscara de pico larga de hueso, mandil de
    cuero y un incensario colgando que echa humo rojo al curar."""
    c = _cult_palette()
    bone = material("mascara_pico", srgb("#d4a86a"))
    lens = material("anteojos", srgb("#0f1218"))
    iron = material("incensario", srgb("#4a5162"))
    ember = material("brasas", srgb("#d0503a"))
    smoke = material("humo_rojo", srgb("#d0503a"))
    hips, legs, arms, head = _cultist(root, c)
    _cult_vestments(hips, arms, c)
    # La máscara: un pico largo hacia delante y dos anteojos oscuros.
    beak = cylinder("pico", 0.05, 0.24, (0, -0.18, 0.0), bone, head, segments=6, radius_top=0.008, axis="Y")
    _tilted(beak, x=-22)
    box("mascara_frente", (0.12, 0.04, 0.08), (0, -0.075, 0.07), bone, head)
    for side, x in (("der", -0.03), ("izq", 0.03)):
        cylinder(f"anteojo_{side}", 0.018, 0.02, (x, -0.09, 0.07), lens, head, segments=6, axis="Y")
    # El incensario en la derecha: la cadena y el bote con brasas.
    censer = empty("incensario", (0, -0.02, -0.27), arms[1])
    box("cadena", (0.01, 0.01, 0.14), (0, 0, -0.07), iron, censer)
    cylinder("bote_incensario", 0.045, 0.07, (0, 0, -0.17), iron, censer, segments=6, radius_top=0.035)
    ico("brasas_m", 0.025, (0, 0, -0.13), ember, censer)
    # Un frasco en la izquierda.
    cylinder("frasco", 0.025, 0.07, (0, -0.03, -0.3), ember, arms[0], segments=6)

    def make_glow(bone_):
        for k, (x, z, r) in enumerate(((0.0, 0.0, 0.08), (0.05, 0.09, 0.065), (-0.04, 0.16, 0.05))):
            ico(f"humo_{k}", r, (x, 0, z), smoke, bone_)

    glow = _fx("humo_cura", censer, (0, 0, -0.08), make_glow)
    return _heal_pose(hips, legs, arms, glow, 0.40)


def nebuloso(root):
    """Nebuloso (Sevix): extraterrestre con un orbe de nebulosa (azul con chispas) que flota
    delante de él y crece al curar."""
    c = _alien_palette()
    nebula = material("nebulosa", srgb("#4a7fb5"))
    spark = material("chispas", srgb("#f0d870"))
    hips, legs, arms, head = _alien(root, c)
    _alien_suit(hips, legs, arms, c)
    # Un aro en la frente y las palmas encendidas.
    cylinder("diadema", 0.09, 0.02, (0, 0, 0.12), c["energy"], head, segments=8)
    for k, arm in enumerate(arms):
        ico(f"palma_{k}", 0.022, (0, -0.03, -0.27), c["energy"], arm)

    def make_orb(bone):
        orb = ico("orbe", 0.11, (0, 0, 0), nebula, bone)
        orb.scale = (1.0, 1.0, 0.9)
        ico("orbe_nucleo", 0.06, (0, -0.05, 0), c["energy"], bone)
        for k, (x, y, z) in enumerate(((0.1, -0.05, 0.05), (-0.09, -0.06, -0.04), (0.02, -0.1, 0.09))):
            ico(f"chispa_{k}", 0.022, (x, y, z), spark, bone)

    orb = _fx("orbe_nebulosa", hips, (0, -0.26, 0.2), make_orb)
    return _heal_pose(hips, legs, arms, orb, 0.40, idle_glow=0.75, extra=_antenna_bob(head))


def temple(root):
    """Templo de 3 x 3: basamento de piedra con escalones, columnas alrededor de la nave, el
    frontón con el tejado a dos aguas rojo, estandartes del equipo entre las columnas de delante y
    un pebetero con fuego en la escalinata."""
    stone = material("piedra_templo", srgb("#d5d9e0"))
    stone_mid = material("piedra", srgb("#a3a9b8"))
    stone_dark = material("piedra_oscura", srgb("#737a8c"))
    dark = material("hueco", srgb("#1b1f2a"))
    roof = material("tejado", srgb("#9b2c2c"))
    roof_dark = material("tejado_oscuro", srgb("#5a1a1e"))
    gold = material("oro_templo", srgb("#c9a032"))
    iron = material("pebetero", srgb("#4a5162"))
    fire = material("fuego", srgb("#f0d870"))
    fire_red = material("fuego_rojo", srgb("#d0503a"))
    wood = material("madera", srgb("#5c3a22"))
    team = material("estandarte_equipo", (1, 1, 1), team=True)

    # El basamento en tres escalones.
    for k, (size, z) in enumerate(((2.8, 0.06), (2.55, 0.18), (2.3, 0.3))):
        box(f"escalon_{k}", (size, size, 0.12), (0, 0, z), stone_mid if k else stone_dark, root)
    floor_z = 0.36
    # La nave, cerrada, algo atrás, con la puerta oscura delante.
    box("nave", (1.5, 1.55, 1.05), (0, 0.15, floor_z + 0.525), stone_mid, root)
    box("puerta", (0.42, 0.05, 0.66), (0, -0.63, floor_z + 0.33), dark, root)
    box("dintel", (0.56, 0.08, 0.08), (0, -0.64, floor_z + 0.7), gold, root)
    # Columnas: cuatro delante y tres por lado (las de las esquinas son de los dos).
    col_h = 1.1
    posts = [(x, -1.0) for x in (-0.99, -0.33, 0.33, 0.99)]
    posts += [(x, y) for x in (-0.99, 0.99) for y in (-0.33, 0.33, 0.99)]
    posts += [(x, 0.99) for x in (-0.33, 0.33)]
    for k, (x, y) in enumerate(posts):
        cylinder(f"columna_{k}", 0.085, col_h, (x, y, floor_z + col_h / 2), stone, root, segments=8)
        box(f"basa_{k}", (0.22, 0.22, 0.06), (x, y, floor_z + 0.03), stone, root)
        box(f"capitel_{k}", (0.22, 0.22, 0.07), (x, y, floor_z + col_h - 0.035), stone, root)
    # El arquitrabe con una franja dorada, y el tejado a dos aguas con su frontón.
    top = floor_z + col_h
    box("arquitrabe", (2.2, 2.2, 0.16), (0, 0, top + 0.08), stone, root)
    box("friso", (2.22, 2.22, 0.05), (0, 0, top + 0.13), gold, root)
    eave, ridge, half_x, half_y = top + 0.16, top + 0.62, 1.18, 1.18
    poly(
        "tejado",
        [(-half_x, -half_y, eave), (0, -half_y, ridge), (half_x, -half_y, eave),
         (-half_x, half_y, eave), (0, half_y, ridge), (half_x, half_y, eave)],
        [[0, 1, 4, 3], [1, 2, 5, 4]],
        roof,
        root,
    )
    for k, y in enumerate((-half_y, half_y)):
        poly(f"fronton_{k}", [(-half_x, y, eave), (0, y, ridge), (half_x, y, eave)], [[0, 1, 2]], stone, root)
    box("cumbrera", (0.08, 2.4, 0.06), (0, 0, ridge + 0.02), roof_dark, root)
    # Un disco dorado en el frontón y una llama en lo alto.
    cylinder("disco_fronton", 0.13, 0.03, (0, -half_y - 0.02, eave + 0.17), gold, root, segments=10, axis="Y")
    cylinder("remate", 0.05, 0.14, (0, -half_y + 0.05, ridge + 0.1), gold, root, segments=6, radius_top=0.0)
    # Los estandartes del equipo colgados entre las columnas de delante.
    for k, x in enumerate((-0.66, 0.66)):
        box(f"vara_estandarte_{k}", (0.3, 0.04, 0.04), (x, -1.03, top - 0.08), wood, root)
        box(f"estandarte_{k}", (0.24, 0.02, 0.62), (x, -1.03, top - 0.42), team, root)
    # El pebetero con fuego en la escalinata, a la derecha de la puerta (en pantalla).
    cylinder("pie_pebetero", 0.04, 0.3, (-0.6, -1.25, 0.39), iron, root, segments=6)
    cylinder("cuenco_pebetero", 0.14, 0.09, (-0.6, -1.25, 0.58), iron, root, segments=8, radius_top=0.17)
    cylinder("llama", 0.1, 0.24, (-0.6, -1.25, 0.74), fire_red, root, segments=6, radius_top=0.0)
    cylinder("llama_centro", 0.06, 0.18, (-0.6, -1.27, 0.74), fire, root, segments=6, radius_top=0.0)
    return _still


MODELS = {
    "sanitas": sanitas,
    "unguentista": unguentista,
    "matasanos": matasanos,
    "nebuloso": nebuloso,
    "temple": temple,
}
