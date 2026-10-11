"""Convierte los renders en sprites retro y los empaqueta en atlas para PixiJS.

Por fotograma: reduce la resolución (media por bloques), cuantiza a la paleta
fija, separa la capa de equipo (gris que el juego tiñe) y añade un contorno de
1 px. Después empaqueta todo en <asset>.png + <asset>.json (formato de
spritesheet de PixiJS, con ancla por fotograma y animaciones).

Uso: python tools/art/postprocess.py [--renders art-source/renders] [--out public/art]
       [--scale 1] [--outline negro|sombra|ninguno]
"""

import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from assets import load_assets  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
CONFIG = json.loads((ROOT / "tools/art/config.json").read_text(encoding="utf-8"))
PALETTE = json.loads((ROOT / "tools/art/palette.json").read_text(encoding="utf-8"))


def hex_rgb(value: str) -> np.ndarray:
    return np.array([int(value[i : i + 2], 16) for i in (1, 3, 5)], dtype=np.float64)


def to_oklab(rgb: np.ndarray) -> np.ndarray:
    """sRGB (0-255) a OKLab, para comparar colores como los ve el ojo."""
    c = rgb / 255.0
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    m1 = np.array(
        [
            [0.4122214708, 0.5363325363, 0.0514459929],
            [0.2119034982, 0.6806995451, 0.1073969566],
            [0.0883024619, 0.2817188376, 0.6299787005],
        ]
    )
    m2 = np.array(
        [
            [0.2104542553, 0.7936177850, -0.0040720468],
            [1.9779984951, -2.4285922050, 0.4505937099],
            [0.0259040371, 0.7827717662, -0.8086757660],
        ]
    )
    return np.cbrt(lin @ m1.T) @ m2.T


PAL_RGB = np.stack([hex_rgb(c) for c in PALETTE["colors"]])
PAL_LAB = to_oklab(PAL_RGB)
OUTLINE = hex_rgb(PALETTE["outline"])
TEAM_RAMP = np.array(PALETTE["teamRamp"])


def nearest_palette(rgb: np.ndarray) -> np.ndarray:
    lab = to_oklab(rgb.reshape(-1, 3))
    dist = ((lab[:, None, :] - PAL_LAB[None, :, :]) ** 2).sum(axis=2)
    return PAL_RGB[dist.argmin(axis=1)].reshape(rgb.shape)


def downsample(img: np.ndarray, ss: int) -> np.ndarray:
    h, w = img.shape[0] // ss, img.shape[1] // ss
    return img[: h * ss, : w * ss].reshape(h, ss, w, ss, -1).mean(axis=(1, 3))


def process_frame(color_png: Path, mask_png: Path, ss: int, outline: str):
    color = np.asarray(Image.open(color_png).convert("RGBA"), dtype=np.float64)
    mask = np.asarray(Image.open(mask_png).convert("RGBA"), dtype=np.float64)

    alpha = downsample(color[..., 3:4], ss)[..., 0] / 255.0
    premult = downsample(color[..., :3] * color[..., 3:4] / 255.0, ss)
    rgb = np.divide(premult, alpha[..., None], out=np.zeros_like(premult), where=alpha[..., None] > 0)
    team_cov = downsample(mask[..., 0:1] * mask[..., 3:4] / 255.0, ss)[..., 0] / 255.0

    solid = alpha > 0.5
    team = solid & (team_cov > 0.5 * np.maximum(alpha, 1e-6))
    base = solid & ~team
    h, w = alpha.shape

    base_img = np.zeros((h, w, 4), dtype=np.uint8)
    team_img = np.zeros((h, w, 4), dtype=np.uint8)
    base_img[base, :3] = nearest_palette(rgb[base]).astype(np.uint8)
    base_img[base, 3] = 255

    # Capa de equipo: luminancia cuantizada a una rampa de grises que el juego tiñe.
    luma = (rgb[team] @ np.array([0.299, 0.587, 0.114])) / 255.0
    ramp = TEAM_RAMP[np.abs(luma[:, None] - TEAM_RAMP[None, :]).argmin(axis=1)]
    gray = (ramp * 255).astype(np.uint8)
    team_img[team, 0] = team_img[team, 1] = team_img[team, 2] = gray
    team_img[team, 3] = 255

    if outline != "ninguno":
        padded = np.pad(solid, 1)
        neighbours = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
        edge = neighbours & ~solid
        if outline == "negro":
            base_img[edge, :3] = OUTLINE.astype(np.uint8)
        else:
            # "sombra": versión oscura del color vecino, cuantizada a la paleta.
            src = np.where(team[..., None], 110, rgb)
            pad_rgb = np.pad(src, ((1, 1), (1, 1), (0, 0)))
            pad_solid = np.pad(solid, 1)[..., None]
            acc = np.zeros_like(src)
            cnt = np.zeros((h, w, 1))
            for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
                acc += pad_rgb[dy : dy + h, dx : dx + w] * pad_solid[dy : dy + h, dx : dx + w]
                cnt += pad_solid[dy : dy + h, dx : dx + w]
            dark = np.divide(acc, cnt, out=np.zeros_like(acc), where=cnt > 0) * 0.4
            base_img[edge, :3] = nearest_palette(dark[edge]).astype(np.uint8)
        base_img[edge, 3] = 255
    return base_img, team_img


