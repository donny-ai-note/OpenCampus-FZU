"""福友阁。局部坐标沿廊桥布置，台面为 +1.14 m，湖面在零点附近。"""
from math import ceil, cos, pi, sin, sqrt

import numpy as np

from models import geo

SITE = geo.Frame(255, -569, 28.6)
ZONE = "27 翠微湖 · 福友阁"
DECK = 1.14


def hip(g, a, b, z, rise, lip, pitch=.235):
    """四坡顶。相邻坡面共用角脊曲线，角部举折随离檐距离衰减。"""
    run = min(a, b)
    for i in range(4):
        w, d = (a, b) if i % 2 == 0 else (b, a)
        t = g.at(0, 0, 90*i)

        def point(x, r, dz=0):
            u = r/run
            corner = max(0., 1.-(w-abs(x))/min(w, 2.35))
            h = z+rise*(.49*u+.51*u*u)+lip*corner**2.2*(1-u)**2
            return x, r-d, h+dz

        # 逐列铺瓦。垂脊两侧按同一方向截止，各条筒瓦的两翼向下收边。
        count = ceil(w/pitch)*2
        xp = np.linspace(-w, w, count+1)
        for j, (x0, x1) in enumerate(zip(xp, xp[1:])):
            def stop(x):
                return min(w-abs(x), run)

            for k in range(4):
                u, v = k/4, (k+1)/4
                p, q = point(x0, u*stop(x0)), point(x1, u*stop(x1))
                r, s = point(x1, v*stop(x1)), point(x0, v*stop(x0))
                if j == 0:
                    t.tri(p, q, r, "deepblue")
                elif j == count-1:
                    t.tri(p, q, s, "deepblue")
                else:
                    t.quad(p, q, r, s, "deepblue")
                if j:
                    for side, m in [(-1, "navyblue"), (1, "slateblue")]:
                        edge = x0+side*.046
                        h = min(stop(edge), stop(x0))
                        t.quad(point(x0, u*h, .052), point(edge, u*h),
                               point(edge, v*h), point(x0, v*h, .052), m)
            t.quad(point(x0, 0, -.14), point(x1, 0, -.14), point(x1, 0), point(x0, 0), "navyblue")
            t.quad(point(x0, 0, -.35), point(x1, 0, -.35),
                   point(x1, 0, -.14), point(x0, 0, -.14), "ivory")
            # 檐下向内收回，避免仰看时穿过挑檐。
            t.quad(point(x1, 0, -.35), point(x0, 0, -.35),
                   (x0*(w-.62)/w, -d+.62, z-.39), (x1*(w-.62)/w, -d+.62, z-.39), "pale")
        ridge = [point(w-h, h, .07) for h in np.linspace(0., run, 10)]
        t.strip(ridge, .19, .16, "navyblue")
        t.rod((w, -d, z+lip-.05), (w+.14, -d-.14, z+lip+.26), .12, "deepblue", 8, .058)
        if i < 2 and w > run:
            t.block(0, -d+run, z+rise, 2*(w-run)+.17, .22, .18, "navyblue")
    g.block(0, 0, z-.413, 2*a-1.225, 2*b-1.225, .14, "ivory")


def rail(g, length):
    n = ceil(length/1.94)
    for i in range(n+1):
        x = length*i/n
        g.block(x, 0, DECK, .235, .235, 1.035, "porcelain")
        g.block(x, 0, DECK+1.035, .252, .252, .057, "ivory")
        if i:
            step = length/n
            g.block(x-step/2, 0, DECK, step-.229, .123, .473, "cloud")
            g.block(x-step/2, 0, DECK+.731, step-.223, .126, .104, "porcelain")
            for off in (-.35, .35):
                g.block(x-step/2+step*off, 0, DECK+.47, .118, .104, .264, "ivory")


