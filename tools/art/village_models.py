"""Los edificios de la aldea: la casa, el centro urbano, el almacén, el granero y la granja.

En el juego se ven las caras de delante (y negativa) y de la derecha (x positiva): ahí va el detalle.
"""

import math

from models import _prism, _still, box, cylinder, ico, material, poly, srgb


def _colors():
    return {
        "stone": material("piedra", srgb("#737a8c")),
        "stone_light": material("piedra_clara", srgb("#a3a9b8")),
        "stone_dark": material("piedra_oscura", srgb("#4a5162")),
        "wall": material("cal", srgb("#e2c79a")),
        "beam": material("vigas", srgb("#5c3a22")),
        "plank": material("tablas", srgb("#b07d4a")),
        "door": material("madera_puerta", srgb("#7a4a2a")),
        "roof": material("tejado", srgb("#9b2c2c")),
        "ridge": material("tejado_oscuro", srgb("#6b1f22")),
        "straw": material("paja", srgb("#c9a032")),
        "sack": material("tela_saco", srgb("#d9bd8c")),
        "dark": material("hueco", srgb("#1b1f2a")),
        "iron": material("hierro", srgb("#4a4f5c")),
        "leaf": material("hoja_huerto", srgb("#4f8a3a")),
        "earth": material("tierra_labrada", srgb("#7a5230")),
        "team": material("bandera_equipo", (1, 1, 1), team=True),
    }


def _turn(obj, x=0.0, y=0.0, z=0.0):
    obj.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
    return obj


def _gable(name, x0, x1, y0, y1, z0, z1, c, root, thick=0.07):
    """Tejado a dos aguas con la cumbrera a lo largo de x: dos faldones con grosor, la fila de
    tejas de la cumbrera y las tablas que rematan los lados."""
    mid = (y0 + y1) / 2
    for side, y in (("delante", y0), ("detras", y1)):
        verts = [(x, a, b + t) for t in (0, thick) for x in (x0, x1) for a, b in ((y, z0), (mid, z1))]
        # Cada faldón es una losa inclinada: 4 esquinas abajo y 4 arriba.
        faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6]]
        poly(f"{name}_{side}", verts, faces, c["roof"], root)
        length = math.hypot(mid - y, z1 - z0)
        tilt = math.degrees(math.atan2(z1 - z0, mid - y))
        for k, x in enumerate((x0, x1)):
            board = box(f"{name}_{side}_remate_{k}", (0.05, length + 0.04, 0.09), (x, (y + mid) / 2, (z0 + z1) / 2 + thick * 0.5), c["door"], root)
            _turn(board, x=tilt)
    cylinder(f"{name}_cumbrera", 0.055, x1 - x0 + 0.06, (0.5 * (x0 + x1), mid, z1 + thick), c["ridge"], root, segments=6, axis="X")


def _gable_wall(name, x, y0, y1, z0, z1, mat, root, depth=0.05):
    """El triángulo de pared que cierra un tejado a dos aguas por un lado."""
    mid = (y0 + y1) / 2
    verts = [(x + d, a, b) for d in (-depth, 0) for a, b in ((y0, z0), (y1, z0), (mid, z1))]
    poly(name, verts, [[0, 1, 2], [3, 5, 4], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], mat, root)


def _window(name, x, y, z, c, root, side="front", size=0.17, box_of_flowers=False):
    """Ventana con marco, parteluz y contraventanas abiertas; mira al frente o a la derecha."""

    def put(part, along, out, up, w, d, h, mat):
        if side == "front":
            return box(f"{name}_{part}", (w, d, h), (x + along, y - out, z + up), mat, root)
        return box(f"{name}_{part}", (d, w, h), (x + out, y + along, z + up), mat, root)

    put("hueco", 0, 0.01, 0, size, 0.03, size * 1.15, c["dark"])
    put("dintel", 0, 0.02, size * 0.68, size + 0.1, 0.05, 0.045, c["beam"])
    put("alfeizar", 0, 0.03, -size * 0.68, size + 0.1, 0.07, 0.04, c["beam"])
    put("parteluz", 0, 0.03, 0, 0.022, 0.03, size * 1.15, c["beam"])
    for k, s in enumerate((-1, 1)):
        put(f"contra_{k}", s * (size * 0.5 + 0.055), 0.03, 0, 0.09, 0.03, size * 1.2, c["door"])
    if box_of_flowers:
        put("macetero", 0, 0.08, -size * 0.6, size + 0.06, 0.07, 0.06, c["plank"])
        for k, s in enumerate((-0.07, 0.0, 0.07)):
            at = (x + s, y - 0.08, z - size * 0.6 + 0.05) if side == "front" else (x + 0.08, y + s, z - size * 0.6 + 0.05)
            ico(f"{name}_flor_{k}", 0.04, at, c["leaf"], root)


