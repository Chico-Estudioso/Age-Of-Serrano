"""Los edificios de los Sevix (extraterrestres): cúpulas y platillos de metal oscuro, anillos morados,
cristales y conductos de energía azul y luces amarillas.
"""

import math

from models import _still, box, cylinder, ico, material, poly, srgb
from race_kit import beam, blob, dome, flag, lathe, pennant, polygon, ring, slab, team_cloth, turn


def _colors():
    return {
        "hull": material("casco_sevix", srgb("#454d61")),
        "hull_dark": material("casco_oscuro", srgb("#2c3242")),
        "plate": material("placas_claras", srgb("#b9c0cf")),
        "purple": material("metal_morado", srgb("#75598c")),
        "purple_light": material("metal_lila", srgb("#a283bd")),
        "energy": material("energia", srgb("#58b4f0")),
        "energy_in": material("energia_viva", srgb("#d6f0ff")),
        "green": material("energia_verde", srgb("#8fdc5c")),
        "light": material("luces", srgb("#ffe07a")),
        "dark": material("hueco", srgb("#10131c")),
        "crystal": material("cristal_azul", srgb("#6cc0ee")),
        "sand": material("roca_lila", srgb("#7d6f8c")),
        "team": team_cloth(),
    }


def _pad(c, root, radius, sides=8, spin=22.5, lights=8):
    """La plataforma: casco oscuro con el borde del equipo, un aro claro y luces."""
    slab("plataforma", polygon(sides, radius, spin=spin), 0, 0.12, c["hull_dark"], root)
    slab("plataforma_borde_equipo", polygon(sides, radius * 1.015, spin=spin), 0.035, 0.075, c["team"], root)
    slab("plataforma_aro", polygon(sides, radius * 0.92, spin=spin), 0.1, 0.14, c["plate"], root)
    slab("plataforma_suelo", polygon(sides, radius * 0.85, spin=spin), 0.12, 0.155, c["hull"], root)
    for k in range(lights):
        a = 2 * math.pi * k / lights + math.radians(spin)
        ico(f"plataforma_luz_{k}", 0.035, (radius * 0.9 * math.cos(a), radius * 0.9 * math.sin(a), 0.15), c["light"], root)
    return 0.155


def _hatch(name, x, y, z, w, h, c, root, side="front"):
    """Compuerta de energía con marco morado y una luz encima."""

    def put(part, a, out, up, ww, dd, hh, mat):
        if side == "front":
            return box(f"{name}_{part}", (ww, dd, hh), (x + a, y - out, z + up), mat, root)
        return box(f"{name}_{part}", (dd, ww, hh), (x + out, y + a, z + up), mat, root)

    put("marco", 0, 0, h / 2 + 0.02, w + 0.14, 0.12, h + 0.1, c["purple"])
    put("energia", 0, 0.045, h / 2, w, 0.05, h, c["energy"])
    put("energia_viva", 0, 0.055, h / 2, w * 0.36, 0.05, h * 0.84, c["energy_in"])
    at = (x, y - 0.06, z + h + 0.1) if side == "front" else (x + 0.06, y, z + h + 0.1)
    ico(f"{name}_luz", 0.035, at, c["light"], root)


def _porthole(name, x, y, z, r, c, root, side="front", lit=True):
    """Ojo de buey con su aro."""
    axis = "Y" if side == "front" else "X"
    out = (lambda d: (x, y - d, z)) if side == "front" else (lambda d: (x + d, y, z))
    cylinder(f"{name}_aro", r, 0.06, out(0), c["plate"], root, segments=10, axis=axis)
    cylinder(f"{name}_energia" if lit else f"{name}_hueco", r * 0.7, 0.08, out(0.01), c["energy"] if lit else c["dark"], root, segments=10, axis=axis)
    if lit:
        ico(f"{name}_brillo", r * 0.24, out(0.06), c["energy_in"], root)


def _antenna(name, x, y, z, h, c, root, lean=0.0, r=0.05):
    """Antena con la bola amarilla, como las de sus cabezas."""
    top = (x + lean, y, z + h)
    beam(f"{name}_varilla", (x, y, z), top, 0.02, c["plate"], root)
    ico(f"{name}_luz", r, top, c["light"], root)


def _crystal(name, x, y, z, h, r, c, root, lean=(0.0, 0.0)):
    """Cristal de energía que flota o se clava: dos puntas."""
    lathe(f"{name}_cristal", x, y, [(r * 0.2, z), (r, z + h * 0.32), (r * 0.8, z + h * 0.6), (0, z + h)], c["crystal"], root, segments=6)
    lathe(f"{name}_energia_viva", x + r * 0.42, y - r * 0.5, [(r * 0.1, z + h * 0.16), (r * 0.42, z + h * 0.36), (0, z + h * 0.72)], c["energy_in"], root, segments=6)


def _leg(name, x, y, a, z, reach, c, root, r=0.05):
    """Pata de aterrizaje que sale de (x, y) hacia el ángulo `a` (grados)."""
    ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
    knee, foot = (x + ca * reach * 0.7, y + sa * reach * 0.7, z * 0.75), (x + ca * reach, y + sa * reach, 0.04)
    beam(f"{name}_a", (x, y, z), knee, r, c["plate"], root)
    beam(f"{name}_b", knee, foot, r * 0.8, c["purple"], root)
    cylinder(f"{name}_pie", r * 2.0, 0.05, (foot[0], foot[1], 0.03 + foot[2]), c["hull_dark"], root, segments=8)


def _saucer(name, x, y, z, r, h, c, root, lights=10):
    """Platillo: panza oscura, faja del equipo con luces y la parte de arriba clara."""
    lathe(f"{name}_panza", x, y, [(r * 0.35, z), (r * 0.8, z + h * 0.3), (r, z + h * 0.5)], c["hull_dark"], root, segments=16)
    lathe(f"{name}_faja_equipo", x, y, [(r * 1.0, z + h * 0.48), (r * 1.02, z + h * 0.6), (r * 0.97, z + h * 0.68)], c["team"], root, segments=16)
    lathe(f"{name}_arriba", x, y, [(r * 0.98, z + h * 0.66), (r * 0.72, z + h * 0.88), (r * 0.42, z + h)], c["hull"], root, segments=16)
    for k in range(lights):
        a = 2 * math.pi * (k + 0.5) / lights
        ico(f"{name}_luz_{k}", 0.036, (x + r * 1.0 * math.cos(a), y + r * 1.0 * math.sin(a), z + h * 0.72), c["light"], root)


def _pod(name, x, y, z, r, c, root, liquid="green"):
    """Cápsula de cristal con líquido que brilla."""
    cylinder(f"{name}_base", r, r * 0.6, (x, y, z + r * 0.3), c["plate"], root, segments=10)
    cylinder(f"{name}_energia", r * 0.82, r * 1.9, (x, y, z + r * 1.5), c[liquid], root, segments=10)
    ico(f"{name}_energia_viva", r * 0.3, (x + r * 0.45, y - r * 0.62, z + r * 1.8), c["energy_in"], root)
    dome(f"{name}_tapa", x, y, z + r * 2.4, r, r * 0.8, c["purple"], root, segments=10, rings=3)


def house(root):
    """Casa sevix de 2 x 2: una cúpula de metal lila sobre su plataforma, con la compuerta de energía, ojos de buey, dos antenas de bolas amarillas, un módulo al lado y un cristal de energía."""
    c = _colors()
    g = _pad(c, root, 0.92)
    x, y = -0.1, 0.14
    cylinder("cuerpo", 0.62, 0.3, (x, y, g + 0.15), c["hull"], root, segments=12)
    lathe("cuerpo_faja_equipo", x, y, [(0.64, g + 0.26), (0.64, g + 0.36)], c["team"], root, segments=16)
    dome("boveda", x, y, g + 0.34, 0.6, 0.56, c["purple_light"], root, segments=16)
    # Nervios de la cúpula, del borde al remate.
    for k in range(6):
        a = 2 * math.pi * k / 6 - 0.26
        for j in range(3):
            t0, t1 = j * math.pi / 6, (j + 1) * math.pi / 6
            p0 = (x + 0.61 * math.cos(t0) * math.cos(a), y + 0.61 * math.cos(t0) * math.sin(a), g + 0.34 + 0.57 * math.sin(t0))
            p1 = (x + 0.61 * math.cos(t1) * math.cos(a), y + 0.61 * math.cos(t1) * math.sin(a), g + 0.34 + 0.57 * math.sin(t1))
            beam(f"nervio_{k}{j}", p0, p1, 0.026, c["purple"], root)
    cylinder("remate", 0.16, 0.08, (x, y, g + 0.92), c["plate"], root, segments=10)
    ico("remate_energia", 0.1, (x, y, g + 0.98), c["energy"], root)
    _antenna("antena_1", x - 0.12, y, g + 0.9, 0.52, c, root, lean=-0.14, r=0.06)
    _antenna("antena_2", x + 0.12, y, g + 0.9, 0.52, c, root, lean=0.14, r=0.06)
    # La entrada sale de la cúpula, con su rampa.
    box("entrada", (0.44, 0.34, 0.5), (x, y - 0.58, g + 0.25), c["hull"], root)
    cylinder("entrada_techo", 0.22, 0.34, (x, y - 0.58, g + 0.5), c["purple"], root, segments=12, axis="Y")
    _hatch("compuerta", x, y - 0.75, g, 0.24, 0.42, c, root)
    box("rampa", (0.34, 0.24, 0.04), (x, y - 0.92, g + 0.01), c["plate"], root)
    _porthole("ojo_1", x + 0.61, y + 0.0, g + 0.5, 0.13, c, root, side="right")
    # El módulo de al lado, unido por un tubo, y el cristal.
    dome("modulo", 0.6, 0.44, g, 0.26, 0.36, c["plate"], root, segments=12, rings=4)
    ring("modulo_aro", 0.6, 0.44, g + 0.06, 0.27, 0.03, c["purple"], root, pieces=10)
    beam("tubo", (0.3, 0.36, g + 0.12), (0.5, 0.42, g + 0.12), 0.07, c["purple"], root)
    _crystal("energia", 0.58, -0.44, g + 0.06, 0.52, 0.13, c, root)
    cylinder("cristal_base", 0.15, 0.08, (0.58, -0.44, g + 0.04), c["plate"], root, segments=8)
    beam("conducto_energia", (0.56, -0.32, g + 0.02), (0.36, -0.06, g + 0.02), 0.028, c["energy"], root)
    flag("bandera", 0.8, 0.02, 0.1, 1.5, c["plate"], c["light"], root)
    return _still


