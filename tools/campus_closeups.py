"""Editable close-up layers for the Siqin campus. Geometry is in metres.

Use the openings actually present in the reference mesh, including staggered
windows and recesses. Finishes, profiles and fixings are visual estimates.
"""
import json
from math import atan2, degrees, sin, cos, tau
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import numpy as np

from expand import raw, read, write_member
from siqin_details import geo, LIB, LID, MODELS

ZONE = "26 建筑近景"
SOURCE = "opencampus-siqin.zip"
OUTPUT = "opencampus-cinema.zip"


def part(scene, key, title, frame=None):
    return scene.new("OC_Film" + key, ZONE, title, frame, kind="detail",
                     src="OpenCampus-FZU · 思勤湖精修网格与 R4 建筑分格",
                     check="收边、挂件、板缝等细部按既有开口和比例推定，未经现场测量")


def edge_frame(mesh, a, b):
    delta = b-a
    return mesh.at(*a[:2], degrees(atan2(delta[1], delta[0])), a[2])


def jinjiang(scene, source, key):
    # 以 R4 窗台的外沿和窗楣配对。错层空中厅、实墙和裙房缺窗跨自然跳过。
    faces = read(source, key+"_p").astype("f8")
    mat = read(source, key+"_m")
    faces = faces[mat == geo.colors["silver"]]
    length = np.linalg.norm(faces[:, 1]-faces[:, 0], axis=1)
    height = faces[:, 2, 2]-faces[:, 0, 2]
    mask = (length > .42) & (length < 1.8) & (faces[:, 0, 2] > 11)
    sills = faces[mask & (abs(height-.058) < .0001)]
    tops = faces[mask & (abs(height-.036) < .0001)]
    g = part(scene, key, "晋江楼 · "+("主楼" if key == "J01" else "裙房")+"窗套、上口泛水与滴水边")
    centres = tops[:, :2].mean(axis=1)
    total = 0
    for sill in sills:
        a, b = sill[:2]
        middle = (a+b)/2
        offset = centres-middle
        ok = (np.linalg.norm(offset[:, :2], axis=1) < .075)
        ok &= (offset[:, 2] > 1.96) & (offset[:, 2] < 2.45)
        matches = np.flatnonzero(ok)
        if len(matches) != 1:
            continue
        head = tops[matches[0]]
        f = edge_frame(g, a, b)
        span, top = np.linalg.norm(b-a), head[0, 2]-a[2]
        # 原窗扇有外推开合。外包口落在洞外，留出向外开启的空间。
        for x in (.011, span-.024):
            f.block(x, .034, .061, .048, .158, top-.058, "porcelain")
            f.block(x, -.047, .066, .037, .027, top-.066, "silver")
        f.box(-.047, -.122, -.029, span+.047, .095, .011, "grayframe", cap="silver")
        f.block(span/2, -.113, -.069, span+.094, .024, .044, "metal")
        f.box(-.049, -.118, top+.001, span+.045, .092, top+.074, "whiteframe", cap="silver")
        f.block(span/2, -.108, top-.02, span+.093, .034, .03, "alloy")
        total += 1
    if total != len(sills) or not total:
        raise ValueError(f"{key}: {total} window heads for {len(sills)} sills")
    return total


