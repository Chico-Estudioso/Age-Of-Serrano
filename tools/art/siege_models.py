"""Modelos low poly del asedio: el ariete, la catapulta y el taller de asedio (docs/CONTENIDO_NUEVO.md).

Mismas reglas que models.py: cada modelo crea sus piezas bajo `root` y devuelve pose(anim,
fotograma, total); solo se mueven los vacíos (huesos), 1 casilla = 1 unidad, mira hacia -Y
y su izquierda queda en +X. Son de todas las razas: madera, hierro y paños del equipo.
"""

import math

from models import _still, box, cylinder, empty, ico, material, poly, srgb


def _palette():
    return {
        "wood": material("madera_asedio", srgb("#7a5230")),
        "wood_dark": material("madera_asedio_oscura", srgb("#4a3020")),
        "iron": material("hierro_asedio", srgb("#3b3f48")),
        "hide": material("pieles", srgb("#a07850")),
        "team": material("pano_equipo", (1, 1, 1), team=True),
        "rope": material("cuerda", srgb("#c9a074")),
        "stone": material("piedra_proyectil", srgb("#8f8a80")),
    }


def _wheel(name, location, radius, c, parent):
    """Rueda de radios que gira sobre el eje X (su vacío)."""
    wheel = empty(name, location, parent)
    cylinder(f"{name}_llanta", radius, 0.05, (0, 0, 0), c["iron"], wheel, axis="X", segments=10)
    cylinder(f"{name}_madera", radius * 0.85, 0.055, (0, 0, 0), c["wood"], wheel, axis="X", segments=10)
    cylinder(f"{name}_buje", radius * 0.25, 0.07, (0, 0, 0), c["iron"], wheel, axis="X", segments=6)
    for k in range(2):
        spoke = box(f"{name}_radio_{k}", (0.06, 0.03, radius * 1.6), (0, 0, 0), c["wood_dark"], wheel)
        spoke.rotation_euler = (math.radians(90 * k), 0, 0)
    return wheel


def battering_ram(root):
    """Ariete: un cobertizo de madera con techo de pieles y paños del equipo, sobre cuatro ruedas,
    y dentro un tronco colgado con cabeza de hierro que asoma por delante. Al atacar, el tronco
    va atrás despacio y golpea de golpe; al andar, giran las ruedas."""
    c = _palette()
    body = empty("cuerpo", (0, 0, 0), root)
    # El bastidor y los postes del cobertizo.
    box("bastidor", (0.62, 1.0, 0.06), (0, 0, 0.26), c["wood_dark"], body)
    for k, (x, y) in enumerate(((0.28, -0.42), (-0.28, -0.42), (0.28, 0.42), (-0.28, 0.42))):
        box(f"poste_{k}", (0.06, 0.06, 0.46), (x, y, 0.5), c["wood"], body)
    # El techo a dos aguas, de pieles, con un paño del equipo a cada lado.
    for side, x in (("izq", 1), ("der", -1)):
        poly(
            f"techo_{side}",
            [(0, -0.52, 0.92), (0, 0.52, 0.92), (0.38 * x, 0.52, 0.66), (0.38 * x, -0.52, 0.66)],
            [[0, 1, 2, 3]],
            c["hide"],
            body,
        )
        box(f"pano_{side}", (0.012, 0.7, 0.2), (0.33 * x, 0, 0.56), c["team"], body)
    box("cumbrera", (0.05, 1.06, 0.05), (0, 0, 0.93), c["wood_dark"], body)
    for k, y in enumerate((-0.52, 0.52)):
        poly(f"hastial_{k}", [(0.38, y, 0.66), (0, y, 0.92), (-0.38, y, 0.66)], [[0, 1, 2]], c["wood"], body)
    # El tronco colgado de dos cuerdas, con su cabeza de hierro delante.
    log = empty("tronco", (0, 0, 0.5), body)
    cylinder("tronco_madera", 0.08, 1.2, (0, -0.1, 0), c["wood"], log, axis="Y", segments=8)
    cylinder("cabeza_hierro", 0.1, 0.16, (0, -0.74, 0), c["iron"], log, axis="Y", segments=8)
    cylinder("punta_hierro", 0.1, 0.1, (0, -0.86, 0), c["iron"], log, axis="Y", segments=8, radius_top=0.04)
    for k, y in enumerate((-0.25, 0.25)):
        box(f"cuerda_{k}", (0.015, 0.015, 0.38), (0, y, 0.7), c["rope"], body)
    wheels = [
        _wheel(f"rueda_{k}", (x, y, 0.17), 0.17, c, body)
        for k, (x, y) in enumerate(((0.34, -0.3), (-0.34, -0.3), (0.34, 0.3), (-0.34, 0.3)))
    ]

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        log.location.y = 0.0
        if anim == "andar":
            for wheel in wheels:
                wheel.rotation_euler = (-phase / 2, 0, 0)
            body.location.z = 0.008 * abs(math.sin(phase))
        elif anim == "atacar":
            # Atrás despacio (60 %) y adelante de golpe.
            u = frame / total
            back = 0.22
            log.location.y = back * (u / 0.6) if u < 0.6 else back * (1 - (u - 0.6) / 0.15) if u < 0.75 else 0.0
            for wheel in wheels:
                wheel.rotation_euler = (0, 0, 0)
            body.location.z = 0.0
        else:
            # Quieto, el tronco se balancea un poco en sus cuerdas.
            for wheel in wheels:
                wheel.rotation_euler = (0, 0, 0)
            body.location.z = 0.0
            log.location.y = 0.02 * math.sin(phase)

    return pose


