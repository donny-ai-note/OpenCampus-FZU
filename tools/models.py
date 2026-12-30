"""Build an editable extension on the same XY metre grid and palette as Qishan R4."""
from math import atan2, cos, degrees, dist, pi, sin
from random import Random
import sys

import shapely as sh

from r4 import ENGINE
from layout import GYM, SITEWORK, TRACK, FIELD, alignment, parts

sys.path.insert(0, str(ENGINE))
import geo

BASE = .18


def facade(t, span, b, rng):
    """Outer ring runs counterclockwise. Local -Y points away from the building."""
    bays = max(2, round(span / (3.65 if b.residential else 4.2)))
    pitch = (span - .7) / bays
    balcony = b.residential and span > 23
    entry = bays // 2 if span > 17 else -1
    h = b.rise * b.levels
    for j in range(bays+1):
        x = .35 + j*pitch
        if j % 4 == 0 or j == bays:
            t.block(x, -.14, BASE, .29, .44, h, "ivory" if b.residential else "pale")
    for i in range(b.levels):
        z = BASE + i*b.rise
        t.box(.13, -.2, z, span-.13, .05, z+.23, "cloud")
        if balcony and i:
            t.box(.3, -1.23, z, span-.3, .05, z+.17, "ivory")
            t.box(.32, -1.21, z+.17, span-.32, -1.12, z+.64, "dorm2")
            for dz in (.83, 1.08):
                t.box(.32, -1.22, z+dz, span-.32, -1.13, z+dz+.065, "metal")
        for j in range(bays):
            x = .35 + (j+.5)*pitch
            w = pitch*(.68 if b.residential else .81)
            door = i == 0 and j == entry
            sill = z+(.05 if door else .32 if balcony and i else .87)
            head = z+b.rise-.58
            t.panel(x-w/2, x+w/2, -.054, sill, head, rng.choice(("glass", "petrol", "smoked", "aqua")))
            for dx in (-w*.5, 0, w*.5):
                t.panel(x+dx-.038, x+dx+.038, -.079, sill-.02, head+.035, "alloy")
            t.panel(x-w*.5, x+w*.5, -.084, head-.39, head-.31, "grayframe")
            if door:
                t.block(x, -.85, head, w+.93, 1.82, .23, "granite", cap="slate")
                t.block(x, -.64, .095, w+.47, 1.46, .14, "step")
            elif balcony and i:
                t.block(x-pitch/2, -.615, z+.11, .14, 1.27, b.rise-.09, "pale")
                t.block(x, -1.17, z+.61, .06, .08, .48, "steel")
                if j % 2 == 0:
                    t.block(x+w*.26, -.26, z+2.36, .74, .46, .45, "ac")
                    t.panel(x+w*.26-.23, x+w*.26+.23, -.506, z+2.43, z+2.72, "vent")
            else:
                t.block(x, -.12, sill-.1, w+.24, .33, .12, "porcelain")
                t.block(x, -.21, head+.02, w+.32, .49, .11, "ivory")


def building(sc, b):
    rng = Random(b.key)
    p = b.geom
    top = BASE + b.levels*b.rise
    src = "OSM way " + str(b.key)
    level_note = "OSM 标注" if b.measured_tag else "估算"
    g = sc.building(f"FZU_{b.key}", b.zone, b.label, geo.Frame(), src=src,
                    ht=f"{b.levels} 层 · {level_note}", check="轮廓对齐，立面与构造示意",
                    detail="C", osm=str(b.key), levels=b.levels, estimated=not b.measured_tag)
    g.footprint(p, b.label, b.levels, top+.7)
    wall = rng.choice(("dorm", "dorm2", "buff")) if b.residential else "stone"
    roof = rng.choice(("roofdark", "roof", "slate"))
    g.prism(p, -.54, BASE+.06, "plinth", bottom=True)
    g.prism(p, BASE+.06, top, wall, cap=roof)
    g.prism(p.buffer(.32, join_style=2), top, top+.21, "cloud", cap=roof)
    g.prism(p.difference(p.buffer(-.24, join_style=2)), top+.21, top+.78, "pale", cap="coping")
    pts = list(p.exterior.coords)
    for a, c in zip(pts, pts[1:]):
        if dist(a, c) > 6.2:
            t = g.at(*a, degrees(atan2(c[1]-a[1], c[0]-a[0])))
            facade(t, dist(a, c), b, rng)
    cx, cy, angle, length, width = alignment(p)
    roof_grid = g.at(cx, cy, angle)
    if b.zone == GYM:
        for i in range(-3, 4):
            x = i*length/9
            roof_grid.block(x, 0, top+.22, length/14, .72*width, .58, "alloy", cap="skyroof")
        for i in range(-7, 8):
            roof_grid.block(i*length/16, 0, top+.23, .21, .89*width, .42, "ivory")
    else:
        for u in (-.27, .27) if length > 36 else (0.,):
            x, y, _ = roof_grid.p(length*u, 0, 0)
            if p.boundary.distance(sh.Point(x, y)) < 3.4 or not p.contains(sh.Point(x, y)):
                continue
            t = roof_grid.at(length*u, 0)
            t.block(0, 0, top+.21, 5.2, 3.7, 2.45, "ivory", cap="roof")
            t.block(0, 0, top+2.66, 5.59, 4.09, .18, "cloud", cap="slate")
            t.panel(-1.8, -.66, -1.88, top+.24, top+2.29, "steel")
            t.tube(.96, 0, top+2.84, top+3.66, .83, "alloy", 12)


