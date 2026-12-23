"""Convierte los renders en sprites retro: una hoja por animación y dirección.

Por fotograma: reduce la resolución (media por bloques), lleva los colores a los
que mejor pintan ese asset, marca el color de equipo en magenta (una rampa de
tonos) y el metal en los suyos, y añade un contorno de 1 px. Guarda
art/<asset>/render/<animación>-<dirección>.png, una tira con los fotogramas de
izquierda a derecha. Los atlas del juego los hace después `npm run art`
(tools/art/pack.ts), que no necesita Python.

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


OUTLINE = hex_rgb(PALETTE["outline"])
TEAM_RAMP = np.array(PALETTE["teamShades"])


def nearest_ramp(luma: np.ndarray, ramp: np.ndarray) -> np.ndarray:
    return np.abs(luma[:, None] - ramp[None, :]).argmin(axis=1)


def downsample(img: np.ndarray, ss: int) -> np.ndarray:
    h, w = img.shape[0] // ss, img.shape[1] // ss
    return img[: h * ss, : w * ss].reshape(h, ss, w, ss, -1).mean(axis=(1, 3))


class Frame:
    """Un fotograma reducido a su tamaño: color y qué píxeles son figura, equipo, metal y contorno."""

    def __init__(self, color_png: Path, mask_png: Path, ss: int):
        color = np.asarray(Image.open(color_png).convert("RGBA"), dtype=np.float64)
        mask = np.asarray(Image.open(mask_png).convert("RGBA"), dtype=np.float64)
        alpha = downsample(color[..., 3:4], ss)[..., 0] / 255.0
        premult = downsample(color[..., :3] * color[..., 3:4] / 255.0, ss)
        self.rgb = np.divide(premult, alpha[..., None], out=np.zeros_like(premult), where=alpha[..., None] > 0)
        cover = downsample(mask[..., :2] * mask[..., 3:4] / 255.0, ss) / 255.0
        half = 0.5 * np.maximum(alpha, 1e-6)
        self.solid = alpha > 0.5
        self.team = self.solid & (cover[..., 0] > half)
        self.metal = self.solid & ~self.team & (cover[..., 1] > half)
        padded = np.pad(self.solid, 1)
        around = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
        self.edge = around & ~self.solid

    def outline(self, mode: str) -> np.ndarray:
        """Color del contorno: negro o una sombra del color de al lado."""
        if mode == "negro":
            return np.broadcast_to(OUTLINE, self.rgb.shape)
        h, w = self.solid.shape
        src = np.where(self.team[..., None], 90.0, self.rgb)
        pad_rgb = np.pad(src, ((1, 1), (1, 1), (0, 0)))
        pad_solid = np.pad(self.solid, 1)[..., None]
        total, count = np.zeros_like(src), np.zeros((h, w, 1))
        for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
            total += pad_rgb[dy : dy + h, dx : dx + w] * pad_solid[dy : dy + h, dx : dx + w]
            count += pad_solid[dy : dy + h, dx : dx + w]
        shade = np.divide(total, count, out=np.zeros_like(total), where=count > 0)
        return shade * SHADOW + OUTLINE * 0.25


# Cuánto queda del color de al lado en el contorno.
SHADOW = 0.28


def own_palette(frames: list[Frame], outline: str, colors: int) -> np.ndarray:
    """Los `colors` colores que mejor pintan un asset, con todos sus fotogramas a la vista."""
    samples = [f.rgb[f.solid & ~f.team] for f in frames]
    if outline != "ninguno":
        samples += [f.outline(outline)[f.edge] for f in frames]
    pixels = np.clip(np.concatenate(samples), 0, 255).astype(np.uint8)
    if len(pixels) == 0:
        return np.zeros((1, 3))
    # Con una muestra repartida basta, y así tarda lo mismo una casa que un héroe.
    pixels = pixels[:: max(1, len(pixels) // 200_000)]
    image = Image.fromarray(pixels[None], "RGB").quantize(colors, method=Image.Quantize.MEDIANCUT, kmeans=2)
    return np.array(image.getpalette()[: colors * 3], dtype=np.float64).reshape(-1, 3)


def nearest(rgb: np.ndarray, palette: np.ndarray) -> np.ndarray:
    """El color de `palette` que más se parece a cada uno de `rgb`, como los ve el ojo."""
    lab, own = to_oklab(rgb), to_oklab(palette)
    out = np.empty(len(rgb), dtype=int)
    for k in range(0, len(rgb), 20_000):
        out[k : k + 20_000] = ((lab[k : k + 20_000, None] - own[None]) ** 2).sum(axis=2).argmin(axis=1)
    return palette[out]


LUMA = np.array([0.299, 0.587, 0.114])


def paint(frame: Frame, palette: np.ndarray, metal: np.ndarray | None, outline: str):
    """El fotograma con sus colores definitivos: base y capa del equipo."""
    h, w = frame.solid.shape
    base_img = np.zeros((h, w, 4), dtype=np.uint8)
    team_img = np.zeros((h, w, 4), dtype=np.uint8)
    base = frame.solid & ~frame.team
    base_img[base, :3] = nearest(frame.rgb[base], palette).round().astype(np.uint8)
    base_img[base, 3] = 255
    if metal is not None:
        # El metal usa solo los tonos de su rampa (asset.json): así el juego sabe qué teñir con las mejoras.
        shine = np.isin(base_img[..., :3] @ [65536, 256, 1], metal @ [65536, 256, 1]) & base & ~frame.metal
        base_img[shine, 2] ^= 1
        tones = metal @ LUMA
        base_img[frame.metal, :3] = metal[nearest_ramp(frame.rgb[frame.metal] @ LUMA, tones)].astype(np.uint8)

    # Capa de equipo: luminancia cuantizada a una rampa de grises que el juego tiñe.
    luma = (frame.rgb[frame.team] @ LUMA) / 255.0
    gray = (TEAM_RAMP[nearest_ramp(luma, TEAM_RAMP)] * 255).astype(np.uint8)
    team_img[frame.team, 0] = team_img[frame.team, 1] = team_img[frame.team, 2] = gray
    team_img[frame.team, 3] = 255

    if outline != "ninguno":
        base_img[frame.edge, :3] = nearest(frame.outline(outline)[frame.edge], palette).round().astype(np.uint8)
        base_img[frame.edge, 3] = 255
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
    folder = renders / asset["id"]
    frames = {
        (anim, direction): [
            Frame(folder / anim / direction / f"{n}.color.png", folder / anim / direction / f"{n}.mask.png", ss)
            for n in range(spec["frames"])
        ]
        for anim, spec in asset["animations"].items()
        for direction in directions
    }
    palette = own_palette([f for group in frames.values() for f in group], outline, PALETTE["renderColors"])
    metal = np.stack([hex_rgb(c) for c in asset["metal"]]) if "metal" in asset else None
    for (anim, direction), group in frames.items():
        sheet = np.zeros((cell_h, cell_w * len(group), 4), dtype=np.uint8)
        for n, frame in enumerate(group):
            shape = frame.solid.shape
            assert shape == (cell_h, cell_w), f"{asset['id']}/{anim}/{direction}: celda {shape} != {(cell_h, cell_w)}"
            sheet[:, n * cell_w : (n + 1) * cell_w] = to_sheet_pixels(*paint(frame, palette, metal, outline))
        Image.fromarray(sheet, "RGBA").save(out_dir / f"{anim}-{direction}.png", optimize=True)
    sheets = len(frames)
    return {"id": asset["id"], "sheets": sheets, "dir": out_dir}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--renders", default=str(ROOT / "art-source/renders"))
    parser.add_argument("--out", default=str(ROOT / "art"))
    parser.add_argument("--scale", type=float, default=1.0)
    parser.add_argument("--outline", choices=["negro", "sombra", "ninguno"], default="sombra")
    parser.add_argument("--only", default=None, help="id de un único asset")
    args = parser.parse_args()
    for asset in load_assets():
        if asset["source"]["kind"] == "sprites" or (args.only and asset["id"] != args.only):
            continue
        outline = asset.get("outline", args.outline)
        info = build_asset(asset, Path(args.renders), Path(args.out), args.scale, outline)
        print(f"{info['id']}: {info['sheets']} hojas en {info['dir']}")


if __name__ == "__main__":
    main()
