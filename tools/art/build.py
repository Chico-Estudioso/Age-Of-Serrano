"""Pipeline completo de arte: render con Blender y posprocesado a hojas de sprites.

Deja art/<asset>/render/*.png; los atlas del juego los hace `npm run art`.

Uso: python tools/art/build.py [--scale 1] [--outline negro|sombra|ninguno]
       [--renders art-source/renders] [--out art]
"""

import argparse
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--scale", default="1")
    parser.add_argument("--outline", default="negro")
    parser.add_argument("--renders", default=str(ROOT / "art-source/renders"))
    parser.add_argument("--out", default=str(ROOT / "art"))
    args = parser.parse_args()

    py = sys.executable
    subprocess.run([py, str(HERE / "render.py"), "--out", args.renders, "--scale", args.scale], check=True)
    subprocess.run(
        [
            py,
            str(HERE / "postprocess.py"),
            "--renders",
            args.renders,
            "--out",
            args.out,
            "--scale",
            args.scale,
            "--outline",
            args.outline,
        ],
        check=True,
    )


if __name__ == "__main__":
    main()