def town_center(root):
    """Centro urbano sevix de 3 x 3: la nave nodriza posada sobre sus patas, con la cúpula de mando encendida, el anillo de energía girando alrededor, el rayo que baja a la plataforma, la rampa y los cristales que la alimentan."""
    c = _colors()
    g = _pad(c, root, 1.46, lights=8)
    slab("circulo_energia", polygon(14, 0.6, 0, 0.12), g - 0.01, g + 0.015, c["energy"], root)
    slab("circulo_dentro", polygon(14, 0.5, 0, 0.12), g, g + 0.02, c["hull_dark"], root)
    # El pie central: el rayo y la columna que sostienen la nave.
    cx, cy = 0.0, 0.12
    cylinder("columna", 0.34, 0.98, (cx, cy, g + 0.49), c["hull"], root, segments=10, radius_top=0.46)
    for k in range(6):
        a = 2 * math.pi * k / 6 - 0.52
        beam(f"columna_energia_{k}", (cx + 0.36 * math.cos(a), cy + 0.36 * math.sin(a), g), (cx + 0.47 * math.cos(a), cy + 0.47 * math.sin(a), g + 0.96), 0.035, c["energy"], root)
    _hatch("compuerta", cx, cy - 0.42, g, 0.32, 0.54, c, root)
    box("rampa", (0.46, 0.5, 0.05), (cx, cy - 0.74, g + 0.015), c["plate"], root)
    for k, a in enumerate((-135, -45, 45, 135)):
        _leg(f"pata_{k}", cx + 0.56 * math.cos(math.radians(a)), cy + 0.56 * math.sin(math.radians(a)), a, g + 1.02, 0.66, c, root, r=0.07)
    # El platillo y la cúpula de mando.
    z = g + 0.92
    _saucer("nave", cx, cy, z, 1.26, 0.72, c, root, lights=12)
    for k in range(10):
        a = 2 * math.pi * k / 10 + 0.1
        beam(f"nave_nervio_{k}", (cx + 0.94 * math.cos(a), cy + 0.94 * math.sin(a), z + 0.55), (cx + 0.54 * math.cos(a), cy + 0.54 * math.sin(a), z + 0.72), 0.032, c["purple"], root)
    lathe("mando_base", cx, cy, [(0.6, z + 0.66), (0.6, z + 0.84), (0.54, z + 0.9)], c["purple"], root, segments=16)
    for k in range(9):
        a = 2 * math.pi * k / 9 - 1.4
        ico(f"mando_energia_{k}", 0.06, (cx + 0.6 * math.cos(a), cy + 0.6 * math.sin(a), z + 0.76), c["energy_in"], root)
    dome("mando_boveda", cx, cy, z + 0.88, 0.52, 0.5, c["crystal"], root, segments=16)
    for k in range(4):
        a = math.pi / 2 * k + 0.5
        for j in range(3):
            t0, t1 = j * math.pi / 6, (j + 1) * math.pi / 6
            beam(f"mando_nervio_{k}{j}", (cx + 0.53 * math.cos(t0) * math.cos(a), cy + 0.53 * math.cos(t0) * math.sin(a), z + 0.88 + 0.51 * math.sin(t0)), (cx + 0.53 * math.cos(t1) * math.cos(a), cy + 0.53 * math.cos(t1) * math.sin(a), z + 0.88 + 0.51 * math.sin(t1)), 0.03, c["plate"], root)
    cylinder("mando_remate", 0.13, 0.08, (cx, cy, z + 1.4), c["plate"], root, segments=10)
    _antenna("antena_1", cx - 0.06, cy, z + 1.4, 0.52, c, root, lean=-0.2, r=0.075)
    _antenna("antena_2", cx + 0.06, cy, z + 1.4, 0.52, c, root, lean=0.2, r=0.075)
    # Los cristales que la alimentan, con sus conductos, y las cápsulas.
    for k, (x, y) in enumerate(((-0.98, -0.62), (0.98, -0.62))):
        cylinder(f"cristal_base_{k}", 0.19, 0.1, (x, y, g + 0.05), c["purple"], root, segments=8)
        _crystal(f"alimento_{k}", x, y, g + 0.08, 0.7, 0.17, c, root)
        beam(f"conducto_energia_{k}", (x * 0.84, y + 0.1, g + 0.02), (x * 0.46, y + 0.42, g + 0.02), 0.035, c["energy"], root)
    _pod("capsula_1", 1.14, 0.1, g, 0.12, c, root)
    _pod("capsula_2", 1.14, 0.42, g, 0.12, c, root)
    for k, s in enumerate((-1, 1)):
        beam(f"baliza_{k}", (s * 0.36, -1.18, g), (s * 0.36, -1.18, g + 0.3), 0.03, c["plate"], root)
        ico(f"baliza_luz_{k}", 0.055, (s * 0.36, -1.18, g + 0.34), c["light"], root)
    flag("bandera", 1.0, 0.86, 0.1, 3.1, c["plate"], c["light"], root, w=0.46, h=0.3)
    return _still


def barracks(root):
    """Cuartel sevix de 3 x 3: un hangar de media caña con costillas moradas y compuerta de energía, la pista con el círculo de entrenamiento, un holograma de práctica, las cápsulas de los reclutas y la torre de luces."""
    c = _colors()
    g = _pad(c, root, 1.46)
    # El hangar, a lo largo de x: su frente mira a la derecha y la puerta de la tropa, delante.
    x, y, length, r = -0.08, 0.56, 2.0, 0.66
    cylinder("hangar", r, length, (x, y, g + 0.12), c["hull"], root, segments=12, axis="X")
    for k in range(5):
        px = x - length / 2 + 0.06 + (length - 0.12) * k / 4
        cylinder(f"hangar_costilla_{k}", r + 0.05, 0.12, (px, y, g + 0.12), c["purple"] if k % 2 == 0 else c["purple_light"], root, segments=12, axis="X")
    cylinder("hangar_fondo", r - 0.1, 0.05, (x + length / 2 + 0.05, y, g + 0.12), c["hull_dark"], root, segments=12, axis="X")
    _hatch("compuerta_l", x + length / 2 + 0.07, y, g, 0.5, 0.44, c, root, side="right")
    lathe("hangar_faro", x, y, [(0.2, g + 0.72), (0.17, g + 0.9)], c["plate"], root, segments=10)
    dome("hangar_faro_energia", x, y, g + 0.9, 0.15, 0.18, c["energy"], root, segments=10, rings=3)
    for k, s in enumerate((-1, 1)):
        _antenna(f"antena_{k}", x + s * 0.66, y, g + 0.74, 0.5, c, root, lean=s * 0.08)
    # El pórtico de delante.
    box("portico", (0.68, 0.5, 0.62), (x, y - 0.62, g + 0.31), c["hull"], root)
    cylinder("portico_techo", 0.34, 0.5, (x, y - 0.62, g + 0.6), c["purple"], root, segments=12, axis="Y")
    _hatch("compuerta_f", x, y - 0.88, g, 0.38, 0.56, c, root)
    for k, s in enumerate((-1, 1)):
        pennant(f"estandarte_{k}", x + s * 0.72, y - 0.69, g + 0.62, 0.24, 0.5, root)
        _porthole(f"ojo_{k}", x + s * 0.44, y - 0.68, g + 0.36, 0.0901, c, root)
    # La pista: un círculo de energía con un recluta de luz y los blancos.
    slab("pista_energia", polygon(14, 0.42, -0.42, -0.84), g - 0.01, g + 0.018, c["energy"], root)
    slab("pista_dentro", polygon(14, 0.33, -0.42, -0.84), g, g + 0.024, c["hull_dark"], root)
    lathe("holograma_energia", -0.42, -0.84, [(0.06, g + 0.02), (0.1, g + 0.2), (0.07, g + 0.34), (0.03, g + 0.38)], c["energy_in"], root, segments=8)
    ico("holograma_cabeza_energia", 0.09, (-0.42, -0.84, g + 0.47), c["energy_in"], root)
    for k in range(3):
        a = math.radians(-150 + 60 * k)
        ico(f"pista_luz_{k}", 0.045, (-0.42 + 0.42 * math.cos(a), -0.84 + 0.42 * math.sin(a), g + 0.03), c["light"], root)
    for k in range(3):
        _pod(f"capsula_{k}", 1.14, -0.42 + 0.29 * k, g, 0.115, c, root, liquid="green" if k % 2 == 0 else "energy")
    # El armero de lanzas de energía.
    box("armero", (0.5, 0.1, 0.08), (0.52, -0.92, g + 0.34), c["plate"], root)
    for k, px in enumerate((0.36, 0.52, 0.68)):
        beam(f"lanza_{k}", (px, -0.98, g), (px, -0.9, g + 0.62), 0.018, c["purple"], root)
        lathe(f"lanza_energia_{k}", px, -0.89, [(0.035, g + 0.62), (0, g + 0.8)], c["energy"], root, segments=6)
    flag("bandera", -1.12, -0.28, 0.1, 2.1, c["plate"], c["light"], root, w=0.44, h=0.28)
    return _still


def watch_tower(root):
    """Torre sevix de 2 x 2: un pilón fino de metal con conductos de energía, tres anillos morados que flotan alrededor y, arriba, tres puntas que sujetan la bola de energía que dispara."""
    c = _colors()
    g = _pad(c, root, 0.92)
    lathe("pilon_basa", 0, 0, [(0.56, g), (0.5, g + 0.16), (0.36, g + 0.4)], c["hull"], root, segments=8, spin=22.5)
    lathe("pilon", 0, 0, [(0.32, g + 0.36), (0.22, g + 1.2), (0.2, g + 2.0), (0.34, g + 2.4)], c["hull"], root, segments=8, spin=22.5)
    for k in range(4):
        a = math.pi / 2 * k
        points = [(0.33, 0.4), (0.23, 1.2), (0.21, 2.0), (0.34, 2.36)]
        for j in range(3):
            (r0, z0), (r1, z1) = points[j], points[j + 1]
            beam(f"conducto_energia_{k}{j}", (r0 * math.cos(a), r0 * math.sin(a), g + z0), (r1 * math.cos(a), r1 * math.sin(a), g + z1), 0.032, c["energy"], root)
    _hatch("compuerta", 0, -0.46, g + 0.02, 0.22, 0.4, c, root)
    # Aletas que la sujetan, en las esquinas.
    for k in range(4):
        a = math.pi / 2 * k + math.pi / 4
        beam(f"aleta_{k}", (0.74 * math.cos(a), 0.74 * math.sin(a), g), (0.3 * math.cos(a), 0.3 * math.sin(a), g + 0.9), 0.075, c["purple"], root, radius_top=0.03)
        ico(f"aleta_luz_{k}", 0.05, (0.74 * math.cos(a), 0.74 * math.sin(a), g + 0.06), c["light"], root)
    # Los anillos que flotan, más abiertos abajo.
    for k, (z, r) in enumerate(((1.12, 0.56), (1.6, 0.48), (2.04, 0.56))):
        ring(f"anillo_{k}", 0, 0, g + z, r, 0.055, c["purple_light"], root, pieces=16, alt=c["purple"])
        for j in range(4):
            a = math.pi / 2 * j + math.pi / 4 * (k % 2)
            ico(f"anillo_luz_{k}{j}", 0.045, (r * math.cos(a), r * math.sin(a), g + z + 0.05), c["light"], root)
    # Arriba: el plato con la faja del equipo, las tres puntas y la bola.
    _saucer("plato", 0, 0, g + 2.3, 0.66, 0.34, c, root, lights=8)
    for k in range(3):
        a = 2 * math.pi * k / 3 - math.pi / 4 + math.pi / 3
        points = [(0.46, 2.58), (0.64, 2.9), (0.56, 3.3), (0.34, 3.56)]
        for j in range(3):
            (r0, z0), (r1, z1) = points[j], points[j + 1]
            beam(f"punta_{k}{j}", (r0 * math.cos(a), r0 * math.sin(a), g + z0), (r1 * math.cos(a), r1 * math.sin(a), g + z1), 0.07 - 0.015 * j, c["purple"], root, radius_top=0.055 - 0.015 * j)
        ico(f"punta_luz_{k}", 0.05, (0.34 * math.cos(a), 0.34 * math.sin(a), g + 3.58), c["light"], root)
    ico("bola_energia", 0.34, (0, 0, g + 3.06), c["energy"], root)
    ico("bola_energia_viva", 0.17, (0.13, -0.17, g + 3.16), c["energy_in"], root)
    pennant("estandarte_f", 0, -0.6, g + 2.42, 0.3, 0.5, root)
    pennant("estandarte_l", 0.6, 0, g + 2.42, 0.3, 0.5, root, side="right")
    flag("bandera", -0.62, -0.66, 0.1, 1.4, c["plate"], c["light"], root)
    return _still


