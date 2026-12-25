"""Modelos low poly de las tropas por era, dos por raza (docs/TROPAS_POR_ERA.md).

Mismas reglas que models.py: cada modelo crea sus piezas bajo `root` y devuelve pose(anim,
fotograma, total); solo se mueven los vacíos (huesos), 1 casilla = 1 unidad, mira hacia -Y
y su izquierda queda en +X. No mejoran con el equipo: no llevan "metal".

Las de la Etapa Serrana, en el cuartel:
- Escudero (Sergones): un infante con un pavés de su altura.
- Aullador (Lohloboh): un hombre lobo gris con el estandarte de la manada a la espalda.
- Flagelante (Querberos): un penitente vendado que pelea con un azote de cadenas.
- Dron de escudo (Sevix): una esfera que flota, con placas y un emisor de energía.

Las del Futuro Arcano, en la fortaleza:
- Bombardero (Sergones): un artificiero con mandil, gafas y bombas de mecha.
- Rompehuesos (Lohloboh): un lobo enorme con un cráneo de carnero por yelmo.
- Portador de brasas (Querberos): un cultista con un brasero a la espalda y otro en la maza.
- Trípode (Sevix): una máquina alta de tres patas que dispara un rayo.
"""

import math

import rig
from hero_models import HERO, _grow, _human
from mathutils import Vector
from models import box, cylinder, empty, ico, material, srgb
from race_models import (
    _alien_palette,
    _cult_palette,
    _cult_vestments,
    _cultist,
    _fx,
    _horns,
    _tail_wag,
    _tilted,
    _werewolf,
    _wolf_gear,
    _wolf_head,
    _wolf_palette,
)

# El Rompehuesos: más grande que un caballo y más bajo que las criaturas del templo.
BIG_WOLF = 1.3


# --- Sergones -------------------------------------------------------------------------------


def escudero(root):
    """Escudero (Sergones): un infante con capacete y cota, detrás de un pavés casi de su altura con
    la cruz y el campo del equipo; en la otra mano, una espada corta."""
    skin = material("piel", srgb("#f0c8a0"))
    mail = material("malla", srgb("#737a8c"))
    team = material("tabardo_equipo", (1, 1, 1), team=True)
    trousers = material("calzas", srgb("#5c3a22"))
    boots = material("botas", srgb("#3b2416"))
    steel = material("acero", srgb("#a3a9b8"))
    iron = material("hierro", srgb("#4a5162"))
    wood = material("tablas", srgb("#8a5a35"))
    gold = material("remaches", srgb("#c9a032"))
    hips, legs, arms, head = _human(root, skin, mail, trousers, boots, broad=1.08)
    box("tabardo_delante", (0.2, 0.03, 0.36), (0, -0.095, 0.08), team, hips)
    box("tabardo_detras", (0.2, 0.03, 0.36), (0, 0.095, 0.08), team, hips)
    box("cinto", (0.29, 0.19, 0.04), (0, 0, 0.01), boots, hips)
    ico("hebilla", 0.024, (0, -0.115, 0.01), gold, hips)
    # Capacete de ala ancha y el almófar de malla alrededor de la cara.
    cylinder("almofar", 0.1, 0.09, (0, 0.012, -0.05), mail, head, segments=8, radius_top=0.09)
    cylinder("ala_yelmo", 0.135, 0.022, (0, 0, 0.045), steel, head, segments=10)
    cylinder("yelmo", 0.098, 0.09, (0, 0, 0.095), steel, head, segments=8, radius_top=0.05)
    for k, arm in enumerate(arms):
        box(f"hombrera_{k}", (0.11, 0.12, 0.05), (0, 0, 0.02), steel, arm)
    # El pavés: una plancha alta, algo doblada hacia atrás por los lados, con su canto de hierro.
    z = -0.13
    box("escudo", (0.24, 0.03, 0.56), (0.0, -0.1, z), team, arms[0])
    for side, x in (("a", -0.145), ("b", 0.145)):
        wing = box(f"escudo_ala_{side}", (0.08, 0.028, 0.56), (x, -0.085, z), team, arms[0])
        _tilted(wing, z=math.copysign(28, x))
        rim = box(f"escudo_canto_{side}", (0.022, 0.04, 0.58), (x * 1.24, -0.066, z), iron, arms[0])
        _tilted(rim, z=math.copysign(28, x))
    box("escudo_dorso", (0.23, 0.02, 0.54), (0, -0.08, z), wood, arms[0])
    for name, dz in (("arriba", 0.285), ("abajo", -0.285)):
        box(f"escudo_canto_{name}", (0.27, 0.042, 0.03), (0, -0.098, z + dz), iron, arms[0])
    # La nervadura con el umbo y la cruz de hierro.
    box("escudo_nervio", (0.045, 0.03, 0.54), (0, -0.122, z), steel, arms[0])
    box("escudo_cruz", (0.25, 0.024, 0.045), (0, -0.12, z + 0.09), steel, arms[0])
    ico("umbo", 0.05, (0, -0.135, z + 0.09), gold, arms[0])
    # Espada corta, para asomarla por el lado.
    box("hoja_espada", (0.03, 0.02, 0.22), (0, -0.03, -0.41), steel, arms[1])
    box("guarda_espada", (0.09, 0.03, 0.025), (0, -0.03, -0.295), gold, arms[1])
    return rig.swing_pose(rig.Body(hips, legs, arms, 0.40), heavy=True)


