"""Dibuja las hojas provisionales de la muralla y su puerta (art/muralla, art/puerta).

Son un bloque de piedra isométrico de una casilla (96 x 48 px de suelo), con la
paleta del juego y contorno negro; la puerta lleva un hueco y una bandera del
color de equipo (magenta). Quedan en `sprites/`: se pueden retocar a mano o
cambiar por las de un modelo cuando lo haya.

    python3 tools/art/make_walls.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]

# Colores de art/paleta.gpl.
OUTLINE = (15, 18, 24, 255)
DARK = (27, 31, 42, 255)
SHADOW = (46, 52, 66, 255)
RIGHT = (74, 81, 98, 255)
LEFT = (115, 122, 140, 255)
TOP = (163, 169, 184, 255)
WOOD = (92, 58, 34, 255)
WOOD_LIGHT = (138, 90, 53, 255)
TEAM = (255, 0, 255, 255)

# Celda de 96 x 112 con el centro de la casilla en (48, 84): `anchor` [0.5, 0.75].
CELL = (96, 112)
CX, CY = 48, 84
HALF_W, HALF_H = 46, 23
HEIGHT = 40


def corners(lift: int) -> dict[str, tuple[int, int]]:
    """Las cuatro esquinas de la casilla, subidas `lift` píxeles."""
    return {
        "top": (CX, CY - HALF_H - lift),
        "right": (CX + HALF_W, CY - lift),
        "bottom": (CX, CY + HALF_H - lift),
        "left": (CX - HALF_W, CY - lift),
    }


def block(draw: ImageDraw.ImageDraw) -> None:
    """El bloque de piedra: cara de arriba, izquierda y derecha, con hiladas."""
    low, high = corners(0), corners(HEIGHT)
    left_face = [high["left"], high["bottom"], low["bottom"], low["left"]]
    right_face = [high["bottom"], high["right"], low["right"], low["bottom"]]
    top_face = [high["top"], high["right"], high["bottom"], high["left"]]
    draw.polygon(left_face, fill=LEFT, outline=OUTLINE)
    draw.polygon(right_face, fill=RIGHT, outline=OUTLINE)
    draw.polygon(top_face, fill=TOP, outline=OUTLINE)
    # Hiladas de piedra en las dos caras.
    for k in (1, 2, 3):
        lift = HEIGHT * k // 4
        a, b = corners(lift), corners(lift)
        draw.line([a["left"], a["bottom"]], fill=SHADOW)
        draw.line([b["bottom"], b["right"]], fill=SHADOW)
    # Una banda del color de equipo bajo el borde de arriba.
    band = corners(HEIGHT - 6)
    draw.line([band["left"], band["bottom"], band["right"]], fill=TEAM, width=3)


def doorway(draw: ImageDraw.ImageDraw) -> None:
    """El hueco de la puerta en las dos caras, con sus hojas de madera abiertas."""
    for side, sign in (("left", -1), ("right", 1)):
        # En el centro de cada cara, un arco oscuro de 18 px de ancho.
        mid_x = CX + sign * HALF_W // 2
        mid_y = CY + HALF_H // 2
        w, h = 9, 28
        slope = -sign * 0.5
        pts = [
            (mid_x - w, mid_y + slope * -w),
            (mid_x - w, mid_y + slope * -w - h),
            (mid_x, mid_y - h - 6),
            (mid_x + w, mid_y + slope * w - h),
            (mid_x + w, mid_y + slope * w),
        ]
        draw.polygon(pts, fill=DARK, outline=OUTLINE)
        draw.line([pts[0], pts[1]], fill=WOOD_LIGHT, width=2)
        draw.line([pts[4], pts[3]], fill=WOOD, width=2)


def flag(draw: ImageDraw.ImageDraw) -> None:
    """Bandera del color de equipo en lo alto."""
    base = corners(HEIGHT)["top"]
    x, y = base[0], base[1] + HALF_H
    draw.line([(x, y), (x, y - 26)], fill=OUTLINE, width=2)
    draw.polygon([(x + 1, y - 26), (x + 16, y - 21), (x + 1, y - 16)], fill=TEAM, outline=OUTLINE)


def sheet(gate: bool) -> Image.Image:
    image = Image.new("RGBA", CELL, (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    block(draw)
    if gate:
        doorway(draw)
        flag(draw)
    return image


def main() -> None:
    for asset, gate in (("muralla", False), ("puerta", True)):
        out = ROOT / "art" / asset / "sprites" / "quieto-S.png"
        out.parent.mkdir(parents=True, exist_ok=True)
        sheet(gate).save(out)
        print(f"{out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
