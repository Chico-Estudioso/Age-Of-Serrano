"""Los edificios de los Lohloboh (hombres lobo): una aldea de cazadores en el bosque. Troncos sin
pulir, pieles cosidas, colmillos y calaveras de lobo, tejados con musgo y hogueras.
"""

import math

from models import _still, box, cylinder, ico, material, poly, srgb
from race_kit import beam, blob, flag, horn, lathe, pennant, polygon, slab, team_cloth, turn


def _colors():
    return {
        "log": material("tronco_pardo", srgb("#7a5130")),
        "log_dark": material("tronco_oscuro", srgb("#4a2f1c")),
        "cut": material("madera_corte", srgb("#c99a62")),
        "plank": material("tablas_viejas", srgb("#8f6a45")),
        "hide": material("pieles_pardas", srgb("#a5744a")),
        "hide_light": material("pieles_claras", srgb("#d9b88a")),
        "hide_dark": material("pieles_oscuras", srgb("#5f4130")),
        "bone": material("hueso", srgb("#f0ead8")),
        "bone_dark": material("hueso_viejo", srgb("#c9b48a")),
        "moss": material("musgo_tejado", srgb("#5c8a3c")),
        "moss_dark": material("musgo_oscuro", srgb("#3c662f")),
        "rock": material("roca_gris", srgb("#7c828c")),
        "rock_dark": material("roca_oscura", srgb("#565c68")),
        "earth": material("tierra_bosque", srgb("#6b5238")),
        "rope": material("cuerda_atar", srgb("#c9a86a")),
        "dark": material("hueco", srgb("#17130f")),
        "eye": material("ojos_lobo", srgb("#f5c542")),
        "fire": material("llama", srgb("#f08a2c")),
        "fire_in": material("llama_clara", srgb("#ffe27a")),
        "iron": material("hierro", srgb("#59606c")),
        "team": team_cloth(),
    }


def _yard(c, root, half, z=0.05, moss=True):
    """El suelo: tierra pisada con el borde irregular, matas de musgo y alguna piedra."""
    wobble = (1.0, 0.95, 1.0, 0.93, 0.99, 0.94, 1.0, 0.96, 0.98, 0.94, 1.0, 0.95)
    outline = []
    for k in range(12):
        a = 2 * math.pi * (k + 0.5) / 12
        far = half / max(abs(math.cos(a)), abs(math.sin(a)))
        r = min(far, half * 1.22) * wobble[k]
        outline.append((r * math.cos(a), r * math.sin(a)))
    slab("patio", outline, 0, z, c["earth"], root)
    if moss:
        for k, (a, r, s) in enumerate(((-150, 1.02, 0.2), (-95, 0.93, 0.15), (-60, 1.08, 0.18), (-8, 0.94, 0.17), (28, 1.05, 0.2))):
            x, y = half * r * math.cos(math.radians(a)), half * r * math.sin(math.radians(a))
            blob(f"mata_musgo_{k}", x, y, z * 0.7, s * 1.25, s, 0.05, c["moss"] if k % 2 else c["moss_dark"], root, a)


def _cabin(name, x, y, w, d, z, rows, r, c, root):
    """Paredes de troncos tumbados que se cruzan en las esquinas, con los cortes a la vista."""
    h = rows * r * 1.86
    box(f"{name}_dentro", (w - r, d - r, h), (x, y, z + h / 2), c["log_dark"], root)
    for k in range(rows):
        zz = z + r + k * r * 1.86
        mat = c["log"] if k % 2 == 0 else c["log_dark"]
        cylinder(f"{name}_tronco_f{k}", r, w + 0.22, (x, y - d / 2, zz), mat, root, axis="X")
        cylinder(f"{name}_corte_f{k}", r * 0.78, w + 0.235, (x, y - d / 2, zz), c["cut"], root, axis="X")
        zz += r * 0.93
        if k < rows - 1:
            cylinder(f"{name}_tronco_l{k}", r, d + 0.22, (x + w / 2, y, zz), mat, root, axis="Y")
            cylinder(f"{name}_corte_l{k}", r * 0.78, d + 0.235, (x + w / 2, y, zz), c["cut"], root, axis="Y")
    return z + h


def _roof(name, x0, x1, y0, y1, z0, z1, mat, c, root, thick=0.1, poles=4):
    """Tejado a dos aguas (cumbrera a lo largo de x) con palos que asoman cruzados por arriba."""
    mid = (y0 + y1) / 2
    for side, y in (("delante", y0), ("detras", y1)):
        verts = [(x, a, b + t) for t in (0, thick) for x in (x0, x1) for a, b in ((y, z0), (mid, z1))]
        faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6]]
        poly(f"{name}_{side}", verts, faces, mat, root)
    slope = (z1 - z0) / (mid - y0)
    for k in range(poles):
        x = x0 + 0.06 + (x1 - x0 - 0.12) * k / (poles - 1)
        out = 0.2
        beam(f"{name}_palo_a{k}", (x, y0 - 0.05, z0 + thick - 0.05 * slope), (x, mid + out, z1 + thick + out * slope), 0.032, c["log_dark"], root)
        beam(f"{name}_palo_b{k}", (x + 0.05, mid, z1 + thick), (x + 0.05, mid - out, z1 + thick + out * slope), 0.032, c["log_dark"], root)
    cylinder(f"{name}_cumbrera", 0.05, x1 - x0 + 0.12, ((x0 + x1) / 2, mid, z1 + thick + 0.02), c["log"], root, axis="X")


def _gable_end(name, x, y0, y1, z0, z1, mat, root):
    mid = (y0 + y1) / 2
    verts = [(x + d, a, b) for d in (-0.05, 0) for a, b in ((y0, z0), (y1, z0), (mid, z1))]
    poly(name, verts, [[0, 1, 2], [3, 5, 4], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], mat, root)


def _skull(name, x, y, z, s, c, root, side="front"):
    """Calavera de lobo de tamaño `s`, que mira al frente o a la derecha, con los ojos encendidos."""

    def at(a, out, up):
        return (x + a * s, y - out * s, z + up * s) if side == "front" else (x + out * s, y + a * s, z + up * s)

    def size(w, d, h):
        return (w * s, d * s, h * s) if side == "front" else (d * s, w * s, h * s)

    head = ico(f"{name}_craneo", 1.0, at(0, 0, 0), c["bone"], root)
    head.scale = size(0.5, 0.46, 0.42)
    nose = ico(f"{name}_morro", 1.0, at(0, 0.42, -0.16), c["bone"], root)
    nose.scale = size(0.24, 0.46, 0.2)
    ico(f"{name}_nariz", 0.09 * s, at(0, 0.84, -0.1), c["dark"], root)
    box(f"{name}_mandibula", size(0.34, 0.5, 0.1), at(0, 0.3, -0.42), c["bone_dark"], root)
    for k, a in enumerate((-1, 1)):
        ico(f"{name}_cuenca_{k}", 0.13 * s, at(a * 0.23, 0.36, 0.06), c["dark"], root)
        ico(f"{name}_ojo_{k}", 0.07 * s, at(a * 0.22, 0.43, 0.05), c["eye"], root)
        cylinder(f"{name}_oreja_{k}", 0.13 * s, 0.36 * s, at(a * 0.34, -0.06, 0.46), c["bone_dark"], root, segments=4, radius_top=0.0)
        cylinder(f"{name}_colmillo_{k}", 0.05 * s, 0.24 * s, at(a * 0.14, 0.72, -0.34), c["bone"], root, segments=5, radius_top=0.0).rotation_euler = (math.pi, 0, 0)


def _tusk(name, x, y, z, height, lean, c, root, r=0.08, back=0.0):
    """Un colmillo enorme clavado en el suelo, curvado hacia `lean` (a lo largo de x)."""
    horn(name, [(x, y, z), (x + lean * 0.55, y + back * 0.5, z + height * 0.45), (x + lean * 0.75, y + back, z + height * 0.8), (x + lean * 0.4, y + back * 1.2, z + height * 1.08)], r, c["bone"], root)


def _tipi(name, x, y, z, r, h, mat, c, root, band=True):
    """Tienda de pieles: un cono con los palos asomando, la costura, la entrada y una franja del equipo."""
    lathe(f"{name}_pieles", x, y, [(r, z), (r * 0.72, z + h * 0.32), (r * 0.4, z + h * 0.68), (r * 0.12, z + h)], mat, root, segments=9, spin=10)
    lathe(f"{name}_bajo", x, y, [(r * 1.03, z), (r * 0.94, z + h * 0.12)], c["hide_dark"], root, segments=9, spin=10)
    if band:
        lathe(f"{name}_franja_equipo", x, y, [(r * 0.655, z + h * 0.4), (r * 0.535, z + h * 0.54)], c["team"], root, segments=9, spin=10)
    for k in range(6):
        a = 2 * math.pi * k / 6 + 0.4
        beam(f"{name}_palo_{k}", (x + r * 0.1 * math.cos(a), y + r * 0.1 * math.sin(a), z + h * 0.95), (x - r * 0.24 * math.cos(a), y - r * 0.24 * math.sin(a), z + h * 1.24), 0.025, c["log_dark"], root)
    # La entrada mira al frente, algo a la derecha: así se ve entera.
    for part, wide, tall, out, mat2 in (("faldon", 0.36, 0.56, 0.0, c["hide_light"]), ("hueco", 0.24, 0.46, 0.02, c["dark"])):
        a = math.radians(-60)
        side = (-math.sin(a), math.cos(a))
        low, high = r * 1.03 + out, r * (1.03 - 0.62 * tall) + out + 0.01
        foot = (x + low * math.cos(a), y + low * math.sin(a))
        top = (x + high * math.cos(a), y + high * math.sin(a), z + h * tall)
        verts = [(foot[0] - side[0] * r * wide, foot[1] - side[1] * r * wide, z + 0.01), (foot[0] + side[0] * r * wide, foot[1] + side[1] * r * wide, z + 0.01), top]
        verts += [(vx - 0.08 * math.cos(a), vy - 0.08 * math.sin(a), vz) for vx, vy, vz in verts]
        poly(f"{name}_{part}", verts, [[0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]], mat2, root)


def _campfire(name, x, y, z, s, c, root):
    for k in range(7):
        a = 2 * math.pi * k / 7
        blob(f"{name}_piedra_{k}", x + 0.2 * s * math.cos(a), y + 0.2 * s * math.sin(a), z + 0.02, 0.07 * s, 0.06 * s, 0.05 * s, c["rock"], root, k * 40)
    for k in range(3):
        a = math.pi * k / 3
        beam(f"{name}_leno_{k}", (x - 0.15 * s * math.cos(a), y - 0.15 * s * math.sin(a), z + 0.03), (x + 0.08 * s * math.cos(a), y + 0.08 * s * math.sin(a), z + 0.12 * s), 0.03 * s, c["log_dark"], root)
    lathe(f"{name}_llama", x, y, [(0.1 * s, z + 0.05), (0.12 * s, z + 0.14 * s), (0.05 * s, z + 0.28 * s), (0, z + 0.42 * s)], c["fire"], root, segments=7)
    lathe(f"{name}_llama_clara", x + 0.05 * s, y - 0.06 * s, [(0.06 * s, z + 0.05), (0.075 * s, z + 0.12 * s), (0, z + 0.27 * s)], c["fire_in"], root, segments=7)


def _stakes(name, points, z, h, c, root, r=0.05):
    """Empalizada: un tronco afilado en cada punto."""
    for k, (x, y) in enumerate(points):
        tall = h * (1.0, 0.88, 1.06, 0.94)[k % 4]
        mat = c["log"] if k % 3 else c["log_dark"]
        cylinder(f"{name}_tronco_{k}", r, tall, (x, y, z + tall / 2), mat, root, segments=6)
        cylinder(f"{name}_punta_{k}", r, r * 2.6, (x, y, z + tall + r * 1.3), c["cut"], root, segments=6, radius_top=0.0)


