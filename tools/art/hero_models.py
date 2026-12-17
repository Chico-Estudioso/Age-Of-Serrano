"""Modelos low poly de los 16 héroes y de Milo (docs/RACES_DESIGN.md, apartados 4 y 6).

Cada héroe parte del cuerpo de su raza (race_models.py) con lo que le distingue. Se
modelan a su tamaño de verdad: el vacío "root" va escalado (1,25 o 1,45, como decía
units.json), así el sprite sale nítido y el juego no tiene que agrandarlo.
"""

import math

from models import _quadruped_legs, _walk_legs, box, cylinder, empty, ico, material, poly, srgb
from race_models import (
    _alien,
    _alien_head,
    _alien_palette,
    _antenna_bob,
    _cult_palette,
    _cultist,
    _fx,
    _gun_pose,
    _horns,
    _melee_pose,
    _stand_at,
    _tail_wag,
    _tilted,
    _walk_at,
    _werewolf,
    _wolf_palette,
)

HERO = 1.25
BIG = 1.45


def _grow(root, size):
    root.scale = (size, size, size)


def _human(root, skin, cloth, trousers, boots, hair=None, base=0.40, broad=1.0):
    """Cuerpo humano como el del soldado (más ancho con `broad`): cadera, piernas, brazos y cabeza."""
    hips = empty("cadera", (0, 0, base), root)
    legs = []
    for side, x in (("izq", -0.065 * broad), ("der", 0.065 * broad)):
        pivot = empty(f"pierna_{side}", (x, 0, base), root)
        box(f"muslo_{side}", (0.09 * broad, 0.1, 0.30), (0, 0, -0.15), trousers, pivot)
        box(f"bota_{side}", (0.1 * broad, 0.13, 0.12), (0, -0.01, -0.34), boots, pivot)
        legs.append(pivot)
    box("torso", (0.26 * broad, 0.16 * broad, 0.30), (0, 0, 0.15), cloth, hips)
    head = empty("cabeza", (0, 0, 0.39), hips)
    ico("cara", 0.085, (0, 0, 0), skin, head)
    if hair is not None:
        ico("pelo", 0.088, (0, 0.015, 0.02), hair, head)
    arms = []
    for side, x in (("izq", 0.165 * broad), ("der", -0.165 * broad)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        box(f"manga_{side}", (0.075 * broad, 0.08 * broad, 0.26), (0, 0, 0), cloth, pivot, offset=(0, 0, -0.12))
        ico(f"mano_{side}", 0.04 * broad, (0, 0, -0.27), skin, pivot)
        arms.append(pivot)
    return hips, legs, arms, head


def _cape(hips, team, length=0.42, width=0.26):
    """Capa del color del equipo colgando de los hombros, por detrás."""
    cape = empty("capa", (0, 0.09, 0.3), hips)
    _tilted(box("capa_m", (width, 0.025, length), (0, 0.02, -length / 2), team, cape), x=-6)
    return cape


def _blade(name, parent, metal, guard, length=0.28, width=0.03):
    box(f"{name}_hoja", (width, 0.025, length), (0, -0.03, -0.27 - length / 2), metal, parent, offset=(0, -0.08, 0))
    box(f"{name}_guarda", (0.09, 0.03, 0.025), (0, -0.03, -0.26), guard, parent, offset=(0, -0.08, 0))


# --- Sergones -------------------------------------------------------------------------------

def durotan(root):
    """Durotan, el protagonista: calvo y con barba, coraza, capa del equipo, espadón y botas fuertes (la patada)."""
    _grow(root, HERO)
    skin = material("piel", srgb("#f0c8a0"))
    team = material("capa_equipo", (1, 1, 1), team=True)
    steel = material("coraza", srgb("#a3a9b8"))
    trousers = material("calzas", srgb("#5c3a22"))
    boots = material("botas_hierro", srgb("#4a5162"))
    beard = material("barba_negra", srgb("#1b1f2a"))
    leather = material("cuero", srgb("#8a5a35"))
    gold = material("oro", srgb("#c9a032"))
    # Calvo: la cabeza, sin pelo; solo la barba.
    hips, legs, arms, head = _human(root, skin, steel, trousers, boots)
    box("faldar", (0.28, 0.18, 0.1), (0, 0, -0.02), team, hips)
    box("cinturon", (0.27, 0.17, 0.04), (0, 0, 0.03), leather, hips)
    ico("hebilla", 0.025, (0, -0.09, 0.03), gold, hips)
    box("barba", (0.1, 0.05, 0.07), (0, -0.07, -0.05), beard, head)
    for k, arm in enumerate(arms):
        box(f"hombrera_{k}", (0.12, 0.12, 0.06), (0, 0, 0.02), steel, arm)
    _cape(hips, team)
    _blade("espadon", arms[1], steel, gold, length=0.36, width=0.04)
    return _melee_pose(hips, legs, arms, 0.40)


def carterista(root):
    """Carterista: ladrón ligero con capucha, pañuelo del equipo sobre la cara y dos dagas."""
    _grow(root, HERO)
    skin = material("piel", srgb("#f0c8a0"))
    team = material("panuelo_equipo", (1, 1, 1), team=True)
    leather = material("cuero_oscuro", srgb("#3b2416"))
    cloth = material("ropa_parda", srgb("#5c3a22"))
    hood = material("capucha_verde", srgb("#1f3a24"))
    steel = material("dagas", srgb("#d5d9e0"))
    gold = material("bolsa_oro", srgb("#c9a032"))
    hips, legs, arms, head = _human(root, skin, cloth, leather, leather)
    hood_m = ico("capucha", 1.0, (0, 0.02, 0.03), hood, head)
    hood_m.scale = (0.1, 0.1, 0.1)
    box("panuelo", (0.15, 0.06, 0.06), (0, -0.065, -0.02), team, head)
    box("faja", (0.27, 0.17, 0.06), (0, 0, 0.03), team, hips)
    for k, x in enumerate((0.1, -0.1)):
        ico(f"bolsa_{k}", 0.04, (x, -0.06, -0.03), gold, hips)
    for k, arm in enumerate(arms):
        box(f"daga_{k}", (0.02, 0.02, 0.15), (0, -0.04, -0.36), steel, arm, offset=(0, -0.04, 0))

    def stab(anim: str, frame: int, total: int) -> None:
        if anim == "atacar":
            u = frame / total
            # Las dos dagas a la vez, de frente y rápido.
            thrust = math.sin(math.pi * min(1.0, u / 0.5)) if u < 0.5 else 0.0
            arms[0].rotation_euler = (math.radians(-40 - 50 * thrust), 0, math.radians(-10))

    return _melee_pose(hips, legs, arms, 0.40, stab)


def gominolo(root):
    """Gominolo: tirador rechoncho con gorra y un trabuco enorme de boca ancha (su bala estalla en área)."""
    _grow(root, HERO)
    skin = material("piel", srgb("#f0c8a0"))
    team = material("chaleco_equipo", (1, 1, 1), team=True)
    shirt = material("camisa", srgb("#f0d870"))
    trousers = material("pantalon", srgb("#2c4f7c"))
    boots = material("botas", srgb("#3b2416"))
    cap = material("gorra", srgb("#d0503a"))
    brass = material("laton", srgb("#c9a032"))
    wood = material("culata", srgb("#8a5a35"))
    fire = material("fogonazo", srgb("#f0d870"))
    smoke_mat = material("humo", srgb("#d5d9e0"))
    hips, legs, arms, head = _human(root, skin, shirt, trousers, boots, broad=1.15)
    belly = ico("barriga", 1.0, (0, -0.03, 0.1), team, hips)
    belly.scale = (0.17, 0.13, 0.16)
    cylinder("gorra_m", 0.09, 0.06, (0, 0.0, 0.07), cap, head, segments=8, radius_top=0.075)
    box("visera", (0.12, 0.08, 0.015), (0, -0.08, 0.045), cap, head)
    gun = empty("trabuco", (0, 0, -0.29), arms[1])
    box("culata_m", (0.05, 0.1, 0.06), (0, 0.04, 0.02), wood, gun)
    cylinder("canon", 0.03, 0.2, (0, -0.02, -0.09), brass, gun, segments=6)
    cylinder("boca", 0.055, 0.05, (0, -0.02, -0.21), brass, gun, segments=8, radius_top=0.035)
    flash = _fx("fogonazo", gun, (0, -0.02, -0.27), lambda b: ico("fogonazo_m", 0.06, (0, 0, 0), fire, b))
    smoke = _fx("humo", gun, (0, -0.02, -0.33), lambda b: ico("humo_m", 0.065, (0, 0, 0), smoke_mat, b))

    def two_hands(anim: str, frame: int, total: int) -> None:
        if anim == "atacar":
            # La izquierda sujeta el cañón.
            arms[0].rotation_euler = (math.radians(-70), 0, math.radians(35))

    return _gun_pose(hips, legs, arms, flash, 0.40, smoke=smoke, extra=two_hands)


def trofollo(root):
    """Trofollo: un tanque enorme, con armadura gruesa, escudo de torre y una maza; lleva un frasco de vida."""
    _grow(root, BIG)
    skin = material("piel", srgb("#f0c8a0"))
    team = material("sobreveste_equipo", (1, 1, 1), team=True)
    steel = material("armadura", srgb("#737a8c"))
    steel_light = material("armadura_clara", srgb("#a3a9b8"))
    boots = material("botas_hierro", srgb("#4a5162"))
    wood = material("madera", srgb("#8a5a35"))
    potion = material("frasco_vida", srgb("#6fae4f"))
    hair = material("pelo_rubio", srgb("#d4a86a"))
    hips, legs, arms, head = _human(root, skin, steel, boots, boots, hair, broad=1.3)
    box("sobreveste", (0.3, 0.22, 0.26), (0, 0, 0.13), team, hips)
    box("yelmo", (0.15, 0.15, 0.1), (0, 0, 0.06), steel_light, head)
    box("visor", (0.12, 0.02, 0.025), (0, -0.075, 0.03), boots, head)
    for k, arm in enumerate(arms):
        ico(f"hombrera_{k}", 0.08, (0, 0, 0.0), steel_light, arm).scale = (1.0, 1.0, 0.7)
    box("escudo_torre", (0.05, 0.24, 0.42), (0.05, -0.04, -0.2), steel_light, arms[0]).rotation_euler = (
        0, 0, math.radians(90))
    box("escudo_franja", (0.06, 0.06, 0.38), (0.05, -0.07, -0.2), team, arms[0]).rotation_euler = (
        0, 0, math.radians(90))
    box("mango_maza", (0.03, 0.03, 0.24), (0, -0.03, -0.38), wood, arms[1])
    ico("maza", 0.07, (0, -0.03, -0.52), steel, arms[1])
    for k, (x, z) in enumerate(((0.06, -0.52), (-0.06, -0.52), (0, -0.6))):
        cylinder(f"pincho_maza_{k}", 0.018, 0.06, (x, -0.03, z), steel_light, arms[1], segments=4, radius_top=0.0)
    ico("frasco", 0.04, (0.1, -0.12, 0.0), potion, hips)
    return _melee_pose(hips, legs, arms, 0.40)


# --- Lohloboh -------------------------------------------------------------------------------

def titoh(root):
    """Titoh: hombre lobo de pelo oscuro y pinturas de guerra rojas que pelea con las garras (su furia lo vuelve rojo)."""
    _grow(root, HERO)
    c = _wolf_palette()
    c["fur"] = material("pelaje_titoh", srgb("#5c3a22"))
    c["fur_dark"] = material("pelaje_titoh_oscuro", srgb("#3b2416"))
    paint = material("pintura_guerra", srgb("#9b2c2c"))
    hips, legs, arms, tail = _werewolf(root, c)
    for k, z in enumerate((0.1, 0.2)):
        box(f"pintura_{k}", (0.31, 0.205, 0.03), (0, 0, z), paint, hips).rotation_euler = (math.radians(10), 0, 0)
    for k, arm in enumerate(arms):
        for j, x in enumerate((-0.025, 0.0, 0.025)):
            cylinder(f"garra_{k}_{j}", 0.012, 0.08, (x, -0.05, -0.34), c["claw"], arm, segments=4, radius_top=0.0
                     ).rotation_euler = (math.radians(160), 0, 0)

    def claws(anim: str, frame: int, total: int) -> None:
        _tail_wag(tail)(anim, frame, total)
        if anim == "atacar":
            # Zarpazo con las dos manos, una tras otra.
            u = frame / total
            arms[0].rotation_euler = (math.radians(-130 + 100 * min(1.0, max(0.0, (u - 0.3) / 0.3))), 0,
                                      math.radians(-15))

    return _melee_pose(hips, legs, arms, 0.42, claws)


def rolca(root):
    """RolCa: hombre lobo con gorro y delantal de cocinero, una pala de horno y una pizza en la mano (cura con ella)."""
    _grow(root, HERO)
    c = _wolf_palette()
    white = material("gorro_cocinero", srgb("#f4f1e8"))
    wood = material("pala_horno", srgb("#b07d4a"))
    crust = material("masa", srgb("#d4a86a"))
    cheese = material("queso", srgb("#f0d870"))
    tomato = material("tomate", srgb("#d0503a"))
    hips, legs, arms, tail = _werewolf(root, c)
    head = next(o for o in hips.children if o.name.startswith("cabeza"))
    cylinder("gorro", 0.08, 0.14, (0, 0.02, 0.22), white, head, segments=8, radius_top=0.1)
    box("delantal", (0.22, 0.03, 0.3), (0, -0.12, 0.08), white, hips).rotation_euler = (math.radians(8), 0, 0)
    # La pizza, en la mano izquierda, de plano.
    pizza = empty("pizza", (0, -0.06, -0.3), arms[0])
    cylinder("masa_m", 0.12, 0.02, (0, -0.06, 0), crust, pizza, segments=8)
    cylinder("queso_m", 0.1, 0.022, (0, -0.06, 0.004), cheese, pizza, segments=8)
    for k, (x, y) in enumerate(((0.04, -0.03), (-0.05, -0.08), (0.02, -0.11), (-0.02, -0.02))):
        cylinder(f"tomate_{k}", 0.02, 0.026, (x, y, 0.006), tomato, pizza, segments=6)
    box("mango_pala", (0.03, 0.03, 0.26), (0, -0.04, -0.38), wood, arms[1])
    box("pala", (0.03, 0.15, 0.11), (0, -0.04, -0.56), wood, arms[1])

    def keep_flat(anim: str, frame: int, total: int) -> None:
        _tail_wag(tail)(anim, frame, total)
        pizza.rotation_euler = (math.radians(90) - arms[0].rotation_euler[0], 0, 0)

    return _melee_pose(hips, legs, arms, 0.42, keep_flat)


def elma(root):
    """Elma: hombre loba de pelo claro, sanadora, con un bastón con una gema verde y un collar de colmillos."""
    _grow(root, HERO)
    c = _wolf_palette()
    c["fur"] = material("pelaje_elma", srgb("#d5d9e0"))
    c["fur_dark"] = material("pelaje_elma_oscuro", srgb("#a3a9b8"))
    c["fur_light"] = material("pelaje_elma_claro", srgb("#f4f1e8"))
    wood = material("baston", srgb("#5c3a22"))
    gem = material("gema_vida", srgb("#6fae4f"))
    gem_light = material("gema_brillo", srgb("#a5d16e"))
    hips, legs, arms, tail = _werewolf(root, c)
    for k in range(5):
        a = math.radians(-60 + 30 * k)
        cylinder(f"colmillo_collar_{k}", 0.012, 0.05, (0.1 * math.sin(a), -0.1 * math.cos(a) - 0.02, 0.26), c["claw"],
                 hips, segments=4, radius_top=0.0).rotation_euler = (math.radians(180), 0, 0)
    staff = empty("baston", (0, -0.02, -0.28), arms[1])
    cylinder("vara", 0.016, 0.9, (0, 0, 0.1), wood, staff, segments=5)
    ico("gema", 0.05, (0, 0, 0.6), gem, staff)
    ico("gema_luz", 0.025, (0, -0.03, 0.62), gem_light, staff)

    def staff_pose(anim: str, frame: int, total: int) -> None:
        _tail_wag(tail)(anim, frame, total)
        if anim == "atacar":
            # Golpea con el bastón de arriba abajo.
            staff.rotation_euler = (math.radians(-90), 0, 0)
        else:
            staff.rotation_euler = (-arms[1].rotation_euler[0], 0, 0)

    return _melee_pose(hips, legs, arms, 0.42, staff_pose)


def ledal(root):
    """Ledal: hombre lobo gris con casco de cuernos y un martillo de guerra (cada 4 golpes, a la cabeza)."""
    _grow(root, HERO)
    c = _wolf_palette()
    c["fur"] = material("pelaje_ledal", srgb("#737a8c"))
    c["fur_dark"] = material("pelaje_ledal_oscuro", srgb("#4a5162"))
    c["fur_light"] = material("pelaje_ledal_claro", srgb("#a3a9b8"))
    iron = material("hierro", srgb("#2e3442"))
    horn = material("cuernos", srgb("#f4f1e8"))
    wood = material("madera", srgb("#8a5a35"))
    hips, legs, arms, tail = _werewolf(root, c)
    head = next(o for o in hips.children if o.name.startswith("cabeza"))
    cylinder("casco", 0.1, 0.07, (0, 0.01, 0.13), iron, head, segments=8, radius_top=0.07)
    for side, x in (("der", -0.1), ("izq", 0.1)):
        _tilted(cylinder(f"cuerno_casco_{side}", 0.022, 0.12, (x, 0.0, 0.17), horn, head, segments=5, radius_top=0.0),
                y=math.copysign(40, -x))
    box("mango", (0.03, 0.03, 0.28), (0, -0.04, -0.4), wood, arms[1])
    box("martillo", (0.08, 0.16, 0.1), (0, -0.04, -0.56), iron, arms[1])
    return _melee_pose(hips, legs, arms, 0.42, _tail_wag(tail))


# --- Querberos ------------------------------------------------------------------------------

def vinagre(root):
    """VINAGRE: demonio de piel verdosa con una garrafa de vinagre a la espalda; bebe y escupe."""
    _grow(root, HERO)
    c = _cult_palette()
    c["skin"] = material("piel_verdosa", srgb("#4a7f3a"))
    glass = material("garrafa", srgb("#a5d16e"))
    cork = material("corcho", srgb("#b07d4a"))
    hips, legs, arms, head = _cultist(root, c, hooded=False)
    ico("garrafa_espalda", 1.0, (0, 0.17, 0.15), glass, hips).scale = (0.12, 0.09, 0.15)
    cylinder("cuello_garrafa", 0.03, 0.08, (0, 0.17, 0.33), glass, hips, segments=6)
    bottle = empty("botella", (0, -0.02, -0.28), arms[1])
    cylinder("botella_m", 0.04, 0.12, (0, 0, -0.02), glass, bottle, segments=6)
    cylinder("tapon", 0.018, 0.04, (0, 0, 0.06), cork, bottle, segments=5)
    spit = _fx("escupitajo", head, (0, -0.16, 0.0), lambda b: ico("escupitajo_m", 0.05, (0, 0, 0), glass, b))

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        spit.scale = (0, 0, 0)
        head.rotation_euler = (0, 0, 0)
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, 0.40)
        elif anim == "atacar":
            # Bebe (la botella a la boca) y escupe hacia delante.
            u = frame / total
            drink = u < 0.5
            arms[1].rotation_euler = (math.radians(-140 if drink else -40), 0, math.radians(25 if drink else 5))
            arms[0].rotation_euler = (math.radians(-10), 0, math.radians(-10))
            head.rotation_euler = (math.radians(-20 if drink else 25), 0, 0)
            if 0.55 <= u < 0.8:
                grow = 0.6 + 2.0 * (u - 0.55)
                spit.scale = (grow, grow * 1.6, grow)
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            hips.location.z = 0.40
        else:
            _stand_at(hips, legs, arms, phase, 0.40)

    return pose


