"""Merge the expansion into a fresh archive. Never edit the published R4 release in place."""
from collections import Counter
from io import BytesIO
import json
from random import Random
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

import numpy as np
import shapely as sh

from atlas import SOURCE_SHA
from layout import Plan, parts
from r4 import MESH, MODELS, ROOT, sha
from models import make
import teaching


def raw(array):
    buf = BytesIO()
    np.save(buf, array, allow_pickle=False)
    return buf.getvalue()


def read(z, key):
    return np.load(BytesIO(z.read(key+".npy")), allow_pickle=False)


def write_member(archive, name, data):
    # Blender 校验整个 ZIP 的哈希。固定条目时间，避免同一网格隔天重建后无法回写。
    info = ZipInfo(name)
    info.create_system = 3
    archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=1)


def trim_proxies(q, z, rec, mats, changes):
    """Pinned R4 edges.py emits consecutive pads and facades. Keep or drop a full group."""
    key = rec["key"]
    p, m = read(z, key+"_p"), read(z, key+"_m")
    valid = np.ones(len(p), dtype=bool)
    if key == "Out02":
        # One common pad and four schematic courts by the southern sports buildings.
        assert len(p) == 5700 and m[66] == mats.index("paver")
        valid[:66] = False
        removed = 1
    else:
        if key == "Out01":
            pad = m == mats.index("paver")
            starts = np.flatnonzero(pad & ~np.roll(pad, 1))
            assert len(starts) == 80 and starts[0] == 0
        else:
            cut = np.flatnonzero(m == mats.index("gravel"))[-1]+4
            assert cut % 8 == (len(p)-cut) % 12 == 0
            starts = np.r_[np.arange(0, cut, 8), np.arange(cut, len(p), 12)]
        margin = q.clear.buffer(11) if key == "Out04" else q.clear
        removed = 0
        for i, j in zip(starts, [*starts[1:], len(p)]):
            pts = p[i:i+6, :, :2].reshape(-1, 2)
            if pts[:, 0].min() > 690 or pts[:, 0].max() < -1020 or pts[:, 1].min() > 25 or pts[:, 1].max() < -1160:
                continue
            if margin.intersects(sh.MultiPoint(pts).convex_hull):
                valid[i:j] = False
                removed += 1
    if removed:
        p, m = p[valid], m[valid]
        changes[key+"_p.npy"] = raw(p)
        changes[key+"_m.npy"] = raw(m)
        lo, hi = p.min(axis=(0, 1)), p.max(axis=(0, 1))
        rec.update(low=lo.tolist(), high=hi.tolist(), count=len(p), dims=(hi-lo).round(3).tolist())
        rec["props"]["check"] += " OpenCampus 已移除扩建区重叠补景。"
    return removed


def trim_medians(q, z, rec, changes):
    """Cut previously raised planting strips at the edge of the new ground, including
    triangles spanning several hundred metres. Keep the original geometry outside."""
    key = rec["key"]
    p, m = read(z, key+"_p"), read(z, key+"_m")
    xy = p[:, :, :2]
    cut = sh.set_precision(q.ground.buffer(-.1), 0.)
    sh.prepare(cut)
    ids = np.flatnonzero((p[:, :, 2].max(axis=1) > .04) & (xy[:, :, 1].min(axis=1) < 30))
    shapes = sh.convex_hull(sh.polygons(xy[ids]))
    hit = ids[sh.intersects(cut, shapes)]
    keep = np.ones(len(m), dtype=bool)
    keep[hit] = False
    extra, indices = [], []
    for i in hit:
        low, high = p[i, :, 2].min(), p[i, :, 2].max()
        if low == high:
            poly = sh.Polygon(xy[i]).buffer(0).difference(cut)
            for tri in sh.constrained_delaunay_triangles(poly).geoms:
                a, b, c = list(sh.orient_polygons(tri).exterior.coords)[:3]
                extra.append([(*a, high), (*b, high), (*c, high), (*c, high)])
                indices.append(m[i])
        else:
            assert np.allclose(xy[i, 0], xy[i, 3]) and np.allclose(xy[i, 1], xy[i, 2])
            line = sh.LineString(xy[i, :2])
            for seg in parts(line.difference(cut)):
                if seg.length < .001:
                    continue
                a, b = seg.coords[0], seg.coords[-1]
                extra.append([(*a, low), (*b, low), (*b, high), (*a, high)])
                indices.append(m[i])
    p = np.concatenate([p[keep], np.asarray(extra, dtype=p.dtype)])
    m = np.concatenate([m[keep], np.asarray(indices, dtype=m.dtype)])
    changes[key+"_p.npy"] = raw(p)
    changes[key+"_m.npy"] = raw(m)
    lo, hi = p.min(axis=(0, 1)), p.max(axis=(0, 1))
    rec.update(low=lo.tolist(), high=hi.tolist(), count=len(m), dims=(hi-lo).round(3).tolist())
    return len(hit)


