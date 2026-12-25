"""Los edificios de los Querberos (cultistas del infierno): basalto negro, tejados de pizarra roja en
aguja, cuernos y calaveras, ventanas encendidas y grietas de lava.
"""

import math

from models import _still, box, cylinder, ico, material, poly, srgb
from race_kit import beam, blob, flag, horn, lathe, pennant, polygon, ring, slab, team_cloth, turn


def _colors():
    return {
        "basalt": material("basalto", srgb("#57505f")),
        "basalt_light": material("basalto_claro", srgb("#7d7485")),
        "basalt_dark": material("basalto_oscuro", srgb("#3a3440")),
        "ash": material("ceniza", srgb("#4b4550")),
        "roof": material("tejado_infernal", srgb("#8c2420")),
        "roof_dark": material("tejado_sangre", srgb("#5a1a1e")),
        "iron": material("hierro_negro", srgb("#4a4a55")),
        "wood": material("madera_quemada", srgb("#4a2c20")),
        "plank": material("tablas_quemadas", srgb("#6f4530")),
        "bone": material("hueso", srgb("#ece0c4")),
        "bone_dark": material("hueso_viejo", srgb("#b8a47c")),
        "gold": material("oro_viejo", srgb("#d0a030")),
        "dark": material("hueco", srgb("#120c10")),
        "lava": material("fuego_lava", srgb("#ef5a1c")),
        "lava_in": material("fuego_vivo", srgb("#ffc23c")),
        "blood": material("tela_sangre", srgb("#9b2424")),
        "team": team_cloth(),
    }


def _court(c, root, half, cracks=(), sides=8):
    """La losa de basalto sobre ceniza, con las grietas encendidas: (x, y, largo, giro)…"""
    slab("ceniza_suelo", polygon(sides, half * 1.05 / math.cos(math.pi / sides), spin=180 / sides), 0, 0.04, c["ash"], root)
    box("losa", (half * 1.86, half * 1.86, 0.09), (0, 0, 0.05), c["basalt_dark"], root)
    for k, (x, y, length, spin) in enumerate(cracks):
        turn(box(f"grieta_{k}", (length, 0.075, 0.02), (x, y, 0.1), c["lava"], root), z=spin)
        turn(box(f"grieta_viva_{k}", (length * 0.7, 0.03, 0.022), (x, y, 0.102), c["lava_in"], root), z=spin)


def _spire(name, x, y, z, r, h, c, root, sides=4, spin=45.0, ball=True, mat=None):
    """Tejado en aguja que se abre abajo, con su remate de hierro."""
    lathe(f"{name}_aguja", x, y, [(r, z), (r * 0.62, z + h * 0.24), (r * 0.3, z + h * 0.6), (0, z + h)], mat or c["roof"], root, segments=sides, spin=spin)
    lathe(f"{name}_alero", x, y, [(r * 1.05, z - 0.04), (r * 1.05, z + 0.02), (r * 0.9, z + 0.06)], c["roof_dark"], root, segments=sides, spin=spin)
    if ball:
        cylinder(f"{name}_pincho_hierro", 0.022, h * 0.24, (x, y, z + h * 1.04), c["iron"], root, segments=5, radius_top=0.0)
        ico(f"{name}_remate_oro", 0.045, (x, y, z + h * 0.95), c["gold"], root)


def _arch(name, x, y, z, w, h, c, root, side="front", glow=True):
    """Hueco en arco apuntado con marco claro; encendido por dentro o a oscuras."""

    def shape(grow, out, depth, mat, part):
        a = w / 2 + grow
        outline = [(-a, -grow * 0.2), (a, -grow * 0.2), (a, h * 0.58), (a * 0.62, h * 0.82 + grow * 0.6), (0, h + grow * 1.5), (-a * 0.62, h * 0.82 + grow * 0.6), (-a, h * 0.58)]
        n = len(outline)
        verts = []
        for o in (out, out + depth):
            for p, up in (*outline, (0, h * 0.45)):
                verts.append((x + p, y - o, z + up) if side == "front" else (x + o, y + p, z + up))
        faces = [[k, (k + 1) % n, n] for k in range(n)] + [[n + 1 + (k + 1) % n, n + 1 + k, 2 * n + 1] for k in range(n)]
        faces += [[k, n + 1 + k, n + 1 + (k + 1) % n, (k + 1) % n] for k in range(n)]
        poly(f"{name}_{part}", verts, faces, mat, root)

    shape(0.05, -0.02, 0.05, c["basalt_light"], "marco")
    shape(0.0, 0.0, 0.045, c["lava"] if glow else c["dark"], "luz" if glow else "hueco")
    if glow:
        shape(-w * 0.22, 0.02, 0.035, c["lava_in"], "luz_viva")
        size = (0.018, 0.03, h * 0.86) if side == "front" else (0.03, 0.018, h * 0.86)
        at = (x, y - 0.06, z + h * 0.43) if side == "front" else (x + 0.06, y, z + h * 0.43)
        box(f"{name}_reja_hierro", size, at, c["iron"], root)


def _horns(name, x, y, z, s, c, root, side="front"):
    """Un par de cuernos de tamaño `s` que salen hacia los lados y suben."""
    for k, way in enumerate((-1, 1)):
        points = [(0.0, 0.0), (0.42, 0.1), (0.72, 0.42), (0.66, 0.92)]
        horn(f"{name}_{k}", [((x + way * a * s, y, z + b * s) if side == "front" else (x, y + way * a * s, z + b * s)) for a, b in points], 0.17 * s, c["bone"], root)


def _skull(name, x, y, z, s, c, root, side="front", horns=True):
    """Calavera de tamaño `s` con los ojos encendidos."""

    def at(a, out, up):
        return (x + a * s, y - out * s, z + up * s) if side == "front" else (x + out * s, y + a * s, z + up * s)

    def size(w, d, h):
        return (w * s, d * s, h * s) if side == "front" else (d * s, w * s, h * s)

    head = ico(f"{name}_craneo", 1.0, at(0, 0, 0), c["bone"], root)
    head.scale = size(0.5, 0.44, 0.48)
    box(f"{name}_dientes", size(0.44, 0.3, 0.24), at(0, 0.2, -0.46), c["bone_dark"], root)
    for k, a in enumerate((-1, 1)):
        ico(f"{name}_cuenca_{k}", 0.15 * s, at(a * 0.2, 0.32, -0.02), c["dark"], root)
        ico(f"{name}_ojo_{k}", 0.085 * s, at(a * 0.2, 0.43, -0.02), c["lava_in"], root)
    ico(f"{name}_nariz_hueco", 0.07 * s, at(0, 0.44, -0.2), c["dark"], root)
    if horns:
        _horns(f"{name}_cuerno", *at(0, -0.05, 0.2), s * 0.95, c, root, side)


def _brazier(name, x, y, z, h, c, root, s=1.0):
    """Pebetero de hierro con tres patas y su llama."""
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.5
        beam(f"{name}_pata_{k}", (x + 0.12 * s * math.cos(a), y + 0.12 * s * math.sin(a), z), (x, y, z + h), 0.02 * s, c["iron"], root)
    lathe(f"{name}_cuenco", x, y, [(0.05 * s, z + h - 0.05), (0.15 * s, z + h + 0.03 * s), (0.17 * s, z + h + 0.1 * s)], c["iron"], root, segments=9)
    _flame(name, x, y, z + h + 0.06 * s, 0.13 * s, 0.4 * s, c, root)


def _flame(name, x, y, z, r, h, c, root):
    lathe(f"{name}_llama", x, y, [(r * 0.8, z), (r, z + h * 0.28), (r * 0.46, z + h * 0.64), (0, z + h)], c["lava"], root, segments=8)
    lathe(f"{name}_llama_viva", x + r * 0.34, y - r * 0.42, [(r * 0.5, z + 0.01), (r * 0.6, z + h * 0.24), (0, z + h * 0.62)], c["lava_in"], root, segments=8)


def _candles(name, x, y, z, c, root):
    for k, (a, b, h) in enumerate(((0, 0, 0.14), (0.08, 0.05, 0.09), (-0.06, 0.07, 0.11))):
        cylinder(f"{name}_cera_{k}", 0.03, h, (x + a, y + b, z + h / 2), c["bone"], root, segments=6)
        ico(f"{name}_llama_{k}", 0.026, (x + a, y + b, z + h + 0.03), c["lava_in"], root)


def _spikes(name, points, z, h, c, root, r=0.03):
    """Pinchos de hierro, uno en cada punto."""
    for k, (x, y) in enumerate(points):
        cylinder(f"{name}_hierro_{k}", r, h, (x, y, z + h / 2), c["iron"], root, segments=5, radius_top=0.0)


def _line(a, b, n):
    return [(a[0] + (b[0] - a[0]) * k / (n - 1), a[1] + (b[1] - a[1]) * k / (n - 1)) for k in range(n)]


def _steep_roof(name, x0, x1, y0, y1, z0, z1, c, root, thick=0.07):
    """Tejado a dos aguas muy empinado que se abre en el alero, con la cresta de pinchos."""
    mid = (y0 + y1) / 2
    knee = 0.3
    for side, y in (("delante", y0), ("detras", y1)):
        line = [(y, z0), (y + (mid - y) * 0.45, z0 + (z1 - z0) * knee), (mid, z1)]
        verts = [(x, a, b + t) for t in (0, thick) for x in (x0, x1) for a, b in line]
        faces = [[0, 1, 4, 3], [1, 2, 5, 4], [6, 9, 10, 7], [7, 10, 11, 8], [0, 3, 9, 6], [2, 8, 11, 5], [0, 6, 7, 1], [1, 7, 8, 2], [3, 4, 10, 9], [4, 5, 11, 10]]
        poly(f"{name}_{side}", verts, faces, c["roof"], root)
    box(f"{name}_cumbrera", (x1 - x0 + 0.05, 0.07, 0.06), ((x0 + x1) / 2, mid, z1 + thick), c["roof_dark"], root)
    n = max(3, round((x1 - x0) / 0.22))
    _spikes(f"{name}_cresta", _line((x0 + 0.08, mid), (x1 - 0.08, mid), n), z1 + thick + 0.02, 0.16, c, root, r=0.028)


def _steep_gable(name, x, y0, y1, z0, z1, mat, root):
    mid = (y0 + y1) / 2
    line = [(y0, z0), (y1, z0), (mid + (y1 - mid) * 0.55, z0 + (z1 - z0) * 0.3), (mid, z1), (mid - (mid - y0) * 0.55, z0 + (z1 - z0) * 0.3)]
    verts = [(x + d, a, b) for d in (-0.06, 0) for a, b in line]
    faces = [[0, 1, 2, 4], [2, 3, 4], [9, 7, 6, 5], [9, 8, 7]] + [[k, 5 + k, 5 + (k + 1) % 5, (k + 1) % 5] for k in range(5)]
    poly(name, verts, faces, mat, root)