def layahyah(root):
    """LaYahYah: sacerdotisa del culto con un tocado de cuernos alto y un cetro con campanas (su canto)."""
    _grow(root, HERO)
    c = _cult_palette()
    c["hood"] = material("velo_negro", srgb("#1b1f2a"))
    gold = material("oro", srgb("#c9a032"))
    gold_light = material("oro_claro", srgb("#f0d870"))
    hips, legs, arms, head = _cultist(root, c)
    _horns(head, c, 0.16, 0.06, size=1.5, up=10)
    cylinder("diadema", 0.09, 0.03, (0, 0.0, 0.1), gold, head, segments=8)
    for k in range(3):
        a = math.radians(-40 + 40 * k)
        ico(f"colgante_{k}", 0.022, (0.1 * math.sin(a), -0.11 * math.cos(a), 0.2), gold_light, hips)
    sceptre = empty("cetro", (0, -0.02, -0.28), arms[1])
    cylinder("vara", 0.015, 0.7, (0, 0, 0.05), gold, sceptre, segments=5)
    for k, x in enumerate((-0.06, 0.0, 0.06)):
        cylinder(f"campana_{k}", 0.035, 0.05, (x, 0, 0.42 if x else 0.46), gold_light, sceptre, segments=6,
                 radius_top=0.012)
    box("travesano", (0.16, 0.02, 0.02), (0, 0, 0.45), gold, sceptre)

    def chant(anim: str, frame: int, total: int) -> None:
        if anim == "atacar":
            sceptre.rotation_euler = (math.radians(90), 0, 0)
        else:
            sceptre.rotation_euler = (-arms[1].rotation_euler[0], 0, 0)
            if anim == "reposo":
                # Canta: la cabeza hacia atrás y el cetro en alto.
                arms[1].rotation_euler = (math.radians(-25), 0, 0)
                sceptre.rotation_euler = (math.radians(25), 0, 0)

    return _melee_pose(hips, legs, arms, 0.40, chant)