def _ribs(name, x, y, z, r, h, n, mat, root, spin=0.0, tube=0.026):
    """Nervios de una cúpula de radio `r` y alto `h`, del borde al remate."""
    for k in range(n):
        a = 2 * math.pi * k / n + math.radians(spin)
        for j in range(3):
            t0, t1 = j * math.pi / 6, (j + 1) * math.pi / 6
            p0 = (x + r * math.cos(t0) * math.cos(a), y + r * math.cos(t0) * math.sin(a), z + h * math.sin(t0))
            p1 = (x + r * math.cos(t1) * math.cos(a), y + r * math.cos(t1) * math.sin(a), z + h * math.sin(t1))
            beam(f"{name}_{k}{j}", p0, p1, tube, mat, root)


def _canopy(name, x, y, z, r, c, root, mat="purple_light", legs=3, spin=0.0):
    """Sombrilla de metal que flota sobre `legs` patas finas, con su borde y su luz."""
    lathe(f"{name}_techo", x, y, [(r, z), (r * 0.94, z + 0.05), (r * 0.5, z + 0.2), (0.05, z + 0.27)], c[mat], root, segments=14)
    lathe(f"{name}_borde", x, y, [(r * 1.01, z - 0.035), (r * 1.03, z + 0.015)], c["plate"], root, segments=14)
    ico(f"{name}_luz", 0.055, (x, y, z + 0.3), c["light"], root)
    for k in range(legs):
        a = 2 * math.pi * k / legs + math.radians(spin)
        beam(f"{name}_pata_{k}", (x + r * 0.8 * math.cos(a), y + r * 0.8 * math.sin(a), 0.14), (x + r * 0.72 * math.cos(a), y + r * 0.72 * math.sin(a), z + 0.03), 0.028, c["plate"], root)


def _ufo(name, x, y, z, s, c, root, pilot=False):
    """El platillo de los OCNO, aparcado y flotando."""
    lathe(f"{name}_panza", x, y, [(0.12 * s, z), (0.24 * s, z + 0.08 * s), (0.33 * s, z + 0.15 * s)], c["hull_dark"], root, segments=12)
    lathe(f"{name}_borde_equipo", x, y, [(0.335 * s, z + 0.14 * s), (0.335 * s, z + 0.19 * s)], c["team"], root, segments=12)
    lathe(f"{name}_disco", x, y, [(0.33 * s, z + 0.18 * s), (0.22 * s, z + 0.25 * s)], c["hull"], root, segments=12)
    dome(f"{name}_boveda", x, y, z + 0.24 * s, 0.18 * s, 0.17 * s, c["crystal"], root, segments=10, rings=3)
    ico(f"{name}_propulsor_energia", 0.09 * s, (x, y, z - 0.02 * s), c["energy_in"], root)
    for k in range(6):
        a = 2 * math.pi * k / 6 + 0.3
        ico(f"{name}_luz_{k}", 0.026 * s, (x + 0.28 * s * math.cos(a), y + 0.28 * s * math.sin(a), z + 0.23 * s), c["light"], root)


def _crate(name, x, y, z, s, c, root, spin=0.0, load="energy"):
    """Contenedor de metal con su ventana de energía."""
    turn(box(f"{name}_placas", (s, s, s * 0.8), (x, y, z + s * 0.4), c["hull"], root), z=spin)
    turn(box(f"{name}_franja_equipo", (s * 1.03, s * 1.03, s * 0.12), (x, y, z + s * 0.68), c["team"], root), z=spin)
    turn(box(f"{name}_{load}", (s * 0.56, s * 1.04, s * 0.26), (x, y, z + s * 0.34), c[load], root), z=spin)
    turn(box(f"{name}_{load}_l", (s * 1.04, s * 0.56, s * 0.26), (x, y, z + s * 0.34), c[load], root), z=spin)


def _console(name, x, y, z, c, root, spin=0.0):
    """Consola con la pantalla inclinada."""
    turn(box(f"{name}_placas", (0.3, 0.16, 0.24), (x, y, z + 0.12), c["hull"], root), z=spin)
    turn(box(f"{name}_pantalla_energia", (0.27, 0.14, 0.03), (x, y, z + 0.26), c["energy"], root), x=28, z=spin)
    turn(box(f"{name}_marco", (0.32, 0.18, 0.02), (x, y, z + 0.245), c["purple"], root), x=28, z=spin)


def storehouse(root):
    """Almacén sevix de 2 x 2: una bodega de contenedores bajo un techo curvo de metal, con el rayo tractor que levanta un tronco, los minerales en su campo de fuerza y los lingotes de oro."""
    c = _colors()
    wood = material("tronco_atrapado", srgb("#8a5a35"))
    cut = material("madera_corte", srgb("#d9a86a"))
    gold = material("oro_lingotes", srgb("#f2c53d"))
    g = _pad(c, root, 0.92)
    # El techo curvo, a lo largo de x, sobre cuatro postes.
    x0, x1, y, r, z = -0.54, 0.54, 0.2, 0.46, g + 0.72
    n = 6
    verts = []
    for t in (r, r - 0.07):
        for x in (x0, x1):
            for k in range(n + 1):
                a = math.pi * k / n
                verts.append((x, y - t * math.cos(a), z + 0.62 * t * math.sin(a)))
    m = n + 1
    faces = []
    for k in range(n):
        faces += [[k, m + k, m + k + 1, k + 1], [2 * m + k, 2 * m + k + 1, 3 * m + k + 1, 3 * m + k], [k, k + 1, 2 * m + k + 1, 2 * m + k], [m + k, 3 * m + k, 3 * m + k + 1, m + k + 1]]
    faces += [[0, 2 * m, 3 * m, m], [n, m + n, 3 * m + n, 2 * m + n]]
    poly("techo", verts, faces, c["purple_light"], root)
    for j, x in enumerate((x0, 0.0, x1)):
        for k in range(n):
            a0, a1 = math.pi * k / n, math.pi * (k + 1) / n
            beam(f"techo_costilla_{j}{k}", (x, y - 0.48 * math.cos(a0), z + 0.31 * math.sin(a0)), (x, y - 0.48 * math.cos(a1), z + 0.31 * math.sin(a1)), 0.035, c["purple"], root)
    for k, (a, b) in enumerate(((x0, y - 0.46), (x1, y - 0.46), (x1, y + 0.46), (x0, y + 0.46))):
        beam(f"poste_{k}", (a, b, 0.14), (a, b, z), 0.045, c["plate"], root)
        ico(f"poste_luz_{k}", 0.045, (a, b, z + 0.03), c["light"], root)
    for k, (a, b, h, s, load) in enumerate(((-0.36, 0.36, 0, 0.32, "energy"), (0.0, 0.38, 0, 0.32, "green"), (0.36, 0.36, 0, 0.32, "energy"), (-0.18, 0.38, 0.26, 0.3, "energy"), (0.2, 0.38, 0.26, 0.3, "green"))):
        _crate(f"contenedor_{k}", a, b, g + h, s, c, root, load=load)
    # El rayo tractor con su tronco, el mineral flotando y los lingotes.
    cylinder("tractor_base", 0.17, 0.07, (-0.42, -0.5, g + 0.035), c["purple"], root, segments=10)
    cylinder("tractor_energia", 0.12, 0.03, (-0.42, -0.5, g + 0.08), c["energy_in"], root, segments=10)
    turn(cylinder("tronco", 0.085, 0.5, (-0.42, -0.5, g + 0.36), wood, root, axis="X"), z=22)
    turn(cylinder("tronco_corte", 0.066, 0.515, (-0.42, -0.5, g + 0.36), cut, root, axis="X"), z=22)
    ring("tractor_aro_energia", -0.42, -0.5, g + 0.22, 0.13, 0.014, c["energy"], root, pieces=10)
    cylinder("campo_base", 0.18, 0.06, (0.58, -0.3, g + 0.03), c["purple"], root, segments=10)
    for k, (a, b, h, s) in enumerate(((0.0, 0.0, 0.18, 0.12), (0.09, 0.06, 0.32, 0.08), (-0.08, -0.04, 0.35, 0.07))):
        blob(f"roca_flota_{k}", 0.58 + a, -0.3 + b, g + h, s, s * 0.9, s * 0.8, c["sand"], root, 40 * k)
    ring("campo_aro_energia", 0.58, -0.3, g + 0.14, 0.18, 0.014, c["energy"], root, pieces=10)
    for k, (a, b, h) in enumerate(((0.02, -0.66, 0), (0.18, -0.66, 0), (0.1, -0.66, 0.06))):
        box(f"lingote_oro_{k}", (0.13, 0.08, 0.055), (a, b, g + 0.03 + h), gold, root)
    flag("bandera", -0.78, -0.1, 0.1, 1.5, c["plate"], c["light"], root)
    return _still