def _line(a, b, n):
    return [(a[0] + (b[0] - a[0]) * k / (n - 1), a[1] + (b[1] - a[1]) * k / (n - 1)) for k in range(n)]


def _drying_rack(name, x, y, z, w, c, root, side="front"):
    """Un secadero con una piel estirada entre dos palos."""
    along = (1, 0) if side == "front" else (0, 1)
    for k, s in enumerate((-1, 1)):
        px, py = x + along[0] * s * w / 2, y + along[1] * s * w / 2
        beam(f"{name}_palo_{k}", (px, py, z), (px, py, z + 0.5), 0.025, c["log_dark"], root)
    beam(f"{name}_travesano", (x - along[0] * (w / 2 + 0.05), y - along[1] * (w / 2 + 0.05), z + 0.48), (x + along[0] * (w / 2 + 0.05), y + along[1] * (w / 2 + 0.05), z + 0.48), 0.022, c["log_dark"], root)
    shape = [(-0.36, 0.46), (0.36, 0.46), (0.42, 0.3), (0.26, 0.2), (0.34, 0.06), (0.0, 0.12), (-0.34, 0.06), (-0.26, 0.2), (-0.42, 0.3)]
    n = len(shape)
    verts = []
    for out in (-0.015, 0.015):
        for a, up in (*shape, (0, 0.28)):
            verts.append((x + along[0] * a * w - along[1] * out, y + along[1] * a * w + along[0] * out, z + up))
    faces = [[k, (k + 1) % n, n] for k in range(n)] + [[n + 1 + (k + 1) % n, n + 1 + k, 2 * n + 1] for k in range(n)]
    faces += [[k, n + 1 + k, n + 1 + (k + 1) % n, (k + 1) % n] for k in range(n)]
    poly(f"{name}_piel", verts, faces, c["hide_light"], root)


def house(root):
    """Casa lohloboh de 2 x 2: una guarida de troncos con tejado de musgo y pieles, una calavera de lobo sobre la puerta entre dos colmillos, un secadero de pieles y la hoguera."""
    c = _colors()
    _yard(c, root, 0.86)
    x, y, w, d = -0.08, 0.2, 1.22, 0.9
    top = _cabin("cabana", x, y, w, d, 0.05, 5, 0.068, c, root)
    front = y - d / 2
    _gable_end("hastial", x + w / 2 + 0.02, front, y + d / 2, top - 0.04, top + 0.52, c["plank"], root)
    _roof("tejado", x - w / 2 - 0.12, x + w / 2 + 0.14, front - 0.2, y + d / 2 + 0.16, top - 0.12, top + 0.54, c["moss"], c, root, poles=4)
    # Una piel echada por encima del musgo, con su borde oscuro.
    slope = 0.66 / (0.5 + 0.18 + 0.0)
    for k, (px, mat, wide) in enumerate(((-0.36, c["hide_dark"], 0.46), (-0.36, c["hide"], 0.36))):
        a, b = front - 0.23, y - 0.02
        zz = top - 0.0 + 0.012 * k
        verts = [(px + s * wide / 2, yy, zz + (yy - a) * slope * 0.93 + t) for t in (0, 0.03) for s in (-1, 1) for yy in (a, b)]
        poly(f"piel_{k}", verts, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6]], mat, root)
    # La puerta: el hueco, su cortina de pieles recogida y los dos colmillos.
    px = 0.2
    box("entrada_hueco", (0.32, 0.16, 0.46), (px, front - 0.02, 0.28), c["dark"], root)
    box("entrada_piel", (0.12, 0.06, 0.46), (px - 0.13, front - 0.1, 0.28), c["hide_light"], root)
    _tusk("colmillo_i", px - 0.2, front - 0.16, 0.03, 0.72, 0.1, c, root, r=0.055)
    _tusk("colmillo_d", px + 0.24, front - 0.16, 0.03, 0.72, -0.1, c, root, r=0.055)
    _skull("calavera", px + 0.02, front - 0.26, 0.86, 0.24, c, root)
    # En el lado, un ventanuco redondo y el secadero.
    cylinder("ventanuco_marco", 0.13, 0.05, (x + w / 2 + 0.07, y + 0.08, 0.42), c["cut"], root, axis="X")
    cylinder("ventanuco_hueco", 0.09, 0.07, (x + w / 2 + 0.075, y + 0.08, 0.42), c["dark"], root, axis="X")
    _drying_rack("secadero", 0.78, 0.18, 0.03, 0.5, c, root, side="right")
    _campfire("hoguera", -0.46, -0.6, 0.04, 0.8, c, root)
    for k, (a, b, s) in enumerate(((-0.72, -0.36, 0.1), (0.5, -0.72, 0.09), (0.62, -0.64, 0.07))):
        blob(f"roca_{k}", a, b, 0.05, s * 1.2, s, s * 0.8, c["rock"], root, k * 50)
    flag("bandera", 0.74, -0.42, 0.0, 1.42, c["log_dark"], c["bone"], root)
    return _still


def town_center(root):
    """Centro urbano lohloboh de 3 x 3: la gran sala del clan sobre una loma de rocas, con tejado de musgo y pieles, una cabeza de lobo gigante de hueso por puerta entre dos colmillos, el tótem con los estandartes y la hoguera del consejo."""
    c = _colors()
    _yard(c, root, 1.36)
    # La loma de rocas sobre la que se levanta la sala.
    slab("loma", [(-1.3, -0.12), (-0.5, -0.26), (0.4, -0.22), (1.22, -0.1), (1.32, 0.6), (1.2, 1.26), (-1.2, 1.28), (-1.34, 0.6)], 0.03, 0.24, c["rock_dark"], root)
    for k, (px, py, s) in enumerate(((-1.2, -0.12, 0.2), (-0.86, -0.24, 0.16), (0.86, -0.18, 0.2), (1.24, 0.1, 0.18), (1.28, 0.62, 0.21), (1.2, 1.1, 0.17))):
        blob(f"roca_loma_{k}", px, py, 0.12, s * 1.1, s, s * 0.9, c["rock"], root, k * 37)
    g = 0.24
    x, y, w, d = 0.0, 0.52, 2.1, 1.24
    front = y - d / 2
    top = _cabin("sala", x, y, w, d, g, 7, 0.078, c, root)
    _gable_end("hastial", x + w / 2 + 0.02, front, y + d / 2, top - 0.04, top + 0.9, c["plank"], root)
    _roof("tejado", x - w / 2 - 0.16, x + w / 2 + 0.2, front - 0.26, y + d / 2 + 0.2, top - 0.2, top + 0.94, c["moss"], c, root, thick=0.13, poles=6)
    slope = 1.14 / 0.86
    for k, (px, wide, deep, mat) in enumerate(((-0.72, 0.62, 0.8, c["hide_dark"]), (-0.72, 0.5, 0.74, c["hide"]), (0.78, 0.5, 0.6, c["hide_dark"]), (0.78, 0.38, 0.54, c["hide_light"]))):
        a = front - 0.3
        zz = top - 0.09 + 0.012 * (k % 2)
        verts = [(px + s * wide / 2, yy, zz + (yy - a) * slope + t) for t in (0, 0.035) for s in (-1, 1) for yy in (a, a + deep)]
        poly(f"piel_{k}", verts, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6]], mat, root)
    # La puerta es la boca de una cabeza de lobo de hueso.
    _skull("lobo", 0.0, front - 0.2, g + 1.12, 0.86, c, root)
    box("boca_hueco", (0.52, 0.3, 0.62), (0, front - 0.06, g + 0.33), c["dark"], root)
    for k, s in enumerate((-1, 1)):
        _tusk(f"colmillo_{k}", s * 0.46, front - 0.42, 0.04, 1.02, -s * 0.16, c, root, r=0.1)
        box(f"jamba_{k}", (0.1, 0.18, 0.66), (s * 0.3, front - 0.14, g + 0.33), c["log"], root)
    for k in range(3):
        slab(f"escalon_{k}", polygon(7, 0.4 - 0.05 * k, 0, front - 0.72 + 0.17 * k, 15), 0.03, 0.08 + 0.07 * k, c["rock"], root)
    # En el lado, un escudo con la zarpa del clan y dos ventanucos.
    for k, yy in enumerate((y - 0.36, y + 0.36)):
        cylinder(f"ventanuco_marco_{k}", 0.14, 0.05, (x + w / 2 + 0.08, yy, g + 0.55), c["cut"], root, axis="X")
        cylinder(f"ventanuco_hueco_{k}", 0.1, 0.07, (x + w / 2 + 0.085, yy, g + 0.55), c["dark"], root, axis="X")
    pennant("estandarte_lado", x + w / 2 + 0.1, y, top + 0.44, 0.3, 0.62, root, side="right")
    # El tótem, delante a la izquierda: un tronco tallado con tres caras y alas.
    tx, ty = -0.98, -0.72
    cylinder("totem_tronco", 0.15, 1.7, (tx, ty, 0.88), c["log"], root)
    for k, z in enumerate((0.5, 1.02)):
        cylinder(f"totem_aro_{k}", 0.175, 0.1, (tx, ty, z), c["rope"], root)
    for k, z in enumerate((0.74, 1.26)):
        for j, s in enumerate((-1, 1)):
            ico(f"totem_ojo_{k}{j}", 0.045, (tx + s * 0.065, ty - 0.14, z + 0.06), c["bone"], root)
            ico(f"totem_ojo_l{k}{j}", 0.045, (tx + 0.14, ty + s * 0.065, z + 0.06), c["bone"], root)
        box(f"totem_boca_{k}", (0.16, 0.05, 0.05), (tx, ty - 0.14, z - 0.08), c["bone"], root)
    box("totem_travesano", (0.9, 0.09, 0.09), (tx, ty, 1.5), c["log_dark"], root)
    for k, s in enumerate((-1, 1)):
        pennant(f"totem_tela_{k}", tx + s * 0.32, ty - 0.06, 1.46, 0.2, 0.5, root)
    _skull("totem_calavera", tx, ty - 0.02, 1.86, 0.34, c, root)
    _campfire("hoguera", 0.46, -0.96, 0.04, 1.15, c, root)
    for k, (a, b, spin) in enumerate(((0.08, -1.12, 70), (0.9, -0.94, 100))):
        turn(cylinder(f"asiento_tronco_{k}", 0.075, 0.4, (a, b, 0.12), c["log"], root, axis="X"), z=spin)
        turn(cylinder(f"asiento_corte_{k}", 0.058, 0.412, (a, b, 0.12), c["cut"], root, axis="X"), z=spin)
    _drying_rack("secadero", 1.2, -0.42, 0.04, 0.6, c, root, side="right")
    _stakes("empalizada", _line((-1.28, -0.3), (-1.28, -1.1), 7), 0.03, 0.42, c, root, r=0.055)
    flag("bandera", 1.12, y + 0.1, 0.24, 3.0, c["log_dark"], c["bone"], root, w=0.46, h=0.3)
    return _still