def house(root):
    """Casa querbera de 2 x 2: estrecha y alta, de basalto, con el tejado en aguja y cuernos en el hastial, ventanas encendidas, una torrecilla torcida que echa brasas, la verja de pinchos y las velas."""
    c = _colors()
    _court(c, root, 0.86, ((-0.5, -0.62, 0.42, 25), (0.62, 0.46, 0.3, 80), (-0.2, -0.74, 0.3, -30)))
    g = 0.09
    x, y, w, d = -0.04, 0.2, 1.1, 0.84
    front = y - d / 2
    box("zocalo", (w + 0.12, d + 0.12, 0.16), (x, y, g + 0.08), c["basalt_light"], root)
    box("muros_piedra", (w, d, 0.72), (x, y, g + 0.5), c["basalt"], root)
    for k, (a, b) in enumerate(((-1, -1), (0.02, -1), (1, -1), (1, 1))):
        px, py = x + a * w / 2, y + b * d / 2
        box(f"contrafuerte_piedra_{k}", (0.13, 0.13, 0.62), (px, py, g + 0.31), c["basalt_light"], root)
        lathe(f"contrafuerte_punta_{k}", px, py, [(0.1, g + 0.62), (0, g + 0.84)], c["basalt_light"], root, segments=4, spin=45)
    _steep_gable("hastial_piedra", x + w / 2, front, y + d / 2, g + 0.84, g + 1.76, c["basalt"], root)
    _steep_roof("tejado", x - w / 2 - 0.1, x + w / 2 + 0.1, front - 0.16, y + d / 2 + 0.16, g + 0.74, g + 1.8, c, root)
    _arch("puerta", x + 0.24, front, g + 0.02, 0.27, 0.5, c, root, glow=False)
    ico("puerta_oro", 0.028, (x + 0.31, front - 0.06, g + 0.24), c["gold"], root)
    _arch("ventana_1", x - 0.27, front, g + 0.26, 0.18, 0.4, c, root)
    _arch("ventana_2", x + w / 2, y, g + 0.3, 0.2, 0.44, c, root, side="right")
    _arch("ventana_3", x + w / 2, y, g + 0.98, 0.15, 0.32, c, root, side="right")
    _horns("cuernos", x + w / 2 + 0.08, y, g + 1.66, 0.36, c, root, side="right")
    # La chimenea torcida, con brasas en la boca.
    turn(box("chimenea_piedra", (0.2, 0.2, 0.6), (x - 0.36, y - 0.16, g + 1.44), c["basalt_light"], root), y=-7)
    box("chimenea_remate", (0.26, 0.26, 0.07), (x - 0.4, y - 0.16, g + 1.75), c["basalt_dark"], root)
    _flame("chimenea", x - 0.4, y - 0.16, g + 1.78, 0.08, 0.2, c, root)
    # La verja, las velas de la entrada y un montón de huesos.
    _spikes("verja", _line((-0.76, -0.76), (-0.06, -0.76), 7), g, 0.32, c, root)
    for k, z in enumerate((0.1, 0.2)):
        box(f"verja_barra_hierro_{k}", (0.74, 0.02, 0.025), (-0.41, -0.76, g + z), c["iron"], root)
    _candles("velas", 0.5, front - 0.18, g, c, root)
    _skull("calavera", -0.56, -0.5, g + 0.09, 0.2, c, root, horns=False)
    for k, (a, b, spin) in enumerate(((-0.34, -0.52, 30), (-0.42, -0.62, -50))):
        turn(cylinder(f"hueso_suelto_{k}", 0.022, 0.24, (a, b, g + 0.03), c["bone_dark"], root, segments=5, axis="X"), z=spin)
    flag("bandera", 0.74, -0.44, 0.04, 1.52, c["iron"], c["gold"], root)
    return _still


def town_center(root):
    """Centro urbano querbero de 3 x 3: la catedral del infierno, con la nave de tejado en aguja, dos torres con cuernos, el portal ardiendo bajo una calavera enorme, la escalinata con el canal de lava, los pebeteros y los estandartes."""
    c = _colors()
    _court(c, root, 1.38, ((-0.95, -0.95, 0.6, 35), (0.98, -0.62, 0.5, -20), (1.22, 0.3, 0.6, 85), (-0.66, -1.16, 0.4, -15)))
    g = 0.09
    slab("plataforma_piedra", [(-1.24, -0.3), (1.24, -0.3), (1.24, 1.24), (-1.24, 1.24)], g, g + 0.2, c["basalt_light"], root)
    p = g + 0.2
    # La nave.
    x, y, w, d = 0.0, 0.54, 2.1, 1.0
    front = y - d / 2
    box("nave_piedra", (w, d, 0.94), (x, y, p + 0.47), c["basalt"], root)
    _steep_gable("hastial_piedra", x + w / 2, front, y + d / 2, p + 0.92, p + 2.0, c["basalt"], root)
    _steep_roof("tejado", x - w / 2 - 0.06, x + w / 2 + 0.12, front - 0.18, y + d / 2 + 0.18, p + 0.8, p + 2.06, c, root, thick=0.09)
    for k, yy in enumerate((y - 0.27, y + 0.27)):
        _arch(f"ventana_l{k}", x + w / 2, yy, p + 0.2, 0.22, 0.6, c, root, side="right")
    _arch("roseton", x + w / 2, y, p + 1.02, 0.24, 0.5, c, root, side="right")
    for k, yy in enumerate((front + 0.02, y, y + d / 2)):
        box(f"contrafuerte_l_piedra_{k}", (0.2, 0.13, 0.8), (x + w / 2 + 0.06, yy, p + 0.4), c["basalt_light"], root)
        lathe(f"contrafuerte_l_punta_{k}", x + w / 2 + 0.06, yy, [(0.12, p + 0.8), (0, p + 1.08)], c["basalt_light"], root, segments=4, spin=45)
    # Las dos torres de la fachada, con su aguja, su fuego y sus cuernos.
    for k, s in enumerate((-1, 1)):
        tx, ty = s * 0.74, front - 0.06
        box(f"torre_basa_piedra_{k}", (0.56, 0.56, 0.24), (tx, ty, p + 0.1), c["basalt_light"], root)
        lathe(f"torre_piedra_{k}", tx, ty, [(0.36, p), (0.33, p + 1.2), (0.31, p + 1.78)], c["basalt"], root, segments=4, spin=45)
        box(f"torre_cornisa_piedra_{k}", (0.56, 0.56, 0.1), (tx, ty, p + 1.8), c["basalt_light"], root)
        _spire(f"torre_{k}", tx, ty, p + 1.88, 0.42, 1.2 if s < 0 else 1.0, c, root)
        for j, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1))):
            horn(f"torre_cuerno_{k}{j}", [(tx + a * 0.26, ty + b * 0.26, p + 1.82), (tx + a * 0.38, ty + b * 0.38, p + 1.96), (tx + a * 0.38, ty + b * 0.38, p + 2.2)], 0.06, c["bone"], root)
        _arch(f"torre_luz_{k}", tx, ty - 0.235, p + 1.2, 0.15, 0.42, c, root)
        pennant(f"torre_estandarte_{k}", tx, ty - 0.27, p + 1.04, 0.26, 0.66, root)
    _arch("torre_luz_l", 0.74 + 0.235, front - 0.06, p + 1.2, 0.15, 0.42, c, root, side="right")
    # El portal, encendido, con la calavera encima.
    _arch("portal", 0.0, front - 0.06, p, 0.56, 0.86, c, root)
    _skull("calavera", 0.0, front - 0.16, p + 1.22, 0.46, c, root)
    # La escalinata, con el canal de lava en medio.
    for k in range(3):
        box(f"escalon_piedra_{k}", (1.0 - 0.08 * k, 0.24, 0.07 + 0.066 * k), (0, -0.84 + 0.2 * k, g + (0.07 + 0.066 * k) / 2), c["basalt_light"], root)
    box("canal_lava", (0.13, 0.9, 0.03), (0, -0.96, g + 0.08), c["lava"], root)
    slab("balsa_borde", polygon(8, 0.3, 0, -1.08, 22.5), 0.04, g + 0.08, c["basalt_light"], root)
    slab("balsa_lava", polygon(8, 0.22, 0, -1.08, 22.5), 0.06, g + 0.095, c["lava"], root)
    blob("balsa_viva", 0.02, -1.1, g + 0.09, 0.1, 0.08, 0.02, c["lava_in"], root)
    for k, s in enumerate((-1, 1)):
        _brazier(f"pebetero_{k}", s * 0.62, -0.72, g, 0.42, c, root, s=1.1)
    _spikes("verja_i", _line((-1.24, -1.24), (-0.5, -1.24), 7), g, 0.36, c, root)
    _spikes("verja_d", _line((0.5, -1.24), (1.24, -1.24), 7), g, 0.36, c, root)
    for k, s in enumerate((-1, 1)):
        box(f"verja_barra_hierro_{k}", (0.78, 0.022, 0.03), (s * 0.87, -1.24, g + 0.2), c["iron"], root)
    _candles("velas_1", 1.08, -0.92, g, c, root)
    _candles("velas_2", -1.06, -0.78, g, c, root)
    flag("bandera", 0.98, y, p + 2.0, p + 2.85, c["iron"], c["gold"], root, w=0.44, h=0.28)
    return _still


