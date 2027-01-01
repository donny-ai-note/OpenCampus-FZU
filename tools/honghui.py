"""宏晖文体综合馆。按校园航拍估计折面进深、斜窗、门廊、屋面与铺装。"""
from math import ceil, dist

import numpy as np
import shapely as sh

from models import geo

SITE = geo.Frame(-83, -854, 198)
ZONE = "28 宏晖文体综合馆"

# 立面字牌以 10 × 10 网格自绘，重建不依赖本机字体。点坐标从左上起。
LABELS = {
    "宏": "40 51,03 13 12 92 83,14 94,43 35 17 09,65 38 88,76 99",
    "晖": "01 08 28 21 01,04 24,32 31 91 82,43 93,63 45 95,37 97,74 79",
    "文": "40 52,03 93,23 45 66 99,73 65 47 09",
    "体": "30 14 05,24 29,33 93,60 69,63 55 37,63 75 97,47 87",
    "综": "20 03 23,32 05 35,08 37,50 61,43 42 92 93,54 84,36 96,76 79 69,57 39,87 99",
    "合": "40 32 04,40 62 94,24 74,26 29 79 76 26",
    "馆": "10 03,12 32 23,24 29 38,50 61,43 42 92 93,54 59 99 97 57,54 84 86 56",
}


def facade(t, trim):
    # 将门窗先在正立面上开洞，再按所在三角折面插值各顶点的进深。
    slots = [(-30, 6.45, 1.02, 7.13), (-27.18, 4.54, .94, 7.51)]
    slots += [(x, .46, .95, h) for x, h in zip([-22, -19, -16, 20, 23, 26], [3.4, 4, 4.7, 3.6, 4, 4.53])]
    openings = [sh.Polygon([(x, z), (x+w, z), (x+w+.187*h, z+h), (x+.187*h, z+h)])
                for x, z, w, h in slots]
    cuts = sh.union_all(openings)
    a, b = (-36, -22, .32), (-32, -18, 18.7)
    c, d = (-11, -22.9, .32), (-9, -23.49, 8.7)
    e, f = (-5, -18, 18.7), (11, -18, 18.7)
    h, i = (8, -18.42, 8.7), (11, -22.4, .32)
    j, k = (36, -22, .32), (32, -18, 18.7)
    panels = [(a, c, b), (c, d, b), (d, e, b), (d, h, e), (h, f, e),
              (h, k, f), (h, i, k), (i, j, k)]

    for index, points in enumerate(panels):
        xz = np.array([(x, z, 1.) for x, y, z in points])
        coef = np.linalg.solve(xz, [y for x, y, z in points])

        def surface(x, z, offset=0):
            return x, coef[0]*x+coef[1]*z+coef[2]+offset, z

        panel = sh.Polygon(xz[:, :2])
        wall = panel.difference(cuts)
        color = ("porcelain", "cloud", "porcelain", "ivory", "ivory", "silver", "cloud", "porcelain")[index]
        for shape, material, offset in [(wall, color, 0), (panel.intersection(cuts), "night", .16)]:
            for tri in sh.constrained_delaunay_triangles(shape).geoms:
                p, q, r = list(sh.orient_polygons(tri).exterior.coords)[:3]
                t.tri(surface(*p, offset), surface(*q, offset), surface(*r, offset), material)
        for opening in openings:
            for edge in sh.get_parts(panel.intersection(opening.boundary)):
                for p, q in zip(edge.coords, list(edge.coords)[1:]):
                    t.quad(surface(*p), surface(*q), surface(*q, .18), surface(*p, .18), "iron")
                    trim.beam(surface(*p), surface(*q), .081, .08, "silver")
        # 对角板缝沿整幅立面排布，跨折边连续，遇斜窗即停。
        for slope in (-1, 1):
            for x in np.arange(-56, 58, 1.81):
                line = sh.LineString([(x, 0), (x+20*slope, 20)])
                for part in sh.get_parts(line.intersection(wall)):
                    if part.length > .05:
                        p, q = part.coords[0], part.coords[-1]
                        trim.beam(surface(*p, -.008), surface(*q, -.008), .022, .023, "pale", False)
        for p, q in zip(points, points[1:]+points[:1]):
            trim.beam(p, q, .107, .099, "cloud")
        if index < 3:
            for letter, paths in enumerate(LABELS.values()):
                for path in paths.split(","):
                    pts = [(-23.33+letter*1.87+int(x)*.154, 15.17-int(z)*.154)
                           for x, z in path.split()]
                    for part in sh.get_parts(sh.LineString(pts).intersection(panel)):
                        if part.length > .001:
                            trim.strip([surface(x, z, -.149) for x, z in part.coords], .113, .133, "navyblue")

    # 入口由内外两道梯形框构成，向前展开的三角面形成完整门斗。
    outer = [c, d, h, i]
    edge = [(-11.8, -25.6, .32), (-8.25, -25.6, 6.97),
            (8.25, -25.6, 6.97), (11.8, -25.6, .32)]
    inner = [(-8.72, -25.53, .32), (-6.33, -25.53, 5.06),
             (6.33, -25.53, 5.06), (8.72, -25.53, .32)]
    reveal = [(x, -17.96, z) for x, y, z in inner]
    for back, front, m in [(outer, edge, "cloud"), (edge, inner, "new"), (inner, reveal, "pale")]:
        for n in range(3):
            t.quad(back[n], back[n+1], front[n+1], front[n], m)
            count = ceil(dist(front[n], front[n+1])/1.24)
            for n0 in np.linspace(.01, .99, count+1):
                trim.beam(geo.lerp(back[n], back[n+1], n0), geo.lerp(front[n], front[n+1], n0),
                          .022, .023, "coping", False)
    for q in [edge, inner]:
        trim.strip(q, .12, .12, "silver")
    t.block(0, -17.7, .31, 22, .34, 8.45, "smoked")
    for n in range(-5, 6):
        x = n*1.48
        trim.block(x, -17.941, .32, .093, .119, 5.14, "alloy")
        if n < 5:
            trim.block(x+.74, -17.912, .32, 1.407, .037, 3.046, "blue")
            trim.block(x+.74, -18, 3.32, 1.48, .17, .146, "steel")
            u = x+(.192 if n%2 else 1.28)
            trim.tube(u, -18.1, 1.02, 2.27, .031, "alloy")
            for z in (1.075, 2.21):
                trim.rod((u, -18.1, z), (u, -17.919, z), .03, "steel")
    for x in range(-5, 6, 2):
        trim.block(x, -23.3, 4.98, .077, 2.5, .086, "lit")


