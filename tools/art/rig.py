"""Esqueleto y animaciones comunes de los modelos por código (models.py y los demás).

Los modelos se montan con un hueso por pierna y por brazo. `Body` (personas) y `Beast` (animales
de cuatro patas) los articulan: parten cada pierna por la rodilla y cada brazo por el codo, y
ponen el arma en su propio hueso, en la mano. Las poses se dan como las piensa quien anima, no
ángulo a ángulo: dónde pisa cada pie, dónde está cada mano y hacia dónde apunta el arma; las
rodillas y los codos salen solos.

Como en models.py: mira hacia -Y, su izquierda queda en +X, 1 casilla = 1 unidad, y solo se
mueven los vacíos (huesos), que empiezan sin giro y a escala 1.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector

# --- Tiempo ---------------------------------------------------------------------------------


def smooth(t: float) -> float:
    return t * t * (3 - 2 * t)


def key(u: float, *points):
    """Valor en el instante `u` (0 a 1) de una animación en bucle, a partir de sus momentos clave.

    Cada punto es (instante, valor) o (instante, valor, "golpe"): un valor es un número o una
    tupla, y "golpe" llega a ese punto acelerando, sin frenar. Del último se vuelve al primero.
    """
    u %= 1.0
    points = sorted(points, key=lambda p: p[0])
    first, last = points[0], points[-1]
    ring = [(last[0] - 1.0, *last[1:]), *points, (first[0] + 1.0, *first[1:])]
    for a, b in zip(ring, ring[1:]):
        if a[0] <= u <= b[0]:
            span = b[0] - a[0]
            t = (u - a[0]) / span if span > 1e-9 else 1.0
            t = t * t if len(b) > 2 and b[2] == "golpe" else smooth(t)
            if isinstance(a[1], tuple):
                return tuple(x + (y - x) * t for x, y in zip(a[1], b[1]))
            return a[1] + (b[1] - a[1]) * t
    return first[1]


def wave(u: float, turns: float = 1, shift: float = 0.0) -> float:
    return math.sin(2 * math.pi * (u * turns + shift))


# --- Piezas ---------------------------------------------------------------------------------


def child(parent, *names):
    """El primer hueso hijo de `parent` cuyo nombre empieza por alguno de `names`."""
    for name in names:
        for obj in parent.children:
            if obj.type == "EMPTY" and obj.name.startswith(name):
                return obj
    return None


def bone(name, location, parent):
    obj = bpy.data.objects.new(name, None)
    obj.location = location
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _bounds(obj):
    """Esquinas de la malla en el espacio de su hueso."""
    points = [obj.matrix_basis @ v.co for v in obj.data.vertices]
    lo = Vector(min(p[k] for p in points) for k in range(3))
    hi = Vector(max(p[k] for p in points) for k in range(3))
    return lo, hi


def _move_to(obj, parent, origin):
    """Cambia `obj` de hueso sin que se mueva; `origin`, dónde está el nuevo en el espacio del viejo."""
    obj.parent = parent
    obj.location = obj.location - Vector(origin)


def _cut(obj, z, keep_above):
    """Deja la mitad de la malla que queda por encima (o por debajo) de `z`, con la tapa cerrada."""
    inverse = obj.matrix_basis.inverted()
    co = inverse @ Vector((0, 0, z))
    no = (obj.matrix_basis.to_3x3().transposed() @ Vector((0, 0, 1))).normalized()
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.bisect_plane(
        bm,
        geom=[*bm.verts, *bm.edges, *bm.faces],
        plane_co=co,
        plane_no=no,
        clear_inner=keep_above,
        clear_outer=not keep_above,
    )
    border = [e for e in bm.edges if e.is_boundary]
    if border:
        bmesh.ops.contextual_create(bm, geom=border)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()


def _joint_piece(name, half, mat, parent):
    """La articulación: un rodillo del ancho del miembro, que tapa el hueco al doblarse."""
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, segments=10, radius1=half[1], radius2=half[1], depth=half[0] * 1.96,
        matrix=Matrix.Rotation(math.pi / 2, 4, "Y"),
    )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    obj.parent = parent
    bpy.context.scene.collection.objects.link(obj)


# Lo que tiene que asomar una pieza a cada lado de la articulación para partirla en dos.
SPLIT = 0.02
# Lo que se puede apartar del eje del miembro: más, y es algo que lleva puesto (un escudo).
AXIS = 0.035


def fold(limb, name, z):
    """Articula un miembro (hueso que cuelga hacia -Z) a la altura `z`: parte lo que cruza la
    articulación y cuelga del hueso nuevo todo lo que queda por debajo. Devuelve ese hueso."""
    joint = bone(name, (0, 0, z), limb)
    around = None
    for obj in [o for o in limb.children if o is not joint]:
        if obj.type == "EMPTY":
            if obj.location.z < z:
                _move_to(obj, joint, (0, 0, z))
            continue
        lo, hi = _bounds(obj)
        mid = (lo + hi) / 2
        on_axis = abs(mid.x) < AXIS and abs(mid.y) < AXIS
        if on_axis and lo.z < z + 0.01 and hi.z > z - 0.01:
            half = ((hi.x - lo.x) / 2, (hi.y - lo.y) / 2)
            if around is None or half[0] * half[1] > around[0][0] * around[0][1]:
                around = (half, obj.data.materials[0])
        if on_axis and lo.z < z - SPLIT and hi.z > z + SPLIT:
            lower = obj.copy()
            lower.data = obj.data.copy()
            lower.name = f"{obj.name}_abajo"
            bpy.context.scene.collection.objects.link(lower)
            _cut(obj, z, True)
            _cut(lower, z, False)
            _move_to(lower, joint, (0, 0, z))
        elif mid.z < z:
            _move_to(obj, joint, (0, 0, z))
    if around:
        half, mat = around
        _joint_piece(f"{name}_m", half, mat, joint)
    return joint


def root_rotation(obj, stop) -> Matrix:
    """Giro de `obj` respecto a `stop` (uno de sus antecesores)."""
    out = Matrix.Identity(3)
    while obj is not None and obj is not stop:
        out = obj.rotation_euler.to_matrix() @ out
        obj = obj.parent
    return out


def turn(pitch=0.0, yaw=0.0, roll=0.0) -> Matrix:
    """Giro en grados: `pitch` sobre X (0 cuelga, -90 al frente, -180 arriba), `yaw` sobre Z y
    `roll` hacia los lados, sobre Y."""
    return (
        Matrix.Rotation(math.radians(yaw), 3, "Z")
        @ Matrix.Rotation(math.radians(roll), 3, "Y")
        @ Matrix.Rotation(math.radians(pitch), 3, "X")
    )


# --- Personas -------------------------------------------------------------------------------

# Lo que es parte de un escudo: va junto en su hueso, para que siga de pie aunque el brazo se doble.
SHIELD = ("escudo", "cara_escudo", "umbo", "nucleo_escudo", "rodela", "pincho_rodela")
# Huesos de efectos (fogonazos, brillos): no son algo que se lleve en la mano.
EFFECTS = ("fogonazo", "humo", "luz", "rayo", "bola", "vaho", "brillo", "aura", "escupitajo", "silbido", "orbe")


class Torso:
    """El tronco con brazos, cabeza, capa y arma: sirve para quien va a pie y para un jinete."""

    def __init__(self, trunk, arms, stop):
        self.trunk = trunk
        self.stop = stop
        self.home = trunk.location.copy()
        self.head = child(trunk, "cabeza")
        self.cape = child(trunk, "capa")
        self.arms = arms
        self.elbows = []
        self.upper = []
        self.fore = []
        # Lo que va encorvado de por sí (grados).
        self.stoop = 0.0
        self.shield = []
        self.weapons = []
        for side, arm in zip(("izq", "der"), arms):
            hand = self._hand_depth(arm)
            elbow = hand * 0.48
            self.shield.append(self._grip(f"escudo_{side}", arm, hand * 0.62, lambda o: o.name.startswith(SHIELD)))
            self.weapons.append(self._weapon(side, arm, hand))
            self.elbows.append(fold(arm, f"codo_{side}", elbow))
            self.upper.append(-elbow)
            self.fore.append(elbow - hand)

    @staticmethod
    def _hand_depth(arm) -> float:
        for obj in arm.children:
            if obj.type == "MESH" and obj.name.startswith(("mano", "puno", "zarpa")):
                lo, hi = _bounds(obj)
                # Un puño de camisa no es una mano: la mano queda al final del brazo.
                if (lo.z + hi.z) / 2 < -0.2:
                    return (lo.z + hi.z) / 2
        return -0.27

    @staticmethod
    def _grip(name, arm, z, chosen):
        """Junta en un hueso propio, a la altura `z` del brazo, las mallas que cumplen `chosen`."""
        held = [o for o in arm.children if o.type == "MESH" and chosen(o)]
        if not held:
            return None
        grip = bone(name, (0, 0, z), arm)
        for obj in held:
            _move_to(obj, grip, (0, 0, z))
        return grip

    @classmethod
    def _weapon(cls, side, arm, hand):
        """El hueso de lo que sale de la mano hacia abajo (hoja, mango…); las garras no cuentan."""
        body_parts = ("garra", "mano", "puno", "zarpa", "una", "palma", "guante")

        def held(obj):
            lo, hi = _bounds(obj)
            return not obj.name.startswith(body_parts) and (lo.z + hi.z) / 2 < hand + 0.012

        return cls._grip(f"arma_{side}", arm, hand, held)

    def torso(self, x=0.0, y=0.0, z=0.0, lean=0.0, twist=0.0, side=0.0, nod=0.0, look=0.0):
        """Coloca el tronco (se desplaza y se inclina) y la cabeza, que sigue mirando al frente:
        `nod` la baja y `look` la gira."""
        lean += self.stoop
        self.trunk.location = self.home + Vector((x, y, z))
        self.trunk.rotation_euler = turn(lean, twist, side).to_euler()
        if self.head:
            level = turn(lean * 0.35 + nod, twist * 0.25 + look, side * 0.3)
            self.head.rotation_euler = (self.trunk.rotation_euler.to_matrix().inverted() @ level).to_euler()

    def hand(self, side, out=0.1, forward=0.1, up=-0.95, pole=(0.35, 0.8, -0.5)):
        """Lleva una mano (0 izquierda, 1 derecha) a un sitio respecto a su hombro, en largos de
        brazo: hacia fuera, hacia delante y hacia arriba. `pole`, hacia dónde apunta el codo
        (fuera, atrás, arriba)."""
        sign = 1 if side == 0 else -1
        l1, l2 = self.upper[side], self.fore[side]
        reach = l1 + l2
        target = Vector((out * sign, -forward, up)) * reach
        dist = min(max(target.length, reach * 0.25), reach * 0.995)
        aim = target.normalized()
        elbow_dir = Vector((pole[0] * sign, pole[1], pole[2]))
        elbow_dir = elbow_dir - aim * elbow_dir.dot(aim)
        elbow_dir = elbow_dir.normalized() if elbow_dir.length > 1e-6 else Vector((0, 1, 0))
        along = (l1 * l1 + dist * dist - l2 * l2) / (2 * dist)
        height = math.sqrt(max(0.0, l1 * l1 - along * along))
        elbow = aim * along + elbow_dir * height
        u = elbow.normalized()
        f = (aim * dist - elbow).normalized()
        bend = math.acos(max(-1.0, min(1.0, u.dot(f))))
        back = (u * math.cos(bend) - f) if bend > 1e-3 else (elbow_dir - u * elbow_dir.dot(u))
        back.normalize()
        z = -u
        x = back.cross(z)
        self.arms[side].rotation_euler = Matrix((x, back, z)).transposed().to_euler()
        self.elbows[side].rotation_euler = (-bend, 0, 0)
        if self.shield[side]:
            self.aim(self.shield[side], -6, yaw=12 * sign)

    def carries(self, side) -> bool:
        """¿Lleva algo en esa mano (un arma o un hueso propio: lanza, arco, bastón…)?"""
        return any(
            o.type == "EMPTY" and not o.name.startswith((*EFFECTS, "escudo")) for o in self.elbows[side].children
        )

    def aim(self, tool, pitch, yaw=0.0, roll=0.0):
        """Apunta algo que lleva en la mano, sin importar cómo esté el brazo (ver `turn`)."""
        if tool is not None:
            inverse = root_rotation(tool.parent, self.stop).inverted()
            tool.rotation_euler = (inverse @ turn(pitch, yaw, roll)).to_euler()

    def cloak(self, back=0.0, side=0.0):
        """Echa la capa hacia atrás o hacia un lado (grados)."""
        if self.cape:
            self.cape.rotation_euler = (math.radians(-back), math.radians(side), 0)


class Body(Torso):
    """Una persona a pie: el tronco (`hips`) y dos piernas que cuelgan de `base`."""

    def __init__(self, hips, legs, arms, base):
        super().__init__(hips, arms, hips.parent)
        self.base = base
        # legs[0] queda en -X: el lado de la mano derecha.
        self.legs = legs
        self.leg_home = [leg.location.copy() for leg in legs]
        self.ankle = base - 0.045
        self.thigh = base * 0.5
        self.shin = self.ankle - self.thigh
        self.knees = [fold(leg, f"rodilla_{s}", -self.thigh) for s, leg in zip(("izq", "der"), legs)]

    def foot(self, k, x=0.0, y=0.0, z=0.0):
        """Pone un pie: desplazado de debajo de su cadera hacia fuera, hacia delante y hacia
        arriba. Se llama después de `torso`, que es quien mueve la cadera."""
        leg = self.legs[k]
        shift = self.trunk.location - self.home
        leg.location = self.leg_home[k] + shift
        sign = -1 if k == 0 else 1
        dx = x * sign - shift.x
        dy = -y - shift.y
        dz = -self.ankle + z - shift.z
        down = math.hypot(dx, dz)
        reach = self.thigh + self.shin
        dist = min(math.hypot(dy, down), reach * 0.9995)
        line = math.atan2(dy, down)
        a = (self.thigh**2 + dist**2 - self.shin**2) / (2 * self.thigh * dist)
        b = (self.thigh**2 + self.shin**2 - dist**2) / (2 * self.thigh * self.shin)
        hip = line - math.acos(max(-1.0, min(1.0, a)))
        bend = math.pi - math.acos(max(-1.0, min(1.0, b)))
        leg.rotation_euler = (hip, math.atan2(-dx, -dz), 0)
        self.knees[k].rotation_euler = (bend, 0, 0)

    def stance(self, left=(0.0, 0.0), right=(0.0, 0.0)):
        """Los dos pies en el suelo, cada uno (hacia fuera, hacia delante). `left` es legs[1]."""
        self.foot(1, x=left[0], y=left[1])
        self.foot(0, x=right[0], y=right[1])

    # --- Andar y esperar --------------------------------------------------------------------

    def walk(self, u, stride=0.15, lift=0.07, lean=7.0, twist=10.0, bounce=0.014, arms=(1.0, 1.0)):
        """Un paso con cada pie por vuelta: el pie de apoyo va pegado al suelo, el otro se levanta
        con la rodilla doblada, la cadera sube y baja y los brazos van al revés que las piernas."""
        beat = math.cos(4 * math.pi * u)
        # Lo que va por delante la pierna derecha (legs[0]), de -1 a 1.
        lead = math.cos(2 * math.pi * u)
        self.torso(
            x=0.012 * wave(u),
            z=-0.022 - bounce * beat,
            lean=lean,
            twist=-twist * lead,
            side=2.0 * wave(u),
            nod=-2 * beat,
        )
        for k in (0, 1):
            p = (u + 0.5 * k) % 1.0
            if p < 0.5:
                y, z = stride * (1 - 4 * p), 0.0
            else:
                q = (p - 0.5) / 0.5
                y = stride * (2 * smooth(q) - 1)
                z = lift * math.sin(math.pi * q) ** 0.8
            self.foot(k, y=y, z=z)
        for side in (0, 1):
            swing = (lead if side == 0 else -lead) * arms[side]
            if self.shield[side]:
                self.hand(side, 0.12, 0.45 + 0.1 * swing, -0.62)
            elif self.carries(side):
                self.hand(side, 0.2, 0.32 + 0.22 * swing, -0.78 + 0.05 * swing)
            else:
                self.hand(side, 0.16, 0.12 + 0.5 * swing, -0.86 + 0.12 * abs(swing) + 0.06 * swing)
        self.cloak(back=16 + 5 * beat, side=4 * wave(u))

    def idle(self, u, guard=0.0):
        """Respira, cambia el peso de un pie a otro y mira a los lados, sin mover los pies."""
        breath = wave(u, 2)
        shift = key(u, (0.0, -1.0), (0.14, 1.0), (0.5, 1.0), (0.66, -1.0))
        self.torso(
            x=0.022 * shift,
            z=-0.016 + 0.01 * breath,
            lean=2 + 2.5 * breath + 4 * guard,
            twist=7 * shift,
            side=-3 * shift,
            nod=-2 * breath,
            look=key(u, (0.0, 0.0), (0.2, 30.0), (0.42, 26.0), (0.58, -26.0), (0.84, -30.0)),
        )
        self.stance(left=(0.016, 0.03 + 0.03 * guard), right=(0.022, -0.02 - 0.03 * guard))
        for side in (0, 1):
            sway = 0.05 * breath
            if self.shield[side]:
                self.hand(side, 0.12, 0.42 + sway, -0.66 + sway)
            elif self.carries(side):
                self.hand(side, 0.24, 0.36 + sway, -0.74 + sway)
            else:
                self.hand(side, 0.24, 0.12 + sway, -0.86 + sway)
        self.cloak(back=4 + 3 * breath, side=4 * shift)

    def talk(self, u):
        """Habla: gesticula con una mano y luego con la otra, asiente y se echa hacia quien escucha."""
        beat = max(0.0, wave(u, 3))
        turns = key(u, (0.0, -8.0), (0.3, 10.0), (0.55, 4.0), (0.8, -12.0))
        self.torso(
            x=0.01 * wave(u),
            z=-0.014 + 0.004 * wave(u, 3),
            lean=4 + 4 * beat,
            twist=turns,
            nod=7 * beat - 2,
            look=-0.4 * turns,
        )
        self.stance(left=(0.015, 0.05), right=(0.02, -0.03))
        right = key(
            u,
            (0.0, (0.25, 0.35, -0.7)),
            (0.16, (0.3, 0.72, -0.12)),
            (0.28, (0.5, 0.7, -0.28)),
            (0.42, (0.15, 0.75, -0.08)),
            (0.6, (0.25, 0.35, -0.7)),
        )
        left = key(
            u,
            (0.0, (0.35, 0.62, -0.3)),
            (0.1, (0.22, 0.3, -0.75)),
            (0.45, (0.22, 0.3, -0.75)),
            (0.66, (0.35, 0.72, -0.15)),
            (0.8, (0.55, 0.64, -0.3)),
        )
        for side, target in ((0, left), (1, right)):
            if self.shield[side]:
                self.hand(side, 0.12, 0.42, -0.66)
            elif self.carries(side):
                self.hand(side, 0.24, 0.36 + 0.06 * beat, -0.74 + 0.08 * beat)
            else:
                self.hand(side, *target, pole=(0.5, 0.5, -0.8))
        self.cloak(back=4 + 3 * beat)


# --- Poses de persona -----------------------------------------------------------------------


def swing_pose(body: Body, extra=None, two_hands=False, heavy=False, guard=-146.0, tool=None, flip=0.0):
    """Arma de mano (espada, hacha, maza). Coge impulso girando el cuerpo, descarga echando el peso
    al pie de delante, se queda un instante en el golpe y vuelve a la guardia. `heavy`, más lento
    al levantar y con más peso; `guard`, hacia dónde apunta el arma en guardia. `tool`, el hueso del
    arma si tiene el suyo, y `flip` 180 si la punta está arriba (un bastón)."""
    blade = tool if tool is not None else body.weapons[1]
    tip = 0.34 if not heavy else 0.42
    hit = tip + 0.12

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        if anim == "andar":
            body.walk(u, lean=9 if heavy else 7)
            if two_hands:
                body.hand(1, 0.05, 0.45, -0.5)
                body.hand(0, -0.35, 0.5, -0.62)
            body.aim(blade, guard + flip - 6 * wave(u, 2), yaw=8)
        elif anim == "atacar":
            twist, lean, y, z = key(
                u,
                (0.0, (-6.0, 4.0, 0.0, -0.02)),
                (tip * 0.8, (-34.0, -7.0, 0.025, -0.012)),
                (tip, (-36.0, -8.0, 0.028, -0.01)),
                (hit, (26.0, 17.0, -0.055, -0.05), "golpe"),
                (hit + 0.14, (30.0, 19.0, -0.06, -0.055)),
            )
            body.torso(y=y, z=z, lean=lean, twist=twist)
            step = key(u, (0.0, 0.05), (tip * 0.6, 0.02), (hit - 0.02, 0.13, "golpe"), (hit + 0.2, 0.13))
            lift = 0.05 * math.sin(math.pi * max(0.0, min(1.0, (u - tip * 0.6) / (hit - tip * 0.6))))
            body.foot(1, x=0.01, y=step, z=lift if u < hit else 0.0)
            body.foot(0, x=0.02, y=-0.07)
            out, forward, up = key(
                u,
                (0.0, (0.2, 0.42, -0.66)),
                (tip * 0.8, (0.42, -0.12, 0.62)),
                (tip, (0.4, -0.2, 0.68)),
                (hit, (-0.12, 0.86, -0.3), "golpe"),
                (hit + 0.14, (-0.34, 0.62, -0.62)),
            )
            pitch, yaw = key(
                u,
                (0.0, (guard, 8.0)),
                (tip * 0.8, (-222.0, 0.0)),
                (tip, (-236.0, 0.0)),
                (hit, (-72.0, 14.0), "golpe"),
                (hit + 0.14, (-42.0, 34.0)),
            )
            body.hand(1, out, forward, up, pole=(0.9, 0.5, -0.1))
            if two_hands:
                body.hand(0, -0.75 - out * 0.4, forward * 0.9 + 0.1, up - 0.12, pole=(0.9, 0.2, -0.4))
            elif body.shield[0]:
                guard_up = key(u, (0.0, 0.5), (tip, 0.72), (hit, 0.3, "golpe"), (hit + 0.14, 0.26))
                body.hand(0, 0.1, guard_up, -0.5)
            else:
                body.hand(0, 0.42, key(u, (0.0, 0.2), (tip, 0.55), (hit, -0.35, "golpe")), -0.55)
            body.aim(blade, pitch + flip, yaw=yaw)
            body.cloak(back=key(u, (0.0, 5.0), (tip, 2.0), (hit, 34.0, "golpe"), (hit + 0.2, 20.0)))
        elif anim == "hablar":
            body.talk(u)
            body.aim(blade, guard + flip, yaw=8)
        else:
            body.idle(u, guard=0.4)
            if two_hands:
                body.hand(1, 0.05, 0.42, -0.6)
                body.hand(0, -0.35, 0.46, -0.72)
            body.aim(blade, guard + flip + 5 * wave(u), yaw=8)
        if extra:
            extra(anim, frame, total)

    return pose


def spear_pose(body: Body, spear, extra=None, side=1):
    """Lanza o bastón largo: de pie al andar; al atacar la baja, la echa atrás y la clava al frente
    empujando con todo el cuerpo."""

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        if anim == "andar":
            body.walk(u, arms=(1.0, 0.45) if side == 1 else (0.45, 1.0))
            body.aim(spear, 7 + 3 * wave(u, 2))
        elif anim == "atacar":
            twist, lean, y, z = key(
                u,
                (0.0, (-16.0, 6.0, 0.01, -0.03)),
                (0.3, (-34.0, 0.0, 0.035, -0.03)),
                (0.44, (12.0, 20.0, -0.07, -0.06), "golpe"),
                (0.58, (14.0, 21.0, -0.075, -0.062)),
            )
            body.torso(y=y, z=z, lean=lean, twist=twist)
            body.foot(1, x=0.01, y=key(u, (0.0, 0.08), (0.28, 0.06), (0.44, 0.15, "golpe"), (0.6, 0.15)))
            body.foot(0, x=0.02, y=-0.09)
            out, forward, up = key(
                u,
                (0.0, (0.1, 0.1, -0.6)),
                (0.3, (0.18, -0.35, -0.5)),
                (0.44, (0.0, 0.78, -0.42), "golpe"),
                (0.58, (0.0, 0.8, -0.42)),
            )
            body.hand(side, out, forward, up, pole=(0.7, 0.7, 0.1))
            if body.shield[1 - side]:
                body.hand(1 - side, 0.12, key(u, (0.0, 0.5), (0.3, 0.66), (0.44, 0.22, "golpe"), (0.58, 0.2)), -0.5)
            else:
                body.hand(1 - side, -0.5, forward * 0.5 + 0.55, up + 0.05, pole=(0.8, 0.1, -0.6))
            body.aim(spear, key(u, (0.0, 84.0), (0.3, 80.0), (0.44, 93.0, "golpe"), (0.58, 94.0)))
            body.cloak(back=key(u, (0.0, 6.0), (0.3, 2.0), (0.44, 30.0, "golpe"), (0.7, 16.0)))
        else:
            body.talk(u) if anim == "hablar" else body.idle(u)
            body.aim(spear, 2 + 2 * wave(u))
        if extra:
            extra(anim, frame, total)

    return pose


def bow_pose(body: Body, bow, arrow, extra=None):
    """Arco en la izquierda: saca una flecha de la aljaba, levanta el arco, tensa hasta la cara y
    suelta, con el tirón de la cuerda."""

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        arrow.scale = (0, 0, 0)
        if anim == "andar":
            body.walk(u, arms=(0.4, 1.0))
            body.aim(bow, 24)
        elif anim == "atacar":
            loose = 0.7
            aimed = key(u, (0.0, 0.0), (0.12, 0.0), (0.36, 1.0), (loose + 0.1, 1.0), (0.92, 0.0))
            kick = max(0.0, 1 - abs(u - loose - 0.05) / 0.07)
            body.torso(
                y=0.01 * aimed, z=-0.02, lean=-4 * aimed - 4 * kick, twist=-52 * aimed, look=6 * (1 - aimed)
            )
            body.stance(left=(0.02, 0.07), right=(0.03, -0.07))
            # El arco, al frente a la altura del hombro (en el espacio del tronco, que está de lado).
            body.hand(0, 0.12 + 0.62 * aimed, 0.42 + 0.2 * aimed, -0.62 + 0.62 * aimed, pole=(0.3, 0.7, -0.6))
            out, forward, up = key(
                u,
                (0.0, (0.1, -0.35, 0.35)),
                (0.12, (-0.1, -0.35, 0.42)),
                (0.36, (-0.72, 0.6, -0.02)),
                (loose - 0.04, (0.0, 0.42, 0.04)),
                (loose + 0.06, (0.5, 0.1, 0.1), "golpe"),
            )
            body.hand(1, out, forward, up, pole=(0.9, 0.6, 0.25))
            body.aim(bow, 8 * kick, yaw=0)
            if 0.1 <= u < loose:
                arrow.scale = (1, 1, 1)
                body.aim(arrow, key(u, (0.1, 60.0), (0.32, 0.0), (loose, 0.0)))
        else:
            body.talk(u) if anim == "hablar" else body.idle(u)
            body.aim(bow, 20 + 2 * wave(u))
        if extra:
            extra(anim, frame, total)

    return pose


def gun_pose(body: Body, flash, smoke=None, extra=None, two_hands=False, gun=None):
    """Arma de fuego o de rayos: la levanta, apunta, dispara (fogonazo) y el retroceso le echa el
    hombro atrás."""

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        flash.scale = (0, 0, 0)
        if smoke is not None:
            smoke.scale = (0, 0, 0)
        if anim == "andar":
            body.walk(u, arms=(1.0, 0.5))
            if two_hands:
                body.hand(1, 0.05, 0.35, -0.6)
                body.hand(0, -0.5, 0.6, -0.55)
            body.aim(gun, -55 + 4 * wave(u, 2), yaw=20 if two_hands else 0)
        elif anim == "atacar":
            shot = 0.42
            aimed = key(u, (0.0, 0.35), (0.2, 1.0), (0.78, 1.0), (0.95, 0.35))
            kick = key(u, (0.0, 0.0), (shot, 0.0), (shot + 0.07, 1.0, "golpe"), (0.8, 0.0))
            body.torso(
                y=0.03 * kick, z=-0.024, lean=6 * aimed - 13 * kick, twist=16 * aimed - 20 * kick, nod=-4 * kick
            )
            body.stance(left=(0.015, 0.06), right=(0.02, -0.08))
            body.hand(1, 0.02, 0.35 + 0.6 * aimed - 0.3 * kick, -0.62 + 0.6 * aimed + 0.24 * kick, pole=(0.7, 0.3, -0.8))
            if two_hands:
                body.hand(0, -0.5, 0.5 + 0.4 * aimed - 0.25 * kick, -0.55 + 0.45 * aimed + 0.18 * kick)
            else:
                body.hand(0, 0.3 + 0.2 * kick, -0.1 - 0.2 * aimed, -0.75)
            body.aim(gun, -50 - 40 * aimed - 34 * kick)
            if shot <= u < shot + 0.12:
                flash.scale = (1, 1, 1)
            if smoke is not None and shot + 0.08 <= u < 0.88:
                grow = 0.7 + 0.8 * (u - shot - 0.08) / 0.38
                smoke.scale = (grow, grow, grow)
        else:
            body.talk(u) if anim == "hablar" else body.idle(u)
            if two_hands:
                body.hand(1, 0.05, 0.35, -0.66)
                body.hand(0, -0.5, 0.6, -0.62)
            body.aim(gun, -40 + 4 * wave(u), yaw=20 if two_hands else 0)
        if extra:
            extra(anim, frame, total)

    return pose


def claws_pose(body: Body, extra=None, base_guard=-112.0):
    """Pelea con las dos manos (garras, puños o una daga en cada una): dos golpes seguidos, primero
    la derecha y luego la izquierda."""

    def daggers(right=base_guard, left=base_guard):
        body.aim(body.weapons[1], right, yaw=10)
        body.aim(body.weapons[0], left, yaw=-10)

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        if anim == "andar":
            body.walk(u, lean=12, stride=0.16)
            daggers()
        elif anim == "atacar":
            twist, lean, y = key(
                u,
                (0.0, (0.0, 10.0, 0.0)),
                (0.16, (-32.0, 2.0, 0.015)),
                (0.32, (30.0, 18.0, -0.05), "golpe"),
                (0.52, (36.0, 12.0, -0.04)),
                (0.68, (-28.0, 19.0, -0.06), "golpe"),
                (0.82, (-24.0, 15.0, -0.04)),
            )
            body.torso(y=y, z=-0.035, lean=lean, twist=twist)
            body.stance(left=(0.02, 0.09), right=(0.03, -0.08))
            guard, high, low = (0.25, 0.5, -0.45), (0.6, 0.1, 0.55), (-0.45, 0.8, -0.35)
            body.hand(1, *key(u, (0.0, guard), (0.16, high), (0.32, low, "golpe"), (0.5, guard)), pole=(0.9, 0.4, 0))
            body.hand(0, *key(u, (0.0, guard), (0.36, guard), (0.52, high), (0.68, low, "golpe"), (0.86, guard)),
                      pole=(0.9, 0.4, 0))
            daggers(
                right=key(u, (0.0, base_guard), (0.16, -195.0), (0.32, -62.0, "golpe"), (0.5, base_guard)),
                left=key(u, (0.36, base_guard), (0.52, -195.0), (0.68, -62.0, "golpe"), (0.86, base_guard)),
            )
        elif anim == "hablar":
            body.talk(u)
            daggers()
        else:
            body.idle(u, guard=0.6)
            for side in (0, 1):
                body.hand(side, 0.28, 0.3 + 0.04 * wave(u, shift=0.2 * side), -0.72 + 0.04 * wave(u))
            daggers()
        if extra:
            extra(anim, frame, total)

    return pose


def slam_pose(body: Body, extra=None):
    """Pega con los dos puños a la vez: los levanta por encima de la cabeza y los descarga
    agachándose."""

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        if anim == "andar":
            body.walk(u, stride=0.13, lean=10, twist=13, bounce=0.02)
        elif anim == "atacar":
            lean, z = key(u, (0.0, (6.0, -0.02)), (0.34, (-12.0, -0.004)), (0.48, (32.0, -0.085), "golpe"),
                          (0.66, (34.0, -0.09)))
            body.torso(y=-0.0012 * lean, z=z, lean=lean)
            body.stance(left=(0.04, 0.05), right=(0.04, -0.03))
            hand = key(
                u,
                (0.0, (0.1, 0.45, -0.55)),
                (0.34, (0.1, 0.1, 0.9)),
                (0.48, (-0.25, 0.85, -0.42), "golpe"),
                (0.66, (-0.22, 0.8, -0.5)),
            )
            for side in (0, 1):
                body.hand(side, *hand, pole=(0.9, 0.2, 0))
        elif anim == "hablar":
            body.talk(u)
        else:
            body.idle(u)
        if extra:
            extra(anim, frame, total)

    return pose


def throw_pose(body: Body, thing, extra=None):
    """Lanza algo que lleva en la derecha: coge impulso echando el brazo y el cuerpo atrás y lo
    suelta por encima del hombro. Lo lanzado desaparece de la mano un rato."""

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        thing.scale = (1, 1, 1)
        if anim == "andar":
            body.walk(u, arms=(1.0, 0.6))
        elif anim == "atacar":
            twist, lean, y = key(
                u, (0.0, (-10.0, 3.0, 0.0)), (0.36, (-46.0, -10.0, 0.035)), (0.5, (30.0, 20.0, -0.06), "golpe"),
                (0.64, (34.0, 20.0, -0.06))
            )
            body.torso(y=y, z=-0.03, lean=lean, twist=twist)
            body.foot(1, x=0.01, y=key(u, (0.0, 0.06), (0.3, 0.02), (0.48, 0.14, "golpe"), (0.7, 0.14)))
            body.foot(0, x=0.02, y=-0.07)
            hand = key(
                u,
                (0.0, (0.2, 0.4, -0.5)),
                (0.36, (0.5, -0.55, 0.4)),
                (0.5, (0.0, 0.85, 0.3), "golpe"),
                (0.64, (-0.3, 0.7, -0.5)),
            )
            body.hand(1, *hand, pole=(0.9, 0.3, -0.2))
            body.hand(0, 0.35, key(u, (0.0, 0.3), (0.36, 0.8), (0.5, -0.2, "golpe"), (0.7, 0.0)), -0.4)
            if 0.46 <= u < 0.85:
                thing.scale = (0, 0, 0)
        elif anim == "hablar":
            body.talk(u)
        else:
            body.idle(u)
        body.aim(thing, 0)
        if extra:
            extra(anim, frame, total)

    return pose


def heal_pose(body: Body, glow, idle_glow=0.0, extra=None, staff=None):
    """Cura: recoge las manos al pecho, las abre hacia delante y arriba, y el brillo crece y se
    apaga; andando o parado, el brillo queda en `idle_glow` (0: escondido). `staff`, un bastón que
    va de pie en la derecha."""

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        glow.scale = (idle_glow, idle_glow, idle_glow)
        if anim == "andar":
            body.walk(u, lean=5, arms=(1.0, 0.5))
        elif anim == "atacar":
            lift = key(u, (0.0, 0.0), (0.18, -0.12), (0.5, 1.0), (0.7, 1.0))
            body.torso(z=-0.024 + 0.016 * lift, lean=9 - 14 * lift, nod=-8 * lift, twist=5 * wave(u))
            body.stance(left=(0.02, 0.05), right=(0.02, -0.05))
            for side in (0, 1):
                body.hand(side, 0.02 + 0.45 * lift, 0.5 + 0.2 * lift, -0.45 + 0.75 * lift, pole=(0.8, 0.2, -0.7))
            grow = max(idle_glow, 0.3 + 1.0 * max(0.0, lift) + 0.08 * wave(u, 4))
            glow.scale = (grow, grow, grow)
        elif anim == "hablar":
            body.talk(u)
        else:
            body.idle(u)
        body.aim(staff, 4 + 2 * wave(u))
        if extra:
            extra(anim, frame, total)

    return pose


# --- Jinetes y animales ---------------------------------------------------------------------


# Reparto de los pasos de cada andar: cuándo pisa cada pata (delantera derecha e izquierda, trasera
# derecha e izquierda), qué parte del ciclo pasa en el suelo, cuánto bota y cuánto cabecea el cuerpo.
GAITS = {
    "paso": ((0.75, 0.25, 0.5, 0.0), 0.62, 0.008, 1.0),
    "trote": ((0.0, 0.5, 0.5, 0.0), 0.5, 0.02, 1.2),
    "galope": ((0.5, 0.38, 0.12, 0.0), 0.42, 0.03, 6.0),
}


class Beast:
    """Un animal de cuatro patas. `legs`: delantera derecha e izquierda, trasera derecha e
    izquierda. Todo lo demás que cuelga de `root` (cuerpo, cuello, cola, jinete) pasa a un hueso
    "tronco", que bota y cabecea."""

    def __init__(self, root, legs, neck=None, tail=None, height=None):
        self.legs = legs
        self.neck = neck
        self.tail = tail
        self.height = height if height is not None else legs[0].location.z
        self.trunk = bone("tronco", (0, 0, self.height), root)
        for obj in [o for o in root.children if o is not self.trunk and o not in legs]:
            _move_to(obj, self.trunk, (0, 0, self.height))
        self.home = [leg.location.copy() for leg in legs]
        self.knees = []
        self.lengths = []
        for k, leg in enumerate(legs):
            total = leg.location.z - 0.03
            upper = total * (0.5 if k < 2 else 0.46)
            self.lengths.append((upper, total - upper))
            self.knees.append(fold(leg, f"rodilla_{leg.name}", -upper))

    def body(self, y=0.0, z=0.0, pitch=0.0, twist=0.0):
        """Mueve el tronco; `pitch` positivo baja la cabeza."""
        self.trunk.location = (0, -y, self.height + z)
        self.trunk.rotation_euler = turn(pitch, twist).to_euler()

    def paw(self, k, y=0.0, z=0.0):
        """Pone una pata: hacia delante y hacia arriba de su sitio. Las de atrás doblan al revés."""
        leg = self.legs[k]
        pivot = self.home[k] - Vector((0, 0, self.height))
        moved = self.trunk.rotation_euler.to_matrix() @ pivot + self.trunk.location
        leg.location = moved
        dy = self.home[k].y - y - moved.y
        dz = 0.03 + z - moved.z
        l1, l2 = self.lengths[k]
        dist = max(abs(l1 - l2) + 0.01, min(math.hypot(dy, dz), (l1 + l2) * 0.9995))
        line = math.atan2(dy, -dz)
        a = math.acos(max(-1.0, min(1.0, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))))
        bend = math.pi - math.acos(max(-1.0, min(1.0, (l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2))))
        sign = 1 if k < 2 else -1
        leg.rotation_euler = (line - sign * a, 0, 0)
        self.knees[k].rotation_euler = (sign * bend, 0, 0)

    def go(self, u, gait="trote", stride=0.13, lift=0.06):
        """Anda, trota o galopa."""
        beats, ground, bounce, pitch = GAITS[gait]
        if gait == "galope":
            self.body(z=bounce * wave(u, shift=0.62) - 0.012, pitch=pitch * wave(u, shift=0.35))
        else:
            self.body(z=-0.006 - bounce * 0.5 * (1 + math.cos(4 * math.pi * u)), pitch=pitch * wave(u, 2))
        for k in range(4):
            p = (u + beats[k]) % 1.0
            if p < ground:
                self.paw(k, y=stride * (1 - 2 * p / ground))
            else:
                q = (p - ground) / (1 - ground)
                self.paw(k, y=stride * (2 * smooth(q) - 1), z=lift * math.sin(math.pi * q))

    def stand(self, u=0.0, breath=0.006):
        """Quieto en el sitio: respira y carga el peso."""
        self.body(z=-0.5 * breath - 0.002 + 0.5 * breath * wave(u), pitch=0.6 * wave(u))
        for k in range(4):
            self.paw(k, y=(0.01, -0.01, -0.01, 0.015)[k])


class Rider(Torso):
    """Quien va montado: el tronco y los brazos, sobre `mount` (un Beast, o None)."""

    def __init__(self, trunk, arms, root, mount=None):
        super().__init__(trunk, arms, root)
        self.mount = mount


def rider_pose(rider: Rider, extra=None, reins=True, lance=None, gait="galope", stride=0.2, rest=None):
    """Jinete con un arma en la derecha. Al andar la montura galopa y él acompaña el bote; al
    atacar la montura se encabrita un poco y él descarga de lado, girando el cuerpo. Con `lance`
    (el hueso de una lanza), carga con ella al frente en vez de dar un tajo. `rest`, hacia dónde
    apunta el arma sin atacar (0: cuelga)."""
    mount = rider.mount
    tool = lance if lance is not None else rider.weapons[1]
    if rest is None:
        rest = -128.0 if lance is None else -62.0

    def rein(u=0.0):
        if reins:
            rider.hand(0, -0.3, 0.62 + 0.05 * wave(u), -0.55)
        else:
            rider.hand(0, 0.2, 0.3, -0.75)

    def pose(anim: str, frame: int, total: int) -> None:
        u = frame / total
        if anim == "andar":
            if mount:
                mount.go(u, gait, stride=stride, lift=0.1)
                if mount.neck:
                    mount.neck.rotation_euler = (math.radians(9 * wave(u, shift=0.85)), 0, 0)
                if mount.tail:
                    mount.tail.rotation_euler = (math.radians(26 + 12 * wave(u, shift=0.1)), 0, math.radians(8 * wave(u)))
            rider.torso(z=0.014 * wave(u, shift=0.5), lean=14 + 6 * wave(u, shift=0.6))
            rein(u)
            rider.hand(1, 0.3, 0.3 + 0.08 * wave(u, shift=0.4), -0.62 + 0.06 * wave(u, shift=0.5))
            rider.aim(tool, rest + 8 * wave(u, shift=0.5), yaw=10 if lance is None else 0)
            rider.cloak(back=34 + 10 * wave(u))
        elif anim == "atacar":
            if mount:
                rear = key(u, (0.0, 0.0), (0.3, 1.0), (0.48, -0.35, "golpe"), (0.7, 0.0))
                mount.body(y=-0.02 * rear, z=0.012 * abs(rear) - 0.012, pitch=-9 * rear)
                for k in range(4):
                    raised = max(0.0, rear) if k < 2 else 0.0
                    mount.paw(k, y=(0.05, 0.0, -0.02, 0.02)[k] + 0.05 * raised, z=(0.09, 0.05, 0, 0)[k] * raised)
                if mount.neck:
                    mount.neck.rotation_euler = (math.radians(-10 * rear), 0, 0)
                if mount.tail:
                    mount.tail.rotation_euler = (math.radians(10 + 14 * rear), 0, 0)
            if lance is not None:
                push = key(u, (0.0, 0.0), (0.3, -0.35), (0.46, 1.0, "golpe"), (0.62, 1.0))
                rider.torso(lean=8 + 14 * push, twist=16 * push, y=-0.02 * push)
                rein()
                rider.hand(1, 0.15, 0.2 + 0.6 * push, -0.45, pole=(0.8, 0.6, 0.1))
                rider.aim(lance, -84 - 4 * push)
            else:
                twist, lean = key(
                    u, (0.0, (-8.0, 4.0)), (0.32, (-42.0, -4.0)), (0.48, (34.0, 20.0), "golpe"), (0.64, (40.0, 20.0))
                )
                rider.torso(lean=lean, twist=twist)
                rein()
                hand = key(
                    u,
                    (0.0, (0.3, 0.3, -0.5)),
                    (0.32, (0.62, -0.15, 0.62)),
                    (0.48, (0.05, 0.86, -0.34), "golpe"),
                    (0.64, (-0.3, 0.72, -0.5)),
                )
                rider.hand(1, *hand, pole=(0.9, 0.4, 0.1))
                pitch, yaw = key(
                    u, (0.0, (rest, 10.0)), (0.32, (-215.0, -25.0)), (0.48, (-68.0, 5.0), "golpe"), (0.64, (-50.0, 45.0))
                )
                rider.aim(tool, pitch, yaw=yaw)
            rider.cloak(back=key(u, (0.0, 6.0), (0.32, 2.0), (0.48, 34.0, "golpe"), (0.7, 14.0)))
        elif anim == "hablar":
            # La montura espera quieta; él se inclina hacia quien escucha y gesticula con la
            # mano de las riendas, que en la otra lleva el arma.
            beat = max(0.0, wave(u, 3))
            if mount:
                mount.stand(u)
                if mount.tail:
                    mount.tail.rotation_euler = (0, 0, math.radians(14 * wave(u, 2)))
            rider.torso(
                z=0.004 * wave(u, 3), lean=6 + 4 * beat, nod=7 * beat - 2,
                twist=key(u, (0.0, -8.0), (0.3, 10.0), (0.55, 4.0), (0.8, -12.0)),
            )
            rider.hand(0, *key(
                u,
                (0.0, (0.25, 0.5, -0.5)),
                (0.16, (0.3, 0.74, -0.05)),
                (0.34, (0.6, 0.66, -0.2)),
                (0.55, (0.2, 0.78, -0.02)),
                (0.78, (0.5, 0.6, -0.35)),
            ), pole=(0.5, 0.5, -0.8))
            rider.hand(1, 0.28, 0.34 + 0.05 * beat, -0.6 + 0.06 * beat)
            rider.aim(tool, rest)
            rider.cloak(back=6 + 3 * beat)
        else:
            if mount:
                mount.stand(u)
                if mount.neck:
                    dip = key(u, (0.0, 0.0), (0.35, 1.0), (0.6, 0.85), (0.85, 0.0))
                    mount.neck.rotation_euler = (math.radians(12 * dip), 0, math.radians(6 * wave(u)))
                if mount.tail:
                    mount.tail.rotation_euler = (0, 0, math.radians(20 * wave(u, 2)))
            rider.torso(
                z=0.004 * wave(u), lean=3 + 1.5 * wave(u),
                look=key(u, (0.0, 0.0), (0.2, 18.0), (0.42, 18.0), (0.6, -16.0), (0.82, -16.0)),
            )
            rein(u)
            rider.hand(1, 0.28, 0.32, -0.62 + 0.03 * wave(u))
            rider.aim(tool, rest + 4 * wave(u), yaw=10 if lance is None else 0)
            rider.cloak(back=4 + 2 * wave(u))
        if extra:
            extra(anim, frame, total)

    return pose