def barracks(root):
    """Cuartel querbero de 3 x 3: la sala de armas de basalto con tejado rojo, su portal y sus cuernos, el foso de lava en el patio con el puente de cadenas, los postes de castigo, el armero y las jaulas."""
    c = _colors()
    _court(c, root, 1.38, ((-1.0, -0.3, 0.5, 70), (1.1, -0.86, 0.4, 30)))
    g = 0.09
    x, y, w, d = -0.1, 0.62, 2.2, 1.02
    front = y - d / 2
    box("zocalo_piedra", (w + 0.14, d + 0.14, 0.18), (x, y, g + 0.09), c["basalt_light"], root)
    box("sala_piedra", (w, d, 0.62), (x, y, g + 0.46), c["basalt"], root)
    _steep_gable("hastial_piedra", x + w / 2, front, y + d / 2, g + 0.75, g + 1.42, c["basalt"], root)
    _steep_roof("tejado", x - w / 2 - 0.1, x + w / 2 + 0.12, front - 0.2, y + d / 2 + 0.18, g + 0.66, g + 1.48, c, root, thick=0.08)
    # El pórtico: un cuerpo más alto en medio, con el portal, la calavera y su aguja.
    box("portico_piedra", (0.72, 0.4, 0.98), (x, front - 0.1, g + 0.49), c["basalt"], root)
    _spire("portico", x, front - 0.08, g + 1.0, 0.56, 0.86, c, root)
    _arch("portal", x, front - 0.3, g + 0.04, 0.38, 0.62, c, root)
    _skull("calavera", x, front - 0.36, g + 0.98, 0.3, c, root)
    for k, s in enumerate((-1, 1)):
        _arch(f"ventana_{k}", x + s * 0.72, front, g + 0.22, 0.16, 0.36, c, root)
        pennant(f"estandarte_{k}", x + s * 0.48, front - 0.04, g + 0.7, 0.2, 0.5, root)
        box(f"contrafuerte_piedra_{k}", (0.14, 0.14, 0.62), (x + s * w / 2, front, g + 0.31), c["basalt_light"], root)
    _arch("ventana_l", x + w / 2, y, g + 0.24, 0.24, 0.42, c, root, side="right")
    _horns("cuernos_l", x + w / 2 + 0.1, y, g + 1.32, 0.42, c, root, side="right")
    # El foso de lava redondo donde se entrenan, con su borde de piedra y las cadenas.
    fx, fy = 0.28, -0.66
    slab("foso_borde_piedra", polygon(10, 0.54, fx, fy), 0.05, g + 0.1, c["basalt_light"], root)
    slab("foso_lava", polygon(10, 0.42, fx, fy), 0.06, g + 0.115, c["lava"], root)
    for k, (a, b, r) in enumerate(((0.1, -0.12, 0.13), (-0.16, 0.08, 0.1), (0.18, 0.16, 0.08))):
        blob(f"foso_viva_{k}", fx + a, fy + b, g + 0.11, r * 1.2, r, 0.02, c["lava_in"], root)
    for k in range(4):
        a = math.pi / 2 * k + math.pi / 4
        px, py = fx + 0.56 * math.cos(a), fy + 0.56 * math.sin(a)
        box(f"foso_pilar_piedra_{k}", (0.11, 0.11, 0.42), (px, py, g + 0.21), c["basalt_light"], root)
        cylinder(f"foso_pilar_punta_{k}", 0.07, 0.14, (px, py, g + 0.49), c["bone"], root, segments=5, radius_top=0.0)
    # Un poste de castigo con cadenas y el armero de guadañas.
    cylinder("poste", 0.05, 0.86, (-0.86, -0.66, g + 0.43), c["wood"], root)
    box("poste_travesano", (0.46, 0.07, 0.07), (-0.86, -0.66, g + 0.74), c["wood"], root)
    for k, s in enumerate((-1, 1)):
        beam(f"cadena_hierro_{k}", (-0.86 + s * 0.19, -0.7, g + 0.72), (-0.86 + s * 0.21, -0.7, g + 0.44), 0.016, c["iron"], root)
        ico(f"grillete_hierro_{k}", 0.04, (-0.86 + s * 0.21, -0.7, g + 0.42), c["iron"], root)
    for k, yy in enumerate((-0.32, 0.02)):
        beam(f"armero_{k}", (1.22, yy, g), (1.22, yy, g + 0.5), 0.026, c["wood"], root)
    beam("armero_barra", (1.22, -0.36, g + 0.46), (1.22, 0.06, g + 0.46), 0.024, c["wood"], root)
    for k, yy in enumerate((-0.28, -0.15, -0.02)):
        beam(f"guadana_mango_{k}", (1.3, yy, g), (1.2, yy, g + 0.78), 0.014, c["plank"], root)
        cylinder(f"guadana_hierro_{k}", 0.045, 0.2, (1.19, yy, g + 0.84), c["iron"], root, segments=4, radius_top=0.0)
    _brazier("pebetero_1", -0.44, -1.12, g, 0.34, c, root)
    _brazier("pebetero_2", 1.06, -1.12, g, 0.34, c, root)
    _spikes("pinchos", _line((-1.22, -1.24), (-0.66, -1.24), 5), g, 0.3, c, root, r=0.035)
    flag("bandera", -1.16, -0.02, 0.04, 2.0, c["iron"], c["gold"], root, w=0.44, h=0.28)
    return _still


def watch_tower(root):
    """Torre querbera de 2 x 2: una aguja de basalto que se estrecha, con los contrafuertes en garra, ventanas encendidas y, arriba, cuatro cuernos enormes que sujetan una bola de fuego."""
    c = _colors()
    _court(c, root, 0.86, ((-0.6, -0.6, 0.36, 45), (0.64, 0.5, 0.3, 85)))
    g = 0.09
    slab("basa_piedra", polygon(8, 0.76, spin=22.5), g, g + 0.18, c["basalt_light"], root)
    lathe("fuste_piedra", 0, 0, [(0.62, g + 0.16), (0.48, g + 0.7), (0.4, g + 1.5), (0.4, g + 2.2)], c["basalt"], root, segments=8, spin=22.5)
    for k, z in enumerate((0.84, 1.62)):
        lathe(f"franja_{k}", 0, 0, [(0.5 - 0.05 * k, g + z), (0.5 - 0.05 * k, g + z + 0.08), (0.42, g + z + 0.12)], c["basalt_light"], root, segments=8, spin=22.5)
    # Contrafuertes en garra, en las esquinas.
    for k in range(4):
        a = math.pi / 2 * k + math.pi / 4
        points = [(0.86, 0.0), (0.7, 0.42), (0.52, 0.86), (0.46, 1.3)]
        for j in range(3):
            (r0, z0), (r1, z1) = points[j], points[j + 1]
            beam(f"garra_piedra_{k}{j}", (r0 * math.cos(a), r0 * math.sin(a), g + z0), (r1 * math.cos(a), r1 * math.sin(a), g + z1), 0.12 - 0.025 * j, c["basalt_light"], root, radius_top=0.095 - 0.025 * j)
    _arch("puerta", 0, -0.55, g + 0.16, 0.26, 0.48, c, root)
    _arch("ventana_f", 0, -0.4, g + 1.12, 0.15, 0.4, c, root)
    _arch("ventana_l", 0.4, 0, g + 1.12, 0.15, 0.4, c, root, side="right")
    _skull("calavera", 0, -0.5, g + 0.86, 0.2, c, root)
    # La corona: la cornisa, los estandartes, los cuernos y el fuego.
    lathe("corona_piedra", 0, 0, [(0.4, g + 2.0), (0.62, g + 2.24), (0.62, g + 2.4), (0.5, g + 2.42)], c["basalt_light"], root, segments=8, spin=22.5)
    pennant("estandarte_f", 0.0, -0.6, g + 2.32, 0.3, 0.66, root)
    pennant("estandarte_l", 0.6, 0.0, g + 2.32, 0.3, 0.66, root, side="right")
    for k in range(4):
        a = math.pi / 2 * k + math.pi / 4
        points = [(0.5, 2.36), (0.74, 2.66), (0.7, 3.06), (0.42, 3.42)]
        horn(f"cuerno_{k}", [(r * math.cos(a), r * math.sin(a), g + z) for r, z in points], 0.12, c["bone"], root)
    lathe("cuenco_hierro", 0, 0, [(0.2, g + 2.42), (0.4, g + 2.56), (0.44, g + 2.68)], c["iron"], root, segments=10)
    lathe("fuego_grande", 0, 0, [(0.3, g + 2.62), (0.38, g + 2.86), (0.28, g + 3.14), (0.12, g + 3.44), (0, g + 3.72)], c["lava"], root, segments=10)
    lathe("fuego_grande_vivo", 0.12, -0.14, [(0.2, g + 2.64), (0.25, g + 2.84), (0.13, g + 3.1), (0, g + 3.36)], c["lava_in"], root, segments=10)
    _candles("velas", 0.6, -0.62, g, c, root)
    flag("bandera", -0.7, -0.72, 0.04, 1.4, c["iron"], c["gold"], root)
    return _still


def _column(name, x, y, z, r, h, c, root, mat="basalt_light"):
    """Columna de ocho caras con basa y capitel."""
    lathe(f"{name}_piedra", x, y, [(r * 1.35, z), (r * 1.35, z + 0.07), (r, z + 0.1), (r * 0.9, z + h - 0.1), (r * 1.3, z + h - 0.05), (r * 1.3, z + h)], c[mat], root, segments=8, spin=22.5)


def _horse(name, x, y, z, s, spin, c, root):
    """Un caballo del infierno de tamaño `s`, negro y con las crines de fuego, que mira hacia `spin` (0, al frente)."""
    coat = material("pelaje_negro", srgb("#2a2c38"))
    hoof = material("cascos_brasa", srgb("#8c2420"))
    a = math.radians(spin)

    def at(side, front, up):
        px, py = side * s, -front * s
        return (x + px * math.cos(a) - py * math.sin(a), y + px * math.sin(a) + py * math.cos(a), z + up * s)

    def lump(part, side, front, up, rx, ry, rz, mat):
        obj = ico(f"{name}_{part}", 1.0, at(side, front, up), mat, root)
        obj.scale = (rx * s, ry * s, rz * s)
        obj.rotation_euler = (0, 0, a)

    lump("lomo", 0, 0.0, 0.6, 0.16, 0.36, 0.17, coat)
    lump("grupa", 0, -0.22, 0.63, 0.165, 0.18, 0.17, coat)
    beam(f"{name}_cuello", at(0, 0.24, 0.62), at(0, 0.46, 0.98), 0.12 * s, coat, root, radius_top=0.075 * s)
    beam(f"{name}_cabeza", at(0, 0.42, 1.02), at(0, 0.7, 0.86), 0.085 * s, coat, root, radius_top=0.05 * s)
    for k in range(5):
        t = k / 4
        lump(f"crin_llama_{k}", 0, 0.42 - 0.24 * t, 1.1 - 0.36 * t, 0.035, 0.07, 0.09, c["lava"] if k % 2 else c["lava_in"])
    beam(f"{name}_cola_llama", at(0, -0.36, 0.68), at(0, -0.6, 0.3), 0.07 * s, c["lava"], root, radius_top=0.02 * s)
    for k, side in enumerate((-1, 1)):
        lump(f"ojo_brasa_{k}", side * 0.065, 0.52, 1.0, 0.02, 0.02, 0.02, c["lava_in"])
        horn(f"{name}_cuerno_{k}", [at(side * 0.05, 0.4, 1.08), at(side * 0.1, 0.42, 1.2), at(side * 0.08, 0.5, 1.28)], 0.03 * s, c["bone"], root)
        for j, front in enumerate((0.24, -0.26)):
            beam(f"{name}_pata_{k}{j}", at(side * 0.1, front, 0.54), at(side * 0.1, front, 0.05), 0.06 * s, coat, root, radius_top=0.038 * s)
            lump(f"casco_{k}{j}", side * 0.1, front + 0.01, 0.04, 0.05, 0.06, 0.04, hoof)


def _coffin(name, x, y, z, s, spin, c, root):
    """Ataúd de tablas con su cruz de hierro."""
    a = math.radians(spin)
    shape = [(-0.09, -0.3), (0.09, -0.3), (0.16, 0.12), (0.1, 0.3), (-0.1, 0.3), (-0.16, 0.12)]
    outline = [(x + s * (px * math.cos(a) - py * math.sin(a)), y + s * (px * math.sin(a) + py * math.cos(a))) for px, py in shape]
    slab(f"{name}_tablas", outline, z, z + 0.15 * s, c["wood"], root)
    inner = [(x + 0.8 * (px - x), y + 0.8 * (py - y)) for px, py in outline]
    slab(f"{name}_tapa_tablas", inner, z + 0.15 * s, z + 0.18 * s, c["plank"], root)


def _vial(name, x, y, z, r, c, root, mat="blood"):
    """Frasco redondo con sangre."""
    glass = material("frasco_sangre", srgb("#d8343a")) if mat == "blood" else material("frasco_peste", srgb("#a5d16e"))
    ico(f"{name}_frasco", r, (x, y, z + r * 0.9), glass, root)
    cylinder(f"{name}_cuello_frasco", r * 0.34, r * 0.8, (x, y, z + r * 2.0), glass, root, segments=6)
    cylinder(f"{name}_corcho", r * 0.42, r * 0.3, (x, y, z + r * 2.4), c["plank"], root, segments=6)


