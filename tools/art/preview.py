"""Compone una escena de muestra con un atlas para comparar estilos sin abrir el juego.

Pinta un suelo isométrico, una casa por equipo y soldados en las 8 direcciones
(las reflejadas incluidas), con la capa de equipo teñida como en el motor.

Uso: python tools/art/preview.py --atlas public/art --scale 1 --out docs/art-poc/estilo-a.png
"""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
TEAMS = json.loads((ROOT / "src/data/teams.json").read_text(encoding="utf-8"))[:3]
GRASS, GRASS_LINE, BG = (74, 127, 58, 255), (60, 108, 48, 255), (27, 31, 42, 255)
DIRECTIONS = ["S", "SO", "O", "NO", "N", "NE", "E", "SE"]


def load(atlas_dir: Path, asset: str):
    data = json.loads((atlas_dir / f"{asset}.json").read_text(encoding="utf-8"))
    return data, Image.open(atlas_dir / data["meta"]["image"]).convert("RGBA")


def frame(data, image, name, team_rgb=None, flip=False):
    info = data["frames"][name]
    rect, place, cell = info["frame"], info["spriteSourceSize"], info["sourceSize"]
    # El atlas lleva el fotograma recortado: se vuelve a poner en su celda.
    sprite = Image.new("RGBA", (cell["w"], cell["h"]))
    sprite.paste(
        image.crop((rect["x"], rect["y"], rect["x"] + rect["w"], rect["y"] + rect["h"])), (place["x"], place["y"])
    )
    if team_rgb is not None:
        r, g, b, a = sprite.split()
        tint = [Image.eval(c, lambda v, k=k: v * k // 255) for c, k in zip((r, g, b), team_rgb)]
        sprite = Image.merge("RGBA", (*tint, a))
    if flip:
        sprite = sprite.transpose(Image.FLIP_LEFT_RIGHT)
    return sprite, info["anchor"]


def draw_layered(canvas, data, image, key, team_rgb, pos, flip=False):
    for name, tint in ((key, None), (f"{key}/equipo", team_rgb)):
        sprite, anchor = frame(data, image, name, tint, flip)
        ax = 1 - anchor["x"] if flip else anchor["x"]
        canvas.alpha_composite(sprite, (round(pos[0] - ax * sprite.width), round(pos[1] - anchor["y"] * sprite.height)))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--atlas", default=str(ROOT / "public/art"))
    parser.add_argument("--scale", type=float, default=1.0)
    parser.add_argument("--zoom", type=int, default=2)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    atlas = Path(args.atlas)
    tw = round(json.loads((ROOT / 'tools/art/config.json').read_text())['tileWidth'] * args.scale)
    th = tw // 2
    soldier = load(atlas, "soldado")
    house = load(atlas, "casa")
    mirrored = soldier[0]["meta"]["mirrored"]

    size = 8
    width, height = tw * size + tw, th * size + th * 5
    canvas = Image.new("RGBA", (width, height), BG)
    draw = ImageDraw.Draw(canvas)
    origin = (width // 2, th * 3)

    def to_screen(i, j):
        return (origin[0] + (i - j) * tw / 2, origin[1] + (i + j) * th / 2)

    for i in range(size):
        for j in range(size):
            x, y = to_screen(i, j)
            pts = [(x, y - th / 2), (x + tw / 2, y), (x, y + th / 2), (x - tw / 2, y)]
            draw.polygon(pts, fill=GRASS, outline=GRASS_LINE)

    team_rgb = [tuple(int(t["color"][k : k + 2], 16) for k in (1, 3, 5)) for t in TEAMS]
    items = []
    for t, (hi, hj) in enumerate(((1.5, 1.5), (5.5, 1.5), (1.5, 5.5))):
        items.append((to_screen(hi, hj), house, "casa/quieto/S/0", t, False))
    for k, direction in enumerate(DIRECTIONS):
        flip = direction in mirrored
        stored = mirrored.get(direction, direction)
        i, j = 4 + (k % 4) * 0.9, 4.2 + (k // 4) * 1.4
        items.append((to_screen(i, j), soldier, f"soldado/andar/{stored}/{k % 8}", k % 3, flip))
    for pos, (data, image), key, t, flip in sorted(items, key=lambda it: it[0][1]):
        draw_layered(canvas, data, image, key, team_rgb[t], pos, flip)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.resize((width * args.zoom, height * args.zoom), Image.NEAREST).convert("RGB").save(out, optimize=True)
    print(f"{out} ({width * args.zoom}x{height * args.zoom})")


if __name__ == "__main__":
    main()
