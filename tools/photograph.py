"""Render the campus atlas from our fixed cameras in the merged scene."""
import argparse
import sys
from types import SimpleNamespace

from r4 import ENGINE, R4

VIEWS = {
    "overview": ((-1147, -1528, 1038), (-265, -407, 0), 27.7),
    "west": ((-990, -355, 119), (-826, -138, 6), 31.4),
    "south": ((-491, -1164, 268), (-223, -932, 0), 31.),
    "homes": ((-781, -944, 113), (-561, -848, 6), 31.),
    "pond": ((486, -1108, 141), (306, -886, 3), 31.),
    "east-gate": ((488.8, 155, 3.6), (478.2, 146, 2.25), 38.),
    "siqin": ((177, 89, 21), (63, 21, 7), 25.),
    "teaching": ((121.557, -29.5, 235.), (-136.542, 107.064, 8.), 23.5),
    "mid-steps": ((-250.715, 131.978, 1.72), (-227.571, 123.393, 11.25), 20.85),
    "mid-hall": ((-182.429, 99.871, 5.056), (-190.634, 104.249, 5.945), 23.5),
    "mid-books": ((-185.615, 105.804, 5.051), (-187.859, 109.279, 4.48), 22.3),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("views", nargs="+", choices=list(VIEWS))
    parser.add_argument("--full", action="store_true")
    parser.add_argument("--edited", action="store_true", help="Use the mesh from blend_to_r4.py")
    args = parser.parse_args()
    import numpy as np
    from PIL import Image
    sys.path.insert(0, str(ENGINE))
    import fullflight
    from finishlook import grade

    class AtlasCamera(fullflight.Photography):
        def visibility(self):
            super().visibility()
            # R4 releases the active sky framebuffer. Restore a live target for Mesa.
            self.shadow[2].use()

    scene = "opencampus-edited" if args.edited else "opencampus"
    camera = AtlasCamera(probes=2, scene=scene)
    folder = R4/"out/edited" if args.edited else R4/"out"
    output = folder/("full" if args.full else "preview")
    output.mkdir(parents=True, exist_ok=True)
    samples = (48, 12, 6) if args.full else (4, 2, 1)
    for view in args.views:
        eye, goal, lens = VIEWS[view]
        fixed = (np.asarray(eye, float), np.asarray(goal, float), lens)
        fullflight.MASTER = SimpleNamespace(look=lambda t: fixed)
        camera.haze = .44 if view == "overview" else 1.
        camera.exposure = 1.62 if view in ("mid-hall", "mid-books") else daylight
        # At this point in the walk the students are inside the passage, clear of the lens.
        moment = 2100 if view.startswith("mid-") else 3600
        # R4 caches reflection planes by time, but each still has a different camera.
        camera.paneTable.clear()
        frame = grade(camera.image(moment, *samples))
        path = output/(view+".png")
        Image.fromarray(frame).save(path)
        print(path, flush=True)


if __name__ == "__main__":
    main()