def bombardero(root):
    """Bombardero (Sergones): un artificiero con casco de cuero, gafas de cristal, mandil del equipo y
    una mochila de pólvora; lanza bombas de hierro con la mecha encendida."""
    _grow(root, HERO)
    skin = material("piel", srgb("#f0c8a0"))
    coat = material("casaca", srgb("#2c4f7c"))
    team = material("mandil_equipo", (1, 1, 1), team=True)
    trousers = material("calzas", srgb("#5c3a22"))
    boots = material("botas", srgb("#3b2416"))
    leather = material("cuero", srgb("#8a5a35"))
    iron = material("hierro", srgb("#1b1f2a"))
    glass = material("gema_brillo", srgb("#8cc0e8"))
    gold = material("laton", srgb("#c9a032"))
    rope = material("cuerda", srgb("#d4a86a"))
    spark = material("chispa", srgb("#f0d870"))
    ember = material("brasa", srgb("#d0503a"))
    beard = material("barba", srgb("#d4a86a"))
    wood = material("tablas", srgb("#8a5a35"))
    hips, legs, arms, head = _human(root, skin, coat, trousers, boots, broad=1.12)
    # Mandil del equipo por delante y por detrás, con peto y cinto de herramientas.
    box("peto", (0.22, 0.03, 0.24), (0, -0.1, 0.17), team, hips)
    box("tabardo_delante", (0.26, 0.03, 0.24), (0, -0.1, -0.09), team, hips)
    box("tabardo_detras", (0.26, 0.03, 0.18), (0, 0.095, -0.06), team, hips)
    box("cinto", (0.31, 0.2, 0.045), (0, 0, 0.03), boots, hips)
    ico("hebilla", 0.026, (0, -0.122, 0.03), gold, hips)
    # Bombas de repuesto en el cinto.
    for k, x in enumerate((-0.12, 0.12)):
        ico(f"bomba_cinto_{k}", 0.05, (x, -0.125, -0.01), iron, hips)
        cylinder(f"tapa_cinto_{k}", 0.016, 0.03, (x, -0.125, 0.045), gold, hips, segments=5)
    # El barril de pólvora a la espalda, con sus aros.
    cylinder("barril", 0.1, 0.27, (0, 0.2, 0.16), wood, hips, segments=8)
    for k, z in enumerate((0.07, 0.25)):
        cylinder(f"aro_{k}", 0.106, 0.025, (0, 0.2, z), gold, hips, segments=8)
    cylinder("boca_barril", 0.035, 0.05, (0, 0.2, 0.315), iron, hips, segments=6)
    for side, x in (("a", -0.09), ("b", 0.09)):
        box(f"correa_{side}", (0.035, 0.2, 0.03), (x, 0.0, 0.305), leather, hips)
    # Casco de cuero con las gafas puestas, y la barba.
    ico("casco_cuero", 0.1, (0, 0.022, 0.045), leather, head)
    box("cinta_gafas", (0.195, 0.17, 0.035), (0, 0.005, 0.045), boots, head)
    for side, x in (("a", -0.04), ("b", 0.04)):
        cylinder(f"montura_{side}", 0.037, 0.03, (x, -0.09, 0.045), gold, head, segments=8, axis="Y")
        cylinder(f"lente_{side}", 0.026, 0.035, (x, -0.098, 0.045), glass, head, segments=8, axis="Y")
    box("barba", (0.14, 0.06, 0.1), (0, -0.07, -0.065), beard, head)
    for k, arm in enumerate(arms):
        box(f"guante_{k}", (0.1, 0.1, 0.08), (0, 0, -0.21), leather, arm)
    # La bomba que lanza: bola de hierro, boca de latón y la mecha encendida.
    bomb = empty("bomba", (0, -0.03, -0.31), arms[1])
    ico("bomba_m", 0.075, (0, 0, -0.03), iron, bomb)
    cylinder("bomba_boca", 0.024, 0.03, (0, 0, 0.045), gold, bomb, segments=6)
    _tilted(cylinder("bomba_mecha", 0.009, 0.06, (0.012, 0, 0.08), rope, bomb, segments=4), y=25)
    fuse = _fx("chispa", bomb, (0.03, 0, 0.115), lambda b: (
        ico("chispa_m", 0.03, (0, 0, 0), spark, b), ico("brasa_m", 0.017, (0, -0.012, 0.012), ember, b)))

    def extra(anim: str, frame: int, total: int) -> None:
        grow = 1 + 0.4 * rig.wave(frame / total, 5 if anim == "atacar" else 3)
        fuse.scale = (grow, grow, grow)

    return rig.throw_pose(rig.Body(hips, legs, arms, 0.40), bomb, extra)


# --- Lohloboh -------------------------------------------------------------------------------


