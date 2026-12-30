"""Render fixed expansion views with upstream OpenGL lighting and display transform."""
import argparse
import sys
from types import SimpleNamespace

import numpy as np
from PIL import Image

from r4 import ENGINE, R4

VIEWS = {
    "overview": ((-1402, -1391, 810), (-142, -113, 0), 23.4),
    "west": ((-1022, -387, 149), (-820, -145, 6), 34.),
    "south": ((-569, -1068, 232), (-225, -888, 2), 33.),
    "homes": ((-762, -1072, 126), (-556, -837, 4), 36.),
    "pond": ((503, -1128, 162), (298, -875, 3), 34.),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("views", nargs="+", choices=list(VIEWS))
    parser.add_argument("--full", action="store_true")
    args = parser.parse_args()
    sys.path.insert(0, str(ENGINE))
    import fullflight
    from finishlook import grade
    camera = fullflight.Photography(probes=2, scene="opencampus")
    output = R4/"out"/("full" if args.full else "preview")
    output.mkdir(parents=True, exist_ok=True)
    samples = (48, 12, 6) if args.full else (4, 2, 1)
    for view in args.views:
        eye, goal, lens = VIEWS[view]
        fixed = (np.asarray(eye, float), np.asarray(goal, float), lens)
        fullflight.MASTER = SimpleNamespace(look=lambda t: fixed)
        frame = grade(camera.image(5957, *samples))
        path = output/(view+".png")
        Image.fromarray(frame).save(path)
        print(path, flush=True)


if __name__ == "__main__":
    main()