def granary(root):
    """Granero sevix de 2 x 2: un silo de cristal lleno de grano que brilla, dentro de un armazón de metal con anillos, con su cúpula, las tuberías que lo llenan, dos cápsulas de plantas y la cinta."""
    c = _colors()
    grain = material("grano", srgb("#f0c84a"))
    leaf = material("hojas_capsula", srgb("#6fc04a"))
    g = _pad(c, root, 0.92)
    x, y = -0.08, 0.2
    lathe("silo_basa", x, y, [(0.56, g), (0.54, g + 0.14), (0.46, g + 0.2)], c["hull"], root, segments=12)
    cylinder("silo_grano", 0.4, 0.72, (x, y, g + 0.54), grain, root, segments=12)
    for k in range(9):
        a = 2 * math.pi * k / 9 - 0.2
        ico(f"silo_brillo_{k}", 0.035, (x + 0.4 * math.cos(a), y + 0.4 * math.sin(a), g + 0.34 + 0.13 * (k % 4)), c["light"], root)
    for k in range(6):
        a = 2 * math.pi * k / 6 - 0.52
        beam(f"silo_costilla_{k}", (x + 0.44 * math.cos(a), y + 0.44 * math.sin(a), g + 0.16), (x + 0.44 * math.cos(a), y + 0.44 * math.sin(a), g + 0.94), 0.035, c["plate"], root)
    for k, z in enumerate((0.38, 0.66)):
        ring(f"silo_aro_{k}", x, y, g + z, 0.46, 0.032, c["purple"], root, pieces=14)
    lathe("silo_faja_equipo", x, y, [(0.5, g + 0.9), (0.5, g + 1.0)], c["team"], root, segments=14)
    dome("silo_boveda", x, y, g + 0.98, 0.49, 0.4, c["purple_light"], root, segments=14, rings=4)
    _ribs("silo_nervio", x, y, g + 0.98, 0.5, 0.41, 6, c["purple"], root, spin=-15)
    cylinder("silo_remate", 0.1, 0.08, (x, y, g + 1.4), c["plate"], root, segments=10)
    _antenna("antena", x, y, g + 1.42, 0.3, c, root, r=0.06)
    # La boca por donde sale el grano y la cinta que lo lleva.
    _hatch("boca", x, y - 0.52, g + 0.02, 0.24, 0.26, c, root)
    box("cinta_placas", (0.24, 0.42, 0.07), (x, y - 0.78, g + 0.045), c["plate"], root)
    for k in range(4):
        blob(f"cinta_grano_{k}", x + 0.03 * (-1) ** k, y - 0.64 - 0.09 * k, g + 0.1, 0.05, 0.045, 0.035, grain, root)
    # Las tuberías y las cápsulas con plantas.
    beam("tubo_1", (0.36, 0.42, g + 0.1), (0.66, 0.5, g + 0.1), 0.055, c["purple"], root)
    beam("tubo_2", (0.66, 0.5, g + 0.1), (0.66, 0.5, g + 0.6), 0.055, c["purple"], root)
    beam("tubo_3", (0.66, 0.5, g + 0.6), (0.34, 0.36, g + 0.82), 0.055, c["purple"], root)
    for k, (a, b) in enumerate(((0.62, -0.02), (0.52, -0.4))):
        cylinder(f"capsula_base_{k}", 0.15, 0.09, (a, b, g + 0.045), c["plate"], root, segments=10)
        cylinder(f"capsula_tallo_{k}", 0.02, 0.2, (a, b, g + 0.18), leaf, root, segments=5)
        for j, (p, q, h, r) in enumerate(((0.05, -0.05, 0.22, 0.06), (-0.06, 0.02, 0.27, 0.055), (0.03, 0.06, 0.32, 0.05), (0.0, -0.02, 0.36, 0.045))):
            ico(f"capsula_hojas_{k}{j}", r, (a + p, b + q, g + h), leaf, root)
        ring(f"capsula_aro_energia_{k}", a, b, g + 0.24, 0.14, 0.014, c["energy"], root, pieces=10)
        dome(f"capsula_tapa_{k}", a, b, g + 0.42, 0.14, 0.09, c["purple"], root, segments=10, rings=3)
        for j in range(3):
            t = 2 * math.pi * j / 3 + 0.5
            beam(f"capsula_poste_{k}{j}", (a + 0.13 * math.cos(t), b + 0.13 * math.sin(t), g + 0.08), (a + 0.13 * math.cos(t), b + 0.13 * math.sin(t), g + 0.43), 0.013, c["plate"], root)
    flag("bandera", -0.78, -0.1, 0.1, 1.5, c["plate"], c["light"], root)
    return _still


def farm(root):
    """Granja sevix de 2 x 2: cuatro bancales de cultivo de metal con luz morada y plantas azules y verdes en hileras, las cápsulas de brotes, el dron que las riega y las luces del borde."""
    c = _colors()
    leaf = material("hojas_azules", srgb("#4fb8a0"))
    leaf_light = material("hojas_claras", srgb("#a6e06a"))
    fruit = material("fruto_brillo", srgb("#ff9ad0"))
    soil = material("tierra_lila", srgb("#5b4a6a"))
    box("bandeja", (1.76, 1.76, 0.06), (0, 0, 0.03), c["hull_dark"], root)
    box("bandeja_borde_equipo", (1.78, 1.78, 0.025), (0, 0, 0.035), c["team"], root)
    n = 0
    for k, y in enumerate((-0.6, -0.2, 0.2, 0.6)):
        box(f"bancal_placas_{k}", (1.6, 0.3, 0.07), (0, y, 0.08), c["plate"], root)
        box(f"bancal_tierra_{k}", (1.54, 0.24, 0.03), (0, y, 0.115), soil, root)
        for j in range(7):
            x = -0.66 + 0.22 * j
            if k == 2 and j == 3:
                continue
            s = (1.0, 0.86, 1.08, 0.92)[n % 4] * (0.9 if k == 3 else 1.0)
            n += 1
            if k % 2 == 0:
                # Lechugas que brillan: tres coronas de hojas y un fruto.
                lathe(f"planta_hojas_{k}{j}", x, y, [(0.03, 0.12), (0.1 * s, 0.17), (0.07 * s, 0.2)], leaf, root, segments=6, spin=30 * j)
                lathe(f"planta_hojas_dentro_{k}{j}", x, y, [(0.03, 0.15), (0.065 * s, 0.22), (0.03, 0.235)], leaf_light, root, segments=6, spin=20 * j)
                ico(f"planta_fruto_brillo_{k}{j}", 0.03, (x, y, 0.245), fruit, root)
            else:
                # Bulbos altos, con la punta de energía.
                beam(f"bulbo_tallo_{k}{j}", (x, y, 0.12), (x + 0.02, y, 0.12 + 0.12 * s), 0.02, leaf_light, root)
                lathe(f"bulbo_{k}{j}", x + 0.02, y, [(0.02, 0.2 * s + 0.02), (0.055, 0.25 * s + 0.03), (0, 0.34 * s + 0.04)], c["energy"] if j % 2 else c["purple_light"], root, segments=6)
                for m, a in enumerate((0.06, -0.06)):
                    blob(f"bulbo_hoja_{k}{j}{m}", x + a, y - 0.02, 0.15, 0.06, 0.025, 0.02, leaf_light, root, 25 * (1 if m else -1))
    for k, y in enumerate((-0.4, 0.0, 0.4)):
        box(f"canal_energia_{k}", (1.5, 0.035, 0.012), (0, y, 0.066), c["energy"], root)
    for k, (x, y) in enumerate(((-0.84, -0.84), (0.0, -0.86), (0.84, -0.84), (0.86, 0.0), (0.84, 0.84))):
        beam(f"baliza_{k}", (x, y, 0.05), (x, y, 0.22), 0.02, c["plate"], root)
        ico(f"baliza_luz_{k}", 0.04, (x, y, 0.25), c["light"], root)
    # El dron de riego, en medio.
    lathe("dron", 0.0, 0.2, [(0.05, 0.56), (0.16, 0.62), (0.17, 0.66), (0.08, 0.73)], c["hull"], root, segments=12)
    lathe("dron_faja_equipo", 0.0, 0.2, [(0.175, 0.62), (0.175, 0.67)], c["team"], root, segments=12)
    dome("dron_boveda", 0.0, 0.2, 0.71, 0.08, 0.08, c["crystal"], root, segments=8, rings=3)
    lathe("dron_rayo_energia", 0.0, 0.2, [(0.1, 0.13), (0.035, 0.56)], c["energy_in"], root, segments=8)
    return _still


def dock(root):
    """Muelle sevix de 2 x 2: una plataforma que flota sobre cuatro motores de energía, con el hangar de cúpula, la grúa de imán que sube una cápsula, las balizas y las cajas de pescado."""
    c = _colors()
    fish = material("escamas_pescado", srgb("#9fd4c4"))
    for k, (x, y) in enumerate(((-0.6, -0.6), (0.6, -0.6), (0.6, 0.6), (-0.6, 0.6))):
        lathe(f"motor_{k}", x, y, [(0.1, -0.1), (0.2, 0.02), (0.2, 0.12)], c["purple"], root, segments=10)
        cylinder(f"motor_energia_{k}", 0.14, 0.05, (x, y, -0.09), c["energy_in"], root, segments=10)
    slab("cubierta", [(-0.8, -0.62), (-0.62, -0.8), (0.62, -0.8), (0.8, -0.62), (0.8, 0.62), (0.62, 0.8), (-0.62, 0.8), (-0.8, 0.62)], 0.1, 0.2, c["hull_dark"], root)
    slab("cubierta_borde_equipo", [(-0.82, -0.63), (-0.63, -0.82), (0.63, -0.82), (0.82, -0.63), (0.82, 0.63), (0.63, 0.82), (-0.63, 0.82), (-0.82, 0.63)], 0.13, 0.17, c["team"], root)
    slab("cubierta_suelo", [(-0.72, -0.56), (-0.56, -0.72), (0.56, -0.72), (0.72, -0.56), (0.72, 0.56), (0.56, 0.72), (-0.56, 0.72), (-0.72, 0.56)], 0.18, 0.22, c["plate"], root)
    slab("cubierta_dentro", polygon(8, 0.68, spin=22.5), 0.2, 0.23, c["hull"], root)
    g = 0.23
    x, y = -0.32, 0.3
    cylinder("hangar", 0.38, 0.22, (x, y, g + 0.11), c["hull"], root, segments=12)
    dome("hangar_boveda", x, y, g + 0.22, 0.37, 0.34, c["purple_light"], root, segments=14, rings=4)
    _ribs("hangar_nervio", x, y, g + 0.22, 0.38, 0.35, 6, c["purple"], root, spin=-15)
    _hatch("compuerta", x + 0.02, y - 0.38, g, 0.24, 0.26, c, root)
    _porthole("ojo", x + 0.38, y, g + 0.18, 0.085, c, root, side="right")
    _antenna("antena", x, y, g + 0.54, 0.36, c, root, r=0.055)
    # La grúa de imán.
    beam("grua_palo", (0.52, 0.4, g), (0.52, 0.4, g + 0.84), 0.045, c["plate"], root)
    beam("grua_brazo", (0.52, 0.46, g + 0.8), (0.46, -0.24, g + 0.88), 0.035, c["purple"], root)
    ico("grua_luz", 0.055, (0.52, 0.4, g + 0.88), c["light"], root)
    beam("grua_cable", (0.46, -0.2, g + 0.86), (0.46, -0.2, g + 0.62), 0.012, c["plate"], root)
    cylinder("grua_iman", 0.09, 0.06, (0.46, -0.2, g + 0.6), c["purple"], root, segments=10)
    lathe("grua_rayo_energia", 0.46, -0.2, [(0.11, g + 0.4), (0.05, g + 0.57)], c["energy_in"], root, segments=8)
    _pod("grua_capsula", 0.46, -0.2, g + 0.12, 0.09, c, root, liquid="energy")
    box("caja_placas", (0.34, 0.22, 0.11), (-0.16, -0.5, g + 0.055), c["plate"], root)
    for k in range(4):
        blob(f"pez_escamas_{k}", -0.28 + 0.08 * k, -0.5, g + 0.13, 0.03, 0.09, 0.03, fish, root, 10 * k)
    for k, (a, b) in enumerate(((-0.6, -0.56), (0.6, -0.6))):
        beam(f"baliza_{k}", (a, b, g - 0.02), (a, b, g + 0.24), 0.026, c["plate"], root)
        ico(f"baliza_luz_{k}", 0.055, (a, b, g + 0.28), c["light"], root)
    flag("bandera", 0.14, -0.66, g - 0.02, 1.3, c["plate"], c["light"], root, w=0.34, h=0.22)
    return _still


