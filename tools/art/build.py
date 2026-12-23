"""Pipeline completo de arte: render con Blender y posprocesado a hojas de sprites.

Deja art/<asset>/render/*.png; los atlas del juego los hace `npm run art`.

Uso: python tools/art/build.py [--only aldeano] [--scale 1] [--outline negro|sombra|ninguno]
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
    parser.add_argument("--outline", default="sombra")
    parser.add_argument("--renders", default=str(ROOT / "art-source/renders"))
    parser.add_argument("--out", default=str(ROOT / "art"))
    parser.add_argument("--only", default=None, help="id de un único asset")
    args = parser.parse_args()
    only = ["--only", args.only] if args.only else []

    py = sys.executable
    subprocess.run([py, str(HERE / "render.py"), "--out", args.renders, "--scale", args.scale, *only], check=True)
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
            *only,
        ],
        check=True,
    )


if __name__ == "__main__":
    main()