def landing(g, width, depth):
    g.block(0, 0, DECK-.34, width-.17, depth-.17, .29, "pale")
    g.block(0, 0, DECK-.106, width, depth, .106, "cloud", cap="paver")
    for u in range(1, ceil(width/1.2)):
        x = -width/2+u*width/ceil(width/1.2)
        g.flat(x-.006, -depth/2, x+.006, depth/2, DECK+.002, "plinth")
    for v in range(1, ceil(depth/1.2)):
        y = -depth/2+v*depth/ceil(depth/1.2)
        g.flat(-width/2, y-.006, width/2, y+.006, DECK+.003, "plinth")
    for y in np.linspace(.52-depth/2, depth/2-.52, ceil(depth/3.85)+1):
        for x in np.linspace(.52-width/2, width/2-.52, ceil(width/4.24)+1):
            g.block(x, y, -.89, .405, .405, DECK+.56, "plinth")
            g.block(x, y, DECK-.53, .63, .63, .22, "pale")


def screens(g, width, floors, bays, attic=False):
    base, top = floors
    h = top-base
    cell = width/bays
    for i in range(bays+1):
        x = i*cell-width*.5
        g.block(x, 0, base, .253, .286, h, "cloud")
        if not i:
            continue
        center = x-cell/2
        low = base+(.08 if attic else h*.344)
        if not attic:
            g.block(center, .03, base, cell-.185, .137, low-base, "wood")
            g.block(center, .057, low, cell-.19, .084, top-low, "warmglass")
        for z in [low, top-.18, low+.22]:
            g.block(center, -.09, z, cell-.17, .103, .086, "bronze")
        for j in range(4):
            t = g.at(center+cell*(j-1.5)/4, -.057)
            b = cell/8-.057
            for sign in (-1, 1):
                t.block(sign*b, 0, base, .063, .108, h, "wood")
                if attic:
                    t.beam((sign*b, 0, low), (-sign*b, 0, top-.14), .052, .056, "wood")
                else:
                    for z in (low+.252, top-.262):
                        t.block(sign*(b-.102), -.034, z-.09, .043, .05, .22, "honey")
                    t.block(sign*(b-.075), -.038, base+.12, .035, .046, low-base-.18, "bronze")
            if not attic:
                t.block(0, -.023, low+.063, .031, .052, top-low-.146, "wood")


def moon_gate(g):
    # 格栅在圆洞处断开，透过门洞可以看到湖面。
    r, h = 1.51, DECK+1.392
    for dy in (-.088, .088):
        g.strip([(r*cos(t), dy, h+r*sin(t)) for t in np.linspace(-1.17, pi+1.17, 43)],
                .097, .136, "wood")
    for x in np.linspace(-2.06, 2.06, 39):
        v = sqrt(max(0., r*r-x*x))
        for lo, hi in [(DECK, h-v), (h+v, 4.463)]:
            if hi > lo:
                g.block(x, 0, lo, .043, .074, hi-lo, "wood")
    for z in np.linspace(DECK+.201, 4.37, 21):
        w = sqrt(max(0., r*r-(z-h)**2))
        for side in (-1, 1):
            g.block(side*(2.08+w)/2, 0, z, 2.08-w, .086, .039, "bronze")
    g.block(0, 0, 4.406, 4.426, .216, .201, "wood")


def gallery(deck, roof, x, y, angle, length, width=3.54, left=2.2, right=2.2):
    d = deck.at(x, y, angle)
    r = roof.at(x, y, angle)
    landing(d.at(length/2, 0), length, width)
    for sign in (-1, 1):
        rail(d.at(left, sign*(width/2-.163)), length-left-right)
        v = sign*(width/2-.405)
        for u in np.linspace(.13, length-.13, ceil(length/3.51)+1):
            d.block(u, v, DECK, .212, .212, 3.132, "cloud")
            d.block(u, v, 3.961, .34, .276, .177, "wood")
        d.block(length/2, v, 4.089, length, .184, .226, "bronze")
    hip(r.at(length/2, 0), length/2+.24, width/2+.34, 4.618, .693, .118, .303)