def aullador(root):
    """Aullador (Lohloboh): un hombre lobo gris y viejo, con el estandarte de la manada a la espalda
    y un cuerno de guerra; parado, echa la cabeza atrás y aúlla."""
    c = _wolf_palette()
    c["fur"] = material("pelaje_gris", srgb("#a3a9b8"))
    c["fur_dark"] = material("pelaje_gris_oscuro", srgb("#4a5162"))
    c["fur_light"] = material("pelaje_blanco", srgb("#f4f1e8"))
    bone = material("hueso", srgb("#f4f1e8"))
    socket = material("cuencas", srgb("#1b1f2a"))
    pole = material("asta", srgb("#5c3a22"))
    horn = material("cuerno_guerra", srgb("#d4a86a"))
    hips, legs, arms, tail = _werewolf(root, c)
    _wolf_gear(hips, arms, c)
    head = rig.child(hips, "cabeza")
    # Barba larga y blanca, de lobo viejo.
    beard = cylinder("barba", 0.0, 0.13, (0, -0.1, -0.055), c["fur_light"], head, segments=5, radius_top=0.05)
    _tilted(beard, x=-12)
    # El estandarte: un asta con el cráneo de una presa y la bandera del equipo, partida en dos.
    banner = empty("estandarte", (0, 0.15, 0.12), hips)
    cylinder("asta", 0.016, 0.86, (0, 0, 0.27), pole, banner, segments=5)
    box("travesano", (0.27, 0.022, 0.022), (0, 0, 0.6), pole, banner)
    ico("craneo_presa", 0.055, (0, -0.01, 0.73), bone, banner)
    box("hocico_presa", (0.045, 0.07, 0.035), (0, -0.055, 0.7), bone, banner)
    for side, x in (("a", -0.024), ("b", 0.024)):
        ico(f"cuenca_{side}", 0.014, (x, -0.052, 0.742), socket, banner)
        antler = cylinder(f"asta_presa_{side}", 0.014, 0.13, (x * 3.2, 0.0, 0.79), horn, banner, segments=4,
                          radius_top=0.0)
        _tilted(antler, y=math.copysign(48, x))
    flag = empty("bandera", (0, 0, 0.59), banner)
    box("bandera_m", (0.23, 0.018, 0.2), (0, 0, -0.1), c["team"], flag)
    for side, x in (("a", -0.07), ("b", 0.07)):
        box(f"bandera_punta_{side}", (0.075, 0.018, 0.12), (x, 0, -0.25), c["team"], flag)
    ico("emblema", 0.045, (0, -0.012, -0.1), c["claw"], flag).scale = (1.0, 0.4, 1.0)
    # El cuerno de guerra, colgado del tahalí.
    for k, (x, y, z, r, t) in enumerate(((0.17, -0.06, 0.0, 0.034, 60), (0.2, -0.13, 0.03, 0.026, 105))):
        _tilted(cylinder(f"cuerno_guerra_{k}", r, 0.1, (x, y, z), horn, hips, segments=6, radius_top=r * 0.75), x=t)

    wag = _tail_wag(tail)

    def extra(anim: str, frame: int, total: int) -> None:
        wag(anim, frame, total)
        u = frame / total
        flag.rotation_euler = (
            math.radians((16 if anim == "andar" else 5) + 5 * rig.wave(u, 2)), 0, math.radians(5) * rig.wave(u))
        if anim == "reposo":
            # Aúlla a mitad de la espera.
            howl = rig.key(u, (0.0, 0.0), (0.3, 1.0), (0.68, 1.0), (0.88, 0.0))
            head.rotation_euler.x -= math.radians(52 + 4 * rig.wave(u, 6)) * howl
            head.rotation_euler.z *= 1 - howl

    return rig.claws_pose(rig.Body(hips, legs, arms, 0.42), extra)