def catapult(root):
    """Catapulta: un bastidor de madera sobre cuatro ruedas con dos montantes, el brazo con su
    cazo y una piedra, cuerdas tensadas y un paño del equipo. Al atacar, el brazo se tensa hacia
    atrás y sale disparado hacia delante; al andar, giran las ruedas."""
    c = _palette()
    body = empty("cuerpo", (0, 0, 0), root)
    for side, x in (("izq", 0.26), ("der", -0.26)):
        box(f"larguero_{side}", (0.07, 1.0, 0.08), (x, 0, 0.28), c["wood_dark"], body)
        # Los montantes que sujetan el eje del brazo, con un travesaño de tope delante.
        box(f"montante_{side}", (0.07, 0.07, 0.5), (x, -0.12, 0.55), c["wood"], body)
        brace = box(f"tornapunta_{side}", (0.05, 0.05, 0.48), (x, 0.06, 0.5), c["wood"], body)
        brace.rotation_euler = (math.radians(-35), 0, 0)
        box(f"pano_{side}", (0.012, 0.5, 0.14), (x * 1.18, 0.15, 0.3), c["team"], body)
    for k, y in enumerate((-0.45, 0.45)):
        box(f"travesano_{k}", (0.6, 0.07, 0.07), (0, y, 0.28), c["wood_dark"], body)
    box("tope", (0.58, 0.07, 0.07), (0, -0.14, 0.82), c["wood_dark"], body)
    cylinder("eje", 0.035, 0.6, (0, -0.12, 0.34), c["iron"], body, axis="X", segments=6)
    # El torno de atrás, con la cuerda que tensa el brazo.
    cylinder("torno", 0.05, 0.56, (0, 0.4, 0.36), c["wood"], body, axis="X", segments=6)
    box("cuerda_torno", (0.02, 0.4, 0.02), (0, 0.2, 0.38), c["rope"], body)
    # El brazo gira sobre el eje: en reposo, echado hacia atrás con el cazo detrás.
    arm = empty("brazo", (0, -0.12, 0.34), body)
    box("brazo_madera", (0.07, 0.07, 0.7), (0, 0, 0.35), c["wood"], arm)
    cylinder("cazo", 0.1, 0.05, (0, 0, 0.72), c["wood_dark"], arm, axis="Y", segments=8)
    ico("piedra", 0.075, (0, 0.03, 0.74), c["stone"], arm)
    wheels = [
        _wheel(f"rueda_{k}", (x, y, 0.16), 0.16, c, body)
        for k, (x, y) in enumerate(((0.34, -0.32), (-0.34, -0.32), (0.34, 0.32), (-0.34, 0.32)))
    ]
    # Girar en +X lleva el brazo hacia delante (-Y): en reposo, atrás; al disparar, hasta el tope.
    rest = math.radians(-70)

    def pose(anim: str, frame: int, total: int) -> None:
        phase = 2 * math.pi * frame / total
        if anim == "andar":
            for wheel in wheels:
                wheel.rotation_euler = (-phase / 2, 0, 0)
            arm.rotation_euler = (rest, 0, 0)
            body.location.z = 0.008 * abs(math.sin(phase))
            return
        for wheel in wheels:
            wheel.rotation_euler = (0, 0, 0)
        body.location.z = 0.0
        if anim == "atacar":
            # Tenso atrás; a mitad sale de golpe hasta el tope (hacia delante) y vuelve despacio.
            u = frame / total
            front = math.radians(20)
            if u < 0.5:
                angle = rest
            elif u < 0.62:
                angle = rest + (front - rest) * (u - 0.5) / 0.12
            else:
                angle = front + (rest - front) * (u - 0.62) / 0.38
            arm.rotation_euler = (angle, 0, 0)
        else:
            arm.rotation_euler = (rest, 0, 0)

    return pose


