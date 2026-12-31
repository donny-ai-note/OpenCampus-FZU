"""Register campus footprints onto the R4 metre grid without changing the original mesh."""
from collections import Counter
from dataclasses import dataclass
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import numpy as np
import shapely as sh
from shapely.affinity import affine_transform
from shapely.geometry import shape

from r4 import ENGINE, MESH, MODELS, ROOT, sha

# OSM way to corresponding R4 parts. All dimensions are local to this campus.
ANCHORS = {
    938330356: ("L01", "L02", "L03"),
    938330355: ("J01", "J02"),
    938330357: ("T03",), 938330358: ("T02",), 938330359: ("T01",),
    938330362: ("T04",), 938330346: ("H04",), 938330337: ("N01",),
    938330345: ("R12",), 495429012: ("C02",), 495429014: ("C06",),
    495429016: ("W13",), 495429020: ("W12",), 1386307885: ("O01", "O02"),
}
SOURCE_SHA = "4b3120b5aa280658aeee19059b45c66902b5c3de0e4dd7fbb87b37d612e0a56a"
CENTRE = (119.192906, 26.061996)
SCALE = (100070., 110790.)


@dataclass(frozen=True)
class Feature:
    id: int
    tags: dict
    geom: sh.Geometry

    @property
    def layer(self):
        return self.tags["layer"]


def survey():
    src = json.loads((ROOT / "data/qishan.geojson").read_text(encoding="utf8"))
    out = {}
    for row in src["features"]:
        geom = sh.transform(shape(row["geometry"]), lambda a: (a - CENTRE) * SCALE)
        key = row["id"]
        out[key] = Feature(key, row["properties"], geom)
    return out


def register(features, footprints):
    """Least-squares translation, uniform scale and rotation. No per-block warping."""
    samples, targets = [], []
    for key, parts in ANCHORS.items():
        x, y = features[key].geom.centroid.coords[0]
        samples.extend([[x, -y, 1, 0], [y, x, 0, 1]])
        targets.extend(sh.union_all([footprints[p] for p in parts]).centroid.coords[0])
    a, b, x0, y0 = np.linalg.lstsq(samples, targets, rcond=None)[0]
    matrix = [a, -b, b, a, x0, y0]
    errors = np.linalg.norm(((np.asarray(samples) @ [a, b, x0, y0]) - targets).reshape(-1, 2), axis=1)
    residuals = [dict(osm=k, r4=list(ANCHORS[k]), residual_m=round(d, 2)) for k, d in zip(ANCHORS, errors)]
    # 只在清单中保留十位小数，避免不同线性代数库的尾数差异。建模仍使用完整精度。
    fit = dict(matrix=[round(float(v), 10) for v in matrix], anchors=residuals,
               rmse_m=round(np.sqrt(np.mean(errors**2)), 2))
    return {k: Feature(k, f.tags, affine_transform(f.geom, matrix)) for k, f in features.items()}, fit


def read_layers():
    base = json.loads((ROOT / "data/r4-index.json").read_text(encoding="utf8"))
    footprints = {obj["key"]: sh.from_wkt(obj["footprint"]) for obj in base["buildings"]}
    ways, fit = register(survey(), footprints)
    return base, footprints, ways, fit


def index():
    sys.path.insert(0, str(ENGINE))
    from baseplan import SITE
    from terrain import hillring
    path = MODELS / (MESH + ".zip")
    if sha(path) != SOURCE_SHA:
        raise ValueError("Use the unmodified R4 archive")
    with ZipFile(path) as z:
        doc = json.loads(z.read("scene.json"))
        lakes = np.load(BytesIO(z.read("Lakes_p.npy")), allow_pickle=False)
        water = sh.union_all(sh.polygons(lakes[:, :, :2]))
    items = doc["objects"]
    buildings = [dict(key=x["key"], name=x["name"], zone=x["zone"], footprint=x["footprint"])
                 for x in items if x["props"].get("kind") == "building"]
    backdrop = [dict(key=x["key"], name=x["name"], bounds=[x["low"][:2], x["high"][:2]])
                for x in items if x["key"] in ("Out01", "Out02", "Out03", "Out04")]
    out = dict(attribution="LILTJAYGOIN / 循弧入湖 v1.0.0, CC BY 4.0 — see CREDITS.md",
               grid="R4 metres, X east / Y north", mesh_sha256=SOURCE_SHA,
               focus=sh.to_wkt(SITE, rounding_precision=3),
               hill=sh.to_wkt(hillring, rounding_precision=3),
               water=sh.to_wkt(water, rounding_precision=3),
               buildings=buildings, backdrop=backdrop)
    dest = ROOT / "data/r4-index.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    _, _, ways, fit = read_layers()
    print(len(buildings), "R4 buildings,", dict(Counter(f.layer for f in ways.values())))
    print("Control residual RMS", fit["rmse_m"], "m")
    print(fit["matrix"])


if __name__ == "__main__":
    index()