def rompehuesos(root):
    """Rompehuesos (Lohloboh): un lobo enorme y negro con un cráneo de carnero por yelmo, placas de
    hueso en los hombros y la manta del equipo; al atacar, embiste de cabeza."""
    _grow(root, BIG_WOLF)
    c = _wolf_palette()
    coat = material("pelaje_negro", srgb("#2e3442"))
    coat_dark = material("pelaje_negro_oscuro", srgb("#1b1f2a"))
    coat_light = material("pelaje_negro_claro", srgb("#4a5162"))
    bone = material("hueso", srgb("#f4f1e8"))
    bone_dark = material("hueso_viejo", srgb("#d4a86a"))
    red_eye = material("ojos_rojos", srgb("#d0503a"))
    body_z = 0.44
    body = ico("cuerpo", 1.0, (0, 0.08, body_z), coat, root)
    body.scale = (0.17, 0.32, 0.16)
    # Hombros mucho más altos que la grupa, con la crin erizada.
    chest = ico("pecho", 1.0, (0, -0.16, body_z + 0.05), coat, root)
    chest.scale = (0.21, 0.2, 0.21)
    belly = ico("vientre", 1.0, (0, 0.05, body_z - 0.08), coat_light, root)
    belly.scale = (0.12, 0.26, 0.08)
    for k, (y, z, h) in enumerate(((-0.2, 0.24, 0.16), (-0.08, 0.24, 0.17), (0.05, 0.19, 0.14), (0.17, 0.15, 0.11))):
        _tilted(cylinder(f"crin_{k}", 0.05, h, (0, y, body_z + z), coat_dark, root, segments=4, radius_top=0.0), x=-38)
    # Manta del equipo a los dos lados, con su cincha de cuero.
    for side, x in (("a", -1), ("b", 1)):
        _tilted(box(f"faldon_manta_{side}", (0.035, 0.27, 0.2), (x * 0.165, 0.08, body_z + 0.05), c["team"], root),
                y=x * -14)
        _tilted(box(f"manta_{side}", (0.13, 0.27, 0.03), (x * 0.085, 0.08, body_z + 0.165), c["team"], root), y=x * 22)
        # Placas de hueso en los hombros, con pinchos.
        plate = ico(f"placa_hueso_{side}", 1.0, (x * 0.17, -0.18, body_z + 0.13), bone, root)
        plate.scale = (0.07, 0.12, 0.1)
        for k, dy in enumerate((-0.06, 0.04)):
            spike = cylinder(f"pua_{side}_{k}", 0.026, 0.12, (x * 0.235, -0.18 + dy, body_z + 0.18), bone_dark, root,
                             segments=4, radius_top=0.0)
            _tilted(spike, y=x * 52)
    box("cincha", (0.35, 0.045, 0.3), (0, 0.08, body_z), c["leather"], root)
    # Patas gruesas, con garras.
    legs = []
    hip_z = body_z - 0.02
    for name, y, w in (("delantera", -0.18, 1.2), ("trasera", 0.27, 1.0)):
        for side, x in (("der", -0.12), ("izq", 0.12)):
            pivot = empty(f"pata_{name}_{side}", (x, y, hip_z), root)
            box(f"muslo_{name}_{side}", (0.1 * w, 0.12 * w, 0.21), (0, 0, -0.1), coat, pivot)
            box(f"canilla_{name}_{side}", (0.072 * w, 0.08 * w, 0.19), (0, 0.01, -0.28), coat_dark, pivot)
            box(f"zarpa_{name}_{side}", (0.09 * w, 0.12, 0.045), (0, -0.02, -hip_z + 0.023), coat_dark, pivot)
            box(f"garras_{name}_{side}", (0.08 * w, 0.035, 0.028), (0, -0.09, -hip_z + 0.014), c["claw"], pivot)
            legs.append(pivot)
    # El cuello bajo y la cabeza, con el cráneo de carnero encima y los cuernos enroscados.
    neck = empty("cuello", (0, -0.31, body_z + 0.08), root)
    _tilted(box("cuello_m", (0.15, 0.2, 0.15), (0, -0.05, 0.0), coat, neck), x=12)
    collar = cylinder("collar", 0.098, 0.045, (0, -0.06, 0.0), c["team"], neck, segments=8, axis="Y")
    _tilted(collar, x=12)
    head = _wolf_head(neck, {**c, "fur": coat, "fur_dark": coat_dark, "fur_light": coat_light, "eye": red_eye},
                      (0, -0.18, -0.02), size=1.35)
    crown = ico("craneo_carnero", 1.0, (0, -0.02, 0.135), bone, head)
    crown.scale = (0.115, 0.12, 0.07)
    _tilted(box("testuz", (0.1, 0.17, 0.045), (0, -0.14, 0.115), bone, head), x=14)
    for side, x in (("a", -1), ("b", 1)):
        # Cuernos enroscados: salen a los lados, bajan y acaban apuntando al frente.
        for k, (dx, dy, dz, r, tx, ty) in enumerate((
            (0.14, 0.02, 0.17, 0.05, 0, 78), (0.225, 0.02, 0.115, 0.044, 0, 160),
            (0.225, -0.05, 0.04, 0.036, 65, 180), (0.2, -0.14, 0.03, 0.026, 96, 0),
        )):
            horn = cylinder(f"cuerno_{side}_{k}", r, 0.13, (x * dx, dy, dz), bone_dark, head, segments=6,
                            radius_top=r * (0.86 if k < 3 else 0.0))
            _tilted(horn, x=tx, y=x * ty)
    tail = empty("cola", (0, 0.38, body_z + 0.05), root)
    _tilted(cylinder("cola_m", 0.065, 0.32, (0, 0.12, -0.03), coat, tail, segments=6, radius_top=0.025), x=-105)

    beast = rig.Beast(root, legs, neck=neck, tail=tail)

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        if anim == "andar":
            beast.go(u, "galope", stride=0.19, lift=0.1)
            neck.rotation_euler = (math.radians(8 * rig.wave(u, shift=0.85)), 0, 0)
            tail.rotation_euler = (math.radians(20 + 12 * rig.wave(u, shift=0.1)), 0, math.radians(8) * rig.wave(u))
        elif anim == "atacar":
            # Se recoge sobre las patas de atrás, agacha la cabeza y embiste; al dar, la levanta.
            coil, ram, toss = rig.key(
                u, (0.0, (0.0, 0.0, 0.0)), (0.3, (1.0, 0.0, 0.0)), (0.48, (0.0, 1.0, 0.0), "golpe"),
                (0.64, (0.0, 0.8, 1.0)), (0.82, (0.0, 0.2, 0.3)),
            )
            beast.body(y=-0.07 * coil + 0.13 * ram, z=-0.03 - 0.035 * coil - 0.01 * ram, pitch=-6 * coil + 11 * ram - 12 * toss)
            for k in range(4):
                front = k < 2
                beast.paw(k, y=(0.06, 0.02, -0.05, -0.02)[k] + (0.05 if front else -0.06) * ram,
                          z=(0.05 if front else 0.0) * coil * (1 if k == 0 else 0.3))
            neck.rotation_euler = (math.radians(6 * coil + 30 * ram - 62 * toss), 0, 0)
            tail.rotation_euler = (math.radians(6 + 26 * ram), 0, 0)
        else:
            beast.stand(u, breath=0.012)
            sniff = rig.key(u, (0.0, 0.0), (0.25, 1.0), (0.5, 1.0), (0.7, 0.0))
            neck.rotation_euler = (math.radians(14 * sniff + 3 * rig.wave(u, 2)), 0,
                                   math.radians(16) * rig.key(u, (0.0, 0.0), (0.7, 0.0), (0.8, 1.0), (0.92, -1.0)))
            tail.rotation_euler = (0, 0, math.radians(16) * rig.wave(u))

    return pose


# --- Querberos ------------------------------------------------------------------------------


