"""晴天外景细化。沿用已合并的 R4 米制网格，在独立副本上施工。"""
import json
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
from math import atan2, cos, degrees, dist, radians, sin, tau
from zipfile import ZipFile, ZIP_DEFLATED

import numpy as np

from expand import raw, read
from models import geo
from r4 import MODELS
from libraryroof import LID
from wolong import CENTER, NORTH, SOUTH, hand, plane

LIB = geo.base(435, 790, 16.08)
AXIS = geo.base(503, 765, 16.88).at(.55, -1.91)
LAKE = "23 思勤湖 · 近景"
BANK = "24 思勤湖 · 水岸与景观"
WEST = "25 教学区与远景"


def detail(scene, key, zone, name, frame=None):
    return scene.new("OC_"+key, zone, name, frame, kind="detail",
                     src="OpenCampus · R4 原有轮廓、分格与标高",
                     check="近景收口、设备及远景窗列按比例推定，待校照核对")


def clock(scene, p, m):
    # R4 每个钟面末尾是一根时标的黑面、时针和分针。保留时标及原有表轴。
    ink = np.flatnonzero(m == geo.colors["ink"])
    runs = np.split(ink, np.flatnonzero(np.diff(ink) != 1) + 1)
    old = np.concatenate([run[-12:] for run in runs if len(run) == 18])
    assert len(old) == 48 and p[old, :, 2].min() > 39
    tower = LIB.at(0, 55.86, -45.64)
    g = detail(scene, "L04", LAKE, "钟楼 · 石窗套、檐口与避雷针基座", tower)
    g.block(-2.71, 3.27, 45.05, .62, .62, .085, "steel")
    for x in (-.212, .212):
        for y in (-.212, .212):
            g.tube(-2.71+x, 3.27+y, 45.13, 45.186, .033, "alloy", 6)
            g.rod((-2.71+x, 3.27+y, 45.142), (-2.71, 3.27, 45.571), .027, "iron")
    for side in range(4):
        w, depth = (4.47, 4.217) if side % 2 else (4.217, 4.47)
        wall = g.at(0, 0, side*90).at(0, -depth)
        wall.block(0, -.071, 44.823, 2*w+.17, .09, .086, "iron")
        wall.block(0, -.084, 45.032, 2*w+.21, .087, .064, "alloy")
        for x in np.linspace(-w, w, 9):
            wall.block(x, -.116, 44.896, .025, .022, .199, "steel")
        for lo, hi in [(18.408, 21.561), (22.638, 25.886), (27.234, 30.56), (31.429, 33.938)]:
            wall.box(-.615, -.101, lo-.082, .615, .335, lo+.014, "granite", cap="stone")
            wall.block(0, -.068, lo-.105, 1.198, .033, .023, "libshadow")
            for x in (-.532, .532):
                wall.block(x, .187, lo, .036, .32, hi-lo, "libshadow")
        face = wall.at(0, -.107, z=41.248)
        for kind, length, width, angle, offset in [("时针", 1.17, .168, 304, -.147),
                                                   ("分针", 1.67, .112, 48, -.219)]:
            k = "H" if kind == "时针" else "M"
            h = detail(scene, f"Clock{side}{k}", LAKE, f"钟楼 {side+1} · {kind}", face)
            h.mesh.meta.update(pivot=face.p(0, 0, 0), yaw=face.a)
            u, v = sin(radians(angle)), cos(radians(angle))
            # 针尖、配重和窄中脊均绕同一表轴。用两层轮廓围出独立指针。
            def point(r, x, y):
                return r*u+x*v, offset+y, r*v-x*u
            outline = [(-.343, -.46), (-.343, .46), (.16, .56), (length-.09, .31),
                       (length, 0), (length-.09, -.31), (.16, -.56)]
            for i, (r, x) in enumerate(outline):
                a, b = outline[i-1]
                h.quad(point(a, b*width, .026), point(r, x*width, .026),
                       point(r, x*width, -.026), point(a, b*width, -.026), "iron")
                for d in (-.026, .026):
                    tri = [point(.1, 0, d), point(a, b*width, d), point(r, x*width, d)]
                    h.tri(*(tri if d < 0 else tri[::-1]), "ink")
            h.rod(point(.236, 0, -.027), point(length-.106, 0, -.027), .011, "steel")
    return np.delete(p, old, 0), np.delete(m, old)