def storehouse(root):
    """Almacén querbero de 2 x 2: una cripta abierta de columnas de basalto con el tejado en aguja, los troncos quemados, los bloques de obsidiana, el cofre del oro y los barriles de brea."""
    c = _colors()
    _court(c, root, 0.86, ((-0.6, -0.72, 0.36, 10), (0.7, 0.2, 0.34, 85)))
    g = 0.09
    for k, (x, y) in enumerate(((-0.62, -0.32), (0.0, -0.32), (0.62, -0.32), (0.62, 0.62), (-0.62, 0.62))):
        _column(f"columna_{k}", x, y, g, 0.075, 0.78, c, root)
    box("fondo_piedra", (1.3, 0.1, 0.78), (0, 0.66, g + 0.39), c["basalt"], root)
    box("arquitrabe_piedra_f", (1.46, 0.16, 0.13), (0, -0.32, g + 0.84), c["basalt"], root)
    box("arquitrabe_piedra_l", (0.16, 1.1, 0.13), (0.62, 0.15, g + 0.84), c["basalt"], root)
    _steep_gable("hastial_piedra", 0.68, -0.36, 0.7, g + 0.88, g + 1.42, c["basalt"], root)
    _steep_roof("tejado", -0.78, 0.8, -0.5, 0.82, g + 0.84, g + 1.46, c, root)
    _skull("calavera_l", 0.74, 0.17, g + 1.1, 0.24, c, root, side="right", horns=False)
    # Lo que guarda: troncos quemados, obsidiana y el oro.
    for row in range(3):
        for k in range(3 - row):
            y = 0.24 + (k - (2 - row) / 2) * 0.17
            cylinder(f"tronco_{row}{k}", 0.083, 0.56, (-0.3, y, g + 0.085 + row * 0.145), c["wood"] if (row + k) % 2 else c["plank"], root, axis="X")
            cylinder(f"tronco_brasa_{row}{k}", 0.05, 0.575, (-0.3, y, g + 0.085 + row * 0.145), c["lava"], root, axis="X")
    for k, (x, y, z, s) in enumerate(((0.24, 0.36, 0, 0.24), (0.46, 0.14, 0, 0.22), (0.3, 0.32, 0.24, 0.2))):
        turn(box(f"bloque_piedra_{k}", (s, s, s), (x, y, g + z + s / 2), c["basalt_light"] if k % 2 else c["basalt"], root), z=12 * k - 8)
    box("cofre", (0.3, 0.2, 0.16), (0.32, -0.6, g + 0.08), c["wood"], root)
    box("cofre_oro", (0.26, 0.16, 0.05), (0.32, -0.6, g + 0.175), c["gold"], root)
    turn(box("cofre_tapa", (0.3, 0.04, 0.2), (0.32, -0.49, g + 0.25), c["wood"], root), x=12)
    for k, s in enumerate((-0.11, 0.11)):
        box(f"cofre_hierro_{k}", (0.03, 0.21, 0.165), (0.32 + s, -0.6, g + 0.083), c["iron"], root)
    for k, (x, y) in enumerate(((-0.62, -0.62), (-0.4, -0.7))):
        cylinder(f"barril_{k}", 0.1, 0.24, (x, y, g + 0.12), c["plank"], root, segments=9)
        for j, z in enumerate((0.06, 0.18)):
            cylinder(f"barril_hierro_{k}{j}", 0.105, 0.025, (x, y, g + z), c["iron"], root, segments=9)
        cylinder(f"barril_brasa_{k}", 0.08, 0.02, (x, y, g + 0.245), c["lava"], root, segments=9)
    pennant("estandarte", -0.31, -0.42, g + 0.88, 0.24, 0.44, root)
    flag("bandera", 0.76, -0.76, 0.04, 1.5, c["iron"], c["gold"], root)
    return _still


def granary(root):
    """Granero querbero de 2 x 2: un silo de basalto rematado en aguja y ceñido con aros de hierro, con la boca de calavera por donde sale el grano, los sacos, el caldero hirviendo y las jaulas de gallinas negras."""
    c = _colors()
    grain = material("grano", srgb("#d9a83c"))
    sack = material("saco", srgb("#a08468"))
    _court(c, root, 0.86, ((-0.66, 0.0, 0.36, 80), (0.5, -0.74, 0.3, -15)))
    g = 0.09
    x, y = -0.1, 0.24
    lathe("zocalo_piedra", x, y, [(0.64, g), (0.62, g + 0.18), (0.54, g + 0.22)], c["basalt_light"], root, segments=10)
    lathe("silo_piedra", x, y, [(0.52, g + 0.18), (0.5, g + 0.6), (0.52, g + 1.0)], c["basalt"], root, segments=10)
    for k, z in enumerate((0.44, 0.86)):
        cylinder(f"silo_hierro_{k}", 0.525, 0.05, (x, y, g + z), c["iron"], root, segments=10)
        for j in range(10):
            a = 2 * math.pi * j / 10
            ico(f"silo_remache_hierro_{k}{j}", 0.03, (x + 0.53 * math.cos(a), y + 0.53 * math.sin(a), g + z), c["iron"], root)
    _spire("tejado", x, y, g + 1.02, 0.72, 0.94, c, root, sides=10, spin=0)
    # La boca de calavera, por donde cae el grano a un cajón.
    a = math.radians(-60)
    _skull("boca", x + 0.1, y - 0.54, g + 0.56, 0.4, c, root)
    poly("chorro_grano", [(x + 0.02, y - 0.66, g + 0.32), (x + 0.18, y - 0.66, g + 0.32), (x + 0.22, y - 0.78, g + 0.1), (x - 0.02, y - 0.78, g + 0.1), (x + 0.1, y - 0.6, g + 0.1)], [[0, 3, 2, 1], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], grain, root)
    box("cajon", (0.44, 0.3, 0.13), (x + 0.1, y - 0.82, g + 0.065), c["plank"], root)
    blob("cajon_grano", x + 0.1, y - 0.82, g + 0.13, 0.19, 0.12, 0.06, grain, root)
    _arch("ventana", x + 0.5, y, g + 0.36, 0.18, 0.36, c, root, side="right")
    # Sacos y el caldero hirviendo.
    for k, (sx, sy, r) in enumerate(((-0.62, -0.42, 0.12), (-0.68, -0.64, 0.1), (-0.48, -0.6, 0.11))):
        blob(f"saco_{k}", sx, sy, g + r * 0.8, r, r * 0.9, r, sack, root, 30 * k)
        cylinder(f"saco_cuello_{k}", 0.03, 0.06, (sx, sy, g + r * 1.85), sack, root, segments=6, radius_top=0.05)
    kx, ky = 0.58, -0.34
    lathe("caldero_hierro", kx, ky, [(0.1, g + 0.1), (0.19, g + 0.2), (0.18, g + 0.36), (0.2, g + 0.4)], c["iron"], root, segments=10)
    cylinder("caldero_peste", 0.165, 0.02, (kx, ky, g + 0.385), c["blood"], root, segments=10)
    for k, (p, q) in enumerate(((0.05, -0.06), (-0.07, 0.02), (0.06, 0.07))):
        ico(f"caldero_burbuja_{k}", 0.035, (kx + p, ky + q, g + 0.4), c["blood"], root)
    for k in range(4):
        t = math.pi / 2 * k + 0.6
        lathe(f"caldero_llama_{k}", kx + 0.12 * math.cos(t), ky + 0.12 * math.sin(t), [(0.05, g), (0.055, g + 0.07), (0, g + 0.2)], c["lava"], root, segments=6)
    _candles("velas", 0.72, 0.5, g, c, root)
    pennant("estandarte", x - 0.3, y - 0.48, g + 0.98, 0.2, 0.4, root)
    flag("bandera", 0.74, -0.72, 0.04, 1.5, c["iron"], c["gold"], root)
    return _still


def farm(root):
    """Granja querbera de 2 x 2: bancales de ceniza con setas rojas y calabazas de ojos encendidos, el riego de lava entre los surcos, la verja de pinchos y un espantapájaros con cuernos."""
    c = _colors()
    cap = material("piel_seta", srgb("#c8382f"))
    stem = material("hueso_seta", srgb("#ece0c4"))
    vine = material("hojas_quemadas", srgb("#5c6a34"))
    pumpkin = material("calabaza", srgb("#d9722a"))
    soil = material("tierra_ceniza", srgb("#3b3236"))
    box("bancal", (1.76, 1.76, 0.05), (0, 0, 0.025), c["ash"], root)
    for k, y in enumerate((-0.6, -0.2, 0.2, 0.6)):
        blob(f"surco_{k}", 0, y, 0.04, 0.84, 0.15, 0.05, soil, root)
        for j in range(5):
            x = -0.66 + 0.33 * j + (0.05 if k % 2 else -0.05)
            if k == 2 and j == 2:
                continue
            if k % 2 == 0:
                for n, (a, b, s) in enumerate(((0, 0, 1.0), (0.1, -0.04, 0.7), (-0.08, 0.05, 0.75))):
                    s *= 1.0 if k == 0 else 0.92
                    cylinder(f"seta_tallo_{k}{j}{n}", 0.028 * s, 0.16 * s, (x + a, y + b, 0.05 + 0.08 * s), stem, root, segments=6)
                    lathe(f"seta_sombrero_{k}{j}{n}", x + a, y + b, [(0.075 * s, 0.05 + 0.13 * s), (0.06 * s, 0.05 + 0.2 * s), (0, 0.05 + 0.25 * s)], cap, root, segments=8)
                ico(f"seta_mota_{k}{j}", 0.018, (x + 0.03, y - 0.05, 0.245), stem, root)
            else:
                s = (1.0, 0.85, 1.05, 0.9, 1.0)[(j + k) % 5]
                blob(f"calabaza_{k}{j}", x, y, 0.1 * s + 0.03, 0.11 * s, 0.11 * s, 0.09 * s, pumpkin, root)
                cylinder(f"calabaza_rabo_{k}{j}", 0.016, 0.06, (x, y, 0.2 * s + 0.03), vine, root, segments=5)
                blob(f"calabaza_hoja_{k}{j}", x + 0.14, y + 0.04, 0.08, 0.08, 0.05, 0.02, vine, root, 30 * j)
                if j % 2 == 0:
                    for n, a in enumerate((-0.04, 0.04)):
                        ico(f"calabaza_ojo_llama_{k}{j}{n}", 0.022, (x + a * s, y - 0.095 * s, 0.12 * s + 0.03), c["lava_in"], root)
    for k, y in enumerate((-0.4, 0.4)):
        box(f"riego_lava_{k}", (1.5, 0.05, 0.02), (0, y, 0.052), c["lava"], root)
    for name, a, b, n in (("f1", (-0.84, -0.86), (-0.2, -0.86), 7), ("f2", (0.24, -0.86), (0.84, -0.86), 7), ("d", (0.86, -0.78), (0.86, 0.8), 14)):
        _spikes(f"verja_{name}", _line(a, b, n), 0.03, 0.24, c, root, r=0.024)
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.14)
        box(f"verja_barra_hierro_{name}", (abs(b[0] - a[0]) + 0.02, 0.02, 0.022) if a[1] == b[1] else (0.02, abs(b[1] - a[1]) + 0.02, 0.022), mid, c["iron"], root)
    for name, x, y, w, d in (("i", -0.86, 0.0, 0.07, 1.72), ("b", 0.0, 0.86, 1.72, 0.07)):
        box(f"bordillo_piedra_{name}", (w, d, 0.1), (x, y, 0.05), c["basalt"], root)
    beam("espanta_palo", (0.0, 0.2, 0.05), (0.0, 0.2, 0.66), 0.026, c["wood"], root)
    beam("espanta_travesano", (-0.24, 0.2, 0.52), (0.24, 0.2, 0.52), 0.022, c["wood"], root)
    pennant("espanta_tela", 0.0, 0.17, 0.56, 0.32, 0.32, root)
    _skull("espanta_calavera", 0.0, 0.16, 0.7, 0.18, c, root)
    return _still


