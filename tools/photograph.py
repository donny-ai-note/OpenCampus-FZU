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


LAKE_VIEWS = {
    "fuyou": ((224.67, -559.34, 6.), (260.81, -558.77, 6.), 29.),
    "honghui": ((-82.09, -775.9, 17.), (-82.6, -842.3, 8.), 25.),
    "dial-detail": ((104.1, 33.4, 4.85), (100.35, 32.29, 1.4), 26.),
    "campus": ((184., 86., 24.), (60., 18., 7.), 28.),
    "aerial": ((200., 104., 53.), (62., 27., 5.), 32.),
    "clock": ((13.5, 64., 42.6), (-7.25, 54.2, 41.8), 52.),
    "library": ((150., 48., 26.), (56., 18., 6.5), 26.),
    "library-roof": ((104., 107., 54.), (9., 20., 15.), 32.),
    "library-entry": ((79., 21., 3.), (12., 4., 10.), 28.),
    "bridge": ((148., 35.8, 4.4), (113., 26., 2.7), 27.),
    "under-bridge": ((139., 41., .44), (128., 52., 1.), 26.),
    "bridge-reflection": ((144., 49., 3.), (113., 39., 1.44), 27.),
    "sundial": ((110., 34.66, 6.5), (99.6, 32.4, 1.4), 34.),
    "shore": ((134., 69., 2.), (104., 65., .15), 29.),
    "library-portal": ((89.5, 27., 14.), (0., 4., 12.), 29.),
    "library-panorama": ((442., 174., 161.), (-23., -4., 34.), 23.3),
    "tower-windows": ((415., 222., 77.), (368., 246., 65.), 39.),
    "mid-west": ((-248., 129.9, 4.4), (-224., 122., 10.), 23.),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    views = VIEWS | LAKE_VIEWS
    parser.add_argument("views", nargs="+", choices=list(views))
    parser.add_argument("--full", action="store_true")
    parser.add_argument("--edited", action="store_true", help="Use the mesh from blend_to_r4.py")
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--refined", action="store_true", help="使用思勤湖精修网格和晴天光照，可搭配 --edited")
    variant.add_argument("--closeups", action="store_true", help="使用建筑近景网格和 R4 夕照，可搭配 --edited")
    variant.add_argument("--landmarks", action="store_true", help="使用福友阁、宏晖馆与日晷网格，可搭配 --edited")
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
    output = R4/"out/edited" if args.edited else R4/"out"
    if args.refined:
        from siqin_flight import lake_camera
        camera = lake_camera(scene if args.edited else "opencampus-siqin", moving=False)
        output /= "siqin"
        samples = (8, 1, 1)
    else:
        if args.landmarks:
            scene = scene if args.edited else "opencampus-landmarks"
            output /= "landmarks"
        elif args.closeups:
            scene = scene if args.edited else "opencampus-cinema"
            output /= "closeups"
        camera = AtlasCamera(probes=2, scene=scene)
        samples = (4, 2, 1)
        if not args.full:
            output /= "preview"
    if args.full:
        output /= "full"
        samples = (48, 12, 6)
    daylight = camera.exposure
    output.mkdir(parents=True, exist_ok=True)
    for view in args.views:
        eye, goal, lens = views[view]
        fixed = (np.asarray(eye, float), np.asarray(goal, float), lens)
        fullflight.MASTER = SimpleNamespace(look=lambda t: fixed)
        camera.haze = {"overview": .44, "library-panorama": .73}.get(view, 1.)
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