def optimus_teeth(root):
    """Optimus Teeth: demonio jorobado de cabeza enorme y boca llena de dientes; muerde lanzándose hacia delante."""
    _grow(root, HERO)
    c = _cult_palette()
    c["skin"] = material("piel_purpura", srgb("#5e4a6e"))
    teeth = material("dientes", srgb("#f4f1e8"))
    mouth = material("boca", srgb("#5a1a1e"))
    hips, legs, arms, head = _cultist(root, c, hooded=False)
    skull = ico("cabezon", 1.0, (0, -0.02, 0.06), c["skin"], head)
    skull.scale = (0.13, 0.13, 0.12)
    jaw = empty("mandibula", (0, -0.04, 0.01), head)
    box("mandibula_m", (0.17, 0.14, 0.05), (0, -0.07, -0.02), c["skin"], jaw)
    box("boca_m", (0.15, 0.06, 0.06), (0, -0.12, 0.04), mouth, head)
    for k in range(5):
        x = -0.06 + 0.03 * k
        cylinder(f"diente_arriba_{k}", 0.012, 0.05, (x, -0.135, 0.04), teeth, head, segments=4,
                 radius_top=0.0).rotation_euler = (math.pi, 0, 0)
        cylinder(f"diente_abajo_{k}", 0.012, 0.05, (x, -0.135, 0.0), teeth, jaw, segments=4, radius_top=0.0)
    for k, arm in enumerate(arms):
        for j, x in enumerate((-0.02, 0.02)):
            cylinder(f"garra_{k}_{j}", 0.01, 0.06, (x, -0.04, -0.32), teeth, arm, segments=4,
                     radius_top=0.0).rotation_euler = (math.radians(160), 0, 0)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        jaw.rotation_euler = (0, 0, 0)
        hips.rotation_euler = (0, 0, 0)
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, 0.40)
            jaw.rotation_euler = (math.radians(10) * max(0.0, math.sin(phase * 2)), 0, 0)
        elif anim == "atacar":
            # Abre la boca, se lanza hacia delante y cierra de golpe.
            u = frame / total
            lunge = math.sin(math.pi * min(1.0, u / 0.6)) if u < 0.6 else 0.0
            hips.rotation_euler = (math.radians(25 * lunge), 0, 0)
            jaw.rotation_euler = (math.radians(40 if u < 0.45 else 0), 0, 0)
            legs[0].rotation_euler = (math.radians(20 * lunge), 0, 0)
            legs[1].rotation_euler = (math.radians(-15 * lunge), 0, 0)
            for arm in arms:
                arm.rotation_euler = (math.radians(-50 * lunge), 0, 0)
            hips.location.z = 0.40 - 0.03 * lunge
        else:
            _stand_at(hips, legs, arms, phase, 0.40)
            jaw.rotation_euler = (math.radians(6) * (1 - math.cos(phase)) / 2, 0, 0)

    return pose