def _door(name, x, y, z, w, h, c, root):
    """Puerta de tablas en arco bajo, con marco, herrajes y escalón, mirando al frente."""
    box(f"{name}_marco", (w + 0.12, 0.06, h + 0.07), (x, y - 0.015, z + h / 2 + 0.03), c["beam"], root)
    box(f"{name}_hoja", (w, 0.05, h), (x, y - 0.035, z + h / 2), c["door"], root)
    for k, up in enumerate((0.25, 0.75)):
        box(f"{name}_herraje_{k}", (w * 0.8, 0.02, 0.03), (x - w * 0.08, y - 0.065, z + h * up), c["iron"], root)
    ico(f"{name}_tirador", 0.022, (x + w * 0.32, y - 0.075, z + h * 0.48), c["iron"], root)
    box(f"{name}_escalon", (w + 0.2, 0.18, 0.05), (x, y - 0.1, z - 0.01), c["stone_light"], root)


def _barrel(name, x, y, z, c, root, r=0.09, h=0.22):
    cylinder(f"{name}_bajo", r * 0.84, h / 2, (x, y, z + h / 4), c["plank"], root, radius_top=r)
    cylinder(f"{name}_alto", r, h / 2, (x, y, z + h * 0.75), c["plank"], root, radius_top=r * 0.84)
    for k, up in enumerate((0.24, 0.76)):
        cylinder(f"{name}_aro_{k}", r * 0.99, 0.025, (x, y, z + h * up), c["iron"], root)
    cylinder(f"{name}_tapa", r * 0.7, 0.012, (x, y, z + h + 0.004), c["door"], root)


def _sack(name, x, y, z, c, root, r=0.1):
    bag = ico(f"{name}_bolsa", 1.0, (x, y, z + r * 0.85), c["sack"], root)
    bag.scale = (r, r * 0.9, r * 1.05)
    cylinder(f"{name}_boca", r * 0.3, r * 0.5, (x, y, z + r * 1.95), c["sack"], root, segments=6, radius_top=r * 0.5)


def _crate(name, x, y, z, s, c, root, turn=0.0):
    _turn(box(f"{name}_caja", (s, s, s), (x, y, z + s / 2), c["plank"], root), z=turn)
    for k, up in enumerate((0.1, 0.9)):
        _turn(box(f"{name}_liston_{k}", (s * 1.08, s * 1.08, s * 0.14), (x, y, z + s * up), c["beam"], root), z=turn)


def _logs(name, x, y, z, length, rows, c, root, r=0.075):
    """Pila de troncos a lo largo de x, con los cortes claros en las puntas."""
    n = 0
    for level in range(rows):
        for k in range(rows - level):
            yy = y + (k - (rows - level - 1) / 2) * r * 2.02
            zz = z + r + level * r * 1.74
            cylinder(f"{name}_tronco_{n}", r, length, (x + 0.02 * ((n * 7) % 3 - 1), yy, zz), c["beam"], root, axis="X")
            cylinder(f"{name}_corte_{n}", r * 0.8, length + 0.012, (x + 0.02 * ((n * 7) % 3 - 1), yy, zz), c["plank"], root, axis="X")
            n += 1


def _flag(x, y, z0, z1, c, root):
    cylinder("mastil", 0.03, z1 - z0, (x, y, (z0 + z1) / 2), c["beam"], root, segments=5)
    ico("mastil_bola", 0.05, (x, y, z1 + 0.03), c["straw"], root)
    box("bandera", (0.03, 0.4, 0.26), (x, y + 0.22, z1 - 0.17), c["team"], root)