def barracks(root):
    """Cuartel lohloboh de 3 x 3: el campamento de guerra, con una tienda grande de pieles y otra más baja, la empalizada, el poste con zarpazos para entrenar, el armero de hueso y la hoguera."""
    c = _colors()
    _yard(c, root, 1.36)
    _tipi("tienda", -0.42, 0.52, 0.04, 0.82, 1.72, c["hide"], c, root)
    _tipi("tienda_baja", 0.72, 0.72, 0.04, 0.56, 1.1, c["hide_light"], c, root, band=False)
    # La empalizada, detrás a la derecha y delante con el hueco de la entrada.
    _stakes("empalizada_d", _line((1.28, 1.2), (1.28, 0.1), 9), 0.03, 0.62, c, root, r=0.065)
    _stakes("empalizada_f", _line((-1.28, -1.24), (-0.4, -1.28), 7), 0.03, 0.46, c, root, r=0.06)
    _stakes("empalizada_g", _line((0.62, -1.28), (1.26, -1.22), 5), 0.03, 0.46, c, root, r=0.06)
    for k, (x, y) in enumerate(((-0.86, -1.32), (0.94, -1.33))):
        beam(f"atadura_cuerda_{k}", (x - 0.4 + 0.1 * k, y + 0.01, 0.32), (x + 0.4 - 0.1 * k, y - 0.01, 0.32), 0.02, c["rope"], root)
    # La puerta del campamento: dos colmillos con la calavera colgada en medio.
    _tusk("colmillo_i", -0.3, -1.2, 0.02, 1.0, 0.22, c, root, r=0.085)
    _tusk("colmillo_d", 0.5, -1.2, 0.02, 1.0, -0.22, c, root, r=0.085)
    beam("cuerda_calavera", (-0.2, -1.2, 0.92), (0.4, -1.2, 0.92), 0.018, c["rope"], root)
    _skull("calavera", 0.1, -1.22, 0.86, 0.26, c, root)
    # El poste de entrenar, con los zarpazos, y el armero con lanzas y hachas de hueso.
    cylinder("poste_tronco", 0.12, 0.86, (-0.82, -0.66, 0.46), c["log"], root)
    cylinder("poste_corte", 0.1, 0.02, (-0.82, -0.66, 0.9), c["cut"], root)
    for k in range(3):
        turn(box(f"zarpazo_corte_{k}", (0.025, 0.04, 0.26), (-0.86 + 0.045 * k, -0.775, 0.56), c["cut"], root), y=18)
    for k, x in enumerate((0.42, 1.0)):
        beam(f"armero_{k}", (x, -0.42, 0.04), (x, -0.42, 0.52), 0.03, c["log_dark"], root)
    beam("armero_barra", (0.36, -0.42, 0.48), (1.06, -0.42, 0.48), 0.028, c["log_dark"], root)
    for k, x in enumerate((0.52, 0.7, 0.88)):
        beam(f"lanza_mango_{k}", (x, -0.6, 0.05), (x, -0.4, 0.84), 0.016, c["plank"], root)
        cylinder(f"lanza_punta_{k}", 0.04, 0.16, (x, -0.38, 0.9), c["bone"], root, segments=4, radius_top=0.0)
    _campfire("hoguera", 0.0, -0.5, 0.04, 1.0, c, root)
    cylinder("tambor", 0.17, 0.24, (1.02, 0.06, 0.17), c["log"], root)
    cylinder("tambor_pieles", 0.175, 0.03, (1.02, 0.06, 0.3), c["hide_light"], root)
    flag("bandera", -1.2, -0.28, 0.0, 1.9, c["log_dark"], c["bone"], root, w=0.44, h=0.28)
    return _still


def watch_tower(root):
    """Torre lohloboh de 2 x 2: cuatro troncos inclinados con aspas, la escala, un puesto con barandilla de pieles y tejadillo de tienda, la calavera de lobo y el cuerno de aviso."""
    c = _colors()
    _yard(c, root, 0.86)
    corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    low, high, h = 0.68, 0.46, 2.1
    for k, (a, b) in enumerate(corners):
        beam(f"pata_tronco_{k}", (a * low, b * low, 0), (a * high, b * high, h), 0.1, c["log"], root, segments=8, radius_top=0.085)
        blob(f"roca_pata_{k}", a * low, b * low, 0.07, 0.2, 0.18, 0.12, c["rock"], root, k * 40)
    for k, (z0, z1) in enumerate(((0.35, 1.05), (1.05, 1.8))):
        r0, r1 = low + (high - low) * z0 / h, low + (high - low) * z1 / h
        for j in range(4):
            (a0, b0), (a1, b1) = corners[j], corners[(j + 1) % 4]
            beam(f"aspa_{k}{j}", (a0 * r0, b0 * r0, z0), (a1 * r1, b1 * r1, z1), 0.045, c["log_dark"], root)
            beam(f"travesano_{k}{j}", (a0 * r1, b0 * r1, z1), (a1 * r1, b1 * r1, z1), 0.045, c["log_dark"], root)
            ico(f"atadura_{k}{j}", 0.1, (a0 * r1, b0 * r1, z1), c["rope"], root)
    # El puesto: suelo de troncos, barandilla con pieles y las telas del equipo.
    for k in range(7):
        cylinder(f"suelo_tronco_{k}", 0.085, 1.36, (0, -0.52 + 0.173 * k, h + 0.02), c["log"] if k % 2 else c["log_dark"], root, axis="X")
        cylinder(f"suelo_corte_{k}", 0.066, 1.375, (0, -0.52 + 0.173 * k, h + 0.02), c["cut"], root, axis="X")
    box("baranda_piel_f", (1.16, 0.06, 0.34), (0, -0.58, h + 0.28), c["hide"], root)
    box("baranda_piel_l", (0.06, 1.16, 0.34), (0.58, 0, h + 0.28), c["hide"], root)
    pennant("tela_f", 0.0, -0.62, h + 0.46, 0.34, 0.62, root)
    pennant("tela_l", 0.62, 0.0, h + 0.46, 0.34, 0.62, root, side="right")
    for k, (a, b) in enumerate(corners):
        beam(f"poste_{k}", (a * 0.56, b * 0.56, h), (a * 0.5, b * 0.5, h + 1.0), 0.05, c["log_dark"], root)
        cylinder(f"poste_punta_{k}", 0.05, 0.14, (a * 0.58, b * 0.58, h + 0.55), c["bone"], root, segments=5, radius_top=0.0)
    lathe("tejadillo_pieles", 0, 0, [(0.92, h + 0.92), (0.6, h + 1.16), (0.3, h + 1.48), (0.07, h + 1.86)], c["hide_dark"], root, segments=8, spin=22.5)
    lathe("tejadillo_borde", 0, 0, [(0.94, h + 0.89), (0.8, h + 1.01)], c["hide_light"], root, segments=8, spin=22.5)
    for k in range(4):
        a = math.pi / 2 * k + 0.5
        beam(f"copete_{k}", (0, 0, h + 1.72), (0.17 * math.cos(a), 0.17 * math.sin(a), h + 2.08), 0.025, c["log_dark"], root)
    _skull("calavera", 0.0, -0.74, h + 1.02, 0.3, c, root)
    # La escala, por el lado derecho.
    for k, yy in enumerate((-0.14, 0.14)):
        beam(f"escala_{k}", (0.86, yy, 0.0), (0.62, yy, h - 0.02), 0.03, c["plank"], root)
    for k in range(8):
        t = (k + 0.7) / 8.4
        beam(f"escala_peldano_{k}", (0.86 - 0.24 * t, -0.16, h * t), (0.86 - 0.24 * t, 0.16, h * t), 0.022, c["cut"], root)
    flag("bandera", 0, 0, h + 1.8, h + 2.62, c["log_dark"], c["bone"], root)
    return _still


def _logpile(name, x, y, z, length, rows, c, root, r=0.075, axis="X"):
    """Troncos apilados en pirámide, con los cortes claros en las puntas."""
    for row in range(rows):
        for k in range(rows - row):
            a = (k - (rows - row - 1) / 2) * r * 2.02
            at = (x, y + a, z + r + row * r * 1.72) if axis == "X" else (x + a, y, z + r + row * r * 1.72)
            cylinder(f"{name}_tronco_{row}{k}", r, length, at, c["log"] if (row + k) % 2 else c["log_dark"], root, axis=axis)
            cylinder(f"{name}_corte_{row}{k}", r * 0.76, length + 0.015, at, c["cut"], root, axis=axis)


def _awning(name, x0, x1, y0, y1, z0, z1, mat, c, root, drape=0.12):
    """Toldo de pieles tensado entre palos: bajo por delante (z0) y alto por detrás (z1), con flecos."""
    n = 5
    verts = []
    for t in (0, 0.035):
        for k in range(n):
            x = x0 + (x1 - x0) * k / (n - 1)
            sag = -0.05 * math.sin(math.pi * k / (n - 1))
            verts += [(x, y0, z0 + sag + t), (x, y1, z1 + sag + t)]
    top = 2 * n
    faces = []
    for k in range(n - 1):
        a = 2 * k
        faces += [[a, a + 1, a + 3, a + 2], [top + a, top + a + 2, top + a + 3, top + a + 1], [a, a + 2, top + a + 2, top + a], [a + 1, top + a + 1, top + a + 3, a + 3]]
    faces += [[0, top, top + 1, 1], [top - 2, top - 1, 2 * top - 1, 2 * top - 2]]
    poly(f"{name}_pieles", verts, faces, mat, root)
    for k in range(n):
        x = x0 + (x1 - x0) * (k + 0.5) / n
        sag = -0.05 * math.sin(math.pi * (k + 0.5) / n)
        box(f"{name}_fleco_pieles_{k}", ((x1 - x0) / n * 0.72, 0.025, drape), (x, y0 - 0.005, z0 + sag - drape / 2 + 0.03), c["hide_dark"] if k % 2 else mat, root)
    for k, x in enumerate((x0 + 0.04, x1 - 0.04)):
        beam(f"{name}_palo_f{k}", (x, y0 + 0.04, 0.03), (x, y0 + 0.04, z0 + 0.1), 0.035, c["log_dark"], root)
        beam(f"{name}_palo_b{k}", (x, y1 - 0.04, 0.03), (x, y1 - 0.04, z1 + 0.12), 0.035, c["log_dark"], root)


def _wolf(name, x, y, z, s, spin, c, root):
    """Un huargo de pie, de tamaño `s`, que mira hacia el ángulo `spin` (0, al frente)."""
    fur = material("pelaje_huargo", srgb("#343a4a"))
    dark = material("pelaje_oscuro", srgb("#1f232e"))
    red = material("ojos_rojos", srgb("#ff6a4a"))
    a = math.radians(spin)

    def at(side, front, up):
        px, py = side * s, -front * s
        return (x + px * math.cos(a) - py * math.sin(a), y + px * math.sin(a) + py * math.cos(a), z + up * s)

    def lump(part, side, front, up, rx, ry, rz, mat):
        obj = ico(f"{name}_{part}", 1.0, at(side, front, up), mat, root)
        obj.scale = (rx * s, ry * s, rz * s)
        obj.rotation_euler = (0, 0, a)

    lump("lomo", 0, -0.02, 0.44, 0.17, 0.4, 0.18, fur)
    lump("pecho", 0, 0.26, 0.48, 0.18, 0.2, 0.2, fur)
    lump("crin", 0, 0.12, 0.6, 0.07, 0.34, 0.08, dark)
    lump("cabeza", 0, 0.5, 0.66, 0.13, 0.15, 0.12, fur)
    lump("morro", 0, 0.66, 0.61, 0.07, 0.13, 0.06, fur)
    lump("nariz", 0, 0.78, 0.63, 0.03, 0.03, 0.03, dark)
    for k, side in enumerate((-1, 1)):
        lump(f"ojo_{k}", side * 0.075, 0.61, 0.7, 0.025, 0.02, 0.022, red)
        cylinder(f"{name}_oreja_{k}", 0.05 * s, 0.15 * s, at(side * 0.08, 0.46, 0.81), dark, root, segments=4, radius_top=0.0)
        for j, front in enumerate((0.26, -0.3)):
            beam(f"{name}_pata_{k}{j}", at(side * 0.11, front, 0.4), at(side * 0.12, front + 0.03, 0.02), 0.07 * s, fur, root, radius_top=0.045 * s)
            lump(f"zarpa_{k}{j}", side * 0.12, front + 0.07, 0.03, 0.055, 0.08, 0.035, dark)
    beam(f"{name}_cola", at(0, -0.36, 0.48), at(0.05, -0.66, 0.26), 0.08 * s, fur, root, radius_top=0.03 * s)