def wall(root):
    """Muralla sevix: una casilla de casco oscuro con placas claras, un conducto de energía a lo largo, la franja del equipo y emisores con luces en las esquinas."""
    c = _colors()
    box("bloque", (1.0, 1.0, 0.46), (0, 0, 0.23), c["hull"], root)
    box("basa", (1.014, 1.014, 0.1), (0, 0, 0.05), c["hull_dark"], root)
    box("conducto_energia", (1.012, 1.012, 0.055), (0, 0, 0.25), c["energy"], root)
    box("franja_equipo", (1.016, 1.016, 0.05), (0, 0, 0.38), c["team"], root)
    box("adarve_placas", (1.006, 1.006, 0.045), (0, 0, 0.475), c["plate"], root)
    box("adarve_dentro", (0.8, 0.8, 0.02), (0, 0, 0.5), c["hull_dark"], root)
    for k, (x, y) in enumerate(((-0.41, -0.41), (0.41, -0.41), (0.41, 0.41), (-0.41, 0.41))):
        lathe(f"emisor_{k}", x, y, [(0.1, 0.48), (0.08, 0.58), (0.05, 0.62)], c["purple"], root, segments=8)
        ico(f"emisor_luz_{k}", 0.06, (x, y, 0.65), c["light"], root)
    for k, a in enumerate((-0.25, 0.25)):
        box(f"placa_f{k}", (0.3, 0.02, 0.1), (a, -0.503, 0.16), c["purple"], root)
        box(f"placa_l{k}", (0.02, 0.3, 0.1), (0.503, a, 0.16), c["purple"], root)
    return _still


def gate(root):
    """Puerta sevix: cuatro pilones con bolas de energía, un arco de metal entre ellos y el paso abierto en los dos sentidos, con la luz azul en el suelo."""
    c = _colors()
    for k, (x, y) in enumerate(((-0.37, -0.37), (0.37, -0.37), (0.37, 0.37), (-0.37, 0.37))):
        lathe(f"pilon_{k}", x, y, [(0.18, 0.0), (0.18, 0.1), (0.13, 0.16), (0.12, 0.62), (0.16, 0.7), (0.16, 0.75)], c["hull"], root, segments=8, spin=22.5)
        cylinder(f"pilon_franja_equipo_{k}", 0.15, 0.06, (x, y, 0.5), c["team"], root, segments=10)
        cylinder(f"pilon_aro_energia_{k}", 0.14, 0.04, (x, y, 0.26), c["energy"], root, segments=10)
        ico(f"pilon_bola_energia_{k}", 0.1, (x, y, 0.84), c["energy"], root)
        ico(f"pilon_brillo_{k}", 0.045, (x + 0.04, y - 0.05, 0.88), c["energy_in"], root)
    for k, s in enumerate((-1, 1)):
        box(f"dintel_x_{k}", (0.6, 0.12, 0.1), (0, s * 0.39, 0.45), c["purple"], root)
        box(f"dintel_y_{k}", (0.12, 0.6, 0.1), (s * 0.39, 0, 0.45), c["purple"], root)
    box("adarve_placas", (0.7, 0.7, 0.05), (0, 0, 0.5), c["plate"], root)
    box("adarve_dentro", (0.54, 0.54, 0.02), (0, 0, 0.53), c["hull_dark"], root)
    box("umbral_energia", (0.4, 0.4, 0.02), (0, 0, 0.012), c["energy"], root)
    ico("dintel_luz_f", 0.05, (0, -0.46, 0.46), c["light"], root)
    ico("dintel_luz_l", 0.05, (0.46, 0, 0.46), c["light"], root)
    return _still


def market(root):
    """Mercado sevix de 3 x 3: la lonja estelar, con tres sombrillas de metal que cubren los mostradores de luz (frutas raras, cristales y cachivaches), el holograma del cambio en medio, las cápsulas y un robot tendero."""
    c = _colors()
    fruit = material("fruta_rosa", srgb("#ff8ac0"))
    lime = material("fruta_lima", srgb("#b4e85a"))
    gold = material("oro_fichas", srgb("#f2c53d"))
    g = _pad(c, root, 1.46)
    for n, (name, x, y, mat) in enumerate((("frutas", -0.72, 0.62, "purple_light"), ("cristales", 0.72, 0.62, "team"), ("trastos", 0.66, -0.66, "purple_light"))):
        _canopy(f"toldo_{name}", x, y, g + 0.82, 0.58, c, root, mat=mat, legs=3, spin=90)
        slab(f"mostrador_{name}", polygon(10, 0.36, x, y - 0.04), g, g + 0.26, c["hull"], root)
        slab(f"mostrador_{name}_energia", polygon(10, 0.375, x, y - 0.04), g + 0.17, g + 0.22, c["energy"], root)
        slab(f"mostrador_{name}_placas", polygon(10, 0.42, x, y - 0.04), g + 0.26, g + 0.3, c["plate"], root)
    for k in range(6):
        a = math.radians(-170 + 32 * k)
        ico(f"fruta_{k}", 0.075, (-0.72 + 0.27 * math.cos(a), 0.58 + 0.27 * math.sin(a), g + 0.36), fruit if k % 2 else lime, root)
    for k in range(4):
        a = math.radians(-150 + 40 * k)
        _crystal(f"gema_{k}", 0.72 + 0.26 * math.cos(a), 0.58 + 0.26 * math.sin(a), g + 0.3, 0.22 + 0.05 * (k % 2), 0.055, c, root)
    for k in range(3):
        a = math.radians(-140 + 50 * k)
        x, y = 0.66 + 0.25 * math.cos(a), -0.7 + 0.25 * math.sin(a)
        if k == 1:
            _antenna("trasto_antena", x, y, g + 0.3, 0.2, c, root, r=0.04)
            box("trasto_caja_placas", (0.13, 0.1, 0.09), (x, y, g + 0.345), c["purple"], root)
        else:
            ring(f"trasto_aro_{k}", x, y, g + 0.4, 0.075, 0.02, c["purple"], root, pieces=8, tilt=90)
            ico(f"trasto_energia_{k}", 0.04, (x, y, g + 0.4), c["energy"], root)
    # El holograma del cambio, en medio.
    hx, hy = -0.22, -0.26
    lathe("holo_base", hx, hy, [(0.3, g), (0.3, g + 0.08), (0.2, g + 0.14)], c["purple"], root, segments=12)
    cylinder("holo_energia", 0.18, 0.03, (hx, hy, g + 0.15), c["energy_in"], root, segments=12)
    ring("holo_aro_energia", hx, hy, g + 0.42, 0.22, 0.02, c["energy"], root, pieces=14, tilt=25, spin=20)
    lathe("holo_ficha_oro", hx, hy, [(0, g + 0.3), (0.1, g + 0.42), (0, g + 0.56)], gold, root, segments=6)
    # El tendero, un robot, y sus cajas y cápsulas.
    rx, ry = -0.86, -0.46
    lathe("robot_placas", rx, ry, [(0.06, g + 0.1), (0.15, g + 0.18), (0.16, g + 0.36), (0.08, g + 0.44)], c["plate"], root, segments=10)
    cylinder("robot_faja_equipo", 0.165, 0.05, (rx, ry, g + 0.3), c["team"], root, segments=10)
    ico("robot_energia", 0.07, (rx, ry, g + 0.08), c["energy_in"], root)
    dome("robot_cabeza", rx, ry, g + 0.46, 0.12, 0.13, c["hull"], root, segments=10, rings=3)
    box("robot_ojo_energia", (0.16, 0.05, 0.04), (rx + 0.03, ry - 0.09, g + 0.51), c["energy_in"], root)
    _antenna("robot_antena", rx, ry, g + 0.58, 0.14, c, root, r=0.035)
    for k, s in enumerate((-1, 1)):
        beam(f"robot_brazo_{k}", (rx + s * 0.15, ry, g + 0.32), (rx + s * 0.2, ry - 0.14, g + 0.24), 0.026, c["purple"], root)
    for k, (x, y, h) in enumerate(((-0.62, -1.02, 0), (-0.32, -1.08, 0), (-0.47, -1.04, 0.22))):
        _crate(f"caja_{k}", x, y, g + h, 0.27, c, root, spin=8 * k, load="green" if k == 1 else "energy")
    _pod("capsula_1", 1.18, 0.06, g, 0.11, c, root)
    _pod("capsula_2", 1.18, -0.2, g, 0.11, c, root, liquid="energy")
    flag("bandera", -1.2, -0.1, 0.1, 2.0, c["plate"], c["light"], root, w=0.44, h=0.28)
    return _still


def archery_range(root):
    """Campo de tiro sevix de 3 x 3: la galería de rayos, con tres dianas de energía que flotan en aros delante de un muro curvo, los puestos con pistolas, las esferas de los Orbitales y la torreta de control."""
    c = _colors()
    red = material("luz_roja", srgb("#ff6a5a"))
    g = _pad(c, root, 1.46)
    # El muro curvo del fondo.
    for k in range(7):
        a = math.radians(35 + 110 * k / 6)
        x, y = 1.2 * math.cos(a), -0.1 + 1.26 * math.sin(a)
        turn(box(f"muro_{k}", (0.44, 0.12, 0.84), (x, y, g + 0.42), c["hull"], root), z=math.degrees(a) - 90)
        turn(box(f"muro_energia_{k}", (0.445, 0.13, 0.05), (x, y, g + 0.62), c["energy"], root), z=math.degrees(a) - 90)
        turn(box(f"muro_borde_{k}", (0.46, 0.15, 0.06), (x, y, g + 0.85), c["purple"], root), z=math.degrees(a) - 90)
        if k % 2 == 0:
            ico(f"muro_luz_{k}", 0.055, (x, y, g + 0.92), c["light"], root)
    # Las dianas: aros de pie con el centro encendido, sobre su base.
    for k, (x, y, r) in enumerate(((-0.66, 0.56, 0.27), (0.0, 0.72, 0.31), (0.66, 0.56, 0.27))):
        z = g + 0.56
        cylinder(f"diana_base_{k}", 0.17, 0.07, (x, y, g + 0.035), c["purple"], root, segments=10)
        lathe(f"diana_rayo_energia_{k}", x, y, [(0.1, g + 0.07), (0.03, g + 0.22)], c["energy_in"], root, segments=8)
        ring(f"diana_aro_{k}", x, y, z, r, 0.04, c["plate"], root, pieces=14, tilt=90)
        cylinder(f"diana_energia_{k}", r * 0.86, 0.04, (x, y, z), c["energy"], root, segments=14, axis="Y")
        cylinder(f"diana_medio_{k}", r * 0.6, 0.055, (x, y, z), c["hull_dark"], root, segments=14, axis="Y")
        cylinder(f"diana_centro_energia_{k}", r * 0.4, 0.07, (x, y, z), c["energy_in"], root, segments=12, axis="Y")
        cylinder(f"diana_punto_luz_{k}", r * 0.18, 0.09, (x, y, z), red, root, segments=8, axis="Y")
    # El rayo que da en la del medio, desde el puesto.
    beam("disparo_energia", (0.02, -0.56, g + 0.42), (0.0, 0.66, g + 0.56), 0.022, c["energy_in"], root)
    for k, x in enumerate((-0.62, 0.02, 0.66)):
        box(f"puesto_{k}", (0.34, 0.16, 0.32), (x, -0.76, g + 0.16), c["hull"], root)
        box(f"puesto_franja_equipo_{k}", (0.35, 0.17, 0.06), (x, -0.76, g + 0.25), c["team"], root)
        box(f"puesto_placas_{k}", (0.4, 0.22, 0.04), (x, -0.76, g + 0.34), c["plate"], root)
        beam(f"pistola_{k}", (x, -0.8, g + 0.41), (x, -0.56, g + 0.42), 0.032, c["purple"], root)
        ico(f"pistola_energia_{k}", 0.04, (x, -0.55, g + 0.42), c["energy"], root)
        box(f"pistola_mango_{k}", (0.03, 0.05, 0.08), (x, -0.8, g + 0.38), c["hull_dark"], root)
        box(f"raya_luz_{k}", (0.42, 0.03, 0.012), (x, -0.46, g + 0.008), c["light"], root)
    # Las esferas de los Orbitales, girando en su anillo, y la consola.
    ox, oy = -1.04, -0.36
    cylinder("orbita_base", 0.15, 0.06, (ox, oy, g + 0.03), c["purple"], root, segments=10)
    ico("orbita_energia", 0.11, (ox, oy, g + 0.42), c["energy"], root)
    ring("orbita_aro", ox, oy, g + 0.42, 0.24, 0.014, c["plate"], root, pieces=12, tilt=20)
    for k, a in enumerate((-60, 120)):
        t = math.radians(a)
        ico(f"orbita_bola_{k}", 0.065, (ox + 0.24 * math.cos(t), oy + 0.24 * math.sin(t) * 0.94, g + 0.42 + 0.08 * math.sin(t)), c["purple_light"], root)
    _console("consola", 0.98, -0.42, g, c, root, spin=35)
    _pod("capsula", 1.18, 0.0, g, 0.11, c, root, liquid="energy")
    flag("bandera", -1.12, 0.44, 0.1, 2.0, c["plate"], c["light"], root, w=0.44, h=0.28)
    return _still


