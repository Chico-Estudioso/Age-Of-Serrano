"""Convierte los renders en sprites retro: una hoja por animación y dirección.

Por fotograma: reduce la resolución (media por bloques), cuantiza a la paleta
fija, marca el color de equipo en magenta (rampa de 4 tonos) y añade un contorno
de 1 px. Guarda art/<asset>/render/<animación>-<dirección>.png, una tira con los
fotogramas de izquierda a derecha. Los atlas del juego los hace después
`npm run art` (tools/art/pack.ts), que no necesita Python.

Uso: python tools/art/postprocess.py [--renders art-source/renders] [--out art]
       [--scale 1] [--outline negro|sombra|ninguno] [--only soldado]
"""

import argparse
import json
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


# Diferencia de distancias (OKLab) por debajo de la cual un color está "a medias" entre dos.
AMBIGUITY = 0.015
# Dos píxeles vecinos cuyo color difiere menos que esto (0-255 por canal) son la misma cara.
SAME_FACE = 6.0


def smooth_faces(rgb: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """Media 3x3 solo entre vecinos de casi el mismo color: quita el ruido del render
    dentro de cada cara sin mezclar caras distintas ni bordes."""
    h, w, _ = rgb.shape
    padded = np.pad(rgb, ((1, 1), (1, 1), (0, 0)))
    padded_mask = np.pad(mask, 1)
    total = np.zeros_like(rgb)
    count = np.zeros((h, w, 1))
    for dy in range(3):
        for dx in range(3):
            neighbour = padded[dy : dy + h, dx : dx + w]
            near = padded_mask[dy : dy + h, dx : dx + w] & (np.abs(neighbour - rgb).max(axis=2) <= SAME_FACE)
            total += neighbour * near[..., None]
            count += near[..., None]
    return np.divide(total, count, out=rgb.copy(), where=count > 0)


def coherent_palette(rgb: np.ndarray, mask: np.ndarray, passes: int = 3) -> np.ndarray:
    """Cuantiza a la paleta sin moteado. Una cara lisa cuyo tono cae casi a medias entre
    dos colores de la paleta no debe alternarlos al azar por el ruido del render: se
    decide con el color medio de la cara y, si aún queda a medias, por mayoría de vecinos."""
    h, w, _ = rgb.shape
    lab = to_oklab(smooth_faces(rgb, mask).reshape(-1, 3))
    dist = np.sqrt(((lab[:, None, :] - PAL_LAB[None, :, :]) ** 2).sum(axis=2))
    order = np.argsort(dist, axis=1)
    rows = np.arange(len(order))
    first = order[:, 0].reshape(h, w)
    second = order[:, 1].reshape(h, w)
    ambiguous = ((dist[rows, order[:, 1]] - dist[rows, order[:, 0]]) < AMBIGUITY).reshape(h, w) & mask
    chosen = first.copy()
    for _ in range(passes):
        padded = np.pad(np.where(mask, chosen, -1), 1, constant_values=-1)
        votes_first = np.zeros((h, w), dtype=int)
        votes_second = np.zeros((h, w), dtype=int)
        for dy in range(3):
            for dx in range(3):
                if dy == 1 and dx == 1:
                    continue
                neighbour = padded[dy : dy + h, dx : dx + w]
                votes_first += neighbour == first
                votes_second += neighbour == second
        chosen = np.where(ambiguous & (votes_second > votes_first), second, np.where(ambiguous, first, chosen))
    return PAL_RGB[chosen]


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
    base_img[base, :3] = coherent_palette(rgb, base)[base].astype(np.uint8)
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


def to_sheet_pixels(base: np.ndarray, team: np.ndarray) -> np.ndarray:
    """Une base y equipo en una sola imagen: el equipo va en magenta (R = B = gris, G = 0)."""
    out = base.copy()
    mask = team[..., 3] > 0
    out[mask, 0] = team[mask, 0]
    out[mask, 1] = 0
    out[mask, 2] = team[mask, 0]
    out[mask, 3] = 255
    return out


def build_asset(asset: dict, renders: Path, out_root: Path, scale: float, outline: str) -> dict:
    ss = CONFIG["supersample"]
    cell_w, cell_h = (round(v * scale) for v in asset["cell"])
    directions = asset.get("directions", CONFIG["directions"])
    out_dir = out_root / asset["id"] / "render"
    out_dir.mkdir(parents=True, exist_ok=True)
    sheets = 0
    for anim, spec in asset["animations"].items():
        for direction in directions:
            key = f"{asset['id']}/{anim}/{direction}"
            sheet = np.zeros((cell_h, cell_w * spec["frames"], 4), dtype=np.uint8)
            for frame in range(spec["frames"]):
                folder = renders / asset["id"] / anim / direction
                base, team = process_frame(folder / f"{frame}.color.png", folder / f"{frame}.mask.png", ss, outline)
                assert base.shape[:2] == (cell_h, cell_w), f"{key}: celda {base.shape} != {(cell_h, cell_w)}"
                sheet[:, frame * cell_w : (frame + 1) * cell_w] = to_sheet_pixels(base, team)
            Image.fromarray(sheet, "RGBA").save(out_dir / f"{anim}-{direction}.png", optimize=True)
            sheets += 1
    return {"id": asset["id"], "sheets": sheets, "dir": out_dir}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--renders", default=str(ROOT / "art-source/renders"))
    parser.add_argument("--out", default=str(ROOT / "art"))
    parser.add_argument("--scale", type=float, default=1.0)
    parser.add_argument("--outline", choices=["negro", "sombra", "ninguno"], default="negro")
    parser.add_argument("--only", default=None, help="id de un único asset")
    args = parser.parse_args()
    for asset in load_assets():
        if asset["source"]["kind"] == "sprites" or (args.only and asset["id"] != args.only):
            continue
        info = build_asset(asset, Path(args.renders), Path(args.out), args.scale, args.outline)
        print(f"{info['id']}: {info['sheets']} hojas en {info['dir']}")


if __name__ == "__main__":
    main()