def flagelante(root):
    """Flagelante (Querberos): un penitente de piel roja, vendado y lleno de cicatrices, con cadenas
    cruzadas al pecho y los cuernos limados; pelea con un azote de tres colas."""
    c = _cult_palette()
    bandage = material("vendas", srgb("#f4f1e8"))
    scar = material("cicatrices", srgb("#5a1a1e"))
    chain = material("cadena", srgb("#737a8c"))
    leather = material("mango", srgb("#3b2416"))
    spike = material("hierro", srgb("#4a5162"))
    hips, legs, arms, head = _cultist(root, c, hooded=False)
    # La túnica, hecha jirones; el pecho al aire, con cicatrices y vendas.
    cylinder("bajo", 0.164, 0.05, (0, 0, -0.175), c["hood"], hips, segments=7, radius_top=0.155)
    for k, (x, z, a) in enumerate(((0.05, 0.25, 40), (-0.06, 0.2, -35), (0.03, 0.12, 60), (-0.03, 0.27, 75))):
        _tilted(box(f"cicatriz_{k}", (0.014, 0.012, 0.1), (x, -0.135, z), scar, hips), y=a)
        _tilted(box(f"cicatriz_espalda_{k}", (0.016, 0.012, 0.12), (x, 0.135, z), scar, hips), y=-a)
    cylinder("venda_vientre", 0.135, 0.07, (0, 0, 0.09), bandage, hips, segments=8)
    for side, a in (("a", 38), ("b", -38)):
        cross = box(f"cadena_{side}", (0.028, 0.285, 0.31), (0, 0, 0.18), chain, hips)
        cross.rotation_euler = (0, math.radians(a), 0)
    # Venda en los ojos (los lleva encendidos por debajo) y otra que le cuelga por detrás.
    cylinder("venda_ojos", 0.09, 0.035, (0, 0, 0.066), bandage, head, segments=8)
    for side, x in (("der", -0.03), ("izq", 0.03)):
        ico(f"ojo_venda_{side}", 0.014, (x, -0.088, 0.066), c["eye"], head)
    _tilted(box("venda_cola", (0.035, 0.018, 0.16), (0.02, 0.105, 0.0), bandage, head), x=-14)
    for k, arm in enumerate(arms):
        cylinder(f"venda_brazo_{k}", 0.05, 0.08, (0, 0, -0.17), bandage, arm, segments=6)
        cylinder(f"grillete_{k}", 0.052, 0.025, (0, 0, -0.225), spike, arm, segments=6)
    # Un trozo de cadena rota colgando de la muñeca izquierda.
    box("cadena_suelta", (0.018, 0.018, 0.12), (0.045, 0, -0.285), chain, arms[0])
    # El azote: mango corto y tres cadenas con pinchos, abiertas en abanico.
    whip = empty("azote", (0, -0.02, -0.27), arms[1])
    cylinder("azote_mango", 0.018, 0.17, (0, 0, -0.05), leather, whip, segments=6)
    tails = empty("colas_azote", (0, 0, -0.13), whip)
    for k, a in enumerate((-24, 0, 24)):
        out, fall = -math.sin(math.radians(a)), -math.cos(math.radians(a))
        lash = cylinder(f"cola_azote_{k}", 0.012, 0.2, (0.1 * out, 0, 0.1 * fall), chain, tails, segments=4)
        _tilted(lash, y=a)
        ico(f"cola_azote_bola_{k}", 0.036, (0.21 * out, 0, 0.21 * fall), spike, tails)
        tip = cylinder(f"cola_azote_pua_{k}", 0.015, 0.05, (0.26 * out, 0, 0.26 * fall), c["horn"], tails, segments=4,
                       radius_top=0.0)
        _tilted(tip, y=180 + a)

    def extra(anim: str, frame: int, total: int) -> None:
        # Las colas van con retraso: se quedan atrás al bajar el brazo y restallan después del golpe.
        u = frame / total
        if anim == "atacar":
            drag = rig.key(u, (0.0, 0.0), (0.3, 30.0), (0.42, 70.0), (0.54, -40.0, "golpe"), (0.75, 0.0))
        else:
            drag = 40 + 10 * rig.wave(u, 2 if anim == "andar" else 1)
        tails.rotation_euler = (math.radians(drag), 0, 0)
        head.rotation_euler.y += math.radians(5) * rig.wave(u, 2)

    body = rig.Body(hips, legs, arms, 0.40)
    body.stoop = 10
    return rig.swing_pose(body, extra, tool=whip)