def library(scene):
    x, y, z, a, b, angle = LID
    lid = detail(scene, "Lid", LAKE, "图书馆 · 采光顶压条、十字盖板与边沟", LIB.at(x, y, angle))
    for x in np.linspace(-a, a, 21):
        lid.beam((x, -b, z+.013*b+.043), (x, b, z-.013*b+.043), .046, .021, "alloy")
        for y in np.linspace(-b, b, 21):
            lid.block(x, y, z-.013*y+.043, .156, .156, .027, "steel", cap="silvergrey")
    for sign in (-1, 1):
        y = sign*(b+.297)
        h = z-.013*y
        lid.block(0, y, h+.014, 2*a+.59, .27, .038, "grayframe")
        for dy in (-.122, .122):
            lid.block(0, y+dy, h+.049, 2*a+.59, .024, .077, "metal")
    entry = detail(scene, "Entry", LAKE, "图书馆 · 东阶石材防滑槽与平台截水沟",
                   LIB.at(53.349, 5.596, 90.753))
    for y0, y1, lo, hi, n in [(0, 5.492, .086, 2.439, 16), (9.951, 14.976, 2.439, 4.552, 15)]:
        for j in range(n):
            y, h = y0+(y1-y0)*j/n, lo+(hi-lo)*(j+1)/n
            for k in (.07, .093):
                entry.block(0, y+k, h-.002, 8.806, .009, .005, "stoneGrey")
        entry.block(0, y1+.218, hi-.006, 8.79, .131, .009, "iron")
        for x in np.arange(-4.34, 4.36, .061):
            entry.block(x, y1+.218, hi+.002, .019, .14, .004, "alloy")


def stone(wall, left, right, slit, top, rng, belt=True):
    """沿原有 .753 m 横缝逐块收口，在窄窗两侧断开。"""
    n = round((right-left)/1.074)
    edges = [left, right, slit-.55, slit+.55]
    edges += [x for x in np.linspace(left, right, n+1)[1:-1] if abs(x-slit) > .75]
    edges.sort()
    for j in range(1, 61):
        lo = .422 + j*.753
        hi = min(lo+.753, top)
        if hi-lo < .065:
            break
        for a, b in zip(edges, edges[1:]):
            if a < slit < b and (belt or lo < 34.):
                continue
            # R4 自带石材风化纹。jxstone 的小方砖纹不适用于钟楼。
            m = "slab" if belt and rng.random() < .065 else "lib"
            z0 = lo+(.034 if belt and j%6 == 0 else .008)
            z1 = hi-(.084 if belt and j%6 == 5 else .009)
            if z1 > z0:
                wall.box(a+.006, -rng.uniform(.013, .017), z0, b-.006, .002, z1,
                         m, faces=(0, 1, 3, 4, 5))
    wall.block((left+right)/2, -.045, top-.094, right-left, .111, .091, "topframe", cap="metal")


