"""Editable selection of OSM ways. Keep the registration independent of modelling choices."""
import math
from dataclasses import dataclass
import shapely as sh

from atlas import read_layers

WEST = "18 西区宿舍"
SOUTH = "19 西南生活区"
GYM = "20 南区运动场"
EAST = "21 东南片区"
SITEWORK = "22 扩建区地面与水岸"
# Values are fallbacks, never assertions about an unmapped floor count.
PROGRAM = {
    WEST: {key: 6 for key in range(1090410406, 1090410418)},
    SOUTH: {**{key: 6 for key in range(1386300560, 1386300566)},
            1386307886: 6, 1386300568: 2, 1386307869: 2, 1386307870: 1,
            1386307872: 4, 1386307873: 4, 1386307875: 4},
    GYM: {981986715: 2, 981986716: 2},
    EAST: {665613225: 5, 665613226: 5, 665613227: 5, 665613228: 5, 1468674445: 5},
}
TRACK, FIELD = 938330394, 665613211
PONDS = (1298870082, 665613224)
PENDING = {
    665613195: "泳池与山坡相交", 665613196: "泳池与山坡相交",
    665613197: "建筑与山坡相交", 1386307884: "福友阁与水岸需单独校准",
    938330332: "北侧建筑待核", 938330333: "北侧建筑待核",
    938330352: "北侧建筑待核",
}


@dataclass(frozen=True)
class Building:
    key: int
    zone: str
    label: str
    levels: int
    measured_tag: bool
    residential: bool
    geom: sh.Polygon

    @property
    def rise(self):
        if self.zone == GYM:
            return 6.4
        return 3.35 if self.residential else 3.85


def building(f, zone, fallback):
    value = f.tags.get("building:levels", "")
    tagged = value.isdecimal() and 1 <= int(value) <= 20
    name = f.tags.get("name", f"待核建筑 {f.id}")
    if f.id == 1386300563:
        name = "26号楼（楼号待核）"
    return Building(f.id, zone, name, int(value) if tagged else fallback, tagged,
                    f.tags.get("building") in ("dormitory", "apartments"),
                    sh.orient_polygons(f.geom))


def surface(geometry):
    return sh.set_precision(geometry.buffer(0), .01)


def parts(geom):
    if geom.is_empty:
        return
    if hasattr(geom, "geoms"):
        for g in geom.geoms:
            yield from parts(g)
    else:
        yield geom


def alignment(poly):
    """Frame with the long edge along local X, avoiding axis-specific assumptions."""
    corners = list(poly.oriented_envelope.exterior.coords)
    edges = [(math.dist(a, b), a, b) for a, b in zip(corners, corners[1:])]
    length, (x, y), (u, v) = max(edges)
    angle = math.degrees(math.atan2(v-y, u-x)) % 180
    return (*poly.oriented_envelope.centroid.coords[0], angle, length, min(edges)[0])


class Plan:
    def __init__(self):
        self.base, self.original, self.ways, self.fit = read_layers()
        self.site = sh.union_all([f.geom for f in self.ways.values() if f.layer == "boundary"])
        self.blocks = [building(self.ways[k], zone, n) for zone, ids in PROGRAM.items()
                       for k, n in ids.items()]
        self.pitches = [f for f in self.ways.values() if f.layer == "sport" and
                        (f.tags.get("sport") in ("tennis", "basketball") or f.id in (FIELD, TRACK))]
        self.ponds = [self.ways[k] for k in PONDS]
        self.built = sh.union_all([b.geom for b in self.blocks])
        self.play = sh.union_all([f.geom for f in self.pitches])
        self.water = sh.union_all([f.geom for f in self.ponds])
        self.occupied = sh.union_all([self.built, self.play, self.water])
        self.ground = surface(self.occupied.buffer(35, quad_segs=5).intersection(self.site))
        # Follow the mapped southern network beyond the selected building clusters.
        # Leave the original slope and the protected core of the campus untouched.
        core = sh.from_wkt(self.base["focus"])
        hill = sh.from_wkt(self.base["hill"])
        mask = self.site.difference(core.buffer(4)).difference(hill.buffer(1))
        southern = sh.union_all([sh.box(-1200, -1110, 700, -698), sh.box(-1200, -1110, -409, -557)])
        extent = self.ground.union(southern).intersection(mask)
        self.road_ids, streets, walks = [], [], []
        for f in self.ways.values():
            if f.layer != "road" or f.tags.get("tunnel") == "yes":
                continue
            allowed = mask if f.id in (938330382, 269465004) else extent
            path = f.geom.intersection(allowed).difference(self.occupied.buffer(.5))
            if path.length < 2:
                continue
            typ = f.tags["highway"]
            radius = {"unclassified": 4.4, "service": 2.7}.get(typ, 1.55)
            target = walks if typ in ("pedestrian", "footway") else streets
            target.append(path.buffer(radius, quad_segs=4).intersection(mask))
            self.road_ids.append(f.id)
        corridor = sh.union_all(streets + walks).buffer(3.5, quad_segs=4)
        self.ground = surface(self.ground.union(corridor).intersection(mask))
        obstacle = self.occupied.buffer(.45)
        self.road = surface(sh.union_all(streets).difference(obstacle).intersection(self.ground))
        self.walk = surface(sh.union_all(walks + [self.built.buffer(2.4), self.play.buffer(1.7),
                                                 self.road.buffer(1.35)]).intersection(self.ground)
                            .difference(sh.union_all([self.occupied, self.road])))
        # Each active patch needs a clear margin for balconies, railings and tree crowns.
        self.clear = surface(sh.union_all([self.occupied.buffer(3.2), self.road.buffer(.8)]))

    def listing(self):
        original = sh.union_all(list(self.original.values()))
        review = [f.id for f in self.ways.values() if f.layer == "building" and
                  0 < f.geom.intersection(original).area < .4*f.geom.area]
        return dict(registration=self.fit, low_overlap_review=review,
                    buildings=[dict(osm=b.key, name=b.label, zone=b.zone, storeys=b.levels,
                                    source="building:levels" if b.measured_tag else "estimate",
                                    rise_m=b.rise) for b in self.blocks],
                    sport=[f.id for f in self.pitches], water=list(PONDS),
                    road_segments=self.road_ids, pending=PENDING)