def _timber(name, x, y, z0, z1, w, d, c, root, front=(), side=()):
    """Entramado de vigas de una casa de w x d: esquinas, soleras y aspas. `front` y `side`, los
    postes de delante y de la derecha (a lo largo de cada pared)."""
    h = z1 - z0
    mid = (z0 + z1) / 2
    for k, (sx, sy) in enumerate(((-1, -1), (1, -1), (1, 1))):
        box(f"{name}_esquina_{k}", (0.09, 0.09, h), (x + sx * w / 2, y + sy * d / 2, mid), c["beam"], root)
    for k, zz in enumerate((z0 + 0.03, z1 - 0.03)):
        box(f"{name}_solera_f{k}", (w + 0.04, 0.05, 0.065), (x, y - d / 2 - 0.005, zz), c["beam"], root)
        box(f"{name}_solera_l{k}", (0.05, d + 0.04, 0.065), (x + w / 2 + 0.005, y, zz), c["beam"], root)
    for k, along in enumerate(front):
        box(f"{name}_poste_f{k}", (0.06, 0.04, h), (x + along, y - d / 2 - 0.005, mid), c["beam"], root)
    for k, along in enumerate(side):
        box(f"{name}_poste_l{k}", (0.04, 0.06, h), (x + w / 2 + 0.005, y + along, mid), c["beam"], root)