def silvidos_del_campanario(root):
    """Silvidos del Campanario: jorobado del campanario, con una campana de bronce a la espalda y un mazo."""
    _grow(root, HERO)
    c = _cult_palette()
    c["hood"] = material("capucha_parda", srgb("#3b2416"))
    c["skin"] = material("piel_palida", srgb("#c9906a"))
    bronze = material("bronce", srgb("#8a6a1e"))
    bronze_light = material("bronce_claro", srgb("#c9a032"))
    wood = material("madera", srgb("#5c3a22"))
    rope = material("soga", srgb("#d4a86a"))
    hips, legs, arms, head = _cultist(root, c)
    head.location = (0, -0.06, 0.32)
    hump = ico("joroba", 1.0, (0, 0.1, 0.24), c["robe"], hips)
    hump.scale = (0.13, 0.1, 0.11)
    bell = empty("campana", (0, 0.2, 0.32), hips)
    cylinder("campana_m", 0.1, 0.16, (0, 0, 0.0), bronze, bell, segments=8, radius_top=0.055)
    cylinder("labio", 0.11, 0.025, (0, 0, -0.08), bronze_light, bell, segments=8)
    ico("badajo", 0.025, (0, 0, -0.1), bronze_light, bell)
    box("correa", (0.03, 0.2, 0.03), (0, 0.1, 0.38), rope, hips)
    box("mango", (0.03, 0.03, 0.28), (0, -0.04, -0.4), wood, arms[1])
    box("mazo", (0.07, 0.14, 0.08), (0, -0.04, -0.56), wood, arms[1])
    whistle = _fx("silbido", head, (0, -0.1, 0.02), lambda b: ico("silbido_m", 0.03, (0, 0, 0), bronze_light, b))

    def ring(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        bell.rotation_euler = (math.radians(12 if anim == "andar" else 5) * math.sin(phase), 0, 0)
        whistle.scale = (1, 1, 1) if anim == "reposo" else (0, 0, 0)

    return _melee_pose(hips, legs, arms, 0.40, ring)


# --- Sevix ----------------------------------------------------------------------------------

def yeti(root):
    """Yeti: extraterrestre enorme de pelo blanco, cara verde y puños grandes; pega con los dos a la vez."""
    _grow(root, BIG)
    c = _alien_palette()
    fur = material("pelo_yeti", srgb("#f4f1e8"))
    fur_shade = material("pelo_yeti_sombra", srgb("#d5d9e0"))
    hips = empty("cadera", (0, 0, 0.38), root)
    legs = []
    for side, x in (("izq", -0.09), ("der", 0.09)):
        pivot = empty(f"pierna_{side}", (x, 0, 0.38), root)
        box(f"pierna_{side}_m", (0.13, 0.14, 0.32), (0, 0, -0.16), fur, pivot)
        box(f"pie_{side}", (0.14, 0.18, 0.07), (0, -0.02, -0.345), fur_shade, pivot)
        legs.append(pivot)
    body = ico("cuerpo", 1.0, (0, 0, 0.17), fur, hips)
    body.scale = (0.22, 0.17, 0.22)
    box("peto", (0.22, 0.05, 0.14), (0, -0.16, 0.2), c["team"], hips)
    head = _alien_head(hips, c, (0, -0.05, 0.36), size=1.1)
    ico("melena", 1.0, (0, 0.03, 0.06), fur, head).scale = (0.12, 0.1, 0.1)
    arms = []
    for side, x in (("izq", 0.24), ("der", -0.24)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.27), hips)
        box(f"brazo_{side}_m", (0.12, 0.13, 0.3), (0, 0, 0), fur, pivot, offset=(0, 0, -0.13))
        ico(f"puno_{side}", 0.075, (0, 0, -0.32), c["skin"], pivot)
        arms.append(pivot)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        head.rotation_euler = (0, 0, 0)
        if anim == "andar":
            _walk_at(hips, legs, arms, phase, 0.38, arm_swing=(0.6, 0.6), stride=22)
        elif anim == "atacar":
            # Levanta los dos puños y los baja de golpe.
            u = frame / total
            lift = math.radians(-160) if u < 0.55 else math.radians(-160 + 140 * min(1.0, (u - 0.55) / 0.2))
            for arm in arms:
                arm.rotation_euler = (lift, 0, 0)
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            hips.location.z = 0.38 - (0.03 if u >= 0.7 else 0.0)
        else:
            _stand_at(hips, legs, arms, phase, 0.38)
            head.rotation_euler = (math.radians(3) * math.sin(phase), 0, 0)

    return pose