def crown(scene):
    from jinjiang import W, X, Y, D, rows
    from modules import sides
    frame = geo.base(690, 598, 16.38).at(7., -4.34)
    g = part(scene, "Crown", "晋江楼 · 退台压顶、坡屋面折边与机房板缝", frame)
    for i, (wall, length) in enumerate(sides(g, W, D)):
        for _, hi, _, _ in rows:
            # 塔楼两侧的实墙在中间层有退让。只处理完整的连续水平边。
            if hi == rows[-1][1]:
                continue
            if hi == rows[1][1] and i in (0, 1):
                continue
            wall.box(.018, -.057, hi-.147, length-.018, .047, hi-.042, "grayframe")
            wall.box(.008, -.091, hi-.057, length-.008, .203, hi+.01, "porcelain", cap="alloy")
            for x in np.linspace(.12, length-.12, 17):
                wall.block(x, -.066, hi-.144, .022, .019, .091, "steel")
    for x in np.linspace(-X+.54, X-.54, 31):
        g.block(x, -Y-.3, 96.625, .025, .05, 1.63, "silvergrey")
    g.block(0, -Y-.323, 96.594, W+.087, .138, .052, "grayframe")
    g.block(0, -Y-.28, 98.24, W+.184, .281, .063, "whiteframe", cap="coping")
    for sign in [-1, 1]:
        end = -Y-.16
        tail = Y+.11
        def edge(y):
            return (sign*(X+.107), y, 98.182-(y+Y+.11)*11.506/(D+.31))
        g.beam(edge(end), edge(tail), .143, .121, "coping")
        for y in np.linspace(-Y+.1, Y-.1, 24):
            x, y, z = edge(y)
            g.block(x, y, z-1.55, .017, .026, 1.512, "silvergrey")
    for x in np.linspace(-5.45, 5.99, 12):
        g.block(x, -Y+2.21, 88.708, .031, .053, 7.85, "garnet")
    for z in (89.13, 92.66, 96.35):
        g.block(.27, -Y+2.188, z, 11.72, .094, .047, "garnet")


def teaching(scene):
    from midcourt import F, C, Z
    g = part(scene, "T04", "中楼 · 西门厅分隔缝、帷幕压盖与檐底灯座", F)
    wall = g.at(-25.58, C, -90)
    for side in (-1, 1):
        x = side*10.294
        wall.block(x, -2.399, Z-.055, 1.204, .153, .369, "granite", cap="stone")
        for z in np.arange(Z+.59, 22.8, .78):
            wall.block(x, -2.378, z, .978, .024, .023, "libshadow")
        for u in (-.492, .492):
            wall.block(x+u, -2.366, Z+.34, .041, .092, 18.954, "stone")
    for z in (9.401, 13.246, 16.902):
        y = -.586 if z < 10 else -.396
        wall.block(0, y-.051, z, 19.502, .131, .071, "topframe", cap="silvergrey")
        for x in np.linspace(-9.4, 9.4, 16):
            wall.block(x, y-.013, z+.071, .025, .041, .284, "libshadow")
    for x in np.arange(-8.95, 9.3, 1.289):
        wall.block(x, -.656, 9.85, .088, .03, 7.52, "stone")
        for z in (10.06, 13.487, 17.113):
            wall.block(x, -.67, z, .134, .035, .055, "alloy")
    for x in (-24.14, -19.362, -14.332):
        for y in (-4.428, 1.963, 8.512):
            g.tube(x, y, 8.934, 8.958, .215, "steel", 20)
            g.tube(x, y, 8.925, 8.935, .168, "light", 20)
        for y in np.linspace(-7.91, 11.96, 14):
            g.block(x, y, 9.031, .318, .044, .029, "alloy")


