"""Modelos low poly de la muralla y su puerta (una casilla cada uno, docs/ARTISTAS.md).

Llenan la casilla de borde a borde, para que una fila de tramos se vea seguida en
cualquier dirección (recta o en diagonal). La puerta tiene un paso abierto en los dos
sentidos, con el rastrillo subido, porque por ella pasan las tropas de su dueño.
"""

from models import _still, box, cylinder, material, srgb

HEIGHT = 0.5


def _stone():
    return {
        "stone": material("piedra", srgb("#a3a9b8")),
        "course": material("hilada", srgb("#737a8c")),
        "top": material("adarve", srgb("#d5d9e0")),
        "dark": material("piedra_oscura", srgb("#4a5162")),
        "team": material("franja_equipo", (1, 1, 1), team=True),
    }


def _courses(root, c, w=1.0):
    """Hiladas de piedra (franjas un poco más oscuras) y la franja del color del equipo."""
    for k, z in enumerate((0.14, 0.28)):
        box(f"hilada_{k}", (w + 0.012, w + 0.012, 0.022), (0, 0, z), c["course"], root)
    box("franja", (w + 0.016, w + 0.016, 0.045), (0, 0, 0.42), c["team"], root)


def _merlons(root, c, z=HEIGHT, size=0.18, inset=0.41, name="almena"):
    """Almenas en las cuatro esquinas: en una fila de tramos quedan a distancias iguales."""
    for k, (x, y) in enumerate(((-inset, -inset), (inset, -inset), (-inset, inset), (inset, inset))):
        box(f"{name}_{k}", (size, size, 0.13), (x, y, z + 0.065), c["stone"], root)
        box(f"{name}_tapa_{k}", (size, size, 0.02), (x, y, z + 0.14), c["top"], root)


def wall(root):
    """Tramo de muralla de piedra: un bloque de una casilla con hiladas, almenas y la franja del equipo."""
    c = _stone()
    box("bloque", (1.0, 1.0, HEIGHT), (0, 0, HEIGHT / 2), c["stone"], root)
    box("adarve_m", (0.96, 0.96, 0.02), (0, 0, HEIGHT + 0.005), c["top"], root)
    _courses(root, c)
    _merlons(root, c)
    return _still


def gate(root):
    """Puerta de muralla: cuatro torrecillas más altas que el muro, con tejado del color del equipo,
    un dintel entre ellas y el paso abierto en los dos sentidos, enmarcado en madera oscura."""
    c = _stone()
    wood = material("marco", srgb("#3b2416"))
    opening = 0.33  # alto del paso
    tower = 0.66  # alto de las torrecillas
    for k, (x, y) in enumerate(((-0.36, -0.36), (0.36, -0.36), (-0.36, 0.36), (0.36, 0.36))):
        box(f"torre_{k}", (0.28, 0.28, tower), (x, y, tower / 2), c["stone"], root)
        box(f"torre_franja_{k}", (0.29, 0.29, 0.04), (x, y, 0.44), c["team"], root)
        cylinder(f"tejado_{k}", 0.21, 0.2, (x, y, tower + 0.1), c["team"], root, segments=4,
                 radius_top=0.0).rotation_euler = (0, 0, 0.7854)
    lintel = HEIGHT - opening
    box("dintel", (0.96, 0.96, lintel), (0, 0, opening + lintel / 2), c["stone"], root)
    box("adarve_m", (0.6, 0.6, 0.02), (0, 0, HEIGHT + 0.005), c["top"], root)
    _courses(root, c, w=0.96)
    # Marco de madera en los cuatro huecos: el paso se ve de lejos.
    for k, (x, y, along_x) in enumerate(((0, -0.48, True), (0, 0.48, True), (-0.48, 0, False), (0.48, 0, False))):
        size = (0.46, 0.03, 0.05) if along_x else (0.03, 0.46, 0.05)
        box(f"marco_{k}", size, (x, y, opening - 0.01), wood, root)
    return _still


MODELS = {"wall": wall, "gate": gate}