def _bundle(name, x, y, z, s, c, root, mat="hide"):
    """Fardo de pieles enrolladas y atadas."""
    cylinder(f"{name}_pieles", 0.09 * s, 0.32 * s, (x, y, z + 0.09 * s), c[mat], root, axis="X")
    cylinder(f"{name}_dentro", 0.06 * s, 0.335 * s, (x, y, z + 0.09 * s), c["hide_dark"], root, axis="X")
    for k, a in enumerate((-0.09, 0.09)):
        cylinder(f"{name}_cuerda_{k}", 0.095 * s, 0.025 * s, (x + a * s, y, z + 0.09 * s), c["rope"], root, axis="X")


def _basket(name, x, y, z, r, load, c, root):
    """Cesto de mimbre lleno de bolas de `load` (material)."""
    lathe(f"{name}_mimbre", x, y, [(r * 0.72, z), (r, z + r * 1.1), (r * 1.06, z + r * 1.16)], c["rope"], root, segments=9)
    for k in range(5):
        a = 2 * math.pi * k / 5
        ico(f"{name}_carga_{k}", r * 0.4, (x + r * 0.5 * math.cos(a), y + r * 0.5 * math.sin(a), z + r * 1.18), load, root)
    ico(f"{name}_carga_m", r * 0.42, (x, y, z + r * 1.4), load, root)


def storehouse(root):
    """Almacén lohloboh de 2 x 2: un cobertizo de troncos con el tejado de musgo en una sola caída, la leña apilada debajo, el montón de rocas, el cesto de pepitas y los fardos de pieles."""
    c = _colors()
    gold = material("oro_pepitas", srgb("#f2c53d"))
    _yard(c, root, 0.86)
    g = 0.05
    for k, (x, y, h) in enumerate(((-0.72, -0.34, 0.86), (0.0, -0.34, 0.86), (0.72, -0.34, 0.86), (-0.72, 0.7, 1.24), (0.72, 0.7, 1.24))):
        cylinder(f"poste_tronco_{k}", 0.07, h, (x, y, g + h / 2), c["log"], root)
        blob(f"poste_roca_{k}", x, y, g, 0.13, 0.12, 0.07, c["rock"], root, k * 30)
    cylinder("viga_tronco", 0.06, 1.66, (0, -0.34, g + 0.88), c["log_dark"], root, axis="X")
    cylinder("viga_corte", 0.045, 1.675, (0, -0.34, g + 0.88), c["cut"], root, axis="X")
    verts = [(x, y, z + t) for t in (0, 0.1) for x in (-0.88, 0.88) for y, z in ((-0.56, g + 0.8), (0.86, g + 1.32))]
    poly("tejado_musgo", verts, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6]], c["moss"], root)
    for k, x in enumerate((-0.8, -0.27, 0.27, 0.8)):
        beam(f"tejado_palo_{k}", (x, -0.62, g + 0.9), (x, 0.94, g + 1.47), 0.035, c["log_dark"], root)
    box("fondo_tablas", (1.44, 0.06, 1.1), (0, 0.72, g + 0.55), c["plank"], root)
    _logpile("lena", -0.3, 0.2, g, 0.72, 4, c, root, r=0.095)
    for k, (x, y, s) in enumerate(((0.36, 0.3, 0.18), (0.62, 0.16, 0.15), (0.5, 0.44, 0.16), (0.46, 0.26, 0.14), (0.36, 0.02, 0.12))):
        blob(f"roca_monton_{k}", x, y, g + (0.24 if k == 3 else 0.09), s, s * 0.9, s * 0.8, c["rock"] if k % 2 else c["rock_dark"], root, k * 50)
    _basket("cesto", 0.52, -0.62, g, 0.14, gold, c, root)
    _bundle("fardo_1", -0.34, -0.62, g, 1.0, c, root)
    _bundle("fardo_2", -0.3, -0.76, g, 1.0, c, root, mat="hide_light")
    _bundle("fardo_3", -0.32, -0.69, g + 0.16, 1.0, c, root, mat="hide_light")
    _skull("calavera", 0.0, -0.5, g + 0.92, 0.22, c, root)
    pennant("tela", 0.44, -0.41, g + 0.84, 0.22, 0.4, root)
    flag("bandera", -0.78, -0.62, 0.0, 1.5, c["log_dark"], c["bone"], root)
    return _still


def granary(root):
    """Granero lohloboh de 2 x 2: una despensa redonda de mimbre y pieles sobre patas, para que no lleguen los bichos, con techo de ramas, la escala, y el secadero con las tiras de carne y los pescados al humo."""
    c = _colors()
    meat = material("carne", srgb("#b5433a"))
    fat = material("grasa", srgb("#e8b49a"))
    thatch = material("paja_ramas", srgb("#b08a44"))
    thatch_dark = material("paja_oscura", srgb("#7d5f2c"))
    _yard(c, root, 0.86)
    x, y, g = -0.12, 0.26, 0.05
    for k in range(5):
        a = 2 * math.pi * k / 5 - 0.4
        beam(f"pata_{k}", (x + 0.5 * math.cos(a), y + 0.5 * math.sin(a), g), (x + 0.42 * math.cos(a), y + 0.42 * math.sin(a), g + 0.52), 0.055, c["log"], root)
        cylinder(f"pata_plato_{k}", 0.1, 0.035, (x + 0.44 * math.cos(a), y + 0.44 * math.sin(a), g + 0.4), c["rock"], root, segments=7)
    cylinder("suelo_tablas", 0.6, 0.06, (x, y, g + 0.54), c["plank"], root, segments=12)
    lathe("despensa_mimbre", x, y, [(0.5, g + 0.57), (0.55, g + 0.78), (0.5, g + 1.04)], c["rope"], root, segments=12)
    for k, z in enumerate((0.62, 0.8, 0.98)):
        cylinder(f"despensa_aro_{k}", 0.545 if k != 1 else 0.565, 0.035, (x, y, g + z), c["log_dark"], root, segments=12)
    for k, (r0, r1, z0, z1) in enumerate(((0.76, 0.42, 0.98, 1.26), (0.5, 0.05, 1.22, 1.68))):
        lathe(f"techo_paja_{k}", x, y, [(r0, g + z0), (r1, g + z1)], thatch, root, segments=12)
        lathe(f"techo_borde_paja_{k}", x, y, [(r0 * 1.0, g + z0 - 0.04), (r0 * 1.02, g + z0 + 0.02)], thatch_dark, root, segments=12)
    for k in range(4):
        a = math.pi / 2 * k + 0.5
        beam(f"copete_{k}", (x, y, g + 1.58), (x + 0.13 * math.cos(a), y + 0.13 * math.sin(a), g + 1.86), 0.022, c["log_dark"], root)
    a = math.radians(-60)
    turn(box("trampilla_hueco", (0.06, 0.24, 0.26), (x + 0.53 * math.cos(a), y + 0.53 * math.sin(a), g + 0.78), c["dark"], root), z=-60)
    turn(box("trampilla_pieles", (0.05, 0.1, 0.28), (x + 0.58 * math.cos(a) - 0.09, y + 0.58 * math.sin(a) - 0.04, g + 0.78), c["hide_light"], root), z=-60)
    for k, s in enumerate((-0.09, 0.09)):
        off = (-math.sin(a) * s, math.cos(a) * s)
        beam(f"escala_{k}", (x + 0.86 * math.cos(a) + off[0], y + 0.86 * math.sin(a) + off[1], g), (x + 0.58 * math.cos(a) + off[0], y + 0.58 * math.sin(a) + off[1], g + 0.62), 0.024, c["log_dark"], root)
    for k in range(4):
        t = 0.16 + 0.22 * k
        r = 0.86 - 0.28 * t
        beam(f"escala_peldano_{k}", (x + r * math.cos(a) + 0.1 * math.sin(a), y + r * math.sin(a) - 0.1 * math.cos(a), g + 0.62 * t), (x + r * math.cos(a) - 0.1 * math.sin(a), y + r * math.sin(a) + 0.1 * math.cos(a), g + 0.62 * t), 0.018, c["cut"], root)
    # El secadero, a la derecha, con el fuego de ahumar debajo.
    for k, yy in enumerate((-0.62, 0.14)):
        beam(f"secadero_a{k}", (0.56, yy, g), (0.72, yy, g + 0.66), 0.026, c["log_dark"], root)
        beam(f"secadero_b{k}", (0.84, yy, g), (0.68, yy, g + 0.66), 0.026, c["log_dark"], root)
    beam("secadero_barra", (0.7, -0.7, g + 0.6), (0.7, 0.22, g + 0.6), 0.024, c["log"], root)
    for k in range(5):
        yy = -0.5 + 0.13 * k
        box(f"tira_carne_{k}", (0.035, 0.075, 0.24 + 0.05 * (k % 2)), (0.71, yy, g + 0.45), meat, root)
        box(f"tira_grasa_{k}", (0.04, 0.02, 0.2), (0.715, yy + 0.02, g + 0.46), fat, root)
    _basket("cesto", -0.62, -0.5, g, 0.13, meat, c, root)
    cylinder("tinaja", 0.1, 0.2, (-0.36, -0.68, g + 0.1), c["log"], root, radius_top=0.08)
    cylinder("tinaja_pieles", 0.1, 0.03, (-0.36, -0.68, g + 0.21), c["hide_light"], root)
    pennant("tela", x, y - 0.6, g + 1.0, 0.22, 0.36, root)
    flag("bandera", -0.8, -0.1, 0.0, 1.5, c["log_dark"], c["bone"], root)
    return _still