def portador_de_brasas(root):
    """Portador de brasas (Querberos): un cultista corpulento con un brasero encendido a la espalda y
    una maza que es una jaula de ascuas; donde golpea, deja fuego."""
    _grow(root, HERO)
    c = _cult_palette()
    iron = material("hierro", srgb("#2e3442"))
    iron_light = material("hierro_claro", srgb("#4a5162"))
    ember = material("brasa", srgb("#d0503a"))
    flame = material("llama", srgb("#f0d870"))
    coal = material("carbon", srgb("#1b1f2a"))
    wood = material("mango", srgb("#3b2416"))
    hips, legs, arms, _ = _cultist(root, c)
    _cult_vestments(hips, arms, c)
    # Hombreras y mandil de hierro, para no quemarse.
    for k, arm in enumerate(arms):
        ico(f"hombrera_{k}", 0.075, (0, 0, 0.015), iron_light, arm).scale = (1.0, 1.0, 0.7)
    # El brasero de la espalda: un cuenco con las ascuas y las llamas.
    brazier = empty("brasero", (0, 0.2, 0.2), hips)
    cylinder("cuenco", 0.075, 0.15, (0, 0, 0.0), iron, brazier, segments=8, radius_top=0.135)
    cylinder("cuenco_canto", 0.142, 0.025, (0, 0, 0.08), iron_light, brazier, segments=8)
    cylinder("ascuas", 0.12, 0.02, (0, 0, 0.09), ember, brazier, segments=8)
    for k, (x, y) in enumerate(((0.05, 0.03), (-0.06, 0.0), (0.01, -0.055))):
        ico(f"carbon_{k}", 0.034, (x, y, 0.1), coal, brazier)
    box("correa_brasero", (0.24, 0.04, 0.04), (0, -0.09, -0.02), wood, brazier)
    fires = []
    for k, (x, y, r, h) in enumerate(((0.0, 0.01, 0.06, 0.2), (0.06, -0.02, 0.04, 0.14), (-0.055, 0.03, 0.042, 0.15))):
        tongue = empty(f"llama_{k}", (x, y, 0.1), brazier)
        cylinder(f"llama_m_{k}", r, h, (0, 0, h / 2), ember, tongue, segments=5, radius_top=0.0)
        cylinder(f"llama_centro_{k}", r * 0.6, h * 0.7, (0, -r * 0.45, h * 0.35), flame, tongue, segments=5, radius_top=0.0)
        fires.append(tongue)
    # La maza: mango largo y una jaula de hierro con ascuas dentro.
    mace = empty("maza", (0, -0.03, -0.27), arms[1])
    cylinder("maza_mango", 0.018, 0.4, (0, 0, -0.08), wood, mace, segments=6)
    cage = empty("jaula", (0, 0, -0.34), mace)
    ico("jaula_ascua", 0.065, (0, 0, 0), ember, cage)
    ico("jaula_brillo", 0.04, (0, -0.04, 0.0), flame, cage)
    for k, z in enumerate((-0.065, 0.065)):
        cylinder(f"jaula_aro_{k}", 0.062, 0.02, (0, 0, z), iron, cage, segments=6)
    for k in range(4):
        a = math.radians(45 + 90 * k)
        box(f"jaula_barrote_{k}", (0.018, 0.018, 0.15), (0.066 * math.cos(a), 0.066 * math.sin(a), 0), iron, cage)
    burst = _fx("fogonazo", mace, (0, 0, -0.38), lambda b: (
        ico("fogonazo_m", 0.11, (0, 0, 0), ember, b), ico("fogonazo_centro", 0.07, (0, -0.05, 0.02), flame, b)))

    def extra(anim: str, frame: int, total: int) -> None:
        u = frame / total
        for k, tongue in enumerate(fires):
            grow = 1 + 0.28 * rig.wave(u, 3 if anim != "reposo" else 2, k * 0.37)
            tongue.scale = (1, 1, grow)
            tongue.rotation_euler = (math.radians(-22 if anim == "andar" else 6 * rig.wave(u, 2, k * 0.2)), 0, 0)
        burst.scale = (0, 0, 0)
        if anim == "atacar" and 0.52 <= u < 0.8:
            grow = math.sin(math.pi * (u - 0.45) / 0.4) * 1.1
            burst.scale = (grow, grow, grow)

    return rig.swing_pose(rig.Body(hips, legs, arms, 0.40), extra, two_hands=True, heavy=True, tool=mace)


# --- Sevix ----------------------------------------------------------------------------------


def dron_de_escudo(root):
    """Dron de escudo (Sevix): una esfera de metal que flota, con un ojo de energía, cuatro placas del
    equipo alrededor y un emisor debajo que late; no lleva armas."""
    _grow(root, HERO)
    c = _alien_palette()
    hull = material("casco_sevix", srgb("#2e3442"))
    hull_light = material("placas_claras", srgb("#737a8c"))
    lens = material("nucleo", srgb("#8cc0e8"))
    lens_core = material("nucleo_claro", srgb("#f4f1e8"))
    drone = empty("dron", (0, 0, 0.6), root)
    ico("esfera", 0.135, (0, 0, 0), hull, drone)
    cylinder("cinturon_dron", 0.15, 0.045, (0, 0, 0), hull_light, drone, segments=10)
    cylinder("tapa", 0.085, 0.05, (0, 0, 0.125), hull_light, drone, segments=8, radius_top=0.05)
    # El ojo: un aro oscuro con la lente de energía.
    cylinder("ojo_aro", 0.075, 0.04, (0, -0.12, 0.01), c["boots"], drone, axis="Y", segments=8)
    ico("ojo", 0.052, (0, -0.135, 0.01), lens, drone)
    ico("ojo_brillo", 0.02, (-0.015, -0.18, 0.025), lens_core, drone)
    for side, x in (("a", -0.05), ("b", 0.05)):
        stalk = cylinder(f"antena_{side}", 0.008, 0.13, (x, 0.02, 0.2), c["skin_light"], drone, segments=4)
        _tilted(stalk, y=math.copysign(18, x))
        ico(f"punta_antena_{side}", 0.022, (x * 1.45, 0.02, 0.265), c["tip"], drone)
    # Las cuatro placas del equipo giran despacio alrededor: son el escudo que reparte.
    ring = empty("anillo", (0, 0, 0), drone)
    plates = []
    for k in range(4):
        a = math.radians(45 + 90 * k)
        holder = empty(f"placa_{k}", (0.24 * math.cos(a), 0.24 * math.sin(a), 0), ring)
        # Las piezas van giradas, no el hueso: tiene que empezar sin giro.
        for name, size, mat in (("m", (0.17, 0.03, 0.17), c["team"]), ("canto", (0.19, 0.022, 0.045), hull_light)):
            _tilted(box(f"placa_{name}_{k}", size, (0, 0, 0), mat, holder), z=math.degrees(a) + 90)
        ico(f"placa_luz_{k}", 0.026, (0.018 * math.cos(a), 0.018 * math.sin(a), 0), lens, holder)
        plates.append((holder, a))
    # El emisor de debajo, con los aros de energía que caen.
    cylinder("emisor", 0.03, 0.09, (0, 0, -0.15), hull_light, drone, segments=8, radius_top=0.08)
    glow = _fx("brillo", drone, (0, 0, -0.21), lambda b: ico("brillo_m", 0.05, (0, 0, 0), lens, b))
    waves = [
        _fx(f"onda_{k}", drone, (0, 0, -0.26),
            lambda b: cylinder("onda_m", 0.1, 0.014, (0, 0, 0), lens, b, segments=10))
        for k in range(2)
    ]

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        walking = anim == "andar"
        drone.location = (0, 0, 0.6 + 0.03 * rig.wave(u))
        drone.rotation_euler = (math.radians(14 if walking else 3 * rig.wave(u, shift=0.2)), 0,
                                0 if walking else math.radians(24) * rig.key(u, (0.0, 0.0), (0.25, 1.0), (0.55, -1.0), (0.85, 0.0)))
        # Un cuarto de vuelta por ciclo: hay cuatro placas iguales, así que el bucle no salta.
        ring.rotation_euler = (0, 0, math.pi / 2 * u)
        for holder, a in plates:
            reach = 0.24 + 0.022 * rig.wave(u, 2)
            holder.location = (reach * math.cos(a), reach * math.sin(a), 0.012 * rig.wave(u, 1, a))
        beat = 1 + 0.35 * rig.wave(u, 2)
        glow.scale = (beat, beat, beat)
        for k, hoop in enumerate(waves):
            fall = (u + 0.5 * k) % 1.0
            size = 0.35 + 0.9 * fall
            hoop.location = (0, 0, -0.22 - 0.2 * fall)
            hoop.scale = (size, size, 1) if fall < 0.85 else (0, 0, 0)

    return pose