def coping(scene, source, key):
    # 虚拟摄影机从弧形教学区上空掠过。只沿原有楼顶的长条水平压顶加折边。
    p = read(source, key+"_p").astype("f8")
    m = read(source, key+"_m")
    v, u = p[:, 1]-p[:, 0], p[:, 3]-p[:, 0]
    width, depth = np.linalg.norm(v, axis=1), np.linalg.norm(u, axis=1)
    mask = (np.cross(v, u)[:, 2] > 0) & (np.ptp(p[:, :, 2], axis=1) < .0001)
    mask &= (np.maximum(width, depth) > 6.) & (np.minimum(width, depth) > .22)
    mask &= (np.minimum(width, depth) < .86)
    mask &= np.linalg.norm(p[:, 1]+p[:, 3]-p[:, 0]-p[:, 2], axis=1) < .0002
    roof = {'T06': 21.46, 'T07': 21.46, 'J02': 21.1}.get(key, 23.32)
    mask &= p[:, 0, 2] > roof
    mask &= np.isin(m, [geo.colors[s] for s in ("pale", "eave", "coping", "stone", "ivory", "new")])
    g = part(scene, key+"Roof", key+" · 屋面包边与伸缩节")
    for quad in p[mask]:
        if np.linalg.norm(quad[1]-quad[0]) < np.linalg.norm(quad[3]-quad[0]):
            quad = np.roll(quad, -1, axis=0)
        a, b, c, d = quad
        f = edge_frame(g, a, b)
        w, depth = np.linalg.norm(b-a), np.linalg.norm(d-a)
        f.box(.14, -.044, -.044, w-.14, depth+.044, .031, "topframe", cap="coping")
        for pos in np.arange(1.54, w-.22, 2.97):
            f.box(pos-.035, -.058, -.047, pos+.035, depth+.058, .048, "silvergrey")
    return int(mask.sum())


def clock(scene):
    # 钟面不加数字或新刻度。背板与包边固定在石墙上，手针仍可单独调时。
    hub = LIB.at(0, 55.86, -45.64)
    g = part(scene, "L04", "钟楼 · 时标侧壁、轮毂压圈与石板转角", hub)
    for i in range(4):
        w, d = (4.47, 4.217) if i%2 else (4.217, 4.47)
        wall = g.at(0, 0, i*90).at(0, -d)
        face = wall.at(0, -.107, z=41.248)
        for k in range(12):
            a = tau*k/12
            sn, cs = sin(a), cos(a)
            ri = 1.211 if not k%3 else 1.311
            # 层叠的深色时标露出一圈金属切面。
            face.beam(((ri-.032)*sn, -.042, (ri-.032)*cs),
                      (1.889*sn, -.042, 1.889*cs), .079, .166, "topframe")
            for radius in (ri+.077, 1.778):
                x, z = radius*sn, radius*cs
                face.rod((x, -.119, z), (x, -.135, z), .018, "brassLetters", 8)
        face.rod((0, -.29, 0), (0, -.309, 0), .088, "ink", 24)
        face.rod((0, -.309, 0), (0, -.328, 0), .059, "brassLetters", 18)
        for k in range(8):
            a = tau*k/8
            x, z = .15*sin(a), .15*cos(a)
            face.rod((x, -.238, z), (x, -.258, z), .019, "alloy", 8)
        for sign in (-1, 1):
            wall.block(sign*(w-.044), -.024, 34.13, .088, .077, 10.57, "libshadow")
        wall.block(0, -.086, 44.62, 2*w+.118, .187, .086, "granite", cap="stone")


def atrium(scene):
    # 东侧入口。两段踏步、上行通道及天桥边板与 R4 readingroom 的坐标对应。
    g = part(scene, "L03", "图书馆 · 连廊板缝、托架、栏杆立柱和底灯", LIB.at(53.349, 5.596, 90.753))
    fascia = 20.913-1.879
    for j in range(12):
        x = -8.711+j*1.258
        g.block(x, fascia-.184, 8.963, 1.224, .04, .088, "slab", cap="stone")
        g.block(x, fascia-.195, 10.297, 1.224, .055, .066, "stone", cap="alloy")
        for dx in (-.53, .53):
            for h in (9.169, 10.192):
                g.rod((x+dx, fascia-.167, h), (x+dx, fascia-.2, h), .024, "metal", 8)
        if j:
            g.block(x-.629, fascia-.173, 8.955, .032, .056, 1.423, "topframe")
    g.block(-1.77, fascia-.21, 8.867, 15.103, .134, .064, "iron", cap="alloy")
    for x in (-7.21, -4.434, -1.658, 1.118, 3.894):
        g.block(x, fascia-.018, 8.284, .155, .284, .603, "steel")
        g.block(x, fascia-.178, 8.515, .114, .052, .25, "metal")
    for side in (-1, 1):
        for y0, y1, lo, hi, n in [(0, 5.492, .086, 2.439, 16), (9.951, 14.976, 2.439, 4.552, 15)]:
            for t in np.linspace(.04, .96, 5):
                y = y0+t*(y1-y0)
                z = lo+(hi-lo)*(t+1/n)+.535
                g.block(side*4.536, y, z, .225, .165, .084, "topframe", cap="alloy")
                for dx in (-.073, .073):
                    g.tube(side*4.536+dx, y, z+.08, z+.112, .016, "steel", 6)