def stable(root):
    """Establo sevix de 3 x 3: el hangar de los platillos, un garaje en media cúpula con la boca abierta y dos naves de los OCNO flotando sobre sus pistas de energía, la manguera de carga, las lanzas y la torre de luces."""
    c = _colors()
    g = _pad(c, root, 1.46)
    # El garaje: media cúpula abierta por delante.
    x, y, r, h = -0.06, 0.52, 0.94, 0.94
    n, m = 12, 5
    verts = []
    for rr, hh in ((r, h), (r * 0.88, h * 0.88)):
        for j in range(m + 1):
            t = math.pi / 2 * j / m
            for k in range(n + 1):
                a = math.radians(-14 + 208 * k / n)
                verts.append((x + rr * math.cos(t) * math.cos(a), y + rr * 0.74 * math.cos(t) * math.sin(a), g + hh * math.sin(t)))
    w = n + 1
    inner = (m + 1) * w
    faces = []
    for j in range(m):
        for k in range(n):
            a = j * w + k
            faces += [[a, a + 1, a + w + 1, a + w], [inner + a, inner + a + w, inner + a + w + 1, inner + a + 1]]
        for k in (0, n):
            a = j * w + k
            quad = [a, a + w, inner + a + w, inner + a]
            faces.append(quad if k == 0 else quad[::-1])
    poly("garaje", verts, faces, c["purple_light"], root)
    for side, k in enumerate((0, n)):
        for j in range(m):
            t0, t1 = math.pi / 2 * j / m, math.pi / 2 * (j + 1) / m
            a = math.radians(-14 + 208 * k / n)
            p = [(x + r * 0.95 * math.cos(t) * math.cos(a), y + r * 0.7 * math.cos(t) * math.sin(a), g + h * 0.96 * math.sin(t)) for t in (t0, t1)]
            beam(f"garaje_boca_{side}{j}", p[0], p[1], 0.055, c["purple"], root)
    for k in range(1, 6):
        a = math.radians(-14 + 208 * k / 6)
        for j in range(3):
            t0, t1 = j * math.pi / 6, (j + 1) * math.pi / 6
            p = [(x + r * 1.01 * math.cos(t) * math.cos(a), y + r * 0.75 * math.cos(t) * math.sin(a), g + h * 1.01 * math.sin(t)) for t in (t0, t1)]
            beam(f"garaje_nervio_{k}{j}", p[0], p[1], 0.032, c["purple"], root)
    slab("garaje_suelo_energia", polygon(14, 0.6, x, y - 0.02), g - 0.01, g + 0.014, c["energy"], root)
    slab("garaje_suelo_dentro", polygon(14, 0.52, x, y - 0.02), g, g + 0.02, c["hull_dark"], root)
    cylinder("garaje_remate", 0.13, 0.08, (x, y, g + h + 0.01), c["plate"], root, segments=10)
    _antenna("antena_1", x - 0.05, y, g + h, 0.42, c, root, lean=-0.13, r=0.06)
    _antenna("antena_2", x + 0.05, y, g + h, 0.42, c, root, lean=0.13, r=0.06)
    _ufo("platillo_1", x, y - 0.08, g + 0.3, 1.1, c, root)
    # La otra nave, en su pista, cargando.
    px, py = -0.5, -0.76
    slab("pista_energia", polygon(14, 0.42, px, py), g - 0.01, g + 0.014, c["energy"], root)
    slab("pista_dentro", polygon(14, 0.34, px, py), g, g + 0.02, c["hull_dark"], root)
    _ufo("platillo_2", px, py, g + 0.34, 1.16, c, root)
    box("surtidor", (0.2, 0.2, 0.5), (0.26, -0.72, g + 0.25), c["hull"], root)
    box("surtidor_energia", (0.12, 0.21, 0.2), (0.26, -0.72, g + 0.32), c["energy"], root)
    box("surtidor_tapa_placas", (0.24, 0.24, 0.05), (0.26, -0.72, g + 0.52), c["plate"], root)
    ico("surtidor_luz", 0.05, (0.26, -0.72, g + 0.58), c["light"], root)
    beam("manguera_1", (0.16, -0.74, g + 0.3), (0.0, -0.76, g + 0.12), 0.026, c["purple"], root)
    beam("manguera_2", (0.0, -0.76, g + 0.12), (-0.22, -0.76, g + 0.34), 0.026, c["purple"], root)
    # Las lanzas en su soporte y las cápsulas.
    box("armero_placas", (0.08, 0.56, 0.08), (1.06, -0.36, g + 0.34), c["plate"], root)
    for k, b in enumerate((-0.54, -0.36, -0.18)):
        beam(f"lanza_{k}", (1.14, b, g), (1.06, b, g + 0.62), 0.018, c["purple"], root)
        lathe(f"lanza_energia_{k}", 1.05, b, [(0.035, g + 0.62), (0, g + 0.82)], c["energy"], root, segments=6)
    _pod("capsula_1", 0.72, -0.98, g, 0.11, c, root)
    _pod("capsula_2", 0.96, -0.84, g, 0.11, c, root, liquid="energy")
    flag("bandera", -1.16, 0.16, 0.1, 2.1, c["plate"], c["light"], root, w=0.44, h=0.28)
    return _still


def smithy(root):
    """Herrería sevix de 3 x 3: el reactor de forja, una bola de plasma presa entre tres brazos y anillos, con los brazos robot que martillean una hoja de energía, la mesa de imanes, los moldes y el taller de cúpula baja."""
    c = _colors()
    hot = material("brillo_caliente", srgb("#ff9a4a"))
    g = _pad(c, root, 1.46)
    # El reactor.
    x, y = -0.56, 0.56
    lathe("reactor_basa", x, y, [(0.62, g), (0.6, g + 0.14), (0.42, g + 0.26), (0.36, g + 0.4)], c["hull"], root, segments=12)
    cylinder("reactor_faja_equipo", 0.625, 0.06, (x, y, g + 0.1), c["team"], root, segments=16)
    ico("reactor_brillo", 0.36, (x, y, g + 0.92), hot, root)
    ico("reactor_brillo_vivo", 0.2, (x + 0.14, y - 0.19, g + 1.02), c["light"], root)
    for k in range(3):
        a = 2 * math.pi * k / 3 + math.radians(30)
        pts = [(0.4, 0.3), (0.64, 0.66), (0.6, 1.18), (0.3, 1.52)]
        for j in range(3):
            (r0, z0), (r1, z1) = pts[j], pts[j + 1]
            beam(f"reactor_brazo_{k}{j}", (x + r0 * math.cos(a), y + r0 * math.sin(a), g + z0), (x + r1 * math.cos(a), y + r1 * math.sin(a), g + z1), 0.085 - 0.015 * j, c["purple"], root, radius_top=0.07 - 0.015 * j)
        ico(f"reactor_luz_{k}", 0.06, (x + 0.29 * math.cos(a), y + 0.29 * math.sin(a), g + 1.55), c["light"], root)
    ring("reactor_aro_1", x, y, g + 0.92, 0.5, 0.035, c["plate"], root, pieces=16, tilt=18, spin=25)
    ring("reactor_aro_2", x, y, g + 0.92, 0.46, 0.03, c["purple_light"], root, pieces=16, tilt=-35, spin=70)
    # El taller, bajo, a la derecha.
    tx, ty = 0.68, 0.58
    cylinder("taller", 0.52, 0.34, (tx, ty, g + 0.17), c["hull"], root, segments=12)
    lathe("taller_faja_equipo", tx, ty, [(0.535, g + 0.26), (0.535, g + 0.33)], c["team"], root, segments=16)
    dome("taller_boveda", tx, ty, g + 0.34, 0.5, 0.32, c["purple_light"], root, segments=14, rings=4)
    _ribs("taller_nervio", tx, ty, g + 0.34, 0.51, 0.33, 6, c["purple"], root, spin=-15)
    _hatch("compuerta", tx, ty - 0.51, g, 0.3, 0.32, c, root)
    _porthole("ojo", tx + 0.51, ty, g + 0.2, 0.1, c, root, side="right")
    lathe("chimenea", tx - 0.1, ty + 0.1, [(0.1, g + 0.56), (0.08, g + 0.86), (0.12, g + 0.92)], c["plate"], root, segments=8)
    ico("chimenea_energia", 0.08, (tx - 0.1, ty + 0.1, g + 0.95), c["energy"], root)
    # La mesa de forja: el yunque de imanes, la hoja que flota y los dos brazos.
    fx, fy = 0.1, -0.56
    lathe("yunque", fx, fy, [(0.24, g), (0.2, g + 0.08), (0.16, g + 0.24), (0.28, g + 0.32), (0.28, g + 0.36)], c["hull"], root, segments=8, spin=22.5)
    cylinder("yunque_energia", 0.2, 0.02, (fx, fy, g + 0.37), c["energy_in"], root, segments=10)
    box("hoja_brillo", (0.44, 0.07, 0.035), (fx, fy, g + 0.46), hot, root)
    box("hoja_mango", (0.12, 0.05, 0.05), (fx - 0.27, fy, g + 0.46), c["purple"], root)
    for k, s in enumerate((-1, 1)):
        bx = fx + s * 0.44
        cylinder(f"brazo_base_{k}", 0.12, 0.1, (bx, fy + 0.12, g + 0.05), c["plate"], root, segments=10)
        beam(f"brazo_a{k}", (bx, fy + 0.12, g + 0.08), (bx + s * 0.08, fy + 0.12, g + 0.56), 0.045, c["purple"], root)
        ico(f"brazo_codo_{k}", 0.07, (bx + s * 0.08, fy + 0.12, g + 0.56), c["plate"], root)
        beam(f"brazo_b{k}", (bx + s * 0.08, fy + 0.12, g + 0.56), (fx + s * 0.1, fy, g + 0.7), 0.038, c["purple"], root)
        cylinder(f"brazo_martillo_{k}", 0.055, 0.12, (fx + s * 0.1, fy, g + 0.64), c["plate"], root, segments=8)
    beam("conducto_brillo", (-0.36, 0.06, g + 0.02), (-0.04, -0.34, g + 0.02), 0.035, hot, root)
    # Las piezas terminadas: escudos hexagonales y lanzas, y los contenedores de mineral.
    for k, px in enumerate((-1.02, -0.72)):
        _shield(f"escudo_{k}", px, -0.62, g, c, root)
    _crate("mineral", 0.96, -0.62, g, 0.3, c, root, spin=10)
    for k, (a, b, s) in enumerate(((0.9, -0.62, 0.09), (1.02, -0.66, 0.08), (0.98, -0.54, 0.08))):
        blob(f"mineral_roca_{k}", a, b, g + 0.28, s, s, s * 0.8, c["sand"], root, 50 * k)
    _console("consola", -0.5, -1.04, g, c, root, spin=-14)
    flag("bandera", -1.2, -0.08, 0.1, 2.1, c["plate"], c["light"], root, w=0.44, h=0.28)
    return _still