def facades(scene):
    from northstacks import anchor, cuts, D
    rng = Random(790)
    tower = LIB.at(0, 55.86, -45.64)
    t = detail(scene, "Ashlar", LAKE, "钟楼 · 四面分层石板", tower)
    for i in range(4):
        w, d = (4.47, 4.217) if i%2 else (4.217, 4.47)
        stone(t.at(0, 0, i*90).at(0, -d), -w, w, 0, 44.821, rng, False)
    a, b = (1.971, -67.469), (66.081, -1.88)
    width = dist(a, b)
    tip = (width-8*7.516)/2
    south = detail(scene, "South", LAKE, "南馆 · 石材挂板、竖肋与窗台压顶",
                   LIB.at(*a, geo.direction(a, b)))
    north = detail(scene, "North", LAKE, "北馆 · 石材挂板、竖肋与窗台压顶", anchor())
    stone(south.at(0, -2.35), 0, tip-.5, 2.317, 26.956, rng)
    stone(south.at(0, -2.35), width-tip+.5, width, width-2.317, 26.956, rng)
    stone(north.at(0, .193), -7.647, -.459, -5.782, 22.482, rng)
    stone(north.at(0, .249), cuts[-1]+.44, 52.728, 50.877, 22.472, rng)
    for frame, stations, y, levels in [(south, np.linspace(tip, width-tip, 9), -2.35, 5),
                                       (north, cuts, D-2.7, 4)]:
        for x in stations:
            for sign in (-1, 1):
                frame.block(x+sign*.435, y-.385, .644, .045, .07, 4.52*levels+3.27,
                            "granite", cap="metal")
            for j in range(1, levels+1):
                frame.block(x, y-.39, j*4.518+.36, .92, .069, .088, "libshadow", cap="alloy")
        for x0, x1 in zip(stations, stations[1:]):
            mid = (x0+x1)/2
            for floor in range(levels):
                if frame is north and floor == 0:
                    continue
                h = .42+4.52*floor
                for lo, hi in ((x0+.49, mid-.30), (mid+.30, x1-.49)):
                    frame.box(lo, y+.706, h+.112, hi, y+1.165, h+.202, "granite", cap="alloy")
                    frame.box(lo, y+.696, h+.063, hi, y+.744, h+.117, "iron")
                    for xx in (lo+.02, hi-.02):
                        frame.block(xx, y+.926, h+.193, .062, .384, 3.996, "topframe")
                    # 窗楣遮光百叶的两道压边，给上悬扇留足开启间隙。
                    for dz in (3.85, 4.14):
                        frame.box(lo, y+.591, h+dz, hi, y+1.13, h+dz+.053, "grayframe", cap="alloy")


def windows(scene, archive, key):
    # 只沿实际直立矩形玻璃边缘挤出，对斜窗、栏板、天棚和异形玻璃保持原状。
    p, m = (read(archive, key+suffix) for suffix in ("_p", "_m"))
    glass = "glass blue smoked night navy petrol teal gshade greenGlass aqua lightGlass".split()
    d = p[:, 1, :2]-p[:, 0, :2]
    w = np.linalg.norm(d, axis=1)
    h = p[:, 2, 2]-p[:, 0, 2]
    mask = np.isin(m, [geo.colors[n] for n in glass]) & (h > .96) & (h < 5) & (w > .55) & (w < 4.5)
    mask &= np.max(abs(p[:, :2, :2]-p[:, 3:1:-1, :2]), axis=(1, 2)) < .003
    mask &= np.abs(p[:, 0, 2]-p[:, 1, 2]) < .003
    assert mask.any(), key
    lib = key.startswith("L")
    g = detail(scene, key+"Trim", LAKE if lib else WEST, key+" · 窗框压盖、滴水和开启扇")
    tint = ("grayframe", "alloy", "steel", "sash")[int(key[1:])%4]
    for i in np.flatnonzero(mask):
        x, y, z = p[i, 0].tolist()
        f = g.at(x, y, degrees(atan2(*d[i, ::-1])), z)
        a, b = float(w[i]), float(h[i])
        f.box(-.01, -.104, -.034, a+.01, .018, .027, "iron" if lib else tint, cap="metal")
        f.block(.016, -.056, 0, .04, .116, b, "alloy" if lib else tint)
        if a > 1.4 and b > 1.45:
            f.block(a*.5, -.062, 0, .038, .139, b, "steel")
        if not lib and b > 1.8:
            f.block(a/2, -.055, b*.73, a, .114, .053, tint)
            f.box(-.041, -.216, b-.033, a+.041, .014, b+.04, "slab", cap="stone")
    return int(mask.sum())