def dock(root):
    """Muelle querbero de 2 x 2: un embarcadero de losas de basalto sobre pilares, con la caseta en aguja, los faroles rojos en postes con cuernos, las nasas de hierro y el pescado."""
    c = _colors()
    fish = material("escamas_pescado", srgb("#b0607a"))
    for k, (x, y) in enumerate(((-0.66, -0.66), (0.0, -0.66), (0.66, -0.66), (0.66, 0.0), (0.66, 0.66), (-0.66, 0.66))):
        box(f"pilar_piedra_{k}", (0.22, 0.22, 0.3), (x, y, 0.0), c["basalt"], root)
    box("losa", (1.6, 1.6, 0.12), (0, 0, 0.17), c["basalt_dark"], root)
    box("losa_borde_piedra", (1.64, 1.64, 0.05), (0, 0, 0.2), c["basalt_light"], root)
    box("losa_centro", (1.44, 1.44, 0.03), (0, 0, 0.225), c["basalt_dark"], root)
    g = 0.24
    x, y = -0.4, 0.38
    box("caseta_piedra", (0.62, 0.62, 0.44), (x, y, g + 0.22), c["basalt"], root)
    for k, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1))):
        box(f"caseta_esquina_piedra_{k}", (0.1, 0.1, 0.44), (x + a * 0.31, y + b * 0.31, g + 0.22), c["basalt_light"], root)
    _spire("caseta", x, y, g + 0.46, 0.56, 0.62, c, root)
    _arch("puerta", x, y - 0.31, g, 0.22, 0.38, c, root)
    _arch("ventana", x + 0.31, y, g + 0.08, 0.18, 0.32, c, root, side="right")
    for k, (a, b) in enumerate(((0.66, -0.66), (-0.66, -0.66), (0.66, 0.6))):
        cylinder(f"farol_poste_hierro_{k}", 0.03, 0.62, (a, b, g + 0.31), c["iron"], root, segments=6)
        _horns(f"farol_cuernos_{k}", a, b, g + 0.44, 0.2, c, root)
        ico(f"farol_{k}", 0.075, (a, b, g + 0.68), c["lava"], root)
        lathe(f"farol_tapa_hierro_{k}", a, b, [(0.085, g + 0.72), (0, g + 0.84)], c["iron"], root, segments=6)
    # Nasas de hierro, una con peces dentro, y el cajón.
    for k, (a, b) in enumerate(((0.3, 0.1), (0.4, -0.26))):
        for j in range(8):
            t = 2 * math.pi * j / 8
            beam(f"nasa_hierro_{k}{j}", (a + 0.13 * math.cos(t), b + 0.13 * math.sin(t), g), (a + 0.05 * math.cos(t), b + 0.05 * math.sin(t), g + 0.27), 0.012, c["iron"], root)
        cylinder(f"nasa_aro_hierro_{k}", 0.135, 0.025, (a, b, g + 0.02), c["iron"], root, segments=8)
        blob(f"nasa_pez_escamas_{k}", a, b, g + 0.09, 0.07, 0.04, 0.05, fish, root, 40 * k)
    box("cajon", (0.32, 0.24, 0.12), (-0.24, -0.5, g + 0.06), c["plank"], root)
    for k in range(4):
        blob(f"pez_escamas_{k}", -0.35 + 0.075 * k, -0.5, g + 0.14, 0.03, 0.1, 0.03, fish, root, 8 * k)
    _skull("calavera", x, y - 0.36, g + 0.5, 0.18, c, root)
    flag("bandera", -0.02, -0.72, g, 1.36, c["iron"], c["gold"], root, w=0.34, h=0.22)
    return _still


def wall(root):
    """Muralla querbera: una casilla de bloques de basalto con las almenas en punta, una grieta de lava y la franja del equipo."""
    c = _colors()
    box("bloque_piedra", (1.0, 1.0, 0.5), (0, 0, 0.25), c["basalt"], root)
    box("basa_piedra", (1.012, 1.012, 0.12), (0, 0, 0.06), c["basalt_dark"], root)
    box("adarve", (0.96, 0.96, 0.02), (0, 0, 0.505), c["basalt_dark"], root)
    box("franja_equipo", (1.016, 1.016, 0.05), (0, 0, 0.42), c["team"], root)
    for k, (x, y) in enumerate(((-0.4, -0.4), (0.4, -0.4), (0.4, 0.4), (-0.4, 0.4))):
        lathe(f"almena_piedra_{k}", x, y, [(0.13, 0.5), (0.12, 0.6), (0, 0.8)], c["basalt_light"], root, segments=4, spin=45)
    for k, (x, y) in enumerate(((0.0, -0.44), (0.44, 0.0), (0.0, 0.44), (-0.44, 0.0))):
        cylinder(f"pincho_hierro_{k}", 0.035, 0.2, (x, y, 0.6), c["iron"], root, segments=5, radius_top=0.0)
    for k, (a, z, tilt) in enumerate(((-0.16, 0.24, 35), (0.02, 0.21, -30), (0.18, 0.26, 40))):
        turn(box(f"grieta_f{k}", (0.2, 0.012, 0.035), (a, -0.505, z), c["lava"], root), y=tilt)
        turn(box(f"grieta_l{k}", (0.012, 0.2, 0.035), (0.505, a, z), c["lava"], root), x=-tilt)
    return _still


def gate(root):
    """Puerta querbera: cuatro pilares de basalto con cuernos, el dintel con sus calaveras y el paso abierto en los dos sentidos, con la luz de la lava por dentro."""
    c = _colors()
    for k, (x, y) in enumerate(((-0.36, -0.36), (0.36, -0.36), (0.36, 0.36), (-0.36, 0.36))):
        box(f"pilar_piedra_{k}", (0.28, 0.28, 0.66), (x, y, 0.33), c["basalt"], root)
        box(f"pilar_basa_piedra_{k}", (0.29, 0.29, 0.12), (x, y, 0.06), c["basalt_light"], root)
        box(f"pilar_franja_equipo_{k}", (0.292, 0.292, 0.05), (x, y, 0.5), c["team"], root)
        lathe(f"pilar_aguja_{k}", x, y, [(0.21, 0.66), (0.13, 0.74), (0, 0.96)], c["roof"], root, segments=4, spin=45)
        way = 1 if x > 0 else -1
        depth = 1 if y > 0 else -1
        horn(f"pilar_cuerno_{k}", [(x + way * 0.08, y + depth * 0.08, 0.68), (x + way * 0.15, y + depth * 0.15, 0.78), (x + way * 0.13, y + depth * 0.13, 0.95)], 0.045, c["bone"], root)
    box("dintel_piedra", (0.96, 0.96, 0.16), (0, 0, 0.42), c["basalt"], root)
    box("adarve", (0.6, 0.6, 0.02), (0, 0, 0.51), c["basalt_dark"], root)
    box("umbral_lava", (0.4, 0.4, 0.02), (0, 0, 0.012), c["lava"], root)
    _skull("calavera_f", 0.0, -0.47, 0.44, 0.17, c, root)
    _skull("calavera_l", 0.47, 0.0, 0.44, 0.17, c, root, side="right")
    return _still


def market(root):
    """Mercado querbero de 3 x 3: el zoco de las almas, con tres puestos de toldos rojos en punta (velas, frascos de sangre y reliquias), los ataúdes, la jaula colgante, el pozo de fuego en medio y los faroles."""
    c = _colors()
    _court(c, root, 1.38, ((-1.14, -0.4, 0.5, 60), (1.1, -1.12, 0.42, -20)))
    g = 0.09
    stalls = (("velas", -0.7, 0.7, c["blood"]), ("frascos", 0.68, 0.74, c["team"]), ("reliquias", 0.74, -0.66, c["blood"]))
    for n, (name, x, y, cloth) in enumerate(stalls):
        for k, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
            cylinder(f"{name}_poste_hierro_{k}", 0.028, 0.86, (x + a * 0.44, y + b * 0.3, g + 0.43), c["iron"], root, segments=6)
        # Toldo en pico, de cuatro aguas, con el borde en puntas.
        verts = [(x - 0.54, y - 0.4, g + 0.8), (x + 0.54, y - 0.4, g + 0.8), (x + 0.54, y + 0.4, g + 0.8), (x - 0.54, y + 0.4, g + 0.8), (x, y, g + 1.28)]
        poly(f"{name}_toldo_tela", verts, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]], cloth, root)
        for k in range(5):
            a = x - 0.432 + 0.216 * k
            poly(f"{name}_pico_f{k}", [(a - 0.108, y - 0.4, g + 0.81), (a + 0.108, y - 0.4, g + 0.81), (a, y - 0.41, g + 0.68), (a, y - 0.38, g + 0.8)], [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]], c["gold"] if k % 2 else cloth, root)
        for k in range(4):
            b = y - 0.3 + 0.2 * k
            poly(f"{name}_pico_l{k}", [(x + 0.54, b - 0.1, g + 0.81), (x + 0.54, b + 0.1, g + 0.81), (x + 0.55, b, g + 0.68), (x + 0.52, b, g + 0.8)], [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]], c["gold"] if k % 2 else cloth, root)
        ico(f"{name}_remate_oro", 0.05, (x, y, g + 1.3), c["gold"], root)
        box(f"{name}_mostrador_piedra", (0.8, 0.26, 0.3), (x, y - 0.2, g + 0.15), c["basalt"], root)
        box(f"{name}_mostrador_tablas", (0.86, 0.32, 0.04), (x, y - 0.2, g + 0.32), c["plank"], root)
    for k in range(3):
        _candles(f"velas_{k}", -0.96 + 0.26 * k, 0.48, g + 0.34, c, root)
    for k in range(4):
        _vial(f"mercancia_{k}", 0.4 + 0.18 * k, 0.5, g + 0.34, 0.062, c, root, mat="blood" if k % 2 else "plague")
    _skull("reliquia_1", 0.56, -0.9, g + 0.44, 0.2, c, root)
    _skull("reliquia_2", 0.86, -0.9, g + 0.42, 0.16, c, root, horns=False)
    # El pozo de fuego, los ataúdes y la jaula.
    slab("pozo_borde_piedra", polygon(8, 0.34, -0.16, -0.22, 22.5), 0.05, g + 0.2, c["basalt_light"], root)
    slab("pozo_lava", polygon(8, 0.25, -0.16, -0.22, 22.5), 0.06, g + 0.215, c["lava"], root)
    _flame("pozo", -0.16, -0.22, g + 0.2, 0.13, 0.42, c, root)
    _coffin("ataud_1", -0.86, -0.36, g, 1.0, 74, c, root)
    _coffin("ataud_2", -0.78, -0.94, g, 1.0, 100, c, root)
    _coffin("ataud_3", -0.8, -0.93, g + 0.18, 0.9, 82, c, root)
    beam("jaula_poste", (0.12, -1.04, g), (0.12, -1.04, g + 1.2), 0.035, c["wood"], root)
    beam("jaula_brazo", (0.12, -1.04, g + 1.14), (-0.22, -1.04, g + 1.14), 0.028, c["wood"], root)
    beam("jaula_cadena_hierro", (-0.18, -1.04, g + 1.12), (-0.18, -1.04, g + 0.9), 0.014, c["iron"], root)
    for j in range(8):
        t = 2 * math.pi * j / 8
        beam(f"jaula_hierro_{j}", (-0.18 + 0.12 * math.cos(t), -1.04 + 0.12 * math.sin(t), g + 0.52), (-0.18 + 0.1 * math.cos(t), -1.04 + 0.1 * math.sin(t), g + 0.84), 0.011, c["iron"], root)
    lathe("jaula_tapa_hierro", -0.18, -1.04, [(0.12, g + 0.82), (0, g + 0.94)], c["iron"], root, segments=8)
    cylinder("jaula_suelo_hierro", 0.13, 0.03, (-0.18, -1.04, g + 0.52), c["iron"], root, segments=8)
    _skull("jaula_calavera", -0.18, -1.04, g + 0.62, 0.16, c, root, horns=False)
    _brazier("pebetero", 1.16, 0.02, g, 0.36, c, root)
    flag("bandera", -1.2, 0.0, 0.04, 2.0, c["iron"], c["gold"], root, w=0.44, h=0.28)
    return _still