def _shield(name, x, y, z, c, root):
    """Escudo hexagonal de energía en su soporte, de pie."""
    r = 0.2
    outline = [(x + r * math.cos(math.pi / 3 * k + math.pi / 6), z + 0.3 + r * math.sin(math.pi / 3 * k + math.pi / 6)) for k in range(6)]
    beam(f"{name}_soporte", (x, y + 0.08, z), (x, y + 0.04, z + 0.3), 0.024, c["plate"], root)
    verts = [(a, y - o, b) for o in (0.0, 0.04) for a, b in outline] + [(x, y - 0.07, z + 0.3)]
    faces = [[k, 6 + k, 6 + (k + 1) % 6, (k + 1) % 6] for k in range(6)] + [[6 + k, 12, 6 + (k + 1) % 6] for k in range(6)] + [[5, 4, 3, 2], [5, 2, 1, 0]]
    poly(f"{name}_metal", verts, faces, c["purple"], root)
    ico(f"{name}_energia", 0.055, (x, y - 0.07, z + 0.3), c["energy_in"], root)


def temple(root):
    """Templo sevix de 3 x 3: el santuario de la nebulosa, una esfera de estrellas que flota entre anillos sobre una pila de luz, con las gradas de metal, seis obeliscos inclinados que la señalan y las cápsulas de curación."""
    c = _colors()
    nebula = material("energia_nebulosa", srgb("#7a6ae0"))
    nebula_light = material("brillo_nebulosa", srgb("#e59af0"))
    g = _pad(c, root, 1.46)
    x, y = 0.0, 0.1
    for k, (r, z) in enumerate(((1.04, 0.1), (0.86, 0.2), (0.68, 0.3))):
        slab(f"grada_{k}", polygon(12, r, x, y, 15), g + z - 0.1, g + z, c["plate"] if k % 2 else c["hull"], root)
        slab(f"grada_energia_{k}", polygon(12, r * 1.006, x, y, 15), g + z - 0.045, g + z - 0.02, c["energy"], root)
    p = g + 0.3
    # Los obeliscos, que se inclinan hacia la esfera.
    for k in range(6):
        a = 2 * math.pi * k / 6 + math.radians(30)
        ca, sa = math.cos(a), math.sin(a)
        tall = 1.0 if sa > -0.2 else 0.62
        beam(f"obelisco_{k}", (x + 0.94 * ca, y + 0.94 * sa, g + 0.06), (x + 0.8 * ca, y + 0.8 * sa, g + 0.1 + tall), 0.11, c["purple"], root, segments=4, radius_top=0.05)
        ico(f"obelisco_luz_{k}", 0.06, (x + 0.79 * ca, y + 0.79 * sa, g + 0.16 + tall), c["light"], root)
        box(f"obelisco_energia_{k}", (0.05, 0.05, tall * 0.4), (x + 0.94 * ca - 0.07 * ca, y + 0.94 * sa - 0.11, g + 0.12 + tall * 0.42), c["energy"], root)
    # La pila de luz y la esfera con sus anillos.
    lathe("pila", x, y, [(0.3, p), (0.2, p + 0.1), (0.2, p + 0.2), (0.4, p + 0.32), (0.42, p + 0.38)], c["hull"], root, segments=12)
    cylinder("pila_faja_equipo", 0.43, 0.06, (x, y, p + 0.34), c["team"], root, segments=16)
    cylinder("pila_energia", 0.36, 0.02, (x, y, p + 0.385), c["energy_in"], root, segments=14)
    lathe("rayo_energia", x, y, [(0.2, p + 0.38), (0.08, p + 0.66)], c["energy_in"], root, segments=10)
    z = p + 1.08
    ico("nebulosa_energia", 0.42, (x, y, z), nebula, root)
    for k, (a, b, h, r) in enumerate(((0.2, -0.24, 0.16, 0.16), (-0.12, -0.32, -0.06, 0.13), (0.3, -0.1, -0.12, 0.12), (0.02, -0.2, 0.3, 0.13), (0.32, 0.1, 0.18, 0.11))):
        ico(f"nebulosa_brillo_{k}", r, (x + a, y + b, z + h), nebula_light if k % 2 else c["energy"], root)
    for k, (a, b, h) in enumerate(((0.1, -0.4, 0.12), (0.34, -0.24, 0.06), (0.22, -0.3, -0.22), (-0.2, -0.36, 0.14), (0.4, -0.06, 0.22), (0.12, -0.3, 0.32))):
        ico(f"nebulosa_estrella_luz_{k}", 0.032, (x + a, y + b, z + h), c["light"], root)
    ring("anillo_1", x, y, z, 0.66, 0.035, c["plate"], root, pieces=20, tilt=22, spin=30, alt=c["purple_light"])
    ring("anillo_2", x, y, z, 0.58, 0.03, c["purple"], root, pieces=20, tilt=-50, spin=65)
    # La escalera, los estandartes y las cápsulas de curación.
    for k in range(3):
        box(f"escalon_placas_{k}", (0.5, 0.14, 0.1 * (k + 1)), (x, y - 1.12 + 0.13 * k, g + 0.05 * (k + 1)), c["plate"], root)
    for k, s in enumerate((-1, 1)):
        beam(f"poste_{k}", (s * 0.44, -1.1, g), (s * 0.44, -1.1, g + 0.84), 0.028, c["plate"], root)
        ico(f"poste_luz_{k}", 0.06, (s * 0.44, -1.1, g + 0.88), c["light"], root)
        pennant(f"poste_estandarte_{k}", s * 0.44, -1.13, g + 0.78, 0.24, 0.52, root)
    for k, (a, b) in enumerate(((1.02, -0.78), (-1.02, -0.78))):
        _pod(f"capsula_{k}", a, b, g, 0.14, c, root)
    flag("bandera", 1.24, -0.4, 0.1, 2.0, c["plate"], c["light"], root, w=0.44, h=0.28)
    return _still


def siege_workshop(root):
    """Taller de asedio sevix de 3 x 3: la bahía de ensamblaje, con dos arcos de metal y la grúa que baja una pieza, el cañón de plasma a medio montar sobre su base que flota, los brazos robot, las bobinas y los asteroides para tirar."""
    c = _colors()
    g = _pad(c, root, 1.46)
    # Los dos arcos, uno detrás del otro, unidos por las vigas y el techo del fondo.
    for j, y in enumerate((0.1, 0.84)):
        n = 10
        pts = [(1.0 * math.cos(math.pi * k / n), 1.24 * math.sin(math.pi * k / n)) for k in range(n + 1)]
        for k in range(n):
            beam(f"arco_{j}{k}", (pts[k][0], y, g + pts[k][1]), (pts[k + 1][0], y, g + pts[k + 1][1]), 0.08, c["purple"] if k % 2 else c["purple_light"], root)
        for k in (2, 5, 8):
            ico(f"arco_luz_{j}{k}", 0.055, (pts[k][0] * 1.06, y, g + pts[k][1] * 1.06), c["light"], root)
    n = 5
    verts = []
    for t in (0, 0.05):
        for y in (0.1, 0.84):
            for k in range(n + 1):
                a = math.radians(52 + 128 * k / n)
                verts.append(((1.02 - t) * math.cos(a), y, g + (1.26 - t) * math.sin(a)))
    m = n + 1
    faces = []
    for k in range(n):
        faces += [[k, k + 1, m + k + 1, m + k], [2 * m + k, 3 * m + k, 3 * m + k + 1, 2 * m + k + 1], [k, 2 * m + k, 2 * m + k + 1, k + 1], [m + k, m + k + 1, 3 * m + k + 1, 3 * m + k]]
    faces += [[0, m, 3 * m, 2 * m], [n, 2 * m + n, 3 * m + n, m + n]]
    poly("techo_casco", verts, faces, c["hull"], root)
    box("techo_faja_equipo", (0.44, 0.76, 0.03), (-0.1, 0.47, g + 1.265), c["team"], root)
    # La grúa que baja una pieza desde la viga.
    beam("viga", (0.34, 0.04, g + 1.2), (0.34, 0.88, g + 1.2), 0.05, c["plate"], root)
    beam("grua_cable", (0.34, 0.24, g + 1.18), (0.34, 0.24, g + 0.98), 0.014, c["plate"], root)
    cylinder("grua_iman", 0.12, 0.07, (0.34, 0.24, g + 0.96), c["purple"], root, segments=10)
    # El cañón de plasma, sobre su base que flota.
    kx, ky = 0.3, -0.18
    lathe("base", kx, ky, [(0.2, g + 0.12), (0.44, g + 0.24), (0.46, g + 0.32), (0.3, g + 0.4)], c["hull"], root, segments=12)
    lathe("base_faja_equipo", kx, ky, [(0.465, g + 0.25), (0.465, g + 0.32)], c["team"], root, segments=14)
    cylinder("base_energia", 0.24, 0.05, (kx, ky, g + 0.1), c["energy_in"], root, segments=12)
    ico("canon_giro", 0.2, (kx, ky, g + 0.5), c["purple"], root)
    beam("canon_tubo", (kx, ky + 0.3, g + 0.42), (kx, ky - 0.62, g + 0.78), 0.115, c["plate"], root, segments=10, radius_top=0.09)
    for k in range(3):
        t = 0.36 + 0.2 * k
        q = (kx, ky + 0.3 - 0.92 * t, g + 0.42 + 0.36 * t)
        turn(cylinder(f"canon_aro_energia_{k}", 0.135, 0.05, q, c["energy"], root, segments=10), x=90 - 21)
    ico("canon_boca_energia", 0.11, (kx, ky - 0.65, g + 0.79), c["energy_in"], root)
    # Los brazos robot que lo montan.
    for k, (bx, by, s) in enumerate(((-0.42, -0.24, 1), (0.98, -0.2, -1))):
        cylinder(f"brazo_base_{k}", 0.15, 0.12, (bx, by, g + 0.06), c["plate"], root, segments=10)
        beam(f"brazo_a{k}", (bx, by, g + 0.1), (bx - s * 0.06, by, g + 0.72), 0.055, c["purple"], root)
        ico(f"brazo_codo_{k}", 0.085, (bx - s * 0.06, by, g + 0.72), c["plate"], root)
        beam(f"brazo_b{k}", (bx - s * 0.06, by, g + 0.72), (bx + s * 0.42, by, g + 0.72), 0.045, c["purple"], root)
        ico(f"brazo_chispa_luz_{k}", 0.055, (bx + s * 0.46, by, g + 0.7), c["light"], root)
    # Bobinas, asteroides y contenedores.
    for k, (a, b) in enumerate(((-1.06, -0.36), (-1.02, -0.74))):
        cylinder(f"bobina_{k}", 0.08, 0.46, (a, b, g + 0.23), c["plate"], root, segments=8)
        for j in range(3):
            ring(f"bobina_aro_energia_{k}{j}", a, b, g + 0.12 + 0.12 * j, 0.12, 0.024, c["energy"], root, pieces=8)
        ico(f"bobina_luz_{k}", 0.06, (a, b, g + 0.5), c["light"], root)
    for k, (a, b, h, r) in enumerate(((-0.5, -1.02, 0, 0.14), (-0.22, -1.1, 0, 0.13), (-0.34, -0.88, 0, 0.13), (-0.36, -1.0, 0.18, 0.12))):
        blob(f"roca_asteroide_{k}", a, b, g + r * 0.85 + h, r, r * 0.95, r * 0.9, c["sand"], root, 37 * k)
    _crate("caja_1", 0.94, -0.72, g, 0.3, c, root, spin=12)
    _crate("caja_2", 0.7, -1.0, g, 0.27, c, root, spin=-10, load="green")
    _console("consola", -0.62, 0.42, g, c, root, spin=-20)
    flag("bandera", -1.22, 0.3, 0.1, 2.0, c["plate"], c["light"], root, w=0.44, h=0.28)
    return _still