def farm(root):
    """Granja lohloboh de 2 x 2: un claro con matas de bayas y calabazas entre troncos tumbados, el sendero, el espantapájaros con calavera de lobo y los cestos de la cosecha."""
    c = _colors()
    berry = material("bayas", srgb("#d23b4e"))
    pumpkin = material("calabaza", srgb("#e08a2c"))
    leaf = material("hojas_mata", srgb("#6fa03f"))
    leaf_dark = material("hojas_oscuras", srgb("#4a7a30"))
    row = material("tierra_surco", srgb("#5a4028"))
    box("bancal", (1.76, 1.76, 0.05), (0, 0, 0.025), c["earth"], root)
    for k, y in enumerate((-0.6, -0.2, 0.2, 0.6)):
        blob(f"surco_{k}", 0, y, 0.04, 0.84, 0.15, 0.05, row, root)
        for j in range(5):
            x = -0.66 + 0.33 * j + (0.06 if k % 2 else -0.04)
            if k % 2 == 0:
                if k == 2 and j == 2:
                    continue
                for n, (a, b, r) in enumerate(((0, 0, 0.115), (0.09, 0.03, 0.085), (-0.07, -0.04, 0.09))):
                    ico(f"mata_hojas_{k}{j}{n}", r, (x + a, y + b, 0.12 + 0.03 * (n == 0)), leaf if n else leaf_dark, root)
                for n, (a, b, up) in enumerate(((0.06, -0.09, 0.15), (-0.05, -0.1, 0.12), (0.13, -0.03, 0.13), (0.02, -0.06, 0.22), (0.1, 0.04, 0.19))):
                    ico(f"baya_{k}{j}{n}", 0.028, (x + a, y + b, up), berry, root)
            else:
                s = (1.0, 0.8, 1.1, 0.9, 1.0)[(j + k) % 5]
                blob(f"calabaza_{k}{j}", x, y, 0.1 * s + 0.03, 0.11 * s, 0.11 * s, 0.085 * s, pumpkin, root)
                cylinder(f"calabaza_rabo_{k}{j}", 0.018, 0.06, (x, y, 0.2 * s + 0.03), leaf_dark, root, segments=5)
                blob(f"calabaza_hoja_{k}{j}", x + 0.14, y - 0.05, 0.08, 0.08, 0.05, 0.02, leaf, root, 30 * j)
    # Los troncos que cierran el huerto, con el hueco de la entrada delante.
    for name, x, y, length, axis in (("f1", -0.5, -0.86, 0.72, "X"), ("f2", 0.56, -0.86, 0.6, "X"), ("d", 0.86, 0.0, 1.6, "Y"), ("i", -0.86, 0.0, 1.6, "Y"), ("b", 0.0, 0.86, 1.66, "X")):
        cylinder(f"cerca_tronco_{name}", 0.055, length, (x, y, 0.075), c["log"], root, axis=axis)
        cylinder(f"cerca_corte_{name}", 0.042, length + 0.015, (x, y, 0.075), c["cut"], root, axis=axis)
    for k, (x, y) in enumerate(((0.86, -0.86), (-0.86, -0.86), (0.2, -0.86), (-0.1, -0.86))):
        cylinder(f"cerca_poste_tronco_{k}", 0.05, 0.24, (x, y, 0.12), c["log_dark"], root, segments=6)
        cylinder(f"cerca_poste_punta_{k}", 0.05, 0.1, (x, y, 0.29), c["cut"], root, segments=6, radius_top=0.0)
    # El espantapájaros.
    beam("espanta_palo", (0.0, 0.2, 0.05), (0.0, 0.2, 0.7), 0.028, c["log_dark"], root)
    beam("espanta_travesano", (-0.24, 0.2, 0.52), (0.24, 0.2, 0.52), 0.024, c["log_dark"], root)
    pennant("espanta_tela", 0.0, 0.17, 0.55, 0.32, 0.3, root)
    _skull("espanta_calavera", 0.0, 0.16, 0.74, 0.2, c, root)
    _basket("cesto", 0.4, -0.72, 0.04, 0.1, pumpkin, c, root)
    return _still


def dock(root):
    """Muelle lohloboh de 2 x 2: una balsa de troncos atados sobre pilotes, con la tienda de los pescadores, el secadero de pescado, los cestos y los colmillos de la esquina."""
    c = _colors()
    fish = material("escamas_pescado", srgb("#9fb4c4"))
    for k in range(9):
        x = -0.72 + 0.18 * k
        cylinder(f"balsa_tronco_{k}", 0.092, 1.6, (x, 0, 0.12), c["log"] if k % 2 else c["log_dark"], root, axis="Y")
        cylinder(f"balsa_corte_{k}", 0.07, 1.615, (x, 0, 0.12), c["cut"], root, axis="Y")
    for k, y in enumerate((-0.56, 0.0, 0.56)):
        cylinder(f"balsa_cuerda_{k}", 0.028, 1.64, (0, y, 0.215), c["rope"], root, axis="X")
    for k, (x, y) in enumerate(((-0.74, -0.74), (0.74, -0.74), (0.74, 0.74), (-0.74, 0.74))):
        cylinder(f"pilote_tronco_{k}", 0.07, 0.56, (x, y, 0.1), c["log_dark"], root, segments=7)
        cylinder(f"pilote_corte_{k}", 0.055, 0.02, (x, y, 0.385), c["cut"], root, segments=7)
    g = 0.2
    _tipi("tienda", -0.4, 0.38, g, 0.4, 0.86, c["hide"], c, root)
    # El secadero con los peces colgando.
    for k, y in enumerate((-0.5, 0.36)):
        beam(f"secadero_{k}", (0.56, y, g), (0.56, y, g + 0.62), 0.026, c["log_dark"], root)
    beam("secadero_barra", (0.56, -0.56, g + 0.58), (0.56, 0.42, g + 0.58), 0.022, c["log"], root)
    for k in range(4):
        y = -0.36 + 0.19 * k
        blob(f"pez_escamas_{k}", 0.57, y, g + 0.42, 0.03, 0.06, 0.12, fish, root)
        lathe(f"pez_escamas_cola_{k}", 0.57, y, [(0.055, g + 0.24), (0.015, g + 0.32)], fish, root, segments=4)
    _basket("cesto", 0.14, -0.5, g, 0.13, fish, c, root)
    _bundle("fardo", -0.36, -0.52, g, 0.9, c, root)
    _tusk("colmillo", -0.7, -0.66, g - 0.1, 0.62, 0.14, c, root, r=0.06)
    flag("bandera", 0.74, -0.74, 0.3, 1.3, c["log_dark"], c["bone"], root, w=0.36, h=0.22)
    return _still


def _palisade_block(c, root, height):
    """Una casilla de empalizada: troncos de pie en los cuatro lados, afilados, y la tarima de dentro."""
    n = 6
    step = 1.0 / n
    r = step * 0.53
    spots = []
    for k in range(n):
        t = -0.5 + step * (k + 0.5)
        spots += [(t, -0.5 + r), (0.5 - r, t), (t, 0.5 - r), (-0.5 + r, t)]
    seen = []
    for x, y in spots:
        if any(abs(x - a) < 0.05 and abs(y - b) < 0.05 for a, b in seen):
            continue
        k = len(seen)
        seen.append((x, y))
        tall = height * (1.0, 0.93, 1.05, 0.96, 1.02)[k % 5]
        cylinder(f"estaca_tronco_{k}", r, tall, (x, y, tall / 2), c["log"] if k % 2 else c["log_dark"], root, segments=7)
        cylinder(f"estaca_punta_{k}", r, 0.13, (x, y, tall + 0.065), c["cut"], root, segments=7, radius_top=0.0)


def wall(root):
    """Muralla lohloboh: una casilla de empalizada de troncos afilados, atada con una soga y una franja de tela del equipo."""
    c = _colors()
    _palisade_block(c, root, 0.5)
    box("adarve_tablas", (0.72, 0.72, 0.4), (0, 0, 0.2), c["plank"], root)
    box("atadura_cuerda", (1.016, 1.016, 0.035), (0, 0, 0.16), c["rope"], root)
    box("franja_equipo", (1.02, 1.02, 0.055), (0, 0, 0.36), c["team"], root)
    return _still


def gate(root):
    """Puerta lohloboh: cuatro troncos grandes con colmillos y calaveras, el dintel de troncos con las telas del equipo y el paso abierto en los dos sentidos."""
    c = _colors()
    for k, (x, y) in enumerate(((-0.37, -0.37), (0.37, -0.37), (0.37, 0.37), (-0.37, 0.37))):
        cylinder(f"poste_tronco_{k}", 0.13, 0.8, (x, y, 0.4), c["log"], root)
        cylinder(f"poste_punta_{k}", 0.13, 0.16, (x, y, 0.88), c["cut"], root, radius_top=0.0)
        cylinder(f"poste_tela_equipo_{k}", 0.137, 0.09, (x, y, 0.68), c["team"], root)
        cylinder(f"poste_cuerda_{k}", 0.137, 0.035, (x, y, 0.3), c["rope"], root)
    for k, s in enumerate((-1, 1)):
        for j, z in enumerate((0.42, 0.54)):
            cylinder(f"dintel_x_tronco_{k}{j}", 0.065, 1.0, (0, s * 0.42, z), c["log_dark"] if j else c["log"], root, axis="X")
            cylinder(f"dintel_y_tronco_{k}{j}", 0.065, 1.0, (s * 0.42, 0, z), c["log_dark"] if j else c["log"], root, axis="Y")
    box("adarve_tablas", (0.78, 0.78, 0.05), (0, 0, 0.56), c["plank"], root)
    _skull("calavera_f", 0.0, -0.5, 0.58, 0.18, c, root)
    _skull("calavera_l", 0.5, 0.0, 0.58, 0.18, c, root, side="right")
    return _still


def market(root):
    """Mercado lohloboh de 3 x 3: el corro de los tratantes, con tres puestos de toldos de pieles (carne, pieles y colmillos), los cestos y las tinajas, la báscula de tronco y la hoguera en medio."""
    c = _colors()
    meat = material("carne", srgb("#b5433a"))
    berry = material("bayas", srgb("#d23b4e"))
    green = material("hierbas", srgb("#6fa03f"))
    gold = material("oro_pepitas", srgb("#f2c53d"))
    _yard(c, root, 1.36)
    g = 0.05
    # Dos puestos al fondo y uno a la derecha, delante.
    _awning("toldo_carne", -1.26, -0.12, 0.24, 1.06, 0.84, 1.24, c["hide"], c, root)
    _awning("toldo_pieles", 0.12, 1.26, 0.24, 1.06, 0.84, 1.24, c["team"], c, root)
    _awning("toldo_hueso", 0.2, 1.14, -1.0, -0.3, 0.66, 0.96, c["hide_light"], c, root)
    for name, x, y, w in (("carne", -0.69, 0.42, 0.9), ("pieles", 0.69, 0.42, 0.9), ("hueso", 0.67, -0.84, 0.74)):
        for k in range(2):
            cylinder(f"mostrador_{name}_tronco_{k}", 0.09, w, (x, y + 0.08 - 0.16 * k, g + 0.22), c["log"], root, axis="X")
            cylinder(f"mostrador_{name}_corte_{k}", 0.07, w + 0.015, (x, y + 0.08 - 0.16 * k, g + 0.22), c["cut"], root, axis="X")
        for k, s in enumerate((-1, 1)):
            cylinder(f"mostrador_{name}_pata_{k}", 0.08, 0.2, (x + s * w * 0.36, y, g + 0.08), c["log_dark"], root)
        box(f"mostrador_{name}_tablas", (w, 0.34, 0.03), (x, y, g + 0.32), c["plank"], root)
    for k in range(3):
        x = -1.0 + 0.3 * k
        blob(f"jamon_carne_{k}", x, 0.4, g + 0.41, 0.12, 0.085, 0.075, meat, root, 20 * k)
        beam(f"jamon_hueso_{k}", (x + 0.08, 0.37, g + 0.42), (x + 0.2, 0.33, g + 0.45), 0.02, c["bone"], root)
        beam(f"colgado_{k}", (x + 0.1, 0.72, 1.06), (x + 0.1, 0.72, 0.7), 0.045, meat, root, radius_top=0.02)
    for k, mat in enumerate(("hide_light", "hide_dark", "hide")):
        _bundle(f"rollo_{k}", 0.42 + 0.3 * k, 0.42, g + 0.33, 0.8, c, root, mat=mat)
    for k in range(4):
        x = 0.4 + 0.17 * k
        horn(f"mercancia_{k}", [(x, -0.78, g + 0.34), (x + 0.03, -0.86, g + 0.42), (x + 0.02, -0.98, g + 0.44)], 0.035, c["bone"], root)
    _campfire("hoguera", -0.3, -0.36, 0.04, 1.0, c, root)
    _basket("cesto_1", -1.1, -0.06, g, 0.14, berry, c, root)
    _basket("cesto_2", -0.78, -0.04, g, 0.13, green, c, root)
    _basket("cesto_3", 0.06, -1.12, g, 0.12, gold, c, root)
    # La báscula: un tronco con dos platos colgando.
    bx, by = -0.86, -0.82
    cylinder("bascula_tronco", 0.06, 0.8, (bx, by, g + 0.4), c["log"], root)
    beam("bascula_brazo", (bx - 0.34, by, g + 0.72), (bx + 0.34, by, g + 0.8), 0.03, c["log_dark"], root)
    for k, (s, z) in enumerate(((-0.32, 0.72), (0.32, 0.8))):
        beam(f"bascula_cuerda_{k}", (bx + s, by, g + z), (bx + s, by, g + z - 0.36), 0.012, c["rope"], root)
        lathe(f"bascula_plato_{k}", bx + s, by, [(0.05, g + z - 0.42), (0.13, g + z - 0.35)], c["plank"], root, segments=9)
        blob(f"bascula_carga_{k}", bx + s, by, g + z - 0.33, 0.07, 0.07, 0.05, c["rock"] if k else gold, root)
    _tusk("colmillo_i", -1.24, -1.16, 0.02, 0.8, 0.16, c, root, r=0.075)
    _skull("calavera", 0.0, 0.5, 1.36, 0.3, c, root)
    beam("calavera_palo", (0.0, 0.62, 0.03), (0.0, 0.62, 1.42), 0.045, c["log_dark"], root)
    flag("bandera", 1.26, 0.02, 0.0, 1.9, c["log_dark"], c["bone"], root, w=0.44, h=0.28)
    return _still