def bridges(scene):
    from wolong import lowchord, topchord
    rng = Random(503)
    for tag, cy in (("N", NORTH), ("S", SOUTH)):
        name = "北桥" if tag == "N" else "南桥"
        frame = AXIS.at(CENTER, cy)
        g = detail(scene, "Bridge"+tag, LAKE, "卧龙桥 · "+name+" · 不锈钢扶手、榫座与排水", frame)
        rib = detail(scene, "Rib"+tag, LAKE, "卧龙桥 · "+name+" · 横梁加劲肋与拱肋接头", frame)
        for side in (-1, 1):
            y = side*2.872
            for x in np.linspace(-15, 15, 19):
                h = plane(x)
                g.block(x, y, h+.074, .138, .142, .024, "slateblue", cap="metal")
                for dx in (-.046, .046):
                    for dy in (-.048, .048):
                        g.tube(x+dx, y+dy, h+.097, h+.116, .011, "alloy", 6)
                g.block(x, y, h+.115, .078, .089, .117, "bridgeCoat", cap="steel")
                g.rod((x-.056, y, hand(x-.056)), (x+.056, y, hand(x+.056)), .057, "metal", 12)
            for a in np.arange(-15., 15., .25):
                b = a+.25
                # 护手耐磨顶条和桥面排水槽沿纵坡起伏。
                g.beam((a, y, hand(a)+.042), (b, y, hand(b)+.042), .054, .018, "alloy", False)
                g.beam((a, side*2.67, plane(a)-.006), (b, side*2.67, plane(b)-.006),
                       .078, .012, "iron", False)
                g.beam((a, side*3.018, plane(a)-.091), (b, side*3.018, plane(b)-.091),
                       .066, .082, "bridgeCoat", False)
            for x in np.linspace(-9.31, 9.31, 9):
                h = plane(x)
                _, yy, zz = lowchord(x, side)
                for k in (-1, 1):
                    a = x+k*.105
                    rib.box(a-.012, side*2.45, h-.666, a+.012, side*2.931, h-.348, "slateblue")
                    rib.block(a, side*2.98, h-.659, .054, .055, .321, "bridgeCoat")
                rib.block(x, side*3.012, h-.633, .254, .039, .243, "slateblue")
                for k in (-.083, .083):
                    for dz in (-.579, -.445):
                        rib.rod((x+k, side*3.03, h+dz), (x+k, side*3.058, h+dz), .019, "alloy", 6)
                if abs(x) < 9:
                    rib.rod(lowchord(x-.105, side), lowchord(x+.105, side), .195, "slateblue", 20)
                    rib.rod(topchord(x-.087, side), topchord(x+.087, side), .226, "bridgeCoat", 24)
                    rib.beam((x, yy, zz), (x, yy-side*.47, zz-.168), .14, .108, "steel")
                g.block(x, side*2.642, h-.021, .39, .127, .029, "iron")
                for dx in np.linspace(-.173, .173, 9):
                    g.block(x+dx, side*2.642, h+.006, .014, .126, .009, "metal")
        deck = detail(scene, "Deck"+tag, LAKE, "卧龙桥 · "+name+" · 错缝石板与伸缩缝", frame)
        for i in range(32):
            a = -10.06+i*.62875
            b = a+.62875
            # 交错的短缝沿用原分格，半块石板到边缘截止。
            seams = [(j+.5*(i%2))*1.074 for j in range(-2, 2)]
            edges = [-2.128, *(v for v in seams if abs(v) < 2.11), 2.128]
            for y0, y1 in zip(edges, edges[1:]):
                mat = rng.choice(("pavement", "pavement", "curb", "paver", "pavement"))
                def corner(x, y):
                    return x, y, plane(x)+.0045
                deck.quad(corner(a+.01, y0+.009), corner(b-.01, y0+.009),
                          corner(b-.01, y1-.009), corner(a+.01, y1-.009), mat)
            deck.beam((a, -2.128, plane(a)+.002), (a, 2.128, plane(a)+.002), .016, .005, "stoneGrey")
        for sign in (-1, 1):
            x = sign*10.018
            deck.block(x, 0, plane(x)-.009, .068, 4.287, .022, "iron")
            for y in np.arange(-2.10, 2.12, .111):
                deck.block(x, y, plane(x)+.012, .094, .04, .008, "metal")