def fortress(root):
    """Fortaleza sevix de 4 x 4: la estación de guerra, una plataforma octogonal con murallas de casco y conductos de energía, cuatro torretas con bolas que disparan, la compuerta enorme y, en medio, la torre de mando con su platillo, el anillo gigante y el cristal que lo mueve todo."""
    c = _colors()
    k8 = math.cos(math.pi / 8)
    slab("plataforma", polygon(8, 1.9 / k8, spin=22.5), 0, 0.14, c["hull_dark"], root)
    slab("plataforma_borde_equipo", polygon(8, 1.915 / k8, spin=22.5), 0.045, 0.095, c["team"], root)
    slab("plataforma_aro", polygon(8, 1.8 / k8, spin=22.5), 0.12, 0.165, c["plate"], root)
    slab("plataforma_suelo", polygon(8, 1.72 / k8, spin=22.5), 0.14, 0.18, c["hull"], root)
    g = 0.18
    # La muralla: ocho lienzos inclinados con su conducto de energía.
    corners = polygon(8, 1.5 / k8, spin=22.5)
    tops = polygon(8, 1.38 / k8, spin=22.5)
    for k in range(8):
        a, b, ta, tb = corners[k], corners[(k + 1) % 8], tops[k], tops[(k + 1) % 8]
        mid = math.degrees(math.atan2(a[1] + b[1], a[0] + b[0]))
        front = abs(mid + 90) < 5
        inner = 0.86
        verts = [(*a, g), (*b, g), (tb[0], tb[1], g + 0.8), (ta[0], ta[1], g + 0.8), (a[0] * inner, a[1] * inner, g), (b[0] * inner, b[1] * inner, g), (tb[0] * inner, tb[1] * inner, g + 0.8), (ta[0] * inner, ta[1] * inner, g + 0.8)]
        poly(f"muro_{k}", verts, [[0, 1, 2, 3], [5, 4, 7, 6], [3, 2, 6, 7], [0, 3, 7, 4], [1, 5, 6, 2]], c["hull"] if k % 2 else c["purple"], root)
        for j, (z, tube, mat) in enumerate(((0.34, 0.045, "energy"), (0.8, 0.06, "plate"))):
            if front and j == 0:
                continue
            t = z / 0.8
            p0 = (a[0] + (ta[0] - a[0]) * t, a[1] + (ta[1] - a[1]) * t, g + z)
            p1 = (b[0] + (tb[0] - b[0]) * t, b[1] + (tb[1] - b[1]) * t, g + z)
            beam(f"muro_{mat if mat != 'energy' else 'energia'}_{k}{j}", p0, p1, tube, c[mat], root)
        for j in (0.25, 0.5, 0.75):
            ico(f"muro_luz_{k}{int(j * 100)}", 0.05, (ta[0] + (tb[0] - ta[0]) * j, ta[1] + (tb[1] - ta[1]) * j, g + 0.88), c["light"], root)
        beam(f"muro_esquina_{k}", (*a, g), (ta[0], ta[1], g + 0.86), 0.09, c["purple_light"], root)
    for k, t in enumerate((-0.32, 0.32)):
        pennant(f"muro_estandarte_{k}", 1.47, t, g + 0.74, 0.28, 0.5, root, side="right")
    _hatch("muro_compuerta_l", 1.46, 0.0, g, 0.3, 0.44, c, root, side="right")
    # La compuerta de delante.
    box("compuerta_cuerpo", (1.04, 0.44, 0.98), (0, -1.4, g + 0.49), c["hull"], root)
    cylinder("compuerta_arco", 0.42, 0.46, (0, -1.4, g + 0.76), c["purple"], root, segments=14, axis="Y")
    _hatch("compuerta", 0, -1.62, g, 0.56, 0.74, c, root)
    box("rampa", (0.7, 0.34, 0.06), (0, -1.78, g - 0.02), c["plate"], root)
    for k, s in enumerate((-1, 1)):
        pennant(f"compuerta_estandarte_{k}", s * 0.43, -1.64, g + 0.92, 0.15, 0.56, root)
        ico(f"compuerta_luz_{k}", 0.07, (s * 0.46, -1.46, g + 1.03), c["light"], root)
    # Las torretas de las esquinas.
    for k in range(4):
        a = math.pi / 2 * k + math.pi / 4
        tx, ty = 1.52 * math.cos(a) * 1.06, 1.52 * math.sin(a) * 1.06
        lathe(f"torreta_{k}", tx, ty, [(0.4, 0.1), (0.34, g + 0.3), (0.24, g + 0.8), (0.24, g + 1.2), (0.38, g + 1.42), (0.38, g + 1.52)], c["hull"], root, segments=10)
        cylinder(f"torreta_faja_equipo_{k}", 0.395, 0.07, (tx, ty, g + 1.46), c["team"], root, segments=12)
        for j in range(5):
            t = 2 * math.pi * j / 5 - 1.2
            beam(f"torreta_energia_{k}{j}", (tx + 0.25 * math.cos(t), ty + 0.25 * math.sin(t), g + 0.8), (tx + 0.25 * math.cos(t), ty + 0.25 * math.sin(t), g + 1.2), 0.026, c["energy"], root)
        for j in range(3):
            t = 2 * math.pi * j / 3 + 0.26
            pts = [(0.28, 1.5), (0.36, 1.74), (0.22, 1.98)]
            for i in range(2):
                (r0, z0), (r1, z1) = pts[i], pts[i + 1]
                beam(f"torreta_punta_{k}{j}{i}", (tx + r0 * math.cos(t), ty + r0 * math.sin(t), g + z0), (tx + r1 * math.cos(t), ty + r1 * math.sin(t), g + z1), 0.05 - 0.012 * i, c["purple"], root, radius_top=0.038 - 0.012 * i)
        ico(f"torreta_bola_energia_{k}", 0.2, (tx, ty, g + 1.74), c["energy"], root)
        ico(f"torreta_bola_viva_energia_{k}", 0.1, (tx + 0.08, ty - 0.1, g + 1.8), c["energy_in"], root)
    # La torre de mando, con el platillo, el anillo gigante y el cristal.
    x, y = 0.0, 0.16
    lathe("mando_basa", x, y, [(0.86, g), (0.8, g + 0.3), (0.56, g + 0.6), (0.42, g + 1.0), (0.4, g + 1.5)], c["hull"], root, segments=12)
    for k in range(6):
        a = 2 * math.pi * k / 6 - 0.52
        for j, ((r0, z0), (r1, z1)) in enumerate((((0.81, 0.3), (0.57, 0.6)), ((0.57, 0.6), (0.43, 1.0)), ((0.43, 1.0), (0.41, 1.5)))):
            beam(f"mando_conducto_energia_{k}{j}", (x + r0 * math.cos(a), y + r0 * math.sin(a), g + z0), (x + r1 * math.cos(a), y + r1 * math.sin(a), g + z1), 0.04, c["energy"], root)
    _saucer("platillo", x, y, g + 1.4, 1.0, 0.56, c, root, lights=12)
    lathe("platillo_cuello", x, y, [(0.46, g + 1.92), (0.46, g + 2.06), (0.4, g + 2.1)], c["purple"], root, segments=14)
    for k in range(8):
        a = 2 * math.pi * k / 8 - 1.3
        ico(f"platillo_ventana_energia_{k}", 0.055, (x + 0.46 * math.cos(a), y + 0.46 * math.sin(a), g + 1.99), c["energy_in"], root)
    for k in range(4):
        a = math.pi / 2 * k + math.pi / 4
        pts = [(0.36, 2.08), (0.5, 2.44), (0.42, 2.9), (0.2, 3.2)]
        for j in range(3):
            (r0, z0), (r1, z1) = pts[j], pts[j + 1]
            beam(f"garfio_{k}{j}", (x + r0 * math.cos(a), y + r0 * math.sin(a), g + z0), (x + r1 * math.cos(a), y + r1 * math.sin(a), g + z1), 0.065 - 0.012 * j, c["purple"], root, radius_top=0.053 - 0.012 * j)
    _crystal("corazon", x, y, g + 2.16, 1.16, 0.3, c, root)
    ring("anillo_grande", x, y, g + 2.52, 0.76, 0.05, c["purple_light"], root, pieces=22, tilt=14, spin=25, alt=c["plate"])
    for k in range(5):
        a = 2 * math.pi * k / 5 - 1.2
        ico(f"anillo_luz_{k}", 0.055, (x + 0.76 * math.cos(a), y + 0.74 * math.sin(a), g + 2.6), c["light"], root)
    for k, s in enumerate((-1, 1)):
        _pod(f"capsula_{k}", s * 0.92, -0.92, g, 0.14, c, root, liquid="green" if s < 0 else "energy")
    flag("bandera", -0.62, 0.62, g + 1.8, g + 3.1, c["plate"], c["light"], root, w=0.5, h=0.32)
    return _still


_ALL = (house, town_center, barracks, watch_tower, storehouse, granary, farm, dock, wall, gate, market, archery_range, stable, smithy, temple, siege_workshop, fortress)
MODELS = {f"sevix_{model.__name__}": model for model in _ALL}