def archery_range(root):
    """Campo de tiro lohloboh de 3 x 3: rodajas de tronco pintadas con la zarpa como dianas entre los árboles, un muñeco de pieles colgado, el puesto con los arcos de cuerno y las aljabas."""
    c = _colors()
    red = material("pintura_roja", srgb("#c8402f"))
    _yard(c, root, 1.36)
    g = 0.05
    # Las tres dianas: rodajas de tronco sobre caballetes.
    for k, (x, r) in enumerate(((-0.96, 0.3), (-0.14, 0.36), (0.68, 0.3))):
        y, z = 0.92, g + 0.56 + 0.06 * (k == 1)
        turn(cylinder(f"diana_corteza_{k}", r, 0.18, (x, y, z), c["log_dark"], root, segments=12, axis="Y"))
        cylinder(f"diana_corte_{k}", r * 0.88, 0.2, (x, y, z), c["cut"], root, segments=12, axis="Y")
        cylinder(f"diana_aro_{k}", r * 0.62, 0.21, (x, y, z), red, root, segments=12, axis="Y")
        cylinder(f"diana_medio_{k}", r * 0.42, 0.22, (x, y, z), c["hide_light"], root, segments=12, axis="Y")
        cylinder(f"diana_centro_{k}", r * 0.2, 0.23, (x, y, z), red, root, segments=10, axis="Y")
        for j, s in enumerate((-1, 1)):
            beam(f"diana_pata_{k}{j}", (x + s * r * 0.95, y + 0.02, 0.03), (x + s * r * 0.3, y + 0.12, z + r * 0.9), 0.04, c["log"], root)
        for j, (a, b) in enumerate(((0.07, 0.05), (-0.12, 0.13))):
            beam(f"flecha_{k}{j}", (x + a, y - 0.08, z + b), (x + a + 0.03, y - 0.42, z + b + 0.07), 0.013, c["plank"], root)
            box(f"flecha_pluma_{k}{j}", (0.012, 0.08, 0.05), (x + a + 0.03, y - 0.4, z + b + 0.066), c["bone"], root)
    _stakes("fondo", _line((-1.3, 1.26), (1.3, 1.26), 14), 0.03, 0.62, c, root, r=0.075)
    # El muñeco colgado de una horca de troncos.
    hx, hy = 1.12, 0.1
    beam("horca_palo", (hx, hy + 0.3, 0.02), (hx, hy + 0.3, 1.3), 0.06, c["log"], root)
    beam("horca_brazo", (hx, hy + 0.36, 1.24), (hx, hy - 0.3, 1.24), 0.045, c["log_dark"], root)
    beam("horca_cuerda", (hx, hy - 0.22, 1.22), (hx, hy - 0.22, 0.98), 0.014, c["rope"], root)
    blob("muneco_pieles", hx, hy - 0.22, 0.72, 0.13, 0.13, 0.25, c["hide"], root)
    ico("muneco_cabeza_pieles", 0.1, (hx, hy - 0.22, 1.02), c["hide_light"], root)
    cylinder("muneco_cuerda", 0.125, 0.03, (hx, hy - 0.22, 0.8), c["rope"], root)
    # El puesto de tiro: tronco tumbado de parapeto, la tienda y los arcos.
    cylinder("parapeto_tronco", 0.1, 1.3, (-0.1, -0.56, g + 0.09), c["log"], root, axis="X")
    cylinder("parapeto_corte", 0.08, 1.315, (-0.1, -0.56, g + 0.09), c["cut"], root, axis="X")
    _tipi("tienda", -0.86, -0.92 + 0.02, g, 0.42, 0.92, c["hide"], c, root)
    for k, x in enumerate((0.3, 0.9)):
        beam(f"armero_{k}", (x, -1.04, 0.03), (x, -1.04, 0.5), 0.03, c["log_dark"], root)
    beam("armero_barra", (0.24, -1.04, 0.47), (0.96, -1.04, 0.47), 0.026, c["log_dark"], root)
    for k, x in enumerate((0.44, 0.76)):
        horn(f"arco_a{k}", [(x, -1.1, 0.38), (x - 0.1, -1.1, 0.56), (x - 0.02, -1.1, 0.76)], 0.028, c["bone_dark"], root)
        horn(f"arco_b{k}", [(x, -1.1, 0.38), (x - 0.1, -1.1, 0.2), (x - 0.02, -1.1, 0.06)], 0.028, c["bone_dark"], root)
        beam(f"arco_cuerda_{k}", (x - 0.02, -1.1, 0.74), (x - 0.02, -1.1, 0.08), 0.008, c["bone"], root)
    cylinder("aljaba_pieles", 0.1, 0.32, (0.02, -1.0, g + 0.16), c["hide_dark"], root, segments=7)
    for k in range(4):
        a = math.pi / 2 * k
        beam(f"aljaba_flecha_{k}", (0.02 + 0.04 * math.cos(a), -1.0 + 0.04 * math.sin(a), g + 0.2), (0.02 + 0.07 * math.cos(a), -1.0 + 0.07 * math.sin(a), g + 0.5), 0.014, c["bone"], root)
    pennant("tela", -0.14, 0.78, g + 0.26, 0.3, 0.24, root)
    flag("bandera", -1.26, 0.3, 0.0, 1.9, c["log_dark"], c["bone"], root, w=0.44, h=0.28)
    return _still


def stable(root):
    """Establo lohloboh de 3 x 3: la guarida de los huargos, una cueva de rocas con el tejado de troncos y musgo, dos huargos en el cercado de estacas, los huesos roídos, el abrevadero y las sillas de montar."""
    c = _colors()
    water = material("agua", srgb("#4a90c8"))
    _yard(c, root, 1.36)
    g = 0.05
    # La cueva: rocas grandes que cierran un hueco oscuro.
    box("cueva_hueco", (1.5, 0.8, 0.66), (-0.2, 0.8, g + 0.33), c["dark"], root)
    rocks = ((-1.12, 0.74, 0.0, 0.32, 0.52), (-1.0, 0.5, 0.0, 0.26, 0.3), (-0.24, 0.52, 0.0, 0.2, 0.62), (0.66, 0.6, 0.0, 0.3, 0.58), (0.86, 0.98, 0.0, 0.34, 0.6), (0.58, 0.36, 0.0, 0.18, 0.24), (-0.84, 1.14, 0.0, 0.3, 0.6), (0.2, 1.2, 0.0, 0.4, 0.6))
    for k, (x, y, z, r, h) in enumerate(rocks):
        blob(f"roca_cueva_{k}", x, y, g + z + h * 0.42, r, r * 0.9, h * 0.72, c["rock"] if k % 2 else c["rock_dark"], root, k * 47)
    verts = [(x, y, z + t) for t in (0, 0.13) for x in (-1.32, 1.06) for y, z in ((0.22, g + 0.7), (1.3, g + 1.12))]
    poly("tejado_musgo", verts, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6]], c["moss"], root)
    for k in range(6):
        x = -1.24 + 0.445 * k
        beam(f"tejado_palo_{k}", (x, 0.14, g + 0.82), (x, 1.36, g + 1.29), 0.045, c["log_dark"], root)
    cylinder("tejado_alero_tronco", 0.075, 2.5, (-0.13, 0.24, g + 0.7), c["log"], root, axis="X")
    cylinder("tejado_alero_corte", 0.058, 2.515, (-0.13, 0.24, g + 0.7), c["cut"], root, axis="X")
    _skull("calavera", -0.24, 0.1, g + 0.84, 0.4, c, root)
    for k, x in enumerate((-0.74, 0.3)):
        pennant(f"tela_{k}", x, 0.16, g + 0.72, 0.24, 0.42, root)
    # Los huargos: uno sale de la cueva y otro da vueltas por el cercado.
    _wolf("huargo_1", 0.34, -0.36, g, 1.0, 62, c, root)
    _wolf("huargo_2", -0.6, -0.1, g, 0.92, -14, c, root)
    _stakes("cercado_f", _line((-1.26, -1.24), (-0.2, -1.28), 9), 0.03, 0.4, c, root, r=0.055)
    _stakes("cercado_d", _line((1.28, 0.3), (1.28, -1.2), 12), 0.03, 0.4, c, root, r=0.055)
    _stakes("cercado_g", _line((0.72, -1.28), (1.2, -1.28), 5), 0.03, 0.4, c, root, r=0.055)
    # Abrevadero de tronco vaciado, huesos y las sillas en su caballete.
    cylinder("abrevadero_tronco", 0.13, 0.6, (0.86, -0.9, g + 0.11), c["log"], root, axis="Y")
    box("abrevadero_agua", (0.17, 0.48, 0.02), (0.86, -0.9, g + 0.235), water, root)
    for k, (x, y, spin) in enumerate(((-0.3, -0.92, 20), (-0.12, -0.84, 80), (-0.44, -0.8, -40))):
        turn(cylinder(f"hueso_{k}", 0.025, 0.26, (x, y, g + 0.03), c["bone"], root, segments=5, axis="X"), z=spin)
        for j, s in enumerate((-0.13, 0.13)):
            ico(f"hueso_nudo_{k}{j}", 0.04, (x + s * math.cos(math.radians(spin)), y + s * math.sin(math.radians(spin)), g + 0.03), c["bone"], root)
    cylinder("caballete_tronco", 0.07, 0.6, (-0.98, -0.78, g + 0.32), c["log"], root, axis="X")
    for k, s in enumerate((-0.2, 0.2)):
        beam(f"caballete_pata_{k}", (-0.98 + s, -0.9, 0.03), (-0.98 + s, -0.78, g + 0.34), 0.026, c["log_dark"], root)
        cylinder(f"silla_equipo_{k}", 0.1, 0.18, (-0.98 + s * 0.8, -0.78, g + 0.33), c["team"], root, axis="X")
    flag("bandera", 1.2, 0.5, 0.0, 2.0, c["log_dark"], c["bone"], root, w=0.44, h=0.28)
    return _still