def build_asset(asset: dict, renders: Path, out_dir: Path, scale: float, outline: str) -> dict:
    ss = CONFIG["supersample"]
    cell_w, cell_h = (round(v * scale) for v in asset["cell"])
    directions = asset.get("directions", CONFIG["directions"])
    anchor = {"x": asset["anchor"][0], "y": asset["anchor"][1]}

    cells = []  # (nombre, imagen)
    animations: dict[str, list[str]] = {}
    for anim, spec in asset["animations"].items():
        for direction in directions:
            key = f"{asset['id']}/{anim}/{direction}"
            animations[key] = []
            animations[f"{key}/equipo"] = []
            for frame in range(spec["frames"]):
                folder = renders / asset["id"] / anim / direction
                base, team = process_frame(folder / f"{frame}.color.png", folder / f"{frame}.mask.png", ss, outline)
                assert base.shape[:2] == (cell_h, cell_w), f"{key}: celda {base.shape} != {(cell_h, cell_w)}"
                cells.append((f"{key}/{frame}", base))
                cells.append((f"{key}/{frame}/equipo", team))
                animations[key].append(f"{key}/{frame}")
                animations[f"{key}/equipo"].append(f"{key}/{frame}/equipo")

    cols = max(1, min(len(cells), 2048 // cell_w, math.ceil(math.sqrt(len(cells) * cell_h / cell_w))))
    rows = math.ceil(len(cells) / cols)
    atlas = Image.new("RGBA", (cols * cell_w, rows * cell_h), (0, 0, 0, 0))
    frames = {}
    for i, (name, pixels) in enumerate(cells):
        x, y = (i % cols) * cell_w, (i // cols) * cell_h
        atlas.paste(Image.fromarray(pixels, "RGBA"), (x, y))
        frames[name] = {
            "frame": {"x": x, "y": y, "w": cell_w, "h": cell_h},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": cell_w, "h": cell_h},
            "sourceSize": {"w": cell_w, "h": cell_h},
            "anchor": anchor,
        }

    out_dir.mkdir(parents=True, exist_ok=True)
    image_name = f"{asset['id']}.png"
    atlas.save(out_dir / image_name, optimize=True)
    data = {
        "frames": frames,
        "animations": animations,
        "meta": {
            "app": "Age of Serrano tools/art",
            "image": image_name,
            "format": "RGBA8888",
            "size": {"w": atlas.width, "h": atlas.height},
            "scale": "1",
            "directions": directions,
            "mirrored": {k: v for k, v in CONFIG["mirrored"].items() if v in directions},
            "fps": {anim: spec["fps"] for anim, spec in asset["animations"].items()},
        },
    }
    (out_dir / f"{asset['id']}.json").write_text(json.dumps(data, indent=1) + "\n", encoding="utf-8")
    return {"id": asset["id"], "frames": len(cells), "size": atlas.size}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--renders", default=str(ROOT / "art-source/renders"))
    parser.add_argument("--out", default=str(ROOT / "public/art"))
    parser.add_argument("--scale", type=float, default=1.0)
    parser.add_argument("--outline", choices=["negro", "sombra", "ninguno"], default="negro")
    args = parser.parse_args()
    for asset in load_assets():
        info = build_asset(asset, Path(args.renders), Path(args.out), args.scale, args.outline)
        print(f"{info['id']}: {info['frames']} sprites en un atlas de {info['size'][0]}x{info['size'][1]}")


if __name__ == "__main__":
    main()