def sundial(scene, p, m):
    from gnomon import H, SLOPE
    needle = (m == geo.colors["iron"]) & (p[:, :, 2].max(1) > 2.42)
    assert needle.sum() == 28
    m[needle] = geo.colors["bronze"]
    g = detail(scene, "Dial", LAKE, "日晷 · 铜晷针、束环与时辰嵌线", AXIS)
    def point(t):
        return .761*t, 2.508*t, H+.124+1.321*t
    for a, b, r, r2, metal in [(.026, .062, .105, .09, "brass"), (.064, .074, .092, .093, "patina"),
                                (.079, .092, .088, .083, "brass"), (.963, .986, .053, .051, "brass"),
                                (.985, 1.005, .051, .026, "bronze")]:
        g.rod(point(a), point(b), r, metal, 32, r2)
    # 沿 R4 照片拟合的十二时辰界线镶嵌，不按等角度重排。
    hours = [-106.3, -120.8, -149.7, -196.1, -234.3, -261.2, -278.1, -314., -347.5,
             -396.5, -425., -439., -466.]
    for a, b in zip(hours, hours[1:]):
        u = radians((a+b)/2)
        def at(r, w, dz):
            x = r*cos(u)-w*sin(u)
            return x, r*sin(u)+w*cos(u), H+dz-SLOPE*x
        g.quad(at(.4, -.007, .115), at(2.696, -.007, .115),
               at(2.696, .007, .115), at(.4, .007, .115), "bronze")
        g.quad(at(2.704, -.019, .151), at(2.84, -.031, .151),
               at(2.84, .031, .151), at(2.704, .019, .151), "brass")
    for r, dz in [(2.069, .103), (3.568, .082), (.327, .161)]:
        for i in range(160):
            def ring(j, radius):
                u = tau*j/160
                x = radius*cos(u)
                return x, radius*sin(u), H+dz+.0025-SLOPE*x
            g.quad(ring(i, r-.009), ring(i, r+.009), ring(i+1, r+.009),
                   ring(i+1, r-.009), "bronze" if r != 3.568 else "plinth")

    paving = detail(scene, "Plaza", LAKE, "日晷广场 · 环向拼石、板缝与临水收口", AXIS)
    for r in (5.388, 6.12, 6.891, 7.395, 7.88):
        for i in range(192):
            a = tau*i/192
            b = tau*(i+1)/192
            paving.beam((r*cos(a), r*sin(a), .13), (r*cos(b), r*sin(b), .13),
                        .018, .006, "stoneGrey", False)
    for i in range(24):
        f = paving.at(0, 0, i*15+7.5)
        f.flat(5.386, -.009, 7.857, .009, .133, "plinth")
    for i in range(4):
        side = paving.at(0, 0, 90*i)
        for x in np.linspace(8.036, 19.52, 12):
            side.flat(x, -2.10, x+.018, 2.10, .132, "paver")
        for k in (-1, 1):
            side.flat(8.04, k*1.88, 19.52, k*1.88+.051, .134, "paver")
    for k in (-1, 1):
        y = 20.154 if k == 1 else -20.89
        paving.block(-3.28, y+.012*k, -1.233, 35.32, .044, .168, "mooring", cap="wetedge")
        for i in range(21):
            x = -20.58+1.63*i
            paving.block(x, y+.023*k, -1.094, .039, .027, .741, "plinth")
    return p, m



def outlying(scene, p, m):
    """西侧生活区原有阳台楼列。按每座楼的独立朝向补两面山墙。"""
    g = detail(scene, "Dorm", WEST, "远景楼群 · 山墙窗列、屋面压边与落水管")
    pad = m == geo.colors["paver"]
    starts = np.flatnonzero(pad & ~np.roll(pad, 1))
    assert len(starts) and np.all(m[starts+16] == geo.colors["rooflight"])
    for j, i in enumerate(starts):
        a, b = p[i+6, :2, :2]
        w, d = dist(a, b), dist(*p[i+7, :2, :2])
        h = float(p[i+6, 2, 2])+.03
        n = round((h-.79)/3.36)
        assert abs(n*3.36+.79-h) < .01
        ctr = p[i+6:i+12, :, :2].mean((0, 1))
        f = g.at(*ctr, geo.direction(a, b))
        m[i+16] = geo.colors[("slab", "paver", "pavement", "plinth")[j%4]]
        m[i+12:i+16] = geo.colors[("buffgrey", "stone", "ivory")[j%3]]
        for k in (-1, 1):
            wall = f.at(k*w/2, 0, 90*k)
            wall.block(0, -.31, h+.32, d+.94, .17, .142, "plinth")
            wall.block(.43*d, -.09, .05, .147, .161, h-.08, "grayframe")
            for floor in range(n):
                z = floor*3.36+1.61
                for x in (-.22*d, .22*d):
                    wall.block(x, -.05, z, 1.61, .115, 1.64, "libshadow")
                    wall.panel(x-.71, x+.71, -.114, z+.1, z+1.55, "gshade" if j%3 else "smoked")
                    wall.block(x, -.133, z, .085, .084, 1.64, "alloy")
                    wall.block(x, -.111, z-.086, 1.79, .258, .122, "slab")
    return len(starts)