def smithy(root):
    """Herrería lohloboh de 3 x 3: una fragua de rocas con la chimenea torcida y las brasas a la vista, el cobertizo de troncos y pieles, el yunque sobre un tocón, las hachas, el fuelle y el montón de mineral."""
    c = _colors()
    coal = material("carbon", srgb("#2a2a30"))
    water = material("agua", srgb("#4a90c8"))
    _yard(c, root, 1.36)
    g = 0.05
    slab("solera", [(-1.24, -0.04), (1.2, -0.06), (1.26, 1.22), (-1.26, 1.24)], 0.03, g + 0.06, c["rock_dark"], root)
    # La fragua: un horno de rocas con su boca y su chimenea.
    fx, fy = -0.66, 0.66
    lathe("fragua_piedra", fx, fy, [(0.62, g), (0.56, g + 0.4), (0.38, g + 0.78), (0.24, g + 1.02)], c["rock"], root, segments=9, spin=10)
    lathe("chimenea_piedra", fx, fy + 0.02, [(0.25, g + 0.98), (0.2, g + 1.5), (0.23, g + 1.9), (0.25, g + 1.98)], c["rock"], root, segments=8)
    for k, (a, z, r) in enumerate(((-150, 0.1, 0.17), (-20, 0.1, 0.17), (20, 0.16, 0.16), (-165, 0.34, 0.13), (-10, 0.4, 0.14), (-40, 0.68, 0.12), (-130, 0.66, 0.12), (-60, 0.96, 0.1), (-30, 1.3, 0.09), (-100, 1.56, 0.09))):
        reach = 0.56 - 0.3 * min(1.0, z)
        blob(f"roca_fragua_{k}", fx + reach * math.cos(math.radians(a)), fy + reach * math.sin(math.radians(a)), g + z, r, r * 0.8, r * 0.75, c["rock_dark"] if k % 2 else c["rock"], root, k * 61)
    box("boca_hueco", (0.42, 0.2, 0.36), (fx, fy - 0.52, g + 0.3), c["dark"], root)
    box("boca_brasa", (0.34, 0.2, 0.16), (fx, fy - 0.545, g + 0.21), c["fire"], root)
    for k, (a, h) in enumerate(((-0.09, 0.2), (0.02, 0.26), (0.1, 0.17))):
        lathe(f"boca_llama_{k}", fx + a, fy - 0.62, [(0.05, g + 0.2), (0.06, g + 0.26), (0, g + 0.2 + h)], c["fire_in"], root, segments=6)
    box("boca_dintel_roca", (0.6, 0.22, 0.12), (fx, fy - 0.54, g + 0.53), c["rock_dark"], root)
    # El cobertizo de al lado.
    _awning("cobertizo", -0.02, 1.26, 0.02, 1.16, 0.94, 1.36, c["hide"], c, root)
    for k, x in enumerate((0.2, 0.62, 1.04)):
        beam(f"hacha_mango_{k}", (x, 1.02, g + 0.5), (x, 1.02, g + 1.0), 0.02, c["plank"], root)
        for j, s in enumerate((-1, 1)):
            poly(f"hacha_metal_{k}{j}", [(x, 0.99, g + 0.98), (x, 0.99, g + 0.84), (x + s * 0.14, 0.99, g + 0.78), (x + s * 0.14, 0.99, g + 1.04), (x, 1.03, g + 0.98), (x, 1.03, g + 0.84), (x + s * 0.14, 1.01, g + 0.78), (x + s * 0.14, 1.01, g + 1.04)], [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], c["iron"], root)
    box("banco_tablas", (0.9, 0.3, 0.06), (0.64, 0.78, g + 0.42), c["plank"], root)
    for k, s in enumerate((-1, 1)):
        cylinder(f"banco_pata_{k}", 0.06, 0.36, (0.64 + s * 0.36, 0.78, g + 0.2), c["log"], root)
    _bundle("banco_rollo", 0.5, 0.78, g + 0.45, 0.7, c, root, mat="hide_light")
    # Yunque sobre un tocón, con una hoja al rojo, y el fuelle de pieles.
    cylinder("tocon_tronco", 0.17, 0.26, (0.1, -0.52, g + 0.13), c["log"], root)
    cylinder("tocon_corte", 0.14, 0.02, (0.1, -0.52, g + 0.265), c["cut"], root)
    box("yunque_hierro", (0.34, 0.15, 0.1), (0.1, -0.52, g + 0.4), c["iron"], root)
    box("yunque_pie_hierro", (0.16, 0.12, 0.09), (0.1, -0.52, g + 0.31), c["iron"], root)
    turn(cylinder("yunque_pico_hierro", 0.055, 0.18, (0.33, -0.52, g + 0.41), c["iron"], root, segments=6, axis="X", radius_top=0.0))
    box("hoja_brasa", (0.26, 0.05, 0.03), (0.06, -0.54, g + 0.465), c["fire"], root)
    blob("fuelle_pieles", -1.12, -0.06, g + 0.22, 0.16, 0.26, 0.13, c["hide_dark"], root, 20)
    beam("fuelle_tubo", (-1.04, 0.1, g + 0.2), (-0.86, 0.24, g + 0.2), 0.04, c["iron"], root)
    # Cubo de agua de tronco vaciado, el carbón y el mineral.
    cylinder("pila_tronco", 0.18, 0.28, (0.74, -0.62, g + 0.14), c["log"], root)
    cylinder("pila_agua", 0.145, 0.02, (0.74, -0.62, g + 0.285), water, root)
    for k, (x, y, r) in enumerate(((-0.86, -0.84, 0.16), (-0.62, -0.92, 0.13), (-0.76, -0.66, 0.12), (-0.98, -0.66, 0.11), (-0.8, -0.8, 0.12))):
        blob(f"carbon_{k}", x, y, g + (0.16 if k == 4 else 0.06), r, r * 0.9, r * 0.75, coal if k != 2 else c["rock"], root, k * 40)
    _logpile("lena", 1.02, -0.02, g, 0.42, 2, c, root, r=0.075, axis="Y")
    _skull("calavera", 0.62, -0.06, 1.04, 0.28, c, root)
    pennant("tela", fx, fy - 0.44, g + 0.98, 0.24, 0.34, root)
    flag("bandera", 1.24, -0.94, 0.0, 1.9, c["log_dark"], c["bone"], root, w=0.44, h=0.28)
    return _still


def temple(root):
    """Templo lohloboh de 3 x 3: un círculo de menhires con runas alrededor de la gran luna de piedra, el altar de rocas con los ungüentos, la hoguera ritual, los postes con telas y las calaveras."""
    c = _colors()
    moon = material("luz_luna", srgb("#dff0ff"))
    moon_rim = material("piedra_luna", srgb("#aeb8c8"))
    rune = material("brillo_runa", srgb("#8fe06a"))
    salve = material("luz_unguento", srgb("#a5e66e"))
    _yard(c, root, 1.36)
    slab("loma", polygon(11, 1.12, 0, 0.12, 8), 0.03, 0.14, c["moss_dark"], root)
    slab("circulo", polygon(11, 0.92, 0, 0.12, 8), 0.1, 0.19, c["rock_dark"], root)
    g = 0.19
    # Los menhires, más altos al fondo, con sus runas encendidas.
    for k, (a, h) in enumerate(((20, 0.86), (62, 1.12), (118, 1.16), (160, 0.98), (200, 0.76), (-22, 0.66), (-62, 0.4), (242, 0.44))):
        t = math.radians(a)
        x, y = 1.02 * math.cos(t), 0.12 + 1.02 * math.sin(t)
        lathe(f"menhir_roca_{k}", x, y, [(0.2, 0.08), (0.19, 0.08 + h * 0.6), (0.14, 0.08 + h * 0.92), (0, 0.08 + h)], c["rock"], root, segments=5, spin=a)
        blob(f"menhir_musgo_{k}", x, y, 0.06 + h * 0.96, 0.13, 0.13, 0.05, c["moss"], root, a)
        if 0.6 < h < 1.0:
            box(f"runa_{k}", (0.05, 0.03, h * 0.36), (x, y - 0.18, 0.1 + h * 0.5), rune, root)
            box(f"runa_l_{k}", (0.03, 0.05, h * 0.36), (x + 0.18, y, 0.1 + h * 0.5), rune, root)
    # La luna de piedra, de pie entre dos colmillos enormes.
    mx, my, mz = 0.0, 0.56, g + 1.22
    cylinder("luna_aro_piedra", 0.56, 0.18, (mx, my, mz), moon_rim, root, segments=16, axis="Y")
    cylinder("luna_luz", 0.47, 0.2, (mx, my, mz), moon, root, segments=16, axis="Y")
    for k, (a, b, r) in enumerate(((-0.16, 0.12, 0.1), (0.14, -0.08, 0.13), (-0.08, -0.24, 0.07), (0.2, 0.22, 0.06))):
        cylinder(f"luna_crater_{k}", r, 0.21, (mx + a, my, mz + b), moon_rim, root, segments=9, axis="Y")
    for k, s in enumerate((-1, 1)):
        horn(f"luna_colmillo_{k}", [(mx + s * 0.34, my - 0.04, g), (mx + s * 0.68, my - 0.04, g + 0.52), (mx + s * 0.76, my - 0.04, g + 1.14), (mx + s * 0.52, my - 0.04, g + 1.82)], 0.13, c["bone"], root)
    box("luna_pie_roca", (0.6, 0.34, 0.68), (mx, my, g + 0.34), c["rock_dark"], root)
    _skull("lobo", mx, my - 0.26, g + 0.5, 0.42, c, root)
    # El altar con los tarros de ungüento y la hoguera ritual.
    box("altar_roca", (0.66, 0.3, 0.1), (0.0, -0.16, g + 0.3), c["rock"], root)
    for k, s in enumerate((-1, 1)):
        blob(f"altar_pie_roca_{k}", s * 0.22, -0.16, g + 0.12, 0.13, 0.13, 0.16, c["rock_dark"], root, 30 * s)
        pennant(f"altar_tela_{k}", s * 0.17, -0.3, g + 0.36, 0.2, 0.24, root)
    for k, x in enumerate((-0.2, 0.0, 0.2)):
        cylinder(f"tarro_{k}", 0.055, 0.1, (x, -0.16, g + 0.4), c["hide_dark"], root, segments=7)
        ico(f"tarro_luz_{k}", 0.05, (x, -0.16, g + 0.46), salve, root)
    _campfire("hoguera", 0.0, -0.96, 0.04, 1.25, c, root)
    for k, s in enumerate((-1, 1)):
        x = s * 0.66
        beam(f"poste_{k}", (x, -1.06, 0.02), (x, -1.06, 1.12), 0.045, c["log_dark"], root)
        _skull(f"poste_calavera_{k}", x, -1.08, 1.14, 0.24, c, root)
        pennant(f"poste_tela_{k}", x, -1.12, 0.96, 0.24, 0.52, root)
    flag("bandera", 1.26, -0.62, 0.0, 2.0, c["log_dark"], c["bone"], root, w=0.44, h=0.28)
    return _still