def siege_workshop(root):
    """Taller de asedio de 3 x 3: un gran cobertizo de vigas abierto por delante, con una catapulta
    a medio hacer dentro, una grúa de madera con su polea, troncos apilados, ruedas apoyadas,
    piedras para tirar y la bandera del equipo."""
    c = _palette()
    ground = material("tierra_taller", srgb("#8a6a45"))
    roof = material("tejado", srgb("#9b2c2c"))
    roof_dark = material("tejado_oscuro", srgb("#5a1a1e"))
    dark = material("hueco", srgb("#2e2418"))
    flag = material("bandera_equipo", (1, 1, 1), team=True)
    box("suelo_taller", (2.7, 2.7, 0.05), (0, 0, 0.025), ground, root)
    # El cobertizo al fondo: suelo oscuro, pared trasera de tablas, seis postes y el tejado.
    box("suelo_cobertizo", (2.4, 1.1, 0.02), (0, 0.65, 0.06), dark, root)
    box("pared_fondo", (2.4, 0.08, 1.0), (0, 1.2, 0.55), c["wood"], root)
    for k, x in enumerate((-1.18, 0.0, 1.18)):
        for j, y in enumerate((0.12, 1.15)):
            box(f"poste_{k}_{j}", (0.1, 0.1, 1.1), (x, y, 0.6), c["wood_dark"], root)
    box("viga_frente", (2.46, 0.12, 0.1), (0, 0.12, 1.12), c["wood_dark"], root)
    poly(
        "tejado",
        [(-1.32, 0.0, 1.12), (1.32, 0.0, 1.12), (1.32, 1.32, 1.5), (-1.32, 1.32, 1.5)],
        [[0, 1, 2, 3]],
        roof,
        root,
    )
    box("alero", (2.66, 0.06, 0.08), (0, 0.0, 1.1), roof_dark, root)
    for k, x in enumerate((-1.32, 1.32)):
        poly(f"hastial_{k}", [(x, 0.0, 1.12), (x, 1.32, 1.5), (x, 1.32, 1.12)], [[0, 1, 2]], roof_dark, root)
    # La catapulta a medio hacer, dentro: el bastidor, los montantes y un brazo apoyado.
    for side, x in (("izq", -0.35), ("der", -0.85)):
        box(f"obra_larguero_{side}", (0.07, 0.9, 0.08), (x, 0.65, 0.12), c["wood"], root)
        box(f"obra_montante_{side}", (0.07, 0.07, 0.45), (x, 0.55, 0.37), c["wood"], root)
    box("obra_travesano", (0.55, 0.07, 0.07), (-0.6, 0.25, 0.12), c["wood"], root)
    arm = box("obra_brazo", (0.06, 0.06, 0.8), (-0.6, 0.85, 0.4), c["wood_dark"], root)
    arm.rotation_euler = (math.radians(-55), 0, 0)
    # La grúa de la derecha, con su polea y una piedra colgando.
    box("grua_mastil", (0.1, 0.1, 1.5), (0.95, -0.55, 0.8), c["wood_dark"], root)
    jib = box("grua_pluma", (0.08, 0.9, 0.08), (0.95, -0.2, 1.5), c["wood"], root)
    jib.rotation_euler = (math.radians(-8), 0, 0)
    box("grua_cuerda", (0.015, 0.015, 0.8), (0.95, 0.2, 1.05), c["rope"], root)
    ico("grua_piedra", 0.12, (0.95, 0.2, 0.62), c["stone"], root)
    box("grua_pie", (0.5, 0.5, 0.08), (0.95, -0.55, 0.09), c["wood"], root)
    # Ruedas apoyadas en la pared, troncos apilados y un montón de piedras delante.
    for k, x in enumerate((0.35, 0.65)):
        wheel = cylinder(f"rueda_suelta_{k}", 0.2, 0.05, (x, 1.08, 0.24), c["wood"], root, axis="Y", segments=10)
        wheel.rotation_euler = (math.radians(12), 0, 0)
    for k, (y, z) in enumerate(((-1.0, 0.12), (-0.86, 0.12), (-0.93, 0.24))):
        cylinder(f"tronco_{k}", 0.065, 0.9, (-0.6, y, z), c["wood"], root, segments=6, axis="X")
    for k, (x, y) in enumerate(((0.3, -1.05), (0.45, -0.95), (0.36, -0.85), (0.38, -0.96))):
        ico(f"piedra_{k}", 0.09, (x, y, 0.1 if k < 3 else 0.22), c["stone"], root)
    # La bandera del equipo, en la esquina del cobertizo.
    cylinder("mastil_bandera", 0.03, 1.4, (-1.22, 1.22, 1.6), c["wood_dark"], root, segments=5)
    box("bandera", (0.03, 0.42, 0.26), (-1.22, 1.0, 2.16), flag, root)
    return _still


MODELS = {
    "battering_ram": battering_ram,
    "catapult": catapult,
    "siege_workshop": siege_workshop,
}