def avenues(q):
    """Pair crown and branch rows for each new tree in the native instance format."""
    rng = Random(226)
    rows = {f"camphor{i}": [] for i in range(7)}
    forbidden = sh.union_all([q.occupied.buffer(4.5), q.road.buffer(2.1), q.walk.buffer(.5)])
    sh.prepare(forbidden)
    taken = []
    for region in (q.road.buffer(4.3), q.play.buffer(5.3), q.built.buffer(6.2), q.water.buffer(5.2)):
        for ring in parts(region.boundary):
            n = int(ring.length / 8.4)
            for i in range(n):
                point = ring.interpolate((i+rng.uniform(.2, .8))/n, normalized=True)
                if not q.ground.contains(point) or forbidden.intersects(point):
                    continue
                x, y = point.coords[0]
                if any((u-x)**2 + (v-y)**2 < 40 for u, v in taken):
                    continue
                taken.append((x, y))
                s = rng.uniform(.55, .91)
                rows[rng.choice(list(rows))].append([x, y, .016, rng.uniform(0, 360), s, s,
                                                      s*rng.uniform(1, 1.21), rng.uniform(0, 1000)])
    return rows


def update_instances(q, z, objects, changes):
    new = avenues(q)
    removed = Counter()
    areas = {"trees": q.clear, "town": q.clear.buffer(22), "canopies": q.clear.buffer(9),
             "fixtures": q.occupied.buffer(.5)}
    for region in areas.values():
        sh.prepare(region)
    for rec in objects:
        key = rec["key"]
        if not rec["instances"] or rec["anim"]:
            continue
        if key in teaching.STUDENTS:
            rows = read(z, key+"_i")
            changes[key+"_i.npy"] = raw(np.vstack((rows, teaching.STUDENTS[key]), dtype=rows.dtype))
            rec["instances"] += 1
            continue
        if key.startswith("Cn"):
            category = "town"
        elif key.startswith("Crown"):
            category = "canopies"
        elif rec["zone"].startswith("16 植物"):
            category = "trees"
        elif key in ("Lantern", "Litterbin", "Grate", "Manhole"):
            category = "fixtures"
        else:
            continue
        rows = read(z, key+"_i")
        mask = sh.intersects_xy(areas[category], rows[:, 0], rows[:, 1])
        add = new.get(key.removesuffix("_end"), [])
        if not mask.any() and not add:
            continue
        removed[category] += int(mask.sum())
        rows = rows[~mask]
        if add:
            rows = np.vstack([rows, np.array(add, dtype=rows.dtype)])
        if not len(rows):
            raise ValueError(f"Empty prototype {key}")
        rec["instances"] = len(rows)
        changes[key+"_i.npy"] = raw(rows)
    return dict(removed_instance_rows=dict(removed), planted_trees=sum(map(len, new.values())))


def merge(q, src, path):
    changes = {}
    tmp = path.with_suffix(".partial")
    with ZipFile(src) as base, ZipFile(MODELS/"additions.zip") as ext, ZipFile(MODELS/"teaching.zip") as hall:
        archives = (base, ext, hall)
        doc, extra, details = [json.loads(z.read("scene.json")) for z in archives]
        assert doc["materials"] == extra["materials"] == details["materials"]
        assert doc["units"] == extra["units"] == details["units"] == "m"
        names = Counter(name for z in archives for name in z.namelist() if name != "scene.json")
        assert max(names.values()) == 1
        mats = [m[0] for m in doc["materials"]]
        sh.prepare(q.clear)
        medians = next(r for r in doc["objects"] if r["key"] == "Rd02")
        clipped = trim_medians(q, base, medians, changes)
        removed = {rec["key"]: trim_proxies(q, base, rec, mats, changes)
                   for rec in doc["objects"] if rec["key"] in ("Out01", "Out02", "Out04")}
        stats = update_instances(q, base, doc["objects"], changes)
        stats["clipped_median_faces"] = clipped
        stats["removed_backdrop_groups"] = removed
        added = extra["objects"] + details["objects"]
        doc["objects"].extend(added)
        doc["info"]["OpenCampus"] = dict(
            credit="LILTJAYGOIN R4 CC BY 4.0, © OpenStreetMap contributors ODbL 1.0, OpenCampus-FZU",
            objects_added=len(added), faces_added=sum(r["count"] for r in added), **stats)
        with ZipFile(tmp, "w") as out:
            for archive in archives:
                for filename in archive.namelist():
                    if filename != "scene.json":
                        write_member(out, filename, changes[filename] if filename in changes else archive.read(filename))
            write_member(out, "scene.json", json.dumps(doc, ensure_ascii=False, indent=1).encode())
    tmp.replace(path)
    # The published expansion inventory describes Qishan-extension.blend alone.
    return dict(objects_added=len(extra["objects"]), faces_added=sum(r["count"] for r in extra["objects"]), **stats)


def build(path):
    src = MODELS/(MESH+".zip")
    if sha(src) != SOURCE_SHA:
        raise ValueError("R4 source checksum mismatch")
    q = Plan()
    make(q).save("additions")
    teaching.make().save("teaching")
    return q, merge(q, src, path)


def main():
    q, stats = build(MODELS/"opencampus.zip")
    report = dict(attribution="© OpenStreetMap contributors, ODbL 1.0; R4 by LILTJAYGOIN, CC BY 4.0",
                  **q.listing(), **stats)
    (ROOT/"data/expansion.json").write_text(json.dumps(report, indent=2, ensure_ascii=False)+"\n", encoding="utf8")
    print(stats)


if __name__ == "__main__":
    main()