def house(root):
    """Casa de 2 x 2: planta de cal con entramado de vigas sobre un zócalo de piedra, tejado a dos aguas con chimenea, un cobertizo con la leña, un huerto con su valla, un barril y la bandera del equipo."""
    c = _colors()
    # El suelo: un patio de tierra con el camino de losas hasta la puerta.
    _prism("patio", [(-0.86, -0.8), (-0.4, -0.9), (0.5, -0.88), (0.88, -0.6), (0.9, 0.5), (0.7, 0.88), (-0.6, 0.88), (-0.9, 0.5)], 0, 0.035, c["earth"], root)
    for k, (x, y, r) in enumerate(((0.12, -0.52, 0.11), (0.22, -0.7, 0.1), (0.06, -0.84, 0.09))):
        cylinder(f"losa_{k}", r, 0.03, (x, y, 0.05), c["stone_light"], root, segments=6)
    # La casa, con la fachada y el lado derecho a la vista.
    x, y, w, d = -0.06, 0.18, 1.36, 0.98
    box("zocalo", (w + 0.1, d + 0.1, 0.2), (x, y, 0.1), c["stone"], root)
    box("muros", (w, d, 0.56), (x, y, 0.46), c["wall"], root)
    _timber("entramado", x, y, 0.2, 0.76, w, d, c, root, front=(-0.24, 0.42), side=(0.0,))
    front = y - d / 2
    _door("puerta", 0.1 - 0.06, front, 0.2, 0.26, 0.42, c, root)
    _window("ventana_1", x - 0.45, front, 0.5, c, root, box_of_flowers=True)
    _window("ventana_2", x + w / 2, y - 0.24, 0.5, c, root, side="right")
    _window("ventana_3", x + w / 2, y + 0.25, 0.5, c, root, side="right")
    _gable_wall("hastial", x + w / 2, front, y + d / 2, 0.74, 1.24, c["wall"], root)
    for k, tilt in enumerate((-1, 1)):
        _turn(box(f"aspa_{k}", (0.04, 0.05, 0.36), (x + w / 2 + 0.005, y + tilt * 0.13, 0.9), c["beam"], root), x=tilt * 32)
    _gable("tejado", x - w / 2 - 0.12, x + w / 2 + 0.12, front - 0.17, y + d / 2 + 0.17, 0.66, 1.28, c, root)
    # La chimenea de piedra, con su remate.
    box("chimenea", (0.2, 0.2, 0.62), (-0.42, 0.42, 1.2), c["stone"], root)
    box("chimenea_remate", (0.27, 0.27, 0.07), (-0.42, 0.42, 1.52), c["stone_light"], root)
    box("chimenea_boca", (0.13, 0.13, 0.02), (-0.42, 0.42, 1.56), c["dark"], root)
    # Delante, a la izquierda, el huerto con su valla; a la derecha, el barril y la leña.
    box("huerto", (0.6, 0.34, 0.05), (-0.52, -0.6, 0.05), c["earth"], root)
    for k in range(8):
        ico(f"col_hoja_{k}", 0.06, (-0.74 + 0.15 * (k % 4), -0.68 + 0.16 * (k // 4), 0.1), c["leaf"], root)
    for k, px in enumerate((-0.84, -0.52, -0.2)):
        box(f"valla_poste_{k}", (0.045, 0.045, 0.22), (px, -0.82, 0.13), c["beam"], root)
    for k, z in enumerate((0.11, 0.19)):
        box(f"valla_tabla_{k}", (0.72, 0.025, 0.035), (-0.52, -0.82, z), c["plank"], root)
    _barrel("barril", 0.5, front - 0.13, 0.03, c, root)
    _logs("lena", 0.52, -0.62, 0.03, 0.34, 2, c, root, r=0.055)
    _flag(0.82, -0.4, 0.0, 1.5, c, root)
    return _still


def town_center(root):
    """Centro urbano de 3 x 3: la gran sala con entramado, tejado a dos aguas y un porche con los estandartes del equipo, la torre de piedra con almenas y la bandera, un ala más baja, el pozo, y los carros y barriles de la plaza."""
    c = _colors()
    # La plaza de losas, con el borde algo más alto y dos escalones delante.
    box("plaza", (2.76, 2.76, 0.1), (0, 0, 0.05), c["stone_dark"], root)
    box("losas", (2.62, 2.62, 0.05), (0, 0, 0.115), c["stone"], root)
    g = 0.14
    # La gran sala, al fondo.
    x, y, w, d = 0.34, 0.56, 1.76, 1.16
    front = y - d / 2
    box("zocalo", (w + 0.12, d + 0.12, 0.26), (x, y, g + 0.13), c["stone"], root)
    box("muros", (w, d, 0.82), (x, y, g + 0.66), c["wall"], root)
    _timber("entramado", x, y, g + 0.26, g + 1.07, w, d, c, root, front=(-0.62, -0.3, 0.3, 0.62), side=(-0.2, 0.2))
    _window("ventana_lado", x + w / 2, y, g + 0.72, c, root, side="right", size=0.2)
    for k, along in enumerate((-0.46, 0.46)):
        for j, tilt in enumerate((-1, 1)):
            _turn(box(f"aspa_{k}_{j}", (0.045, 0.04, 0.4), (x + along, front - 0.006, g + 0.44), c["beam"], root), y=tilt * 40)
        _window(f"ventana_{k}", x + along, front, g + 0.82, c, root, size=0.18)
    _gable_wall("hastial", x + w / 2, front, y + d / 2, g + 1.04, g + 1.72, c["wall"], root)
    for k, tilt in enumerate((-1, 1)):
        _turn(box(f"aspa_hastial_{k}", (0.04, 0.06, 0.5), (x + w / 2 + 0.005, y + tilt * 0.17, g + 1.26), c["beam"], root), x=tilt * 32)
    _gable("tejado", x - w / 2 - 0.16, x + w / 2 + 0.16, front - 0.2, y + d / 2 + 0.2, g + 0.94, g + 1.78, c, root, thick=0.09)
    # El porche de la entrada: dos columnas, su tejadillo y los estandartes del equipo.
    _door("puerta", x, front, g + 0.1, 0.42, 0.62, c, root)
    for k, s in enumerate((-1, 1)):
        cylinder(f"columna_{k}", 0.05, 0.72, (x + s * 0.34, front - 0.36, g + 0.42), c["beam"], root)
        box(f"columna_basa_{k}", (0.15, 0.15, 0.1), (x + s * 0.34, front - 0.36, g + 0.05), c["stone_light"], root)
        box(f"estandarte_{k}", (0.17, 0.03, 0.5), (x + s * 0.34, front - 0.42, g + 0.52), c["team"], root)
    slab = [(x - 0.5, front - 0.52, g + 0.76), (x + 0.5, front - 0.52, g + 0.76), (x + 0.5, front + 0.02, g + 1.02), (x - 0.5, front + 0.02, g + 1.02)]
    poly("porche", slab + [(a, b, z + 0.06) for a, b, z in slab], [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], c["roof"], root)
    # La torre de piedra, a la izquierda, con su bandera.
    tx, ty = -0.84, 0.36
    box("torre_zocalo", (0.94, 0.94, 0.3), (tx, ty, g + 0.15), c["stone_dark"], root)
    box("torre", (0.8, 0.8, 1.86), (tx, ty, g + 1.1), c["stone"], root)
    box("torre_franja", (0.88, 0.88, 0.08), (tx, ty, g + 1.42), c["stone_light"], root)
    box("torre_cornisa", (0.98, 0.98, 0.14), (tx, ty, g + 2.06), c["stone_light"], root)
    for k in range(3):
        t = -0.39 + 0.39 * k
        for name, px, py in (("d", t, -0.39), ("l", 0.39, t), ("f", t, 0.39), ("i", -0.39, t)):
            box(f"almena_{name}{k}", (0.2, 0.2, 0.2), (tx + px, ty + py, g + 2.22), c["stone"], root)
    for k, (px, py, ww, dd, z) in enumerate(((0, -0.41, 0.09, 0.04, 0.95), (0, -0.41, 0.09, 0.04, 1.74), (0.41, 0, 0.04, 0.09, 0.95), (0.41, 0, 0.04, 0.09, 1.74))):
        box(f"saetera_{k}", (ww, dd, 0.28), (tx + px, ty + py, g + z), c["dark"], root)
        box(f"saetera_dintel_{k}", (ww + (0.1 if dd < ww else 0.02), dd + (0.1 if ww < dd else 0.02), 0.06), (tx + px, ty + py, g + z + 0.18), c["stone_light"], root)
    box("torre_escudo", (0.34, 0.04, 0.42), (tx, ty - 0.42, g + 1.36), c["team"], root)
    _flag(tx, ty, g + 2.1, g + 3.1, c, root)
    # El pozo de la plaza.
    px, py = -0.12, -0.92
    cylinder("pozo", 0.24, 0.24, (px, py, g + 0.12), c["stone_light"], root, segments=8)
    cylinder("pozo_agua", 0.17, 0.02, (px, py, g + 0.24), c["dark"], root, segments=8)
    for k, s in enumerate((-1, 1)):
        box(f"pozo_poste_{k}", (0.05, 0.05, 0.52), (px + s * 0.22, py, g + 0.42), c["beam"], root)
    cylinder("pozo_torno", 0.03, 0.44, (px, py, g + 0.5), c["plank"], root, segments=6, axis="X")
    cylinder("pozo_cuerda", 0.012, 0.2, (px, py, g + 0.4), c["sack"], root, segments=5)
    cylinder("pozo_cubo", 0.05, 0.08, (px, py, g + 0.3), c["plank"], root, segments=8, radius_top=0.06)
    _gable("pozo_tejado", px - 0.32, px + 0.32, py - 0.24, py + 0.24, g + 0.62, g + 0.84, c, root, thick=0.04)
    # La vida de la plaza: barriles, cajas, sacos y leña.
    _barrel("barril_1", -0.98, -0.28, g, c, root, r=0.11, h=0.27)
    _barrel("barril_2", -0.72, -0.34, g, c, root, r=0.11, h=0.27)
    _crate("bulto_1", -1.04, -0.66, g, 0.26, c, root, turn=12)
    _crate("bulto_2", -1.0, -0.98, g, 0.2, c, root, turn=-20)
    _sack("saco_1", 1.12, -0.42, g, c, root)
    _sack("saco_2", 1.14, -0.64, g, c, root, r=0.09)
    _logs("lena", 1.04, -0.16, g, 0.34, 2, c, root, r=0.06)
    return _still


def storehouse(root):
    """Almacén de 2 x 2: un cobertizo abierto de postes y tejado a dos aguas de tablas, con los troncos apilados, los bloques de piedra, el carbón, las cajas y el cofre del oro, y la bandera del equipo."""
    c = _colors()
    gold = material("oro_cofre", srgb("#f0c84a"))
    coal = material("roca_mineral", srgb("#5a5f6e"))
    box("suelo", (1.7, 1.7, 0.08), (0, 0, 0.04), c["stone_dark"], root)
    box("tarima", (1.56, 1.56, 0.05), (0, 0, 0.1), c["plank"], root)
    g = 0.125
    # La estructura: seis postes con sus tornapuntas y las vigas de arriba.
    for k, (x, y) in enumerate(((-0.7, -0.62), (0.0, -0.62), (0.7, -0.62), (-0.7, 0.62), (0.0, 0.62), (0.7, 0.62))):
        box(f"poste_{k}", (0.09, 0.09, 0.8), (x, y, g + 0.4), c["beam"], root)
        box(f"basa_{k}", (0.16, 0.16, 0.08), (x, y, g + 0.04), c["stone_light"], root)
        for j, s in enumerate((-1, 1)):
            if abs(x + s * 0.2) < 0.75:
                _turn(box(f"tornapunta_{k}_{j}", (0.05, 0.05, 0.3), (x + s * 0.1, y, g + 0.68), c["beam"], root), y=s * 45)
    for k, y in enumerate((-0.62, 0.62)):
        box(f"viga_{k}", (1.56, 0.08, 0.08), (0, y, g + 0.82), c["beam"], root)
    for k, x in enumerate((-0.7, 0.0, 0.7)):
        box(f"tirante_{k}", (0.07, 1.32, 0.07), (x, 0, g + 0.82), c["beam"], root)
    _gable("tejado", -0.86, 0.86, -0.84, 0.84, g + 0.78, g + 1.34, {**c, "roof": c["plank"], "ridge": c["beam"]}, root, thick=0.06)
    for k, x in enumerate((-0.45, 0.0, 0.45)):
        for side, s in (("a", -1), ("b", 1)):
            _turn(box(f"liston_{side}{k}", (0.05, 0.98, 0.035), (x, s * 0.42, g + 1.13), c["beam"], root), x=-s * 33.7)
    _gable_wall("hastial", 0.72, -0.62, 0.62, g + 0.86, g + 1.26, c["door"], root)
    # Lo que guarda: madera, piedra, mineral y oro.
    _logs("pila", -0.28, 0.3, g, 0.72, 3, c, root, r=0.08)
    for k, (x, y, z) in enumerate(((0.38, 0.32, 0), (0.6, 0.3, 0), (0.49, 0.31, 0.16), (0.4, 0.08, 0))):
        box(f"sillar_piedra_{k}", (0.2, 0.19, 0.155), (x, y, g + 0.078 + z), c["stone_light"], root)
    _crate("bulto_1", -0.46, -0.32, g, 0.26, c, root, turn=8)
    _crate("bulto_2", -0.46, -0.32, g + 0.27, 0.18, c, root, turn=-16)
    _barrel("barril", -0.12, -0.36, g, c, root)
    box("cofre", (0.32, 0.22, 0.15), (0.4, -0.36, g + 0.075), c["door"], root)
    for k, x in enumerate((0.28, 0.52)):
        box(f"cofre_fleje_{k}", (0.03, 0.235, 0.16), (x, -0.36, g + 0.08), c["iron"], root)
    for k, (x, y) in enumerate(((0.32, -0.38), (0.4, -0.33), (0.48, -0.39), (0.41, -0.42))):
        ico(f"pepita_oro_{k}", 0.055, (x, y, g + 0.16), gold, root)
    for k, (x, y, r) in enumerate(((0.2, -0.76, 0.08), (0.34, -0.74, 0.06), (0.26, -0.66, 0.06))):
        ico(f"mineral_{k}", r, (x, y, g + r * 0.6), coal, root)
    _flag(-0.78, -0.76, 0.08, 1.55, c, root)
    return _still


def granary(root):
    """Granero de 2 x 2: un silo redondo de adobe con su tejado cónico de paja, la escalera hasta el ventanuco, un cobertizo con las gavillas, los sacos de grano, el almiar y la bandera del equipo."""
    c = _colors()
    straw_dark = material("paja_oscura", srgb("#9a7420"))
    grain = material("grano", srgb("#e8c860"))
    _prism("patio", [(-0.84, -0.8), (0.0, -0.88), (0.8, -0.82), (0.88, 0.0), (0.8, 0.84), (-0.7, 0.86), (-0.9, 0.2)], 0, 0.04, c["earth"], root)
    g = 0.04
    x, y = -0.08, 0.22
    cylinder("silo_zocalo", 0.62, 0.2, (x, y, g + 0.1), c["stone"], root, segments=12)
    cylinder("silo", 0.55, 0.8, (x, y, g + 0.6), c["wall"], root, segments=12, radius_top=0.52)
    for k, z in enumerate((0.42, 0.86)):
        cylinder(f"silo_aro_{k}", 0.565, 0.05, (x, y, g + z), c["beam"], root, segments=12)
    # El tejado de paja, en tres vueltas que se montan una sobre otra, con el copete atado.
    for k, (r0, r1, z0, z1) in enumerate(((0.76, 0.5, 0.92, 1.18), (0.58, 0.3, 1.13, 1.42), (0.38, 0.06, 1.36, 1.74))):
        cylinder(f"techo_paja_{k}", r0, z1 - z0, (x, y, g + (z0 + z1) / 2), c["straw"], root, segments=12, radius_top=r1)
        cylinder(f"techo_borde_paja_{k}", r0, 0.035, (x, y, g + z0 - 0.015), straw_dark, root, segments=12, radius_top=r0 * 1.01)
    cylinder("copete_paja", 0.04, 0.13, (x, y, g + 1.77), c["straw"], root, segments=8, radius_top=0.065)
    cylinder("copete_cuerda", 0.055, 0.03, (x, y, g + 1.75), c["beam"], root, segments=8)
    # La puerta, el ventanuco por donde se echa el grano y la escalera.
    _door("puerta", x - 0.1, y - 0.55, g + 0.12, 0.26, 0.42, c, root)
    hatch = math.radians(-28)
    hx, hy = x + 0.55 * math.cos(hatch), y + 0.55 * math.sin(hatch)
    _turn(box("ventanuco", (0.05, 0.24, 0.22), (hx, hy, g + 0.72), c["dark"], root), z=-28)
    _turn(box("ventanuco_dintel", (0.08, 0.32, 0.05), (hx, hy, g + 0.85), c["beam"], root), z=-28)
    for k, s in enumerate((-0.09, 0.09)):
        _turn(box(f"escalera_larguero_{k}", (0.035, 0.035, 0.78), (hx + 0.14 + 0.47 * s, hy - 0.07 + 0.88 * s, g + 0.36), c["beam"], root), y=-20, z=-28)
    for k in range(5):
        t = 0.1 + 0.13 * k
        _turn(box(f"escalera_peldano_{k}", (0.025, 0.2, 0.025), (hx + 0.25 - 0.3 * t, hy - 0.13 + 0.16 * t, g + t), c["plank"], root), z=-28)
    # Sacos llenos, uno abierto con el grano a la vista, y el almiar con su horca.
    _sack("saco_1", -0.62, -0.5, g, c, root, r=0.12)
    _sack("saco_2", -0.4, -0.62, g, c, root, r=0.11)
    _sack("saco_3", -0.66, -0.74, g, c, root, r=0.1)
    cylinder("saco_abierto", 0.1, 0.17, (-0.12, -0.68, g + 0.085), c["sack"], root, segments=8, radius_top=0.115)
    cylinder("saco_grano", 0.1, 0.03, (-0.12, -0.68, g + 0.175), grain, root, segments=8, radius_top=0.03)
    cylinder("almiar_paja", 0.26, 0.22, (0.56, -0.5, g + 0.11), c["straw"], root, segments=10, radius_top=0.27)
    cylinder("almiar_punta_paja", 0.28, 0.3, (0.56, -0.5, g + 0.36), c["straw"], root, segments=10, radius_top=0.05)
    _turn(cylinder("horca", 0.018, 0.8, (0.32, -0.62, g + 0.4), c["beam"], root, segments=5), x=-12, y=16)
    _barrel("barril", 0.68, 0.14, g, c, root)
    _flag(0.8, -0.16, 0.0, 1.45, c, root)
    return _still


def _spike(points, faces, a, b, r):
    """Añade a una malla un huso de tres lados de `a` a `b`, con su grosor `r` a un tercio."""
    n = len(points)
    mid = [a[i] + (b[i] - a[i]) * 0.35 for i in range(3)]
    points += [a, *((mid[0] + r * math.cos(t), mid[1] + r * math.sin(t), mid[2]) for t in (0.3, 2.4, 4.5)), b]
    for k in range(3):
        j = (k + 1) % 3
        faces += [[n, n + 1 + j, n + 1 + k], [n + 4, n + 1 + k, n + 1 + j]]


def farm(root):
    """Granja de 2 x 2: cuatro caballones de trigo con sus espigas, el camino entre ellos, la valla con un hueco para entrar, un espantapájaros, las gavillas y un cesto."""
    c = _colors()
    green = material("trigo_verde", srgb("#8a9a3a"))
    gold = material("trigo", srgb("#d9b23c"))
    ripe = material("trigo_maduro", srgb("#f0d870"))
    earth_light = material("tierra_clara", srgb("#96683e"))
    straw_hat = material("paja_sombrero", srgb("#d4a86a"))
    box("bancal", (1.76, 1.76, 0.05), (0, 0, 0.025), c["earth"], root)
    # El trigo: en cada caballón, tres hileras de tallos finos con su espiga, cada uno con su altura y
    # su inclinación (siempre las mismas).
    n = 0
    for row, y in enumerate((-0.6, -0.2, 0.2, 0.6)):
        outline = [(y - 0.16, 0.04), (y + 0.16, 0.04), (y + 0.1, 0.09), (y - 0.1, 0.09)]
        verts = [(x, a, b) for x in (-0.8, 0.8) for a, b in outline]
        poly(f"caballon_tierra_{row}", verts, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], earth_light, root)
        spikes = {mat.name: (mat, [], []) for mat in (green, gold, ripe)}
        for k in range(30):
            for off in (-0.085, 0.0, 0.085):
                n += 1
                r1, r2, r3 = ((n * 37) % 41) / 41 - 0.5, ((n * 53) % 43) / 43 - 0.5, ((n * 29) % 31) / 31
                foot = (-0.77 + 0.053 * k + 0.03 * r1, y + off + 0.04 * r2, 0.08)
                tall = 0.17 + 0.07 * r3
                neck = (foot[0] + 0.05 * r2, foot[1] + 0.05 * r1, 0.08 + tall)
                tip = (neck[0] + 0.05 * r2, neck[1] + 0.05 * r1, neck[2] + 0.11)
                _spike(*spikes[(green if n % 4 == 0 else gold).name][1:], foot, neck, 0.012)
                _spike(*spikes[(ripe if n % 3 else gold).name][1:], neck, tip, 0.026)
        for mat, points, faces in spikes.values():
            poly(f"{mat.name}_{row}", points, faces, mat, root)
    # La valla: postes con dos tablas, delante y a los lados; el hueco de la entrada, a la derecha.
    for k, t in enumerate((-0.86, -0.43, 0.0, 0.43, 0.86)):
        for name, x, y in (("f", t, -0.86), ("t", t, 0.86), ("i", -0.86, t), ("d", 0.86, t)):
            if (name, k) in (("i", 0), ("i", 4), ("d", 0), ("d", 4)):
                continue
            box(f"poste_{name}{k}", (0.06, 0.06, 0.3), (x, y, 0.15), c["beam"], root)
    for k, z in enumerate((0.14, 0.24)):
        for name, x, y, w, d in (
            ("f", 0, -0.87, 1.74, 0.025), ("t", 0, 0.87, 1.74, 0.025), ("i", -0.87, 0, 0.025, 1.74),
            ("d1", 0.87, -0.65, 0.025, 0.44), ("d2", 0.87, 0.43, 0.025, 0.88),
        ):
            box(f"tabla_{name}{k}", (w, d, 0.04), (x, y, z), c["plank"], root)
    # El espantapájaros, en medio del campo.
    cylinder("espanta_poste", 0.022, 0.72, (0.1, 0.0, 0.36), c["beam"], root, segments=5)
    cylinder("espanta_brazos", 0.02, 0.5, (0.1, 0.0, 0.52), c["beam"], root, segments=5, axis="X")
    box("espanta_tela", (0.2, 0.09, 0.24), (0.1, 0.0, 0.47), c["team"], root)
    for k, s in enumerate((-1, 1)):
        box(f"espanta_manga_tela_{k}", (0.14, 0.075, 0.08), (0.1 + s * 0.16, 0.0, 0.52), c["team"], root)
        ico(f"espanta_mano_paja_{k}", 0.035, (0.1 + s * 0.25, 0.0, 0.52), straw_hat, root)
    ico("espanta_cabeza", 0.075, (0.1, 0.0, 0.68), c["sack"], root)
    cylinder("espanta_ala_paja", 0.13, 0.02, (0.1, 0.0, 0.73), straw_hat, root, segments=9)
    cylinder("espanta_copa_paja", 0.07, 0.09, (0.1, 0.0, 0.78), straw_hat, root, segments=9, radius_top=0.05)
    # Las gavillas ya segadas y un cesto junto a la entrada.
    for k, (x, y) in enumerate(((0.62, -0.38), (0.68, -0.02))):
        cylinder(f"gavilla_paja_{k}", 0.075, 0.14, (x, y, 0.13), gold, root, segments=8, radius_top=0.04)
        cylinder(f"gavilla_espigas_paja_{k}", 0.04, 0.14, (x, y, 0.27), ripe, root, segments=8, radius_top=0.1)
        cylinder(f"gavilla_cuerda_{k}", 0.048, 0.03, (x, y, 0.2), c["beam"], root, segments=8)
    return _still


MODELS = {"house": house, "town_center": town_center, "storehouse": storehouse, "granary": granary, "farm": farm}
