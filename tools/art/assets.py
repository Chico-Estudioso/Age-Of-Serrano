"""Fichas de los assets de arte: una carpeta por asset en art/<id>/asset.json.

La validación completa (con mensajes) la hace tools/art/asset.ts en los tests;
aquí solo se cargan y se comprueba lo imprescindible para renderizar.
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "art"
REQUIRED = ("id", "source", "cell", "anchor", "animations")


def load_assets() -> list[dict]:
    assets = []
    for file in sorted(ART.glob("*/asset.json")):
        asset = json.loads(file.read_text(encoding="utf-8"))
        missing = [key for key in REQUIRED if key not in asset]
        if missing:
            raise SystemExit(f"{file.relative_to(ROOT)}: faltan {', '.join(missing)}")
        if asset["id"] != file.parent.name:
            raise SystemExit(f"{file.relative_to(ROOT)}: el id debe ser igual que la carpeta")
        assets.append(asset)
    return assets