def generate(scene):
    def group(key, title, building=False):
        return scene.new("OC_Fuyou"+key, ZONE, title, SITE, kind="building" if building else "detail",
                         src="福州大学校园风光、OpenStreetMap 1386307884",
                         check="按湖岸与照片估计层高、窗格与折廊，未经实测")

    body = group("", "福友阁 · 主楼与木格窗", True)
    tiles = group("Tiles", "福友阁 · 青瓦与飞檐")
    deck = group("Deck", "福友阁 · 水榭、台基与白石栏杆")
    passage = group("Gallery", "福友阁 · 折廊与圆洞门")
    canopies = group("Canopies", "福友阁 · 廊桥瓦顶")
    hall = body.at(10, 6.3)
    roof = tiles.at(10, 6.3)
    base = deck.at(10, 6.3)
    landing(base, 15.6, 20.7)
    rail(base.at(-7.63, 10.18), 15.26)
    for sign in (-1, 1):
        rail(base.at(7.63*sign, -7.34, 90), 4.91)
        rail(base.at(7.63*sign, 2.43, 90), 7.75)
        landing(deck.at(10+sign*8.32, 6.3), 3.45, 5.2)
        gate = passage.at(10+sign*8.35, 6.3, 90*sign)
        moon_gate(gate)
        for dx in (-2.17, 2.17):
            gate.block(dx, 0, DECK, .262, .28, 3.55, "cloud")
        hip(roof.at(sign*8, 0), 2.38, 2.75, 4.998, 1.32, .698)
        rail(gate.at(-2.43, -1.498), 4.86)
        for dx in (-2.43, 2.43):
            rail(gate.at(dx, -1.498, 90), 2.2)
    for a, b, base_z, top, bays, cross in [(6.12, 7.68, DECK, 5.48, 4, 5),
                                            (4.84, 5.52, 5.88, 9.06, 3, 4),
                                            (3.43, 3.91, 9.56, 11.16, 3, 3)]:
        hall.block(0, 0, base_z-.06, 2*a, 2*b, .113, "deck")
        for i in range(4):
            width, d, n = (a, b, bays) if i%2 == 0 else (b, a, cross)
            edge = hall.at(0, 0, 90*i).at(0, -d)
            screens(edge, width*2, (base_z, top), n, base_z > 9)
            edge.block(0, -.106, top-.165, 2*width, .347, .177, "wood")
    hip(roof, 7.94, 9.16, 5.775, 1.676, .89)
    hip(roof, 6.21, 6.98, 9.387, 1.418, .405)
    hip(roof, 4.16, 4.62, 11.51, 1.337, .391)
    hip(roof, 2.82, 3.15, 12.54, 1.079, .352)

    gallery(passage, canopies, -47.2, -5.39, 0, 49.54, left=.05, right=.12)
    gallery(passage, canopies, -50.34, -2.48, 90, 10.35, 4.46, .03, .16)
    gallery(passage, canopies, 17.59, -5.39, 0, 11.1, left=.12)
    gallery(passage, canopies, 28.69, -5.39, 90, 5.86)
    gallery(passage, canopies, 28.69, .47, 0, 6.88)
    gallery(passage, canopies, 35.57, .47, 90, 5.93)
    gallery(passage, canopies, 35.57, 6.4, 0, 7.6)
    gallery(passage, canopies, 43.17, 6.4, 90, 22.25, 4.05, right=.16)
    for x, y in [(-49.62, -5.39), (28.69, -5.39), (28.69, .47), (35.57, .47),
                 (35.57, 6.4), (43.17, 6.4)]:
        landing(passage.at(x, y), 4.89, 4.93)
        hip(canopies.at(x, y), 2.861, 2.939, 4.935, 1.531, .486)
        for u in (-2.131, 2.131):
            for v in (-2.131, 2.131):
                passage.block(x+u, y+v, DECK, .237, .237, 3.51, "cloud")
    rail(passage.at(-52.41, 7.687), 4.16)
    rail(passage.at(41.32, 28.49), 3.7)
    # 向南接岸，台阶沿中轴落地。
    landing(deck.at(10, -6.26), 15.6, 4.42)
    landing(deck.at(10, -11.916), 7.11, 6.9)
    for x in (6.61, 13.39):
        rail(deck.at(x, -15.21, 90), 6.92)
    for x in (2.37, 17.63):
        for y, length in [(-8.29, 1.14), (-3.58, 2.54)]:
            rail(deck.at(x, y, 90), length)
    deck.stairs(10, -18.166, 7, 8, .134, .35, DECK-8*.134)
    for x in (2.37, 13.59):
        rail(deck.at(x, -8.29), 4.04)