def envelope(g, roof):
    # 立面下宽上收，侧墙嵌竖向通风百叶。
    for sign in (-1, 1):
        t = g.at(0, 0, 90*sign)
        t.quad((-22, -36, .32), (22, -36, .32), (18, -32, 18.7), (-18, -32, 18.7), "cloud")
        for x in np.linspace(-17, 17, 35):
            t.beam((x*1.16, -36, .35), (x, -32, 18.7), .047, .071, "silver", False)
        for z in np.linspace(1, 18, 14):
            y = -36+(z-.32)*4/18.38
            t.beam((y+14, y-.078, z), (-y-14, y-.078, z), .115, .094, "iron")
        for x in (-13, 13):
            t.block(x, -35.77, .32, 4.86, 2.03, 3.86, "pale", cap="alloy")
            t.block(x, -36.799, .34, 3.54, .117, 3.09, "slateblue")
            t.block(x, -36.867, .34, .093, .149, 3.09, "steel")
            t.block(x, -36.784, 3.57, 4.35, 1.37, .173, "silver")
    g.quad((36, 22, .32), (-36, 22, .32), (-32, 18, 18.7), (32, 18, 18.7), "cloud")
    for x in range(-30, 31, 2):
        g.beam((x*1.113, 22, .32), (x, 18, 18.7), .119, .21, "ivory")
    g.block(0, 0, .135, 71.94, 43.93, .191, "slate")
    roof.block(0, 0, 17.11, 64, 36, .313, "iron", cap="silver")
    for i in range(4):
        w, d = (32, 18) if not i%2 else (18, 32)
        t = roof.at(0, 0, i*90)
        t.block(0, -d+.145, 17.136, 2*w, .292, 1.56, "coping")
        t.block(0, -d+.136, 18.689, 2*w+.09, .399, .089, "ivory")
        t.block(0, -d+.425, 17.42, 2*w-.62, .277, .1, "iron")
    for sign in (-1, 1):
        t = roof.at(0, 0, 90-90*sign)
        t.quad((-31.42, -17.42, 17.51), (31.42, -17.42, 17.51),
               (31.42, 0, 18.27), (-31.42, 0, 18.27), "coping")
        for x in np.linspace(-31.4, 31.4, 123):
            t.beam((x, -17.43, 17.543), (x, 0, 18.29), .078, .107, "silver", False)
    roof.block(0, 0, 18.25, 62.9, .348, .138, "alloy")