def shore(scene, archive, records, changes):
    from collections import defaultdict
    rng = Random(765)
    u = rng.uniform
    g = detail(scene, "Bank", BANK, "思勤湖 · 水线块石与浅滩")
    plants = defaultdict(list)
    p, m = read(archive, "Land_p"), read(archive, "Land_m")
    stones = 0
    for i in np.flatnonzero(m == geo.colors["piece"]):
        x, y, z = p[i, 0]
        if not (15 < x < 178 and -42 < y < 108):
            continue
        a, b = AXIS.local(x, y)
        if (-24 < a < 21 and abs(b) < 22) or (19 < a < 49 and abs(abs(b)-10.5) < 5) or (a >= 46 and abs(b) < 18):
            continue
        assert np.all(m[i-4:i-1] == geo.colors["ground"]) and abs(z+1.417) < .002
        yaw = geo.direction(*p[i, :2, :2])
        wet = sin(.29*x-.113*y) + .7*cos(.174*x+.356*y)
        # 沿原网格的五段岸坡内插，保留草坡、石滩、芦苇之间的空段。
        for _ in range(rng.randint(2, 5)):
            k = rng.choice([1, 2, 3])
            t, v = rng.random(), rng.random()
            r, s, e, f = p[i-4+k]
            cx, cy, cz = (1-v)*((1-t)*r+t*s)+v*((1-t)*f+t*e)
            if k == 3 and wet > .48:
                key = "Reeds"
                cz = min(cz, -1.48)
            elif k == 1 and wet < .35:
                key = "BankFern"+str(rng.randrange(5))
            else:
                key = "Sedge"+str(rng.randrange(4))
            scale = u(.68, 1.44)
            plants[key].append((cx, cy, cz-.032, yaw+u(-72, 72), 1.16*scale, scale,
                                scale*u(.77, 1.12), u(1, 850)))
        if wet > -.38:
            continue
        for _ in range(rng.randint(2, 5)):
            r = u(.127, .58)
            t = rng.random()
            cx, cy = (1-t)*p[i, 0, :2]+t*p[i, 1, :2]
            block = g.at(cx, cy, yaw+u(-27, 27)).at(0, u(-.37, .41), z=-1.356)
            mat = rng.choice(["plinth", "pebble", "mooring", "stoneGrey", "ash"])
            n = rng.randint(6, 9)
            rim, cap = [], []
            for j in range(n):
                ang = tau*(j+u(-.19, .19))/n
                dx, dy = r*u(.86, 1.22)*cos(ang), r*u(.58, .89)*sin(ang)
                rim.append((dx, dy, -.43))
                cap.append((dx*u(.54, .87), dy*u(.49, .85), r*u(.52, .91)))
            for j in range(n):
                block.quad(rim[j-1], rim[j], cap[j], cap[j-1], "wetedge" if j%4 == 1 else mat)
                block.tri(cap[j-1], cap[j], (.08*r, 0., .926*r), mat)
            stones += 1
    for key, rows in plants.items():
        old = read(archive, key+"_i")
        assert not records[key]["anim"]
        new = np.vstack((old, np.asarray(rows, dtype=old.dtype)))
        changes[key+"_i.npy"] = raw(new)
        records[key]["instances"] = len(new)
    trees = 0
    for key in records:
        if key.endswith("_end") or not key.startswith(("Avenue", "banyan", "camphor", "willow", "casia", "mango", "broad")):
            continue
        if key+"_end" not in records or not records[key]["instances"]:
            continue
        rows = read(archive, key+"_i")
        assert np.array_equal(rows, read(archive, key+"_end_i"))
        count = 0
        for row in rows:
            x, y = row[:2]
            if not (-15 < x < 190 and -48 < y < 105):
                continue
            a, b = AXIS.local(x, y)
            h = .994+.066*sin(.44*x-.36*y)
            spread = .981+.076*cos(.29*x+.26*y)
            if key.startswith("Avenue") and abs(b-14.83) < .04 and 51 < a < 81:
                h = .66+.011*(a-52)
                spread = .70+.009*(a-52)
            row[4:7] *= (spread, spread, h)
            count += 1
        if count:
            changes[key+"_i.npy"] = changes[key+"_end_i.npy"] = raw(rows)
            trees += count
    assert stones > 0 and trees > 0 and len(plants) == 10
    return dict(resized_trees=trees, stones=stones, plants={k: len(v) for k, v in plants.items()})


