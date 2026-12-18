"""Modelo low poly de la fortaleza (docs/CONTENIDO_NUEVO.md).

Mismas reglas que models.py: el modelo crea sus piezas bajo `root` y devuelve pose(anim,
fotograma, total); 1 casilla = 1 unidad, mira hacia -Y y su izquierda queda en +X. Es de
todas las razas: piedra, tejados rojos y estandartes del equipo.
"""

import math

from models import _still, box, cylinder, material, srgb


def _merlons_ring(name, half, z, size, mat, parent, step=0.42):
    """Almenas a lo largo de los cuatro lados de un cuadrado de lado 2 * half, a la altura z."""
    count = max(2, int(round(2 * half / step)))
    for k in range(count + 1):
        t = -half + 2 * half * k / count
        box(f"{name}_frente_{k}", (size, size * 0.6, size), (t, -half, z), mat, parent)
        box(f"{name}_fondo_{k}", (size, size * 0.6, size), (t, half, z), mat, parent)
        box(f"{name}_izq_{k}", (size * 0.6, size, size), (half, t, z), mat, parent)
        box(f"{name}_der_{k}", (size * 0.6, size, size), (-half, t, z), mat, parent)


def fortress(root):
    """Fortaleza de 4 x 4: una muralla cuadrada con almenas y una torre redonda en cada esquina
    (con tejado cónico), la puerta delante entre dos torreones con su rastrillo, la torre del
    homenaje en medio con saeteras y estandartes del equipo colgados, y la bandera del equipo
    en lo alto."""
    stone = material("piedra_fortaleza", srgb("#a3a9b8"))
    stone_dark = material("piedra_oscura", srgb("#737a8c"))
    stone_light = material("piedra_clara", srgb("#d5d9e0"))
    dark = material("hueco", srgb("#1b1f2a"))
    iron = material("rastrillo", srgb("#3b3f48"))
    wood = material("madera_fortaleza", srgb("#5c3a22"))
    roof = material("tejado", srgb("#9b2c2c"))
    roof_dark = material("tejado_oscuro", srgb("#5a1a1e"))
    ground = material("patio", srgb("#8f8a80"))
    team = material("estandarte_equipo", (1, 1, 1), team=True)

    # El zócalo y el patio.
    box("zocalo", (3.9, 3.9, 0.16), (0, 0, 0.08), stone_dark, root)
    box("patio", (3.2, 3.2, 0.04), (0, 0, 0.18), ground, root)

    # La muralla: cuatro lienzos con su adarve y almenas, y una franja oscura abajo.
    wall_h = 1.15
    half = 1.62
    for name, size, loc in (
        ("lienzo_fondo", (3.24, 0.32, wall_h), (0, half, 0.16 + wall_h / 2)),
        ("lienzo_izq", (0.32, 3.24, wall_h), (half, 0, 0.16 + wall_h / 2)),
        ("lienzo_der", (0.32, 3.24, wall_h), (-half, 0, 0.16 + wall_h / 2)),
    ):
        box(name, size, loc, stone, root)
    # El de delante, en dos trozos a los lados de la puerta.
    for side, x in (("izq", 1), ("der", -1)):
        box(f"lienzo_frente_{side}", (1.0, 0.32, wall_h), (x * 1.12, -half, 0.16 + wall_h / 2), stone, root)
        box(f"franja_frente_{side}", (1.02, 0.34, 0.1), (x * 1.12, -half, 0.32), stone_dark, root)
    _merlons_ring("almena_muralla", half, 0.16 + wall_h + 0.08, 0.16, stone_light, root)
    # Saeteras en los lienzos de los lados.
    for k, y in enumerate((-0.7, 0.0, 0.7)):
        box(f"saetera_izq_{k}", (0.06, 0.08, 0.3), (half + 0.16, y, 0.8), dark, root)
        box(f"saetera_der_{k}", (0.06, 0.08, 0.3), (-half - 0.16, y, 0.8), dark, root)

    # Las torres de las esquinas, redondas, con almenas y un tejado cónico.
    tower_h = 1.75
    for k, (x, y) in enumerate(((1.55, -1.55), (-1.55, -1.55), (1.55, 1.55), (-1.55, 1.55))):
        cylinder(f"torre_{k}", 0.46, tower_h, (x, y, 0.16 + tower_h / 2), stone, root, segments=10, radius_top=0.42)
        cylinder(f"torre_{k}_franja", 0.48, 0.1, (x, y, 0.36), stone_dark, root, segments=10)
        cylinder(f"torre_{k}_corona", 0.5, 0.14, (x, y, 0.16 + tower_h + 0.05), stone_light, root, segments=10)
        for j in range(6):
            angle = 2 * math.pi * j / 6 + math.radians(15)
            box(
                f"torre_{k}_almena_{j}",
                (0.14, 0.14, 0.16),
                (x + 0.44 * math.cos(angle), y + 0.44 * math.sin(angle), 0.16 + tower_h + 0.2),
                stone_light,
                root,
            )
        cylinder(f"torre_{k}_tejado", 0.4, 0.7, (x, y, 0.16 + tower_h + 0.5), roof, root, segments=10, radius_top=0.0)
        box(f"torre_{k}_saetera", (0.06, 0.06, 0.28), (x, y - 0.46 if y < 0 else y + 0.46, 1.1), dark, root)

    # La puerta entre dos torreones cuadrados, con el arco oscuro, el rastrillo y un matacán.
    for side, x in (("izq", 0.5), ("der", -0.5)):
        box(f"torreon_{side}", (0.42, 0.5, 1.55), (x, -half - 0.06, 0.16 + 0.775), stone, root)
        box(f"torreon_{side}_corona", (0.48, 0.56, 0.1), (x, -half - 0.06, 0.16 + 1.6), stone_light, root)
        for j, (dx, dy) in enumerate(((-0.16, -0.2), (0.16, -0.2), (-0.16, 0.2), (0.16, 0.2))):
            box(f"torreon_{side}_almena_{j}", (0.13, 0.13, 0.15), (x + dx, -half - 0.06 + dy, 0.16 + 1.72), stone_light, root)
    box("arco_puerta", (0.6, 0.36, 0.9), (0, -half - 0.02, 0.16 + 0.45), dark, root)
    for k in range(4):
        box(f"rastrillo_barra_{k}", (0.04, 0.04, 0.82), (-0.21 + 0.14 * k, -half - 0.2, 0.16 + 0.43), iron, root)
    for k in range(3):
        box(f"rastrillo_travesano_{k}", (0.58, 0.04, 0.04), (0, -half - 0.2, 0.16 + 0.18 + 0.27 * k), iron, root)
    box("dintel_puerta", (0.68, 0.38, 0.14), (0, -half - 0.02, 0.16 + 0.96), stone_light, root)
    box("matacan", (0.62, 0.2, 0.24), (0, -half - 0.24, 0.16 + 1.25), stone_dark, root)

    # La torre del homenaje, en medio y algo atrás, más alta, con saeteras y estandartes.
    keep_h = 2.5
    keep_y = 0.25
    box("homenaje", (1.5, 1.5, keep_h), (0, keep_y, 0.16 + keep_h / 2), stone, root)
    for k, z in enumerate((0.7, 1.5)):
        box(f"homenaje_franja_{k}", (1.54, 1.54, 0.08), (0, keep_y, 0.16 + z), stone_dark, root)
    box("homenaje_corona", (1.66, 1.66, 0.12), (0, keep_y, 0.16 + keep_h + 0.06), stone_light, root)
    _merlons_ring("almena_homenaje", 0.78, 0.16 + keep_h + 0.2, 0.17, stone_light, root, step=0.4)
    for k, x in enumerate((-0.4, 0.4)):
        box(f"homenaje_saetera_{k}", (0.07, 0.06, 0.34), (x, keep_y - 0.76, 0.16 + 1.95), dark, root)
    box("homenaje_ventana", (0.22, 0.06, 0.3), (0, keep_y - 0.76, 0.16 + 1.1), dark, root)
    # Los estandartes del equipo, colgados del frente de la torre y de los lienzos.
    for k, x in enumerate((-0.55, 0.55)):
        box(f"estandarte_vara_{k}", (0.3, 0.05, 0.04), (x, keep_y - 0.8, 0.16 + 2.2), wood, root)
        box(f"estandarte_{k}", (0.24, 0.02, 0.7), (x, keep_y - 0.8, 0.16 + 1.83), team, root)
    for side, x in (("izq", 1.12), ("der", -1.12)):
        box(f"estandarte_muralla_{side}", (0.3, 0.02, 0.5), (x, -half - 0.17, 0.16 + 0.85), team, root)
    # Un tejadillo sobre la escalera del adarve, detrás, para que no quede todo gris.
    box("garita", (0.6, 0.5, 0.45), (0.9, 1.05, 0.16 + wall_h + 0.22), stone_dark, root)
    gable = cylinder("garita_tejado", 0.48, 0.35, (0.9, 1.05, 0.16 + wall_h + 0.62), roof_dark, root, segments=4, radius_top=0.0)
    gable.rotation_euler = (0, 0, math.radians(45))

    # La bandera del equipo en lo alto de la torre del homenaje.
    cylinder("mastil", 0.035, 0.9, (0, keep_y, 0.16 + keep_h + 0.6), wood, root, segments=5)
    box("bandera", (0.04, 0.52, 0.3), (0, keep_y + 0.28, 0.16 + keep_h + 0.88), team, root)
    return _still


MODELS = {
    "fortress": fortress,
}