def perla(root):
    """Perla: sanadora extraterrestre con túnica larga del equipo y un báculo con una perla; cura en área."""
    _grow(root, HERO)
    c = _alien_palette()
    pearl = material("perla", srgb("#f4f1e8"))
    silver = material("plata", srgb("#a3a9b8"))
    glow = material("brillo", srgb("#8cc0e8"))
    hips, legs, arms, head = _alien(root, c)
    cylinder("tunica", 0.17, 0.3, (0, 0, -0.1), c["team"], hips, segments=8, radius_top=0.1)
    for k in range(3):
        ico(f"perla_collar_{k}", 0.02, (-0.05 + 0.05 * k, -0.11, 0.27), pearl, hips)
    staff = empty("baculo", (0, 0, -0.27), arms[1])
    cylinder("vara", 0.014, 0.78, (0, 0, 0.06), silver, staff, segments=5)
    cylinder("garra_baculo", 0.06, 0.06, (0, 0, 0.46), silver, staff, segments=6, radius_top=0.03)
    ico("perla_m", 0.06, (0, 0, 0.52), pearl, staff)
    flash = _fx("luz_cura", staff, (0, 0, 0.52), lambda b: ico("luz_cura_m", 0.09, (0, 0, 0), glow, b))
    _cast = _gun_pose(hips, legs, arms, flash, 0.40, extra=_antenna_bob(head))

    def pose(anim: str, frame: int, total: int) -> None:
        _cast(anim, frame, total)
        # El báculo, de pie al andar y apuntando al frente al lanzar.
        staff.rotation_euler = (math.radians(90) if anim == "atacar" else -arms[1].rotation_euler[0], 0, 0)

    return pose