def plaza(g):
    g.block(0, -24.13, .052, 27.12, 7.82, .264, "step", cap="pavement")
    g.block(0, -28.22, .051, 27.46, .41, .158, "cloud")
    g.block(0, -50.32, .028, 36, 43.95, .105, "plaza")
    for y in np.arange(-71, -29, 1.5):
        g.flat(-18, y, 18, y+.018, .136, "pavement")
    for x in np.arange(-17, 18, 1.5):
        g.flat(x, -72, x+.019, -28.41, .137, "pavement")
    for sign in (-1, 1):
        t = g.at(18*sign, -31.4, sign*90)
        t.block(0, -10.5, .029, 4.4, 21.06, .09, "pavement")
        t.block(15.34*sign, -20.2, .035, 35, 3.62, .086, "pavement")
        t.block(19.4*sign, -20.2, .043, 4.25, 9.21, .082, "step")
        t.block(-37*sign, -4, .024, 3.02, 8.19, .092, "pavement")
        g.block(sign*27.35, -29.25, .12, 18.62, .16, .08, "cloud")
        g.block(sign*27.35, -33.55, .12, 18.62, .16, .08, "cloud")
        for x in range(19, 36, 2):
            g.block(sign*x, -26.12, .039, 1.98, 1.11, .353, "hedges", cap="boxwood")
        for y in (-36, -48, -60):
            x = sign*19.11
            g.tube(x, y, .03, .55, .14, "grayframe")
            g.tube(x, y, .55, 4.5, .077, "iron", top=.046)
            g.block(x, y, 4.412, .758, .224, .117, "steel")
            g.block(x, y, 4.38, .641, .173, .042, "white")
    for x in np.arange(-18, 19, 6):
        g.block(x, -50.32, .131, .229, 43.95, .016, "plinth")
    for y in np.arange(-72, -28, 6):
        g.block(0, y, .13, 36, .24, .015, "plinth")
    for s in (-1, 1):
        t = g.at(16*s, -28.17)
        t.block(0, 0, .113, 4.22, 3.805, .304, "cloud", cap="soil")
        for j in range(5):
            t.tube(1.40-.7*j, -.32, .415, 1.08+.14*(j%2), .637, "hedges", 9, .48)
        for x in (-1.18, 1.18):
            t.tube(x, -2.56, .135, .86, .087, "iron", top=.071)
            t.tube(x, -2.56, .732, .826, .09, "whiteframe")


def generate(scene):
    def layer(key, title):
        return scene.new("OC_Honghui"+key, ZONE, title, SITE, kind="detail" if key else "building",
                         src="福州大学宏晖文体综合馆校方报道、校园航拍",
                         check="按南区道路、场地面积和航拍估计位置、折面与铺装，未经实测")

    body = layer("", "宏晖文体综合馆 · 折面外墙与入口")
    facade(body, layer("Joinery", "宏晖馆 · 斜窗、门扇、馆名与板缝"))
    envelope(body, layer("Roof", "宏晖馆 · 金属屋顶、泛水与落水槽"))
    plaza(layer("Plaza", "宏晖馆 · 集散广场与门前台阶"))
