"""Modelos low poly de las mascotas que pasean (docs/RACES_DESIGN.md, apartado 6).

Mismas reglas que models.py: solo se mueven los vacíos (huesos), 1 casilla = 1 unidad
y el modelo mira hacia -Y. Animaciones "andar" y "reposo". No llevan color de equipo:
son de la naturaleza.
"""

import math

import rig
from models import _quadruped_legs, box, cylinder, empty, ico, material, srgb


def _tilted(obj, x=0.0, y=0.0, z=0.0):
    obj.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
    return obj


def karuna(root):
    """Karuna: pastor alemán, canela con la silla negra en el lomo, orejas de punta y cola peluda."""
    tan = material("canela", srgb("#b07d4a"))
    light = material("canela_clara", srgb("#d4a86a"))
    black = material("silla_negra", srgb("#1b1f2a"))
    nose = material("nariz", srgb("#0f1218"))
    body = ico("cuerpo", 1.0, (0, 0, 0.3), tan, root)
    body.scale = (0.085, 0.19, 0.085)
    saddle = ico("silla", 1.0, (0, 0.02, 0.35), black, root)
    saddle.scale = (0.075, 0.15, 0.045)
    legs = _quadruped_legs(root, 0.25, 0.23, 0.045, -0.12, 0.13, tan, light)
    head = empty("cabeza", (0, -0.19, 0.38), root)
    ico("craneo", 1.0, (0, -0.02, 0.02), tan, head).scale = (0.055, 0.065, 0.055)
    box("hocico", (0.045, 0.08, 0.04), (0, -0.09, 0.0), black, head)
    ico("nariz_m", 0.015, (0, -0.135, 0.01), nose, head)
    for side, x in (("der", -0.032), ("izq", 0.032)):
        _tilted(cylinder(f"oreja_{side}", 0.022, 0.07, (x, 0.0, 0.08), tan, head, segments=4, radius_top=0.0),
                x=-10, y=math.copysign(10, -x))
    tail = empty("cola", (0, 0.19, 0.33), root)
    _tilted(cylinder("cola_m", 0.03, 0.18, (0, 0.06, -0.06), tan, tail, segments=5, radius_top=0.012), x=-125)

    beast = rig.Beast(root, legs, tail=tail)

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        if anim == "andar":
            beast.go(u, "trote", stride=0.1, lift=0.05)
            head.rotation_euler = (math.radians(6) * rig.wave(u, 2), 0, 0)
            tail.rotation_euler = (math.radians(-15), math.radians(20) * rig.wave(u), 0)
        else:
            beast.stand(u)
            # Atenta: mira a un lado y a otro, y mueve la cola.
            look = rig.key(u, (0.0, 0.0), (0.18, 30.0), (0.42, 30.0), (0.62, -28.0), (0.86, -28.0))
            head.rotation_euler = (math.radians(4) * rig.wave(u), 0, math.radians(look))
            tail.rotation_euler = (0, math.radians(32) * rig.wave(u, 3), 0)

    return pose


def nero(root):
    """Nero: gato negro de ojos amarillos, con la cola levantada."""
    fur = material("pelo_negro", srgb("#1b1f2a"))
    shade = material("pelo_negro_claro", srgb("#2e3442"))
    eye = material("ojos_gato", srgb("#f0d870"))
    nose = material("nariz_gato", srgb("#9b2c2c"))
    body = ico("cuerpo", 1.0, (0, 0, 0.17), fur, root)
    body.scale = (0.055, 0.12, 0.055)
    legs = _quadruped_legs(root, 0.14, 0.13, 0.03, -0.075, 0.08, fur, shade)
    head = empty("cabeza", (0, -0.12, 0.23), root)
    ico("craneo", 1.0, (0, -0.01, 0.0), fur, head).scale = (0.05, 0.045, 0.045)
    ico("nariz_m", 0.01, (0, -0.055, -0.005), nose, head)
    for side, x in (("der", -0.025), ("izq", 0.025)):
        _tilted(cylinder(f"oreja_{side}", 0.02, 0.05, (x, 0.0, 0.05), fur, head, segments=3, radius_top=0.0),
                y=math.copysign(12, -x))
        ico(f"ojo_{side}", 0.011, (x * 0.8, -0.04, 0.012), eye, head)
    tail = empty("cola", (0, 0.11, 0.2), root)
    _tilted(cylinder("cola_m", 0.012, 0.16, (0, 0.03, 0.07), fur, tail, segments=5, radius_top=0.009), x=-20)
    _tilted(cylinder("cola_punta", 0.01, 0.06, (0, 0.0, 0.17), shade, tail, segments=5, radius_top=0.006), x=30)

    beast = rig.Beast(root, legs, tail=tail)

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        if anim == "andar":
            beast.go(u, "paso", stride=0.055, lift=0.03)
            tail.rotation_euler = (0, math.radians(16) * rig.wave(u), 0)
            head.rotation_euler = (math.radians(3) * rig.wave(u, 2), 0, 0)
        else:
            beast.stand(u)
            tail.rotation_euler = (0, math.radians(34) * rig.wave(u), math.radians(10) * rig.wave(u, 2))
            # Mira a un lado y se lame una pata.
            lick = rig.key(u, (0.0, 0.0), (0.5, 0.0), (0.62, 1.0), (0.88, 1.0))
            look = rig.key(u, (0.0, 0.0), (0.15, 28.0), (0.35, 28.0), (0.5, 0.0))
            beast.paw(1, y=0.03 * lick, z=0.055 * lick)
            head.rotation_euler = (math.radians(26 + 7 * rig.wave(u, 6)) * lick, 0, math.radians(look + 12 * lick))

    return pose