def main():
    scene = geo.Scene()
    path = MODELS/"opencampus-siqin.zip"
    if path.exists():
        raise FileExistsError(path)
    changes = {}
    with ZipFile(MODELS/"opencampus.zip") as z, TemporaryDirectory(dir=MODELS) as tmp:
        doc = json.loads(z.read("scene.json"))
        records = {o["key"]: o for o in doc["objects"]}
        assert doc["units"] == "m" and all(geo.colors[v[0]] == i for i, v in enumerate(doc["materials"]))
        library(scene)
        facades(scene)
        bridges(scene)
        for k, refine in [("L04", clock), ("E01", sundial)]:
            p, m = refine(scene, read(z, k+"_p"), read(z, k+"_m"))
            records[k]["count"] = len(p)
            changes[k+"_p.npy"], changes[k+"_m.npy"] = raw(p), raw(m)
        keys = "L01 L02 L03 T01 T02 T03 T04 T05 T06 T07 S07 W03 W09 W14".split()
        panes = {key: windows(scene, z, key) for key in keys}
        m = read(z, "Out01_m")
        ends = outlying(scene, read(z, "Out01_p"), m)
        changes["Out01_m.npy"] = raw(m)
        stats = shore(scene, z, records, changes)
        count = 0
        for key, mesh in scene.mesh.items():
            p, m = mesh.asarray()
            if key.endswith("Trim"):
                # 相邻窗格共用压条，按 0.1 mm 匹配四个角，防止两层同位面在运镜时闪烁。
                corners = np.rint(p*10000).astype("i4").view("V12").reshape(-1, 4)
                _, indices = np.unique(np.sort(corners, axis=1), axis=0, return_index=True)
                keep = np.sort(indices)
                p, m = p[keep], m[keep]
            assert key not in records and np.isfinite(p).all() and len(p) == len(m) and m.max() < len(doc["materials"])
            lo, hi = p.min(axis=(0, 1)), p.max(axis=(0, 1))
            doc["objects"].append(dict(key=key, name=mesh.name, zone=mesh.zone, props=mesh.meta,
                                       count=len(p), dims=(hi-lo).round(3).tolist(), low=lo.tolist(),
                                       high=hi.tolist(), instances=0, anim=[]))
            changes[key+"_p.npy"], changes[key+"_m.npy"] = raw(p), raw(m)
            count += len(p)
        stats.update(window_panes=panes, dorms=ends, new_meshes=len(scene.mesh), new_faces=count)
        doc["info"]["OpenCampus"]["siqin"] = stats
        changes["scene.json"] = json.dumps(doc, ensure_ascii=False, indent=1, allow_nan=False).encode()
        print(stats, flush=True)
        result = Path(tmp)/path.name
        with ZipFile(result, "w", ZIP_DEFLATED, compresslevel=1) as out:
            for name in z.namelist():
                if name not in changes:
                    out.writestr(name, z.read(name))
            for name, data in changes.items():
                out.writestr(name, data)
        result.replace(path)
    print(path)


if __name__ == "__main__":
    main()