def archery_range(root):
    """Campo de tiro querbero de 3 x 3: el patio donde aprenden los BlodPum, con tres dianas de hierro en pentáculo manchadas de sangre, el muro del fondo con pinchos, la mesa de los frascos y el tendejón en aguja."""
    c = _colors()
    straw = material("paja_diana", srgb("#b89050"))
    _court(c, root, 1.38, ((0.3, -0.3, 0.5, -25), (-0.9, -0.1, 0.36, 50), (0.98, -0.98, 0.4, 20)))
    g = 0.09
    box("muro_piedra", (2.44, 0.2, 0.84), (0.0, 1.14, g + 0.42), c["basalt"], root)
    for k in range(4):
        x = -1.2 + 0.8 * k
        box(f"muro_pilar_piedra_{k}", (0.22, 0.28, 0.94), (x, 1.14, g + 0.47), c["basalt_light"], root)
        lathe(f"muro_pilar_punta_{k}", x, 1.14, [(0.17, g + 0.94), (0, g + 1.22)], c["basalt_light"], root, segments=4, spin=45)
    _spikes("muro_pinchos", _line((-1.02, 1.14), (1.02, 1.14), 13), g + 0.84, 0.2, c, root)
    for k, (x, r) in enumerate(((-0.8, 0.27), (0.0, 0.31), (0.8, 0.27))):
        y, z = 0.86, g + 0.5
        cylinder(f"diana_paja_{k}", r, 0.14, (x, y, z), straw, root, segments=12, axis="Y")
        cylinder(f"diana_hierro_{k}", r * 1.06, 0.07, (x, y, z), c["iron"], root, segments=12, axis="Y")
        cylinder(f"diana_tela_{k}", r * 0.72, 0.15, (x, y, z), c["blood"], root, segments=12, axis="Y")
        cylinder(f"diana_paja_dentro_{k}", r * 0.58, 0.16, (x, y, z), straw, root, segments=12, axis="Y")
        for j in range(5):
            a0, a1 = math.pi / 2 + 2 * math.pi * j / 5, math.pi / 2 + 2 * math.pi * ((j + 2) % 5) / 5
            beam(f"diana_estrella_tela_{k}{j}", (x + r * 0.62 * math.cos(a0), y - 0.09, z + r * 0.62 * math.sin(a0)), (x + r * 0.62 * math.cos(a1), y - 0.09, z + r * 0.62 * math.sin(a1)), 0.018, c["blood"], root)
        for j, s in enumerate((-1, 1)):
            beam(f"diana_pata_{k}{j}", (x + s * r * 0.9, y, g), (x + s * r * 0.4, y + 0.1, z + r * 0.6), 0.03, c["wood"], root)
        blob(f"mancha_sangre_{k}", x + 0.08, y - 0.24, g + 0.01, 0.2, 0.12, 0.012, c["blood"], root, 20 * k)
    # La mesa con los frascos y la raya de tiro.
    box("raya_lava", (1.5, 0.05, 0.02), (0.2, -0.5, g + 0.012), c["lava"], root)
    box("mesa_piedra", (0.9, 0.34, 0.32), (0.4, -0.92, g + 0.16), c["basalt"], root)
    box("mesa_tablas", (0.98, 0.42, 0.05), (0.4, -0.92, g + 0.345), c["plank"], root)
    for k in range(5):
        _vial(f"frasco_{k}", 0.06 + 0.17 * k, -0.92 + 0.07 * (-1) ** k, g + 0.37, 0.068, c, root, mat="plague" if k == 3 else "blood")
    # El tendejón, a la izquierda, con las jaulas de frascos.
    tx, ty = -0.88, -0.78
    for k, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        _column(f"columna_{k}", tx + a * 0.32, ty + b * 0.32, g, 0.05, 0.66, c, root)
    _spire("tendejon", tx, ty, g + 0.7, 0.62, 0.72, c, root)
    cylinder("tina_hierro", 0.2, 0.26, (tx, ty, g + 0.13), c["iron"], root, segments=10)
    cylinder("tina_sangre", 0.17, 0.02, (tx, ty, g + 0.265), c["blood"], root, segments=10)
    pennant("estandarte_1", -0.4, 1.02, g + 0.82, 0.24, 0.5, root)
    pennant("estandarte_2", 0.4, 1.02, g + 0.82, 0.24, 0.5, root)
    _brazier("pebetero", 1.14, -0.02, g, 0.4, c, root)
    flag("bandera", 1.22, -0.5, 0.04, 2.0, c["iron"], c["gold"], root, w=0.44, h=0.28)
    return _still


def stable(root):
    """Establo querbero de 3 x 3: las cuadras del infierno, de basalto con el tejado rojo y tres arcos, dos caballos negros con las crines de fuego, la verja de pinchos, el pesebre con brasas y las sillas de montar."""
    c = _colors()
    _court(c, root, 1.38, ((-0.4, -0.96, 0.5, 15), (1.14, 0.0, 0.4, 80)))
    g = 0.09
    x, y, w, d = -0.06, 0.74, 2.3, 0.86
    front = y - d / 2
    box("cuadra_piedra", (w, d, 0.74), (x, y, g + 0.37), c["basalt"], root)
    box("zocalo_piedra", (w + 0.1, d + 0.1, 0.12), (x, y, g + 0.06), c["basalt_light"], root)
    _steep_gable("hastial_piedra", x + w / 2, front, y + d / 2, g + 0.72, g + 1.36, c["basalt"], root)
    _steep_roof("tejado", x - w / 2 - 0.1, x + w / 2 + 0.12, front - 0.22, y + d / 2 + 0.16, g + 0.66, g + 1.42, c, root, thick=0.08)
    for k, px in enumerate((-0.8, 0.0, 0.8)):
        _arch(f"cuadra_{k}", x + px, front, g + 0.02, 0.46, 0.66, c, root, glow=False)
        box(f"cuadra_puerta_{k}", (0.44, 0.05, 0.24), (x + px, front - 0.05, g + 0.13), c["plank"], root)
        box(f"cuadra_brasa_{k}", (0.3, 0.03, 0.05), (x + px, front - 0.03, g + 0.3), c["lava"], root)
    for k, px in enumerate((-0.4, 0.4)):
        pennant(f"estandarte_{k}", x + px, front - 0.04, g + 0.7, 0.2, 0.46, root)
    _arch("ventana_l", x + w / 2, y, g + 0.22, 0.24, 0.42, c, root, side="right")
    _horns("cuernos", x + w / 2 + 0.1, y, g + 1.24, 0.42, c, root, side="right")
    _skull("calavera", x, front - 0.2, g + 0.92, 0.3, c, root)
    _horse("caballo_1", 0.42, -0.5, g, 0.92, 58, c, root)
    _horse("caballo_2", -0.62, -0.34, g, 0.92, -26, c, root)
    # El pesebre, la verja y las sillas.
    box("pesebre_piedra", (0.2, 0.62, 0.2), (1.12, -0.62, g + 0.1), c["basalt_light"], root)
    box("pesebre_lava", (0.13, 0.54, 0.02), (1.12, -0.62, g + 0.205), c["lava"], root)
    for name, a, b, n in (("f1", (-1.24, -1.24), (-0.24, -1.24), 11), ("f2", (0.6, -1.24), (1.24, -1.24), 7), ("d", (1.26, -1.14), (1.26, 0.16), 13)):
        _spikes(f"verja_{name}", _line(a, b, n), g, 0.4, c, root)
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        for j, z in enumerate((0.12, 0.26)):
            box(f"verja_barra_hierro_{name}{j}", (abs(b[0] - a[0]) + 0.02, 0.022, 0.026) if a[1] == b[1] else (0.022, abs(b[1] - a[1]) + 0.02, 0.026), (*mid, g + z), c["iron"], root)
    box("caballete", (0.5, 0.08, 0.36), (-0.96, -0.94, g + 0.18), c["wood"], root)
    for k, s in enumerate((-0.13, 0.13)):
        cylinder(f"silla_equipo_{k}", 0.09, 0.18, (-0.96 + s, -0.94, g + 0.38), c["team"], root, axis="X")
    flag("bandera", -1.18, 0.12, 0.04, 2.1, c["iron"], c["gold"], root, w=0.44, h=0.28)
    return _still