def gansito(root):
    """Gansito: ganso blanco que camina balanceándose, con el pico y las patas naranjas."""
    white = material("plumas", srgb("#f4f1e8"))
    grey = material("alas", srgb("#d5d9e0"))
    orange = material("pico", srgb("#c9a032"))
    eye = material("ojo_ganso", srgb("#0f1218"))
    body = empty("cuerpo", (0, 0, 0.16), root)
    trunk = ico("tronco", 1.0, (0, 0.02, 0.0), white, body)
    trunk.scale = (0.07, 0.11, 0.065)
    for side, x in (("der", -0.06), ("izq", 0.06)):
        wing = ico(f"ala_{side}", 1.0, (x, 0.03, 0.01), grey, body)
        wing.scale = (0.02, 0.08, 0.04)
    _tilted(cylinder("cola", 0.03, 0.06, (0, 0.12, 0.03), white, body, segments=4, radius_top=0.0), x=-60)
    neck = empty("cuello", (0, -0.07, 0.04), body)
    _tilted(cylinder("cuello_m", 0.02, 0.14, (0, -0.01, 0.07), white, neck, segments=5, radius_top=0.017), x=10)
    head = empty("cabeza", (0, -0.02, 0.15), neck)
    ico("cabeza_m", 0.03, (0, 0, 0), white, head)
    _tilted(cylinder("pico_m", 0.013, 0.05, (0, -0.045, -0.005), orange, head, segments=4, radius_top=0.004), x=95)
    for side, x in (("der", -0.018), ("izq", 0.018)):
        ico(f"ojo_{side}", 0.006, (x, -0.02, 0.01), eye, head)
    legs = []
    for side, x in (("der", -0.03), ("izq", 0.03)):
        pivot = empty(f"pata_{side}", (x, 0.0, 0.11), root)
        cylinder(f"pata_{side}_m", 0.008, 0.1, (0, 0, -0.05), orange, pivot, segments=4)
        box(f"pie_{side}", (0.04, 0.05, 0.01), (0, -0.015, -0.105), orange, pivot)
        legs.append(pivot)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            swing = math.radians(30) * math.sin(phase)
            legs[0].rotation_euler = (swing, 0, 0)
            legs[1].rotation_euler = (-swing, 0, 0)
            # Se balancea de un lado a otro y cabecea.
            body.rotation_euler = (0, math.radians(8) * math.sin(phase), 0)
            neck.rotation_euler = (math.radians(10) * math.sin(phase * 2), 0, 0)
        else:
            for leg in legs:
                leg.rotation_euler = (0, 0, 0)
            body.rotation_euler = (0, 0, 0)
            # Baja el cuello a picotear y lo sube.
            neck.rotation_euler = (math.radians(55) * (1 - math.cos(phase)) / 2, 0, 0)

    return pose