def stacks(scene):
    from northstacks import anchor, cuts, D, wingtip
    # 北馆入口一侧的墙板。绕开两列竖窗，使深色窄窗从楼梯上仍看得见。
    a, b = wingtip()[2:4]
    length = np.linalg.norm(np.subtract(b, a))
    g = part(scene, "L02", "图书馆 · 北馆内院石材分缝和窄窗侧壁", LIB.at(*a, geo.direction(a, b)))
    for x in (8.29, length-8.29):
        for j in range(4):
            z = j*4.52+.42
            for sign in (-1, 1):
                g.block(x+.688*sign, -.118, z+.571, .08, .269, 3.454, "libshadow")
                g.block(x+.713*sign, -.232, z+.544, .129, .089, 3.537, "granite", cap="stone")
            g.block(x, -.156, z+3.953, 1.553, .348, .092, "granite", cap="metal")
    left, right = 8.29, length-8.29
    rng = np.random.default_rng(317)
    for lo, hi in ((.048, left-.814), (left+.814, right-.814), (right+.814, length-.045)):
        edges = np.linspace(lo, hi, 1+round((hi-lo)/1.25))
        for j in range(4):
            for row in range(6):
                z = j*4.52+.42+.241+row*.753
                for x0, x1 in zip(edges, edges[1:]):
                    mat = "slab" if rng.random() < .08 else "lib"
                    g.box(x0+.009, -.044, z, x1-.009, -.014, z+(.599 if row == 5 else .732),
                          mat, faces=(0, 1, 3, 4, 5))
    # 各跨顶部有两条既有压边。加装内退的倾斜叶片及固定片，保留开启扇。
    a, b = (1.971, -67.469), (66.081, -1.88)
    span = np.linalg.norm(np.subtract(b, a))
    stations = span/2+np.arange(-4, 5)*7.516
    south = LIB.at(*a, geo.direction(a, b))
    for key, label, frame, grid, y, levels in [
            ("South", "南馆", south, stations, -2.35, range(5)),
            ("North", "北馆", anchor(), cuts, D-2.7, range(1, 4))]:
        frame = part(scene, key, label+" · 斜百叶、窗间立梃和连接片", frame)
        for x0, x1 in zip(grid, grid[1:]):
            mid = (x0+x1)/2
            for j in levels:
                z = j*4.52+.42
                for a, b in [(x0+.492, mid-.301), (mid+.301, x1-.492)]:
                    for dz in (3.931, 4.026, 4.12):
                        frame.quad((a, y+.629, z+dz-.059), (b, y+.629, z+dz-.059),
                                   (b, y+.82, z+dz+.009), (a, y+.82, z+dz+.009), "alloy")
                    frame.block((a+b)/2, y+.739, z+3.893, .054, .236, .255, "steel")
                for side in (-1, 1):
                    x = mid+.254*side
                    frame.block(x, y+.214, z+.039, .051, .065, 4.413, "libshadow")
                    frame.block(x, y+.203, z+.194, .073, .11, .124, "granite", cap="alloy")


