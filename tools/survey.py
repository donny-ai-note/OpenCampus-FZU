"""Extract a campus-only ODbL snapshot from the pinned Fujian PBF."""
import json
from pathlib import Path
import sys

import osmium
from shapely import union_all
from shapely.geometry import LineString, Polygon, mapping

from r4 import ROOT, sha

PBF_SHA = "379b79fea09b6d18955de855e7d838626adebb16d4b4f454ea246f6f9aa3f54b"
CAMPUS = 12658065


def classify(tags):
    if "building" in tags:
        return "building"
    if tags.get("natural") == "water":
        return "water"
    if tags.get("leisure") in ("track", "pitch", "swimming_pool"):
        return "sport"
    if "highway" in tags:
        return "road"
    if tags.get("amenity") == "university":
        return "boundary"


def extract(pbf):
    if sha(pbf) != PBF_SHA:
        raise ValueError("Unexpected Fujian snapshot. Check the data version before refreshing.")
    ways = {}
    outer = []
    stream = osmium.FileProcessor(str(pbf)).with_locations("flex_mem")
    for item in stream:
        if item.is_relation() and item.id == CAMPUS:
            if any(m.role != "outer" or m.type != "w" for m in item.members):
                raise ValueError("Review changes to boundary topology")
            outer = [m.ref for m in item.members]
        if not item.is_way() or not item.nodes:
            continue
        p = item.nodes[0].location
        if not (p.valid() and 119.16 < p.lon < 119.23 and 26.03 < p.lat < 26.09):
            continue
        tags = dict(item.tags)
        layer = classify(tags)
        if not layer:
            continue
        points = [(n.lon, n.lat) for n in item.nodes]
        props = {k: tags[k] for k in ("name", "building", "building:levels", "highway", "leisure",
                                      "sport", "natural", "water", "bridge", "tunnel") if k in tags}
        if layer == "road":
            geom = LineString(points)
        elif len(points) >= 4 and points[0] == points[-1]:
            geom = Polygon(points)
        else:
            continue
        if not geom.is_valid:
            geom = geom.buffer(0)
        ways[item.id] = (geom, dict(layer=layer, **props))
    if set(outer) != {938005186, 271677825}:
        raise ValueError("Both campus boundaries are required")
    site = union_all([ways[k][0] for k in outer])
    features = []
    for key, (geom, props) in sorted(ways.items()):
        layer = props["layer"]
        if layer == "boundary":
            if key not in outer:
                continue
            props["relation"] = CAMPUS
        elif layer == "road":
            geom = site.intersection(geom)
            if geom.is_empty or geom.length < .000012:
                continue
        elif not site.covers(geom.representative_point()):
            continue
        features.append(dict(type="Feature", id=key, properties=props, geometry=mapping(geom)))
    doc = dict(type="FeatureCollection", attribution="© OpenStreetMap contributors, ODbL 1.0",
               snapshot=stream.header.get("osmosis_replication_timestamp"), features=features)
    output = ROOT / "data/qishan.geojson"
    output.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":"))+"\n", encoding="utf8")
    print(f"{len(features)} ways -> {output.name}")


if __name__ == "__main__":
    extract(Path(sys.argv[1]))