def tritonman(root):
    """Tritonman: un tritón que va de pie, verde oscuro con la panza naranja, cola y ojos saltones."""
    back = material("piel_triton", srgb("#2f5a2e"))
    spots = material("motas", srgb("#1f3a24"))
    belly = material("panza_naranja", srgb("#d0503a"))
    eye = material("ojos_triton", srgb("#f0d870"))
    pupil = material("pupila", srgb("#0f1218"))
    hips = empty("cadera", (0, 0, 0.14), root)
    legs = []
    for side, x in (("izq", -0.04), ("der", 0.04)):
        pivot = empty(f"pierna_{side}", (x, 0, 0.14), root)
        cylinder(f"pierna_{side}_m", 0.022, 0.11, (0, 0, -0.06), back, pivot, segments=5)
        box(f"pie_{side}", (0.05, 0.06, 0.015), (0, -0.015, -0.13), back, pivot)
        legs.append(pivot)
    trunk = ico("tronco", 1.0, (0, 0, 0.1), back, hips)
    trunk.scale = (0.06, 0.05, 0.11)
    tummy = ico("panza", 1.0, (0, -0.03, 0.09), belly, hips)
    tummy.scale = (0.045, 0.03, 0.09)
    for k, (x, z) in enumerate(((0.03, 0.14), (-0.035, 0.08), (0.02, 0.04))):
        ico(f"mota_{k}", 0.014, (x, 0.04, z), spots, hips)
    head = empty("cabeza", (0, -0.01, 0.23), hips)
    skull = ico("craneo", 1.0, (0, -0.02, 0.02), back, head)
    skull.scale = (0.065, 0.07, 0.045)
    for side, x in (("der", -0.035), ("izq", 0.035)):
        ico(f"ojo_{side}", 0.02, (x, -0.04, 0.055), eye, head)
        ico(f"pupila_{side}", 0.009, (x, -0.058, 0.06), pupil, head)
    arms = []
    for side, x in (("izq", 0.06), ("der", -0.06)):
        pivot = empty(f"brazo_{side}", (x, 0, 0.17), hips)
        cylinder(f"brazo_{side}_m", 0.013, 0.08, (0, 0, -0.04), back, pivot, segments=4)
        arms.append(pivot)
    tail = empty("cola", (0, 0.04, 0.02), hips)
    _tilted(cylinder("cola_m", 0.03, 0.2, (0, 0.08, -0.05), back, tail, segments=5, radius_top=0.004), x=-115)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            swing = math.radians(30) * math.sin(phase)
            legs[0].rotation_euler = (swing, 0, 0)
            legs[1].rotation_euler = (-swing, 0, 0)
            arms[0].rotation_euler = (-swing * 0.8, 0, 0)
            arms[1].rotation_euler = (swing * 0.8, 0, 0)
            tail.rotation_euler = (0, 0, math.radians(20) * math.sin(phase))
            hips.location.z = 0.14 + 0.012 * abs(math.sin(phase))
        else:
            for limb in (*legs, *arms):
                limb.rotation_euler = (0, 0, 0)
            tail.rotation_euler = (0, 0, math.radians(10) * math.sin(phase))
            # Saluda con la mano.
            arms[1].rotation_euler = (math.radians(-150), 0, math.radians(15) * math.sin(phase * 2))
            hips.location.z = 0.14

    return pose


def chicopercebe(root):
    """ChicoPercebe: un percebe que va dando saltos, con su pie oscuro y la uña blanca, y dos ojitos."""
    # Un poco más grande que un percebe de verdad: si no, en el juego no se ve.
    root.scale = (1.4, 1.4, 1.4)
    stalk = material("pie_percebe", srgb("#5c3a22"))
    rough = material("pie_percebe_oscuro", srgb("#3b2416"))
    plate = material("una", srgb("#d5d9e0"))
    edge = material("borde_una", srgb("#4a5162"))
    eye = material("ojitos", srgb("#f4f1e8"))
    pupil = material("pupilas", srgb("#0f1218"))
    body = empty("cuerpo", (0, 0, 0.0), root)
    cylinder("pie_m", 0.045, 0.14, (0, 0, 0.07), stalk, body, segments=7, radius_top=0.04)
    for k, z in enumerate((0.03, 0.08)):
        cylinder(f"arruga_{k}", 0.048, 0.012, (0, 0, z), rough, body, segments=7)
    head = empty("una_cabeza", (0, 0, 0.14), body)
    for k, (x, y, rz) in enumerate(((0.02, 0.0, -8), (-0.02, 0.0, 8), (0.0, 0.018, 0))):
        piece = box(f"placa_{k}", (0.035, 0.04, 0.1), (x, y, 0.05), plate, head)
        _tilted(piece, y=rz)
    box("borde", (0.075, 0.06, 0.012), (0, 0.005, 0.105), edge, head)
    for side, x in (("der", -0.022), ("izq", 0.022)):
        ico(f"ojo_{side}", 0.014, (x, -0.035, 0.04), eye, head)
        ico(f"pupila_{side}", 0.007, (x, -0.047, 0.04), pupil, head)

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        if anim == "andar":
            # Salta: se encoge, sube en arco y cae estirado.
            hop = math.sin(math.pi * u)
            body.location.z = 0.12 * hop
            squash = 1.0 - 0.25 * (1 - hop) if u < 0.15 or u > 0.85 else 1.0 + 0.12 * hop
            body.scale = (1.0 / math.sqrt(squash), 1.0 / math.sqrt(squash), squash)
            head.rotation_euler = (math.radians(-10) * hop, 0, 0)
        else:
            body.location.z = 0.0
            breathe = 1.0 + 0.05 * math.sin(2 * math.pi * u)
            body.scale = (1.0, 1.0, breathe)
            head.rotation_euler = (0, 0, math.radians(12) * math.sin(2 * math.pi * u))

    return pose


MODELS = {
    "karuna": karuna,
    "nero": nero,
    "gansito": gansito,
    "tritonman": tritonman,
    "chicopercebe": chicopercebe,
}