def tripode(root):
    """Trípode (Sevix): una cabina sobre tres patas largas y articuladas, con un ojo de energía, las
    placas del equipo y un cañón de rayos que cuelga por delante."""
    _grow(root, HERO)
    c = _alien_palette()
    hull = material("casco_sevix", srgb("#2e3442"))
    hull_light = material("placas_claras", srgb("#737a8c"))
    joint_mat = material("aros", srgb("#a3a9b8"))
    glass = material("nucleo", srgb("#8cc0e8"))
    core = material("nucleo_rayo", srgb("#f0d870"))
    height = 0.84
    cabin = empty("cabina", (0, 0, height), root)
    # La cabina: un platillo con cúpula, ribete y placas del equipo.
    cylinder("cabina_abajo", 0.13, 0.09, (0, 0, -0.045), hull, cabin, segments=10, radius_top=0.225)
    cylinder("ribete_equipo", 0.232, 0.05, (0, 0, 0.02), c["team"], cabin, segments=10)
    cylinder("cabina_arriba", 0.22, 0.1, (0, 0, 0.09), hull, cabin, segments=10, radius_top=0.13)
    cylinder("techo_equipo", 0.14, 0.04, (0, 0.01, 0.15), c["team"], cabin, segments=8, radius_top=0.1)
    cylinder("ojo_aro", 0.075, 0.05, (0, -0.185, 0.075), hull_light, cabin, axis="Y", segments=8)
    ico("ojo", 0.055, (0, -0.205, 0.075), glass, cabin)
    for k, a in enumerate((-50, 50, 130, -130)):
        t = math.radians(a - 90)
        ico(f"luz_{k}", 0.024, (0.225 * math.cos(t), 0.225 * math.sin(t), 0.055), c["tip"], cabin)
    for side, x in (("a", -0.07), ("b", 0.07)):
        stalk = cylinder(f"antena_{side}", 0.009, 0.15, (x, 0.05, 0.23), hull_light, cabin, segments=4)
        _tilted(stalk, y=math.copysign(20, x), x=-15)
        ico(f"punta_antena_{side}", 0.022, (x * 1.36, 0.032, 0.3), c["tip"], cabin)
    # El cañón cuelga por delante, con sus aros de energía.
    gun = empty("canon", (0, -0.1, -0.09), cabin)
    ico("canon_rotula", 0.055, (0, 0, 0), joint_mat, gun)
    cylinder("canon_m", 0.036, 0.24, (0, -0.13, -0.01), hull_light, gun, axis="Y", segments=8)
    for k, y in enumerate((-0.09, -0.15, -0.21)):
        cylinder(f"canon_aro_{k}", 0.05, 0.02, (0, y, -0.01), glass, gun, axis="Y", segments=8)
    flash = _fx("rayo", gun, (0, -0.27, -0.01), lambda b: (
        ico("rayo_m", 0.075, (0, 0, 0), glass, b), ico("rayo_centro", 0.05, (0, -0.045, 0), core, b)))
    # Tres patas: dos delante, abiertas, y una detrás. Muslo, canilla y pie se colocan por cinemática.
    upper, lower, ankle = 0.4, 0.62, 0.05
    legs = []
    for k, a in enumerate((-142, -38, 90)):
        t = math.radians(a)
        hip = empty(f"pata_{k}", (0, 0, height), root)
        cylinder(f"muslo_pata_{k}", 0.03, upper, (0, 0, -upper / 2), hull_light, hip, segments=6, radius_top=0.042)
        ico(f"cadera_pata_{k}", 0.055, (0, 0, 0), joint_mat, hip)
        knee = empty(f"rodilla_pata_{k}", (0, 0, -upper), hip)
        ico(f"rodilla_pata_m_{k}", 0.05, (0, 0, 0), c["team"], knee)
        cylinder(f"canilla_pata_{k}", 0.018, lower, (0, 0, -lower / 2), hull, knee, segments=6, radius_top=0.034)
        foot = empty(f"pie_pata_{k}", (0, 0, -lower), knee)
        cylinder(f"pie_pata_m_{k}", 0.06, ankle, (0, 0, -ankle / 2 + 0.01), hull_light, foot, segments=6, radius_top=0.03)
        legs.append((hip, knee, foot, Vector((0.15 * math.cos(t), 0.15 * math.sin(t), -0.04)),
                     Vector((0.34 * math.cos(t), 0.34 * math.sin(t), ankle - 0.01)), Vector((math.cos(t), math.sin(t), 0))))
    down = Vector((0, 0, -1))

    def stand(steps, lifts):
        """Pone los tres pies: `steps`, cuánto va cada uno hacia delante; `lifts`, cuánto se levanta."""
        lean = cabin.rotation_euler.to_matrix()
        for (hip, knee, foot, at, home, out), step, lift in zip(legs, steps, lifts):
            start = cabin.location + lean @ at
            end = home + Vector((0, -step, lift))
            way = end - start
            dist = min(way.length, (upper + lower) * 0.999)
            aim = way.normalized()
            along = (upper * upper + dist * dist - lower * lower) / (2 * dist)
            rise = math.sqrt(max(0.0, upper * upper - along * along))
            # La rodilla, hacia fuera y hacia arriba.
            bend = out + Vector((0, 0, 0.7))
            bend = (bend - aim * bend.dot(aim)).normalized()
            thigh = (aim * along + bend * rise).normalized()
            shin = (aim * dist - thigh * upper).normalized()
            turn = down.rotation_difference(thigh).to_matrix()
            hip.location = start
            hip.rotation_euler = turn.to_euler()
            fold = down.rotation_difference(turn.inverted() @ shin).to_matrix()
            knee.rotation_euler = fold.to_euler()
            # El pie, siempre plano.
            foot.rotation_euler = (turn @ fold).inverted().to_euler()

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        flash.scale = (0, 0, 0)
        gun.rotation_euler = (0, 0, 0)
        if anim == "andar":
            cabin.location = (0.018 * rig.wave(u), 0, height - 0.03 + 0.022 * rig.wave(u, 3))
            cabin.rotation_euler = (math.radians(6 + 2 * rig.wave(u, 3, 0.2)), math.radians(3) * rig.wave(u), 0)
            # Un pie cada vez, por turnos: los otros dos siguen en el suelo.
            steps, lifts = [], []
            for k in range(3):
                p = (u + (0.0, 1 / 3, 2 / 3)[k]) % 1.0
                if p < 0.62:
                    steps.append(0.13 * (1 - 2 * p / 0.62))
                    lifts.append(0.0)
                else:
                    q = (p - 0.62) / 0.38
                    steps.append(0.13 * (2 * rig.smooth(q) - 1))
                    lifts.append(0.13 * math.sin(math.pi * q))
            stand(steps, lifts)
            gun.rotation_euler = (math.radians(-10), 0, 0)
        elif anim == "atacar":
            # Baja la cabina para apuntar, carga, dispara y el retroceso la echa atrás.
            shot = 0.44
            aim = rig.key(u, (0.0, 0.3), (0.24, 1.0), (0.8, 1.0), (0.96, 0.3))
            kick = rig.key(u, (0.0, 0.0), (shot, 0.0), (shot + 0.07, 1.0, "golpe"), (0.82, 0.0))
            cabin.location = (0, -0.04 * aim + 0.075 * kick, height - 0.03 - 0.055 * aim + 0.03 * kick)
            cabin.rotation_euler = (math.radians(9 * aim - 15 * kick), 0, 0)
            gun.rotation_euler = (math.radians(-9 * aim + 8 * kick), 0, 0)
            stand((0.0, 0.0, 0.0), (0.0, 0.0, 0.0))
            if 0.2 <= u < shot:
                grow = 0.25 + 0.4 * (u - 0.2) / (shot - 0.2)
                flash.scale = (grow, grow, grow)
            elif shot <= u < shot + 0.17:
                flash.scale = (1.35, 1.35, 1.35)
        else:
            cabin.location = (0.012 * rig.wave(u), 0, height - 0.03 + 0.012 * rig.wave(u, 2))
            look = rig.key(u, (0.0, 0.0), (0.22, 22.0), (0.42, 22.0), (0.62, -22.0), (0.86, -22.0))
            cabin.rotation_euler = (math.radians(2 + 2 * rig.wave(u)), 0, 0)
            stand((0.0, 0.0, 0.0), (0.0, 0.0, 0.0))
            cabin.rotation_euler = (math.radians(2 + 2 * rig.wave(u)), 0, math.radians(look))

    return pose


MODELS = {
    "escudero": escudero,
    "aullador": aullador,
    "flagelante": flagelante,
    "dron_de_escudo": dron_de_escudo,
    "bombardero": bombardero,
    "rompehuesos": rompehuesos,
    "portador_de_brasas": portador_de_brasas,
    "tripode": tripode,
}