def smithy(root):
    """Herrería querbera de 3 x 3: la fragua del infierno, con un volcán de basalto que echa lava por un canal hasta el molde, el yunque sobre una calavera, las guadañas y las armaduras colgadas y el tejado en aguja."""
    c = _colors()
    _court(c, root, 1.38, ((-1.1, -0.5, 0.4, 70), (0.9, -1.1, 0.4, 10)))
    g = 0.09
    # El horno volcán, con la boca encendida y la lava que baja.
    fx, fy = -0.62, 0.6
    lathe("volcan_piedra", fx, fy, [(0.72, g), (0.58, g + 0.4), (0.42, g + 0.86), (0.32, g + 1.24), (0.36, g + 1.36)], c["basalt"], root, segments=9, spin=10)
    lathe("volcan_lava", fx, fy, [(0.27, g + 1.34), (0.22, g + 1.39)], c["lava"], root, segments=9)
    _flame("volcan", fx, fy, g + 1.36, 0.17, 0.6, c, root)
    for k, (a, z, r) in enumerate(((-150, 0.1, 0.2), (-15, 0.12, 0.2), (15, 0.4, 0.15), (-165, 0.44, 0.15), (-25, 0.78, 0.13), (-125, 0.8, 0.13), (-10, 1.14, 0.1), (-110, 1.2, 0.1))):
        reach = 0.7 - 0.3 * z
        blob(f"volcan_roca_{k}", fx + reach * math.cos(math.radians(a)), fy + reach * math.sin(math.radians(a)), g + z, r, r * 0.85, r * 0.8, c["basalt_light"] if k % 2 else c["basalt_dark"], root, k * 53)
    _arch("volcan_boca", fx, fy - 0.62, g + 0.02, 0.38, 0.46, c, root)
    _skull("volcan_calavera", fx, fy - 0.56, g + 0.74, 0.36, c, root)
    box("canal_borde_piedra", (0.3, 0.7, 0.1), (fx, -0.32, g + 0.05), c["basalt_light"], root)
    box("canal_lava", (0.16, 0.72, 0.02), (fx, -0.32, g + 0.105), c["lava"], root)
    box("molde_piedra", (0.62, 0.36, 0.14), (fx, -0.8, g + 0.07), c["basalt_light"], root)
    box("molde_lava", (0.44, 0.09, 0.02), (fx, -0.8, g + 0.145), c["lava_in"], root)
    box("molde_lava_cruz", (0.07, 0.22, 0.02), (fx - 0.12, -0.8, g + 0.145), c["lava_in"], root)
    # El taller, con el tejado sobre columnas y las armas.
    x0, x1 = 0.12, 1.24
    for k, (a, b) in enumerate(((x0 + 0.08, 0.1), (x1 - 0.08, 0.1), (x1 - 0.08, 1.12), (x0 + 0.08, 1.12))):
        _column(f"columna_{k}", a, b, g, 0.065, 0.86, c, root)
    box("fondo_piedra", (1.0, 0.1, 0.86), (0.68, 1.14, g + 0.43), c["basalt"], root)
    _steep_gable("hastial_piedra", x1 - 0.03, 0.08, 1.16, g + 0.86, g + 1.38, c["basalt"], root)
    _steep_roof("tejado", x0 - 0.06, x1 + 0.08, -0.06, 1.26, g + 0.84, g + 1.44, c, root)
    for k, px in enumerate((0.38, 0.62)):
        beam(f"guadana_mango_{k}", (px, 1.06, g + 0.1), (px, 1.06, g + 0.78), 0.018, c["plank"], root)
        horn(f"guadana_hierro_{k}", [(px, 1.04, g + 0.76), (px + 0.12, 1.04, g + 0.78), (px + 0.2, 1.04, g + 0.66)], 0.035, c["iron"], root)
    lathe("armadura_hierro", 0.94, 0.94, [(0.09, g + 0.3), (0.15, g + 0.5), (0.13, g + 0.64), (0.05, g + 0.7)], c["iron"], root, segments=8)
    beam("armadura_palo", (0.94, 0.94, g), (0.94, 0.94, g + 0.4), 0.03, c["wood"], root)
    _skull("armadura_calavera", 0.94, 0.92, g + 0.8, 0.18, c, root)
    # El yunque sobre una calavera, la pila de sangre y las armas al rojo.
    _skull("yunque_base", 0.34, -0.5, g + 0.17, 0.36, c, root, horns=False)
    box("yunque_hierro", (0.4, 0.17, 0.1), (0.34, -0.5, g + 0.38), c["iron"], root)
    cylinder("yunque_pico_hierro", 0.06, 0.2, (0.62, -0.5, g + 0.39), c["iron"], root, segments=6, axis="X", radius_top=0.0)
    box("hoja_lava", (0.3, 0.05, 0.03), (0.28, -0.52, g + 0.445), c["lava"], root)
    slab("pila_borde_piedra", polygon(8, 0.22, 1.0, -0.42, 22.5), 0.05, g + 0.24, c["basalt_light"], root)
    slab("pila_sangre", polygon(8, 0.16, 1.0, -0.42, 22.5), 0.06, g + 0.25, c["blood"], root)
    box("caja_armas", (0.4, 0.2, 0.2), (0.76, -1.0, g + 0.1), c["wood"], root)
    for k in range(4):
        px = 0.62 + 0.09 * k
        beam(f"espada_hierro_{k}", (px, -1.0, g + 0.1), (px + 0.03, -0.96, g + 0.58), 0.022, c["iron"], root, radius_top=0.008)
        box(f"espada_oro_{k}", (0.075, 0.03, 0.022), (px + 0.012, -0.985, g + 0.26), c["gold"], root)
    pennant("estandarte", 0.68, -0.02, g + 0.86, 0.28, 0.4, root)
    flag("bandera", -1.2, -0.06, 0.04, 2.1, c["iron"], c["gold"], root, w=0.44, h=0.28)
    return _still


def temple(root):
    """Templo querbero de 3 x 3: el altar del sacrificio, con un pentáculo de lava en el suelo, cinco monolitos con llamas, la estatua del demonio con sus alas y cuernos sosteniendo el fuego, los atriles y las velas."""
    c = _colors()
    _court(c, root, 1.38)
    g = 0.09
    slab("grada_piedra", polygon(10, 1.26, 0, 0.02, 18), g, g + 0.1, c["basalt"], root)
    slab("grada_dentro", polygon(10, 1.1, 0, 0.02, 18), g + 0.08, g + 0.16, c["basalt_dark"], root)
    p = g + 0.16
    cx, cy, r = 0.0, -0.12, 0.8
    points = [(cx + r * math.cos(math.radians(90 + 72 * k)), cy + r * math.sin(math.radians(90 + 72 * k))) for k in range(5)]
    for k in range(5):
        (x0, y0), (x1, y1) = points[k], points[(k + 2) % 5]
        beam(f"pentaculo_lava_{k}", (x0, y0, p), (x1, y1, p), 0.032, c["lava"], root)
    ring("circulo", cx, cy, p, r, 0.032, c["lava"], root, pieces=20)
    # Los monolitos del círculo, con su llama.
    for k, (a, h) in enumerate(((200, 0.6), (165, 0.86), (15, 0.86), (-20, 0.6))):
        t = math.radians(a)
        x, y = 1.12 * math.cos(t), 0.04 + 1.12 * math.sin(t)
        lathe(f"monolito_piedra_{k}", x, y, [(0.17, g), (0.14, g + h), (0.18, g + h + 0.05), (0.18, g + h + 0.1)], c["basalt_light"], root, segments=4, spin=45)
        _flame(f"monolito_{k}", x, y, g + h + 0.08, 0.09, 0.28, c, root)
        box(f"monolito_runa_llama_{k}", (0.05, 0.02, 0.22), (x, y - 0.125, g + h * 0.55), c["lava_in"], root)
    # La estatua: el pedestal, el cuerpo encapuchado, las alas y el fuego en las manos.
    sx, sy = 0.0, 0.78
    box("pedestal_piedra", (0.86, 0.6, 0.36), (sx, sy, p + 0.18), c["basalt_light"], root)
    box("pedestal_grada_piedra", (1.02, 0.76, 0.12), (sx, sy, p + 0.06), c["basalt"], root)
    b = p + 0.36
    lathe("estatua_piedra", sx, sy, [(0.36, b), (0.26, b + 0.5), (0.3, b + 0.86), (0.13, b + 1.06)], c["basalt"], root, segments=9)
    _skull("estatua_calavera", sx, sy - 0.04, b + 1.26, 0.5, c, root)
    for k, s in enumerate((-1, 1)):
        beam(f"estatua_brazo_piedra_{k}", (sx + s * 0.26, sy, b + 0.86), (sx + s * 0.3, sy - 0.26, b + 0.6), 0.085, c["basalt"], root)
        beam(f"estatua_antebrazo_piedra_{k}", (sx + s * 0.3, sy - 0.26, b + 0.6), (sx + s * 0.12, sy - 0.42, b + 0.66), 0.075, c["basalt"], root)
        wing = [(sx + s * 0.16, sy + 0.12, b + 0.94), (sx + s * 0.62, sy + 0.18, b + 1.5), (sx + s * 0.98, sy + 0.2, b + 1.26), (sx + s * 0.84, sy + 0.2, b + 0.92), (sx + s * 0.62, sy + 0.18, b + 0.74), (sx + s * 0.44, sy + 0.16, b + 0.44)]
        verts = wing + [(a, y + 0.05, z) for a, y, z in wing]
        poly(f"estatua_ala_piedra_{k}", verts, [[0, 1, 5], [1, 4, 5], [1, 3, 4], [1, 2, 3], [11, 7, 6], [11, 10, 7], [10, 9, 7], [9, 8, 7], *[[j, 6 + j, 6 + (j + 1) % 6, (j + 1) % 6] for j in range(6)]], c["basalt_dark"], root)
        for j in (2, 3, 5):
            beam(f"estatua_ala_hueso_{k}{j}", (wing[1][0], wing[1][1] - 0.02, wing[1][2]), (wing[j][0], wing[j][1] - 0.02, wing[j][2]), 0.022, c["bone_dark"], root)
        pennant(f"pedestal_estandarte_{k}", sx + s * 0.3, sy - 0.32, p + 0.4, 0.2, 0.36, root)
    _flame("estatua", sx, sy - 0.44, b + 0.64, 0.13, 0.42, c, root)
    # El altar del centro con el cáliz y las velas en las puntas.
    box("altar_piedra", (0.52, 0.28, 0.26), (cx, cy, p + 0.13), c["basalt_light"], root)
    box("altar_tela", (0.24, 0.3, 0.27), (cx, cy, p + 0.137), c["team"], root)
    lathe("caliz_oro", cx, cy, [(0.05, p + 0.27), (0.02, p + 0.31), (0.07, p + 0.4)], c["gold"], root, segments=8)
    for k in (1, 2, 3, 4):
        _candles(f"velas_{k}", points[k][0], points[k][1], p, c, root)
    for k, s in enumerate((-1, 1)):
        _brazier(f"pebetero_{k}", s * 0.72, -1.18, g, 0.4, c, root)
    flag("bandera", 1.24, -0.86, 0.04, 2.0, c["iron"], c["gold"], root, w=0.44, h=0.28)
    return _still