def siege_workshop(root):
    """Taller de asedio lohloboh de 3 x 3: un cobertizo alto de troncos con el tejado de musgo, un ariete con cabeza de lobo de hueso a medio montar, la grúa con su tronco colgado, las ruedas y las rocas."""
    c = _colors()
    _yard(c, root, 1.36)
    g = 0.05
    for k, (x, y, h) in enumerate(((-1.18, 0.1, 1.2), (0.0, 0.1, 1.2), (1.18, 0.1, 1.2), (-1.18, 1.16, 1.56), (0.0, 1.16, 1.56), (1.18, 1.16, 1.56))):
        cylinder(f"poste_tronco_{k}", 0.09, h, (x, y, g + h / 2), c["log"], root)
        blob(f"poste_roca_{k}", x, y, g, 0.16, 0.15, 0.09, c["rock"], root, k * 30)
    cylinder("viga_tronco", 0.08, 2.6, (0, 0.1, g + 1.24), c["log_dark"], root, axis="X")
    cylinder("viga_corte", 0.062, 2.615, (0, 0.1, g + 1.24), c["cut"], root, axis="X")
    verts = [(x, y, z + t) for t in (0, 0.12) for x in (-1.32, 1.32) for y, z in ((-0.16, g + 1.2), (1.3, g + 1.68))]
    poly("tejado_musgo", verts, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6]], c["moss"], root)
    for k in range(6):
        x = -1.22 + 0.488 * k
        beam(f"tejado_palo_{k}", (x, -0.22, g + 1.32), (x, 1.36, g + 1.84), 0.045, c["log_dark"], root)
    box("fondo_tablas", (2.36, 0.07, 1.4), (0, 1.18, g + 0.7), c["plank"], root)
    # El ariete: un tronco con la cabeza de lobo, colgado de su bastidor con ruedas.
    ax, ay = 0.46, -0.1
    for k, s in enumerate((-1, 1)):
        beam(f"ariete_larguero_{k}", (ax + s * 0.26, ay - 0.62, g + 0.2), (ax + s * 0.26, ay + 0.78, g + 0.2), 0.05, c["log_dark"], root)
        for j, y in enumerate((ay - 0.4, ay + 0.56)):
            cylinder(f"ariete_rueda_tronco_{k}{j}", 0.2, 0.09, (ax + s * 0.36, y, g + 0.2), c["log"], root, segments=11, axis="X")
            cylinder(f"ariete_rueda_corte_{k}{j}", 0.16, 0.1, (ax + s * 0.36, y, g + 0.2), c["cut"], root, segments=11, axis="X")
            cylinder(f"ariete_rueda_eje_{k}{j}", 0.045, 0.12, (ax + s * 0.36, y, g + 0.2), c["iron"], root, segments=7, axis="X")
            beam(f"ariete_poste_{k}{j}", (ax + s * 0.26, y, g + 0.2), (ax, y, g + 0.84), 0.04, c["log_dark"], root)
    cylinder("ariete_tronco", 0.13, 1.5, (ax, ay + 0.02, g + 0.5), c["log"], root, axis="Y")
    for k, y in enumerate((ay - 0.4, ay + 0.1, ay + 0.56)):
        cylinder(f"ariete_cuerda_{k}", 0.14, 0.05, (ax, y, g + 0.5), c["rope"], root, axis="Y")
    _skull("ariete_lobo", ax, ay - 0.82, g + 0.52, 0.46, c, root)
    # La grúa de tres patas con su tronco colgando.
    gx, gy = -0.78, -0.62
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.4
        beam(f"grua_pata_{k}", (gx + 0.42 * math.cos(a), gy + 0.42 * math.sin(a), 0.02), (gx - 0.05 * math.cos(a), gy - 0.05 * math.sin(a), 1.34), 0.045, c["log"], root)
    cylinder("grua_atadura_cuerda", 0.09, 0.09, (gx, gy, 1.22), c["rope"], root)
    beam("grua_cuerda", (gx, gy, 1.2), (gx, gy, 0.64), 0.016, c["rope"], root)
    turn(cylinder("grua_carga_tronco", 0.085, 0.7, (gx, gy, 0.56), c["log_dark"], root, axis="X"), z=24)
    turn(cylinder("grua_carga_corte", 0.066, 0.715, (gx, gy, 0.56), c["cut"], root, axis="X"), z=24)
    # Ruedas sueltas, rocas para la catapulta y los troncos.
    turn(cylinder("rueda_tronco", 0.22, 0.08, (-0.14, -1.08, g + 0.2), c["log"], root, segments=11, axis="Y"), x=-14)
    turn(cylinder("rueda_corte", 0.175, 0.09, (-0.14, -1.08, g + 0.2), c["cut"], root, segments=11, axis="Y"), x=-14)
    for k, (x, y, z, r) in enumerate(((0.98, -1.06, 0, 0.13), (1.18, -0.98, 0, 0.12), (1.06, -0.86, 0, 0.12), (1.07, -0.98, 0.15, 0.11))):
        blob(f"roca_bala_{k}", x, y, g + r * 0.8 + z, r, r, r, c["rock"] if k % 2 else c["rock_dark"], root, k * 33)
    _logpile("lena", -0.66, 0.72, g, 0.94, 3, c, root, r=0.095)
    pennant("tela", -0.6, 0.0, g + 1.24, 0.28, 0.46, root)
    flag("bandera", -1.24, -1.14, 0.0, 1.9, c["log_dark"], c["bone"], root, w=0.44, h=0.28)
    return _still


def fortress(root):
    """Fortaleza lohloboh de 4 x 4: el gran fuerte de la manada, con la empalizada doble sobre rocas, cuatro torres de troncos con techo de pieles, la puerta en la boca de un lobo de hueso gigante y, en medio, la sala del jefe con su tejado de musgo y las hogueras de aviso."""
    c = _colors()
    _yard(c, root, 1.84)
    slab("base", polygon(4, 1.7 * math.sqrt(2), 0, 0, 45), 0.03, 0.16, c["rock_dark"], root)
    g = 0.14
    e = 1.52
    for k in range(13):
        t = -e + 2 * e * k / 12
        blob(f"roca_f{k}", t, -e - 0.12, g, 0.17, 0.13, 0.12 + 0.03 * (k % 3), c["rock"], root, k * 37)
        blob(f"roca_l{k}", e + 0.12, t, g, 0.13, 0.17, 0.12 + 0.03 * ((k + 1) % 3), c["rock"], root, k * 37)
    # La empalizada, más alta que un hombre, en los cuatro lados y con la puerta delante.
    _stakes("muro_b", _line((-e, e), (e, e), 20), g, 0.92, c, root, r=0.088)
    _stakes("muro_i", _line((-e, -e), (-e, e), 20), g, 0.92, c, root, r=0.088)
    _stakes("muro_d", _line((e, -e), (e, e), 20), g, 0.92, c, root, r=0.088)
    _stakes("muro_f1", _line((-e, -e), (-0.5, -e), 7), g, 0.92, c, root, r=0.088)
    _stakes("muro_f2", _line((0.5, -e), (e, -e), 7), g, 0.92, c, root, r=0.088)
    for k, z in enumerate((0.3, 0.74)):
        box(f"muro_cuerda_l{k}", (0.03, 2 * e, 0.05), (e + 0.09, 0, g + z), c["rope"], root)
        for j, s in enumerate((-1, 1)):
            box(f"muro_cuerda_f{k}{j}", (0.95, 0.03, 0.05), (s * 1.0, -e - 0.09, g + z), c["rope"], root)
    for k, y in enumerate((-0.72, 0.0, 0.72)):
        pennant(f"muro_tela_{k}", e + 0.11, y, g + 0.86, 0.26, 0.56, root, side="right")
    # Las cuatro torres.
    for k, (sx, sy) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        tx, ty = sx * e, sy * e
        for j, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
            beam(f"torre_pata_{k}{j}", (tx + a * 0.27, ty + b * 0.27, 0.05), (tx + a * 0.23, ty + b * 0.23, g + 1.9), 0.065, c["log"], root)
        box(f"torre_cuerpo_tablas_{k}", (0.44, 0.44, 1.2), (tx, ty, g + 0.6), c["log_dark"], root)
        box(f"torre_suelo_tablas_{k}", (0.72, 0.72, 0.09), (tx, ty, g + 1.26), c["plank"], root)
        box(f"torre_baranda_pieles_{k}", (0.68, 0.68, 0.24), (tx, ty, g + 1.42), c["hide"], root)
        lathe(f"torre_franja_equipo_{k}", tx, ty, [(0.5, g + 1.3), (0.5, g + 1.37)], c["team"], root, segments=4, spin=45)
        box(f"torre_hueco_{k}", (0.5, 0.5, 0.3), (tx, ty, g + 1.62), c["dark"], root)
        lathe(f"torre_techo_pieles_{k}", tx, ty, [(0.52, g + 1.74), (0.32, g + 1.98), (0.05, g + 2.42)], c["hide_dark"], root, segments=8, spin=22.5)
        lathe(f"torre_alero_pieles_{k}", tx, ty, [(0.54, g + 1.71), (0.46, g + 1.8)], c["hide_light"], root, segments=8, spin=22.5)
        for j in range(3):
            a = 2 * math.pi * j / 3 + k
            beam(f"torre_copete_{k}{j}", (tx, ty, g + 2.32), (tx + 0.1 * math.cos(a), ty + 0.1 * math.sin(a), g + 2.58), 0.022, c["log_dark"], root)
    # La puerta: la boca de un lobo de hueso entre colmillos.
    box("puerta_hueco", (0.8, 0.3, 0.8), (0, -e + 0.02, g + 0.4), c["dark"], root)
    for k, s in enumerate((-1, 1)):
        cylinder(f"puerta_tronco_{k}", 0.13, 1.3, (s * 0.52, -e, g + 0.65), c["log"], root)
        cylinder(f"puerta_punta_{k}", 0.13, 0.2, (s * 0.52, -e, g + 1.4), c["cut"], root, radius_top=0.0)
        _tusk(f"puerta_colmillo_{k}", s * 0.62, -e - 0.22, 0.04, 1.12, -s * 0.24, c, root, r=0.11)
    cylinder("puerta_dintel_tronco", 0.12, 1.24, (0, -e, g + 0.98), c["log_dark"], root, axis="X")
    _skull("puerta_lobo", 0.0, -e - 0.2, g + 1.14, 0.84, c, root)
    # La sala del jefe, en medio, alta y con su tejado de musgo.
    x, y, w, d = 0.02, 0.34, 1.7, 1.3
    front = y - d / 2
    box("sala_basa_roca", (w + 0.34, d + 0.34, 0.5), (x, y, g + 0.25), c["rock_dark"], root)
    top = _cabin("sala", x, y, w, d, g + 0.5, 7, 0.085, c, root)
    _gable_end("hastial", x + w / 2 + 0.02, front, y + d / 2, top - 0.04, top + 0.92, c["plank"], root)
    _roof("tejado", x - w / 2 - 0.16, x + w / 2 + 0.2, front - 0.22, y + d / 2 + 0.2, top - 0.16, top + 0.98, c["moss"], c, root, thick=0.13, poles=5)
    slope = 1.14 / 0.87
    for k, (px, wide, mat) in enumerate(((-0.28, 0.66, c["hide_dark"]), (-0.28, 0.54, c["team"]))):
        a = front - 0.26
        zz = top - 0.05 + 0.014 * k
        verts = [(px + s * wide / 2, yy, zz + (yy - a) * slope + t) for t in (0, 0.035) for s in (-1, 1) for yy in (a, a + 0.72)]
        poly(f"sala_piel_{k}", verts, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6]], mat, root)
    for k, yy in enumerate((y - 0.36, y + 0.36)):
        cylinder(f"sala_ventana_marco_{k}", 0.16, 0.05, (x + w / 2 + 0.09, yy, top - 0.42), c["cut"], root, axis="X")
        cylinder(f"sala_ventana_hueco_{k}", 0.115, 0.07, (x + w / 2 + 0.095, yy, top - 0.42), c["dark"], root, axis="X")
    _skull("sala_lobo", x + w / 2 + 0.16, y, top + 0.34, 0.5, c, root, side="right")
    for k, (a, b) in enumerate(((-0.94, -0.94), (0.98, -0.96))):
        _campfire(f"hoguera_{k}", a, b, g + 0.02, 1.1, c, root)
    flag("bandera", x - 0.5, y, top + 0.9, top + 2.0, c["log_dark"], c["bone"], root, w=0.54, h=0.34)
    return _still


_ALL = (house, town_center, barracks, watch_tower, storehouse, granary, farm, dock, wall, gate, market, archery_range, stable, smithy, temple, siege_workshop, fortress)
MODELS = {f"lohloboh_{model.__name__}": model for model in _ALL}
