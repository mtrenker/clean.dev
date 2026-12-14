"""Regenerate the reference from the repository root or any other directory."""

from pathlib import Path

import motifs
import personal
import pixels
from sky import Sky


def main():
    output = Path(__file__).resolve().parents[1] / "generated"
    output.mkdir(exist_ok=True)
    pixels.city(output)
    pixels.district(output)
    personal.draw(output)
    for name, paint in (("medusa", motifs.medusa), ("mono", motifs.mono), ("twins", motifs.twins)):
        print(f"Painting {name}...", flush=True)
        sky = Sky(output, name)
        paint(sky)
        sky.finish()
        del sky


if __name__ == "__main__":
    main()