def siege_workshop(root):
    """Taller de asedio querbero de 3 x 3: la nave de los ingenios, abierta y con el tejado rojo, una catapulta de hueso con la bola en llamas, el ariete con cabeza de carnero, las cadenas, los engranajes y las bombas."""
    c = _colors()
    _court(c, root, 1.38, ((-0.2, -1.12, 0.6, 5), (1.16, -0.4, 0.4, 85)))
    g = 0.09
    for k, (x, y) in enumerate(((-1.12, 0.2), (0.0, 0.2), (1.12, 0.2), (1.12, 1.12), (-1.12, 1.12))):
        _column(f"columna_{k}", x, y, g, 0.085, 1.06, c, root)
    box("fondo_piedra", (2.3, 0.12, 1.06), (0, 1.16, g + 0.53), c["basalt"], root)
    for k, x in enumerate((-0.56, 0.56)):
        _arch(f"fondo_ventana_{k}", x, 1.1, g + 0.4, 0.26, 0.5, c, root)
    box("arquitrabe_piedra", (2.46, 0.17, 0.14), (0, 0.2, g + 1.12), c["basalt"], root)
    _steep_gable("hastial_piedra", 1.2, 0.16, 1.2, g + 1.1, g + 1.68, c["basalt"], root)
    _steep_roof("tejado", -1.28, 1.32, 0.0, 1.32, g + 1.1, g + 1.74, c, root, thick=0.08)
    _skull("calavera", 0.0, 0.08, g + 1.2, 0.34, c, root)
    # La catapulta, delante a la derecha.
    kx, ky = 0.58, -0.5
    for k, s in enumerate((-1, 1)):
        box(f"catapulta_larguero_{k}", (0.08, 1.1, 0.1), (kx + s * 0.26, ky, g + 0.24), c["wood"], root)
        for j, b in enumerate((-0.36, 0.38)):
            cylinder(f"catapulta_rueda_{k}{j}", 0.2, 0.08, (kx + s * 0.36, ky + b, g + 0.2), c["plank"], root, segments=11, axis="X")
            cylinder(f"catapulta_rueda_hierro_{k}{j}", 0.21, 0.04, (kx + s * 0.36, ky + b, g + 0.2), c["iron"], root, segments=11, axis="X")
            cylinder(f"catapulta_eje_hierro_{k}{j}", 0.05, 0.12, (kx + s * 0.36, ky + b, g + 0.2), c["iron"], root, segments=7, axis="X")
        beam(f"catapulta_montante_{k}", (kx + s * 0.26, ky - 0.34, g + 0.26), (kx + s * 0.22, ky - 0.06, g + 0.86), 0.045, c["wood"], root)
        beam(f"catapulta_tirante_{k}", (kx + s * 0.26, ky + 0.3, g + 0.26), (kx + s * 0.22, ky - 0.06, g + 0.86), 0.04, c["wood"], root)
    beam("catapulta_travesano", (kx - 0.28, ky - 0.06, g + 0.84), (kx + 0.28, ky - 0.06, g + 0.84), 0.05, c["plank"], root)
    beam("catapulta_brazo_hueso", (kx, ky - 0.2, g + 0.3), (kx, ky + 0.36, g + 1.14), 0.05, c["bone"], root)
    lathe("catapulta_cuchara_hierro", kx, ky + 0.42, [(0.06, g + 1.1), (0.16, g + 1.18), (0.17, g + 1.26)], c["iron"], root, segments=9)
    ico("catapulta_bola_lava", 0.13, (kx, ky + 0.42, g + 1.28), c["lava"], root)
    _flame("catapulta", kx, ky + 0.42, g + 1.34, 0.1, 0.32, c, root)
    _horns("catapulta_cuernos", kx, ky - 0.56, g + 0.26, 0.34, c, root)
    # El ariete colgado bajo el tejado: un tronco con cabeza de carnero.
    cylinder("ariete", 0.11, 1.2, (-0.58, 0.44, g + 0.52), c["wood"], root, axis="Y")
    for k, b in enumerate((0.16, 0.72)):
        beam(f"ariete_cadena_hierro_{k}", (-0.58, b, g + 0.6), (-0.58, b, g + 1.1), 0.016, c["iron"], root)
        cylinder(f"ariete_aro_hierro_{k}", 0.12, 0.06, (-0.58, b, g + 0.52), c["iron"], root, axis="Y")
    _skull("ariete_carnero", -0.58, -0.22, g + 0.54, 0.4, c, root)
    # Engranajes, bombas y tablones.
    for k, (x, y, r) in enumerate(((-1.06, -0.62, 0.24), (-0.8, -0.72, 0.16))):
        turn(cylinder(f"engranaje_hierro_{k}", r, 0.06, (x, y, g + r), c["iron"], root, segments=10, axis="Y"), z=-12)
        cylinder(f"engranaje_hueco_{k}", r * 0.34, 0.08, (x, y, g + r), c["dark"], root, segments=8, axis="Y")
        for j in range(8):
            t = 2 * math.pi * j / 8
            box(f"engranaje_diente_hierro_{k}{j}", (0.06, 0.06, 0.06), (x + r * 1.05 * math.cos(t), y, g + r + r * 1.05 * math.sin(t) * 0.98), c["iron"], root)
    for k, (x, y, z) in enumerate(((-0.42, -1.0, 0), (-0.18, -1.02, 0), (-0.3, -0.84, 0), (-0.3, -0.96, 0.17))):
        ico(f"bomba_{k}", 0.115, (x, y, g + 0.11 + z), c["basalt_dark"], root)
        ico(f"bomba_mecha_llama_{k}", 0.03, (x, y, g + 0.235 + z), c["lava_in"], root)
    pennant("estandarte_1", -0.56, 0.1, g + 1.14, 0.24, 0.42, root)
    pennant("estandarte_2", 0.56, 0.1, g + 1.14, 0.24, 0.42, root)
    flag("bandera", -1.22, -1.14, 0.04, 2.0, c["iron"], c["gold"], root, w=0.44, h=0.28)
    return _still


def fortress(root):
    """Fortaleza querbera de 4 x 4: la ciudadela del infierno, rodeada de un foso de lava con su puente, con murallas de basalto en punta, cuatro torres en aguja con cuernos, la puerta en las fauces de una calavera enorme y el torreón con el fuego eterno arriba."""
    c = _colors()
    half = 1.86
    slab("ceniza_suelo", polygon(8, half * 1.06 / math.cos(math.pi / 8), spin=22.5), 0, 0.04, c["ash"], root)
    box("losa", (half * 1.96, half * 1.96, 0.08), (0, 0, 0.05), c["basalt_dark"], root)
    # El foso.
    box("foso_lava", (3.42, 3.42, 0.03), (0, 0, 0.085), c["lava"], root)
    for k in range(9):
        t = -1.5 + 0.375 * k
        blob(f"foso_viva_f{k}", t, -1.62, 0.1, 0.13, 0.05, 0.012, c["lava_in"], root, 12 * k)
        blob(f"foso_viva_l{k}", 1.62, t, 0.1, 0.05, 0.13, 0.012, c["lava_in"], root, 12 * k)
    g = 0.12
    box("isla_piedra", (3.02, 3.02, 0.14), (0, 0, g), c["basalt_light"], root)
    box("puente", (0.66, 0.5, 0.06), (0, -1.64, g + 0.05), c["plank"], root)
    for k, s in enumerate((-1, 1)):
        beam(f"puente_cadena_hierro_{k}", (s * 0.32, -1.86, g + 0.1), (s * 0.4, -1.46, g + 0.86), 0.02, c["iron"], root)
    e = 1.3
    g += 0.07
    # Las murallas, con sus puntas.
    for name, x, y, w, d in (("b", 0, e, 2 * e, 0.3), ("i", -e, 0, 0.3, 2 * e), ("d", e, 0, 0.3, 2 * e), ("f", 0, -e, 2 * e, 0.3)):
        box(f"muro_piedra_{name}", (w, d, 0.9), (x, y, g + 0.45), c["basalt"], root)
        box(f"muro_cornisa_piedra_{name}", (w + 0.06, d + 0.06, 0.08), (x, y, g + 0.9), c["basalt_light"], root)
    for k in range(7):
        t = -0.9 + 0.3 * k
        for name, x, y in (("b", t, e), ("i", -e, t), ("d", e, t), ("f", t, -e)):
            if name == "f" and abs(t) < 0.45:
                continue
            lathe(f"muro_almena_piedra_{name}{k}", x, y, [(0.12, g + 0.93), (0.11, g + 1.04), (0, g + 1.26)], c["basalt_light"], root, segments=4, spin=45)
    for k, t in enumerate((-0.6, 0.0, 0.6)):
        _arch(f"muro_luz_l{k}", e + 0.15, t, g + 0.24, 0.16, 0.44, c, root, side="right")
    for k, t in enumerate((-0.3, 0.3)):
        pennant(f"muro_estandarte_l{k}", e + 0.17, t, g + 0.84, 0.24, 0.56, root, side="right")
    # Las cuatro torres.
    for k, (sx, sy) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        tx, ty = sx * e, sy * e
        lathe(f"torre_piedra_{k}", tx, ty, [(0.44, 0.08), (0.36, g + 0.4), (0.33, g + 1.4), (0.42, g + 1.56), (0.42, g + 1.7)], c["basalt"], root, segments=8, spin=22.5)
        lathe(f"torre_franja_piedra_{k}", tx, ty, [(0.37, g + 0.96), (0.37, g + 1.04)], c["basalt_light"], root, segments=8, spin=22.5)
        _spire(f"torre_{k}", tx, ty, g + 1.72, 0.5, 1.06, c, root, sides=8, spin=22.5)
        _arch(f"torre_luz_{k}", tx, ty - 0.335, g + 1.06, 0.13, 0.34, c, root)
        _arch(f"torre_luz_l{k}", tx + 0.335, ty, g + 1.06, 0.13, 0.34, c, root, side="right")
        for j in range(4):
            a = math.pi / 2 * j + math.pi / 4
            ca, sa = math.cos(a), math.sin(a)
            horn(f"torre_cuerno_{k}{j}", [(tx + 0.38 * ca, ty + 0.38 * sa, g + 1.6), (tx + 0.54 * ca, ty + 0.54 * sa, g + 1.76), (tx + 0.5 * ca, ty + 0.5 * sa, g + 2.02)], 0.065, c["bone"], root)
    # La puerta: las fauces de una calavera enorme.
    box("puerta_cuerpo_piedra", (1.04, 0.46, 1.16), (0, -e, g + 0.58), c["basalt"], root)
    _arch("puerta", 0, -e - 0.23, g - 0.02, 0.56, 0.72, c, root)
    _skull("puerta_calavera", 0, -e - 0.16, g + 1.18, 0.86, c, root)
    for k, s in enumerate((-1, 1)):
        cylinder(f"puerta_colmillo_hueso_{k}", 0.05, 0.26, (s * 0.16, -e - 0.3, g + 0.68), c["bone"], root, segments=6, radius_top=0.0).rotation_euler = (math.pi, 0, 0)
        pennant(f"puerta_estandarte_{k}", s * 0.42, -e - 0.25, g + 0.98, 0.16, 0.6, root)
    # El torreón, con el fuego eterno.
    x, y = 0.0, 0.3
    lathe("torreon_piedra", x, y, [(0.92, g), (0.76, g + 0.9), (0.68, g + 1.9)], c["basalt"], root, segments=4, spin=45)
    box("torreon_cornisa_piedra", (1.14, 1.14, 0.14), (x, y, g + 1.94), c["basalt_light"], root)
    for k, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        lathe(f"torreon_aguja_{k}", x + a * 0.5, y + b * 0.5, [(0.17, g + 2.0), (0.15, g + 2.2), (0, g + 2.7)], c["roof"], root, segments=4, spin=45)
        horn(f"torreon_cuerno_{k}", [(x + a * 0.3, y + b * 0.3, g + 2.0), (x + a * 0.5, y + b * 0.5, g + 2.34), (x + a * 0.46, y + b * 0.46, g + 2.72), (x + a * 0.26, y + b * 0.26, g + 3.04)], 0.1, c["bone"], root)
    for k, z in enumerate((0.96, 1.4)):
        _arch(f"torreon_luz_f{k}", x + (0.16 if k else -0.16), y - 0.52 + 0.03 * k, g + z, 0.18, 0.4, c, root)
        _arch(f"torreon_luz_l{k}", x + 0.52 - 0.03 * k, y + (0.16 if k else -0.16), g + z, 0.18, 0.4, c, root, side="right")
    lathe("eterno_cuenco_hierro", x, y, [(0.2, g + 2.0), (0.38, g + 2.12), (0.42, g + 2.24)], c["iron"], root, segments=10)
    lathe("eterno_llama", x, y, [(0.3, g + 2.2), (0.36, g + 2.44), (0.26, g + 2.72), (0.1, g + 3.02), (0, g + 3.3)], c["lava"], root, segments=10)
    lathe("eterno_llama_viva", x + 0.12, y - 0.14, [(0.18, g + 2.22), (0.23, g + 2.42), (0.12, g + 2.66), (0, g + 2.92)], c["lava_in"], root, segments=10)
    pennant("torreon_estandarte", x + 0.02, y - 0.56, g + 1.9, 0.4, 0.5, root)
    flag("bandera", x + 0.5, y + 0.5, g + 2.0, g + 3.3, c["iron"], c["gold"], root, w=0.54, h=0.34)
    return _still


_ALL = (house, town_center, barracks, watch_tower, storehouse, granary, farm, dock, wall, gate, market, archery_range, stable, smithy, temple, siege_workshop, fortress)
MODELS = {f"querberos_{model.__name__}": model for model in _ALL}