def stripe(t, coords, height, width=.09, material="lines", close=False):
    t.strip([(x, y, height) for x, y in coords], width, .035, material, closed=close)


def arc(t, x, r, height, start=0, end=2*pi):
    stripe(t, [(x+r*cos(start+(end-start)*i/36), r*sin(start+(end-start)*i/36))
               for i in range(37)], height)


def pitch(sc, f, grass):
    sport = f.tags.get("sport")
    label = {"soccer": "足球场", "basketball": "篮球场", "tennis": "网球场", None: "田径场外沿"}[sport]
    g = sc.new(f"FZU_{f.id}", GYM, label + " · " + str(f.id), kind="environment",
               src=f"OSM way {f.id}", check="场地轮廓来自公开地图，场线和器材按比例示意")
    cx, cy, angle, length, width = alignment(f.geom)
    t = g.at(cx, cy, angle)
    if f.id == TRACK:
        # A mapped outer apron also includes jump areas. Fit a smooth running oval
        # to the pitch axis and keep all lanes outside the marked football field.
        x, y, azimuth, _, _ = alignment(grass)
        dx, dy = 42.2*cos(azimuth*pi/180), 42.2*sin(azimuth*pi/180)
        axis = sh.LineString([(x-dx, y-dy), (x+dx, y+dy)])
        inner = axis.buffer(36.5, quad_segs=40)
        outer = axis.buffer(46.66, quad_segs=40)
        g.prism(f.geom.union(outer).difference(inner), -.27, .204, "curb", cap="track")
        g.polygon(inner.difference(grass), .217, "field2")
        for lane in range(9):
            ring = axis.buffer(36.5+1.22*lane, quad_segs=40).exterior
            stripe(g, list(ring.coords)[:-1], .247, .116, close=True)
        return
    game = f.id == FIELD
    tennis = sport == "tennis"
    top = .276 if game else .2
    g.prism(f.geom, -.27, top, "curb", cap="field" if game else "courts")
    a = min(length/2-.96, 52.5 if game else 11.89 if tennis else 14.)
    b = min(width/2-.53, 33.9 if game else 5.49 if tennis else 7.5)
    z = top+.052
    if game:
        for i in range(0, 12, 2):
            t.flat(-a+i*a/6, -b, -a+(i+1)*a/6, b, top+.015, "field2")
    else:
        t.flat(-a, -b, a, b, top+.014, "teal" if tennis else "track")
    stripe(t, [(-a, -b), (a, -b), (a, b), (-a, b)], z, .13, close=True)
    stripe(t, [(0, -b), (0, b)], z)
    if tennis:
        for y in (-4.11, 4.11):
            stripe(t, [(-a, y), (a, y)], z)
        stripe(t, [(-6.4, 0), (6.4, 0)], z)
        for sign in (-1, 1):
            stripe(t, [(sign*6.4, -4.11), (sign*6.4, 4.11)], z)
            t.tube(0, sign*(b+.56), top, top+1.09, .064, "alloy", 6)
        t.block(0, 0, top+.2, .034, 2*b+1, .76, "greenGlass")
        t.block(0, 0, top+.96, .07, 2*b+1, .08, "white")
        return
    arc(t, 0, 9.15 if game else 1.8, z)
    for angle in (0, 180):
        end = t.at(0, 0, angle)
        for depth, half in ([(16.5, 20.16), (5.5, 9.16)] if game else [(5.8, 2.45)]):
            stripe(end, [(a, -half), (a-depth, -half), (a-depth, half), (a, half)], z)
        if game:
            for y in (-3.66, 3.66):
                end.tube(a, y, top, top+2.44, .09, "white", 6)
            end.block(a, 0, top+2.44, .15, 7.46, .15, "white")
            arc(end, a-11, 9.15, z, pi-.91, pi+.91)
        else:
            arc(end, a-1.58, 6.55, z, pi/2, 3*pi/2)
            arc(end, a-5.8, 1.8, z)
            end.block(a+.45, 0, top, .16, .18, 3.18, "metal")
            end.block(a-.33, 0, top+3.12, 1.64, .17, .13, "metal")
            end.block(a-1.2, 0, top+2.91, .06, 1.8, 1.05, "white")
            end.block(a-1.49, 0, top+3.03, .58, .42, .065, "scarlet")


def make(q):
    sc = geo.Scene()
    for b in q.blocks:
        building(sc, b)
    for f in q.pitches:
        pitch(sc, f, q.ways[FIELD].geom)
    for f in q.ponds:
        g = sc.new(f"FZU_{f.id}", SITEWORK, f"水面 · {f.id}", kind="environment",
                   src=f"OSM way {f.id}", check="平面水位示意")
        g.prism(f.geom.buffer(.7), -.5, .14, "retaining", cap="mooring")
        g.polygon(f.geom, .159, "water")
    for key, name, area, h, mat in (
        ("Ground", "扩建区绿地基面", q.ground, .042, "lawn"),
        ("Streets", "校内道路", q.road, .092, "road2"),
        ("Paving", "步道与建筑散水", q.walk, .122, "paver"),
    ):
        g = sc.new("FZU_"+key, SITEWORK, name, kind="environment",
                   src="OSM + procedural", check="按路网及场地边界估算宽度")
        g.prism(area, -.85, h, "ground" if key == "Ground" else "curb", cap=mat)
    return sc