def thehitano(root):
    """TheHitano: extraterrestre sigiloso con capa negra con capucha y dos dagas de energía."""
    _grow(root, HERO)
    c = _alien_palette()
    cloak = material("capa_negra", srgb("#1b1f2a"))
    hilt = material("empunadura", srgb("#4a5162"))
    hips, legs, arms, head = _alien(root, c)
    cape = empty("capa", (0, 0.09, 0.3), hips)
    _tilted(box("capa_m", (0.28, 0.025, 0.46), (0, 0.02, -0.23), cloak, cape), x=-6)
    hood = ico("capucha", 1.0, (0, 0.035, 0.08), cloak, head)
    hood.scale = (0.11, 0.1, 0.13)
    box("cinta_equipo", (0.21, 0.03, 0.04), (0, -0.095, 0.08), c["team"], head)
    for k, arm in enumerate(arms):
        box(f"empunadura_{k}", (0.025, 0.025, 0.06), (0, -0.03, -0.3), hilt, arm)
        box(f"daga_{k}", (0.025, 0.025, 0.16), (0, -0.03, -0.41), c["energy"], arm)

    def twin(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        cape.rotation_euler = (math.radians(-15 if anim == "andar" else -4) - math.radians(4) * math.sin(phase), 0, 0)
        if anim == "atacar":
            u = frame / total
            arms[0].rotation_euler = (math.radians(-150 + 115 * min(1.0, max(0.0, (u - 0.3) / 0.3))), 0,
                                      math.radians(-8))

    return _melee_pose(hips, legs, arms, 0.40, twin)


def habitacion(root):
    """Habitación: derribador extraterrestre con casco de obra, mono del equipo y un martillo pilón gigante."""
    _grow(root, HERO)
    c = _alien_palette()
    helmet = material("casco_obra", srgb("#f0d870"))
    iron = material("hierro", srgb("#2e3442"))
    stripe = material("franja", srgb("#d0503a"))
    hips, legs, arms, head = _alien(root, c)
    box("mono", (0.24, 0.2, 0.26), (0, 0, 0.12), c["team"], hips)
    cylinder("casco", 0.11, 0.06, (0, 0.0, 0.17), helmet, head, segments=8, radius_top=0.08)
    box("visera", (0.16, 0.06, 0.015), (0, -0.09, 0.15), helmet, head)
    box("mango", (0.035, 0.035, 0.28), (0, -0.04, -0.4), iron, arms[1])
    box("pilon", (0.11, 0.2, 0.12), (0, -0.04, -0.56), iron, arms[1])
    box("pilon_franja", (0.115, 0.205, 0.03), (0, -0.04, -0.56), stripe, arms[1])

    def two_hands(anim: str, frame: int, total: int) -> None:
        _antenna_bob(head)(anim, frame, total)
        if anim == "atacar":
            arms[0].rotation_euler = arms[1].rotation_euler.copy()

    return _melee_pose(hips, legs, arms, 0.40, two_hands)


# --- Milo -----------------------------------------------------------------------------------

def milo(root):
    """Milo, el perro de Durotan: schnauzer sal y pimienta, con barba y cejas claras y collar del equipo."""
    salt = material("pelo_sal", srgb("#a3a9b8"))
    pepper = material("pelo_pimienta", srgb("#4a5162"))
    beard = material("barba_perro", srgb("#d5d9e0"))
    nose = material("nariz_perro", srgb("#0f1218"))
    collar = material("collar_equipo", (1, 1, 1), team=True)
    paw = material("patas", srgb("#737a8c"))

    body = ico("cuerpo", 1.0, (0, 0, 0.22), salt, root)
    body.scale = (0.075, 0.15, 0.075)
    back = ico("lomo", 1.0, (0, 0.01, 0.26), pepper, root)
    back.scale = (0.06, 0.13, 0.04)
    legs = _quadruped_legs(root, 0.18, 0.16, 0.04, -0.09, 0.1, paw, beard)
    head = empty("cabeza", (0, -0.15, 0.27), root)
    box("craneo", (0.08, 0.1, 0.08), (0, -0.02, 0.02), salt, head)
    box("hocico", (0.06, 0.08, 0.055), (0, -0.1, 0.0), pepper, head)
    box("barba", (0.07, 0.06, 0.05), (0, -0.11, -0.04), beard, head)
    box("cejas", (0.085, 0.03, 0.02), (0, -0.07, 0.065), beard, head)
    ico("nariz", 0.016, (0, -0.145, 0.015), nose, head)
    for side, x in (("der", -0.035), ("izq", 0.035)):
        _tilted(box(f"oreja_{side}", (0.025, 0.03, 0.05), (x, 0.0, 0.07), pepper, head), y=math.copysign(25, -x))
    cylinder("collar", 0.05, 0.025, (0, -0.12, 0.25), collar, root, segments=8)
    tail = empty("cola", (0, 0.15, 0.27), root)
    _tilted(cylinder("cola_m", 0.012, 0.06, (0, 0.01, 0.03), pepper, tail, segments=4, radius_top=0.008), x=-20)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            _walk_legs(legs, phase, 30)
            head.rotation_euler = (math.radians(4) * math.sin(phase * 2), 0, 0)
            tail.rotation_euler = (0, math.radians(25) * math.sin(phase * 2), 0)
        else:
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            # Mira alrededor y mueve la cola.
            head.rotation_euler = (0, 0, math.radians(15) * math.sin(phase))
            tail.rotation_euler = (0, math.radians(30) * math.sin(phase * 2), 0)

    return pose


MODELS = {
    "durotan": durotan,
    "carterista": carterista,
    "gominolo": gominolo,
    "trofollo": trofollo,
    "titoh": titoh,
    "rolca": rolca,
    "elma": elma,
    "ledal": ledal,
    "vinagre": vinagre,
    "layahyah": layahyah,
    "optimus_teeth": optimus_teeth,
    "silvidos_del_campanario": silvidos_del_campanario,
    "yeti": yeti,
    "perla": perla,
    "thehitano": thehitano,
    "habitacion": habitacion,
    "milo": milo,
}