def skylight(scene):
    x, y, z, a, b, angle = LID
    g = part(scene, "Rooflight", "图书馆 · 采光顶检修轨、支座与走线槽", LIB.at(x, y, angle))
    # 对齐现有 20 × 20 玻璃格架，每四跨做承重点，排水坡保持 1.3%。
    for sign in (-1, 1):
        offset = sign*(a+.14)
        for j, yy in enumerate(np.linspace(-b, b, 21)):
            h = z-.013*yy
            g.block(offset, yy, h+.059, .22, .151, .142, "steel")
            if not j%4:
                g.block(offset, yy, h+.201, .287, .197, .046, "alloy")
                for dx in (-.089, .089):
                    g.tube(offset+dx, yy, h+.24, h+.285, .024, "metal", 6)
        for dz, width, height, material in [(.217, .088, .062, "metal"), (.266, .143, .041, "silver")]:
            g.beam((offset, -b, z+.013*b+dz), (offset, b, z-.013*b+dz), width, height, material)
    for i in (-6, -2, 2, 6):
        x = i*a/10
        g.beam((x, -b, z+.013*b+.097), (x, b, z-.013*b+.097), .123, .074, "metal")
        g.beam((x, -b, z+.013*b+.143), (x, b, z-.013*b+.143), .152, .029, "coping")


def generate(source):
    scene = geo.Scene()
    counts = {key: jinjiang(scene, source, key) for key in ("J01", "J02")}
    crown(scene)
    teaching(scene)
    roofs = {key: coping(scene, source, key) for key in
             ("T01", "T02", "T03", "T04", "T05", "T06", "T07", "J02")}
    clock(scene)
    atrium(scene)
    stacks(scene)
    skylight(scene)
    return scene, dict(window_openings=counts, roof_edges=roofs)


def extend(base, output, prerequisite, layer, generator):
    """Append static batches without re-encoding any source mesh or instance array."""
    if output.exists():
        raise FileExistsError(output)
    with ZipFile(base) as src, TemporaryDirectory(dir=output.parent) as tmp:
        doc = json.loads(src.read("scene.json"))
        if doc["units"] != "m" or prerequisite not in doc["info"]["OpenCampus"]:
            raise ValueError(f"Expected the {prerequisite} mesh in metres")
        if any(geo.colors[row[0]] != i for i, row in enumerate(doc["materials"])):
            raise ValueError("Material palette mismatch")
        scene, stats = generator(src)
        ids = {row["key"] for row in doc["objects"]}
        total = 0
        result = Path(tmp)/output.name
        with ZipFile(result, "w") as dest:
            for name in src.namelist():
                if name != "scene.json":
                    write_member(dest, name, src.read(name))
            for key, mesh in scene.mesh.items():
                p, m = mesh.asarray()
                if (key in ids or not len(p) or len(p) != len(m) or not np.isfinite(p).all()
                        or m.max() >= len(doc["materials"])):
                    raise ValueError(f"Invalid layer {key}")
                lo, hi = p.min(axis=(0, 1)), p.max(axis=(0, 1))
                doc["objects"].append(dict(key=key, name=mesh.name, zone=mesh.zone, props=mesh.meta,
                                           count=len(p), dims=(hi-lo).round(3).tolist(),
                                           low=lo.tolist(), high=hi.tolist(), instances=0, anim=[]))
                write_member(dest, key+"_p.npy", raw(p))
                write_member(dest, key+"_m.npy", raw(m))
                total += len(p)
        stats.update(new_meshes=len(scene.mesh), new_faces=total)
        doc["info"]["OpenCampus"][layer] = stats
        with ZipFile(result, "a") as dest:
            write_member(dest, "scene.json", json.dumps(doc, ensure_ascii=False, indent=1, allow_nan=False).encode())
        result.replace(output)
    print(output, stats, flush=True)


def build(base=MODELS/SOURCE, output=MODELS/OUTPUT):
    extend(base, output, "siqin", "closeups", generate)


if __name__ == "__main__":
    build()
