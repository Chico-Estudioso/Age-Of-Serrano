"""Piezas sueltas con las que se montan los edificios de cada raza (`lohloboh_buildings.py`,
`querberos_buildings.py` y `sevix_buildings.py`).

En el juego se ven las caras de delante (y negativa) y de la derecha (x positiva): ahí va el detalle.
"""

import math

from models import box, cylinder, ico, material, poly


def team_cloth():
    """La tela del color del equipo, la misma en todos los edificios."""
    return material("bandera_equipo", (1, 1, 1), team=True)


def turn(obj, x=0.0, y=0.0, z=0.0):
    """Gira una pieza (en grados) alrededor de su centro."""
    obj.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
    return obj


def lathe(name, x, y, profile, mat, root, segments=12, spin=0.0):
    """Una pieza de torno: el perfil [(radio, altura)…] de abajo arriba, girado alrededor de (x, y).
    Un radio 0 la cierra en punta. Sin tapa abajo: va siempre apoyada en algo."""
    verts, rings = [], []
    for r, z in profile:
        if r <= 0:
            rings.append([len(verts)])
            verts.append((x, y, z))
            continue
        rings.append(list(range(len(verts), len(verts) + segments)))
        for k in range(segments):
            a = 2 * math.pi * k / segments + math.radians(spin)
            verts.append((x + r * math.cos(a), y + r * math.sin(a), z))
    faces = []
    for low, high in zip(rings, rings[1:]):
        for k in range(segments):
            j = (k + 1) % segments
            if len(high) == 1:
                faces.append([low[k], low[j], high[0]])
            elif len(low) == 1:
                faces.append([low[0], high[j], high[k]])
            else:
                faces.append([low[k], low[j], high[j], high[k]])
    if len(rings[-1]) > 1:
        # La tapa, en triángulos desde el centro (Blockbench no admite caras de más de cuatro lados).
        verts.append((x, y, profile[-1][1]))
        faces += [[rings[-1][k], rings[-1][(k + 1) % segments], len(verts) - 1] for k in range(segments)]
    return poly(name, verts, faces, mat, root)


def dome(name, x, y, z, radius, height, mat, root, segments=14, rings=5):
    """Media bola apoyada en `z`."""
    profile = [(radius * math.cos(k * math.pi / 2 / rings), z + height * math.sin(k * math.pi / 2 / rings)) for k in range(rings)]
    return lathe(name, x, y, [*profile, (0, z + height)], mat, root, segments)


def beam(name, a, b, radius, mat, root, segments=6, radius_top=None):
    """Un palo redondo del punto `a` al punto `b`."""
    d = [b[i] - a[i] for i in range(3)]
    length = math.sqrt(sum(v * v for v in d))
    obj = cylinder(name, radius, length, tuple((a[i] + b[i]) / 2 for i in range(3)), mat, root, segments=segments, radius_top=radius_top)
    obj.rotation_euler = (0, math.acos(max(-1, min(1, d[2] / length))), math.atan2(d[1], d[0]))
    return obj


def horn(name, points, radius, mat, root, segments=7):
    """Un cuerno que pasa por `points` y se afila hasta la punta."""
    n = len(points) - 1
    for k in range(n):
        r0, r1 = radius * (1 - k / n), radius * (1 - (k + 1) / n)
        beam(f"{name}_{k}", points[k], points[k + 1], r0, mat, root, segments, radius_top=r1)
        if k:
            ico(f"{name}_nudo_{k}", r0 * 1.02, points[k], mat, root)


def ring(name, x, y, z, radius, tube, mat, root, pieces=14, tilt=0.0, spin=0.0, alt=None):
    """Un aro de piezas alrededor de (x, y, z); `tilt` lo levanta (90, de pie mirando al frente)."""
    t, s = math.radians(tilt), math.radians(spin)
    points = []
    for k in range(pieces):
        a = 2 * math.pi * k / pieces
        px, py, pz = radius * math.cos(a), radius * math.sin(a) * math.cos(t), radius * math.sin(a) * math.sin(t)
        points.append((x + px * math.cos(s) - py * math.sin(s), y + px * math.sin(s) + py * math.cos(s), z + pz))
    for k in range(pieces):
        beam(f"{name}_{k}", points[k], points[(k + 1) % pieces], tube, alt if alt and k % 2 else mat, root, segments=6)


def pennant(name, x, y, z, w, h, root, side="front"):
    """Un estandarte del equipo que cuelga de una pared, acabado en dos puntas. Mira al frente o a la derecha."""
    shape = [(-w / 2, 0), (w / 2, 0), (w / 2, -h), (0, -h * 0.78), (-w / 2, -h)]
    verts = []
    for out in (0.0, 0.03):
        for a, b in shape:
            verts.append((x + a, y - out, z + b) if side == "front" else (x + out, y + a, z + b))
    faces = [[0, 1, 2, 3], [0, 3, 4], [8, 7, 6, 5], [9, 8, 5]]
    faces += [[k, (k + 1) % 5, 5 + (k + 1) % 5, 5 + k] for k in range(5)]
    return poly(name, verts, faces, team_cloth(), root)


def flag(name, x, y, z0, z1, pole, tip, root, w=0.4, h=0.26):
    """Mástil con la bandera del equipo ondeando hacia el fondo."""
    cylinder(f"{name}_mastil", 0.03, z1 - z0, (x, y, (z0 + z1) / 2), pole, root, segments=5)
    ico(f"{name}_remate", 0.05, (x, y, z1 + 0.03), tip, root)
    box(f"{name}_tela", (0.03, w, h), (x, y + w / 2 + 0.02, z1 - h / 2 - 0.04), team_cloth(), root)


def slab(name, outline, z0, z1, mat, root):
    """Una losa con el contorno que se le dé (en orden)."""
    n = len(outline)
    cx, cy = sum(p[0] for p in outline) / n, sum(p[1] for p in outline) / n
    verts = [(a, b, z) for z in (z0, z1) for a, b in outline] + [(cx, cy, z1)]
    faces = [[k, (k + 1) % n, n + (k + 1) % n, n + k] for k in range(n)]
    faces += [[n + k, n + (k + 1) % n, 2 * n] for k in range(n)]
    return poly(name, verts, faces, mat, root)


def polygon(sides, radius, x=0.0, y=0.0, spin=0.0):
    """El contorno de un polígono regular, para `slab`."""
    return [
        (x + radius * math.cos(2 * math.pi * k / sides + math.radians(spin)), y + radius * math.sin(2 * math.pi * k / sides + math.radians(spin)))
        for k in range(sides)
    ]


def blob(name, x, y, z, rx, ry, rz, mat, root, spin=0.0):
    """Una bola aplastada: piedras, montones, bultos."""
    obj = ico(name, 1.0, (x, y, z), mat, root)
    obj.scale = (rx, ry, rz)
    obj.rotation_euler = (0, 0, math.radians(spin))
    return obj
