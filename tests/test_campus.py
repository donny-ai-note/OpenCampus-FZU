"""Offline plan checks, plus binary checks when both local mesh archives exist."""
from collections import Counter
import csv
from io import BytesIO
import json
from pathlib import Path
import sys
import unittest
from zipfile import ZipFile

import numpy as np
import shapely as sh

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"tools"))
from atlas import SOURCE_SHA
from layout import Plan, FIELD, TRACK, PENDING
from r4 import MODELS, MESH, ROOT, sha


class Geodata(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan = Plan()

    def test_source_inventory(self):
        q = self.plan
        self.assertEqual(len(q.original), 84)
        self.assertEqual(Counter(f.layer for f in q.ways.values()),
                         dict(boundary=2, building=72, water=5, sport=41, road=182))
        self.assertEqual(len(q.site.geoms), 2)
        self.assertEqual(len(q.fit["anchors"]), 14)
        self.assertAlmostEqual(q.fit["rmse_m"], 6.04, places=2)
        self.assertTrue(all(f.geom.is_valid for f in q.ways.values()))

    def test_building_register(self):
        with (ROOT/"data/buildings.csv").open(encoding="utf-8-sig", newline="") as f:
            rows = list(csv.DictReader(f))
        ids = {r["索引"] for r in rows}
        self.assertEqual(len(ids), len(rows))
        self.assertEqual({r["索引"] for r in rows if "楼表" in r["来源索引"].split()},
                         {f"B{n:03}" for n in range(1, 140)})
        objects = {k for r in rows for k in r["对应或候选对象"].split()}
        self.assertTrue(self.plan.original.keys() <= objects)
        self.assertTrue({f"FZU_{b.key}" for b in self.plan.blocks} <= objects)
        with (ROOT/"data/footprints.csv").open(encoding="utf-8-sig", newline="") as f:
            ways = list(csv.DictReader(f))
        self.assertCountEqual([int(r["OSM编号"]) for r in ways],
                              [w.id for w in self.plan.ways.values() if w.layer == "building"])
        for r in ways:
            self.assertTrue(r["清单索引"] and set(r["清单索引"].split()) <= ids, r)

    def test_separation(self):
        q = self.plan
        self.assertTrue(q.site.covers(q.occupied))
        self.assertTrue(q.ground.covers(q.occupied))
        self.assertTrue(q.ground.disjoint(sh.union_all(list(q.original.values()))))
        self.assertTrue(q.ground.disjoint(sh.from_wkt(q.base["focus"])))
        self.assertTrue(q.occupied.disjoint(sh.from_wkt(q.base["hill"])))
        self.assertTrue(q.road.disjoint(q.occupied))
        self.assertAlmostEqual(sum(b.geom.area for b in q.blocks), q.built.area)
        self.assertAlmostEqual(q.occupied.area, q.play.area+q.water.area+q.built.area)
        self.assertTrue(q.ways[TRACK].geom.covers(q.ways[FIELD].geom))

    def test_traceable_estimates(self):
        q = self.plan
        report = json.loads((ROOT/"data/expansion.json").read_text(encoding="utf8"))
        rows = q.listing()
        for key in ("registration", "buildings", "road_segments", "sport", "water", "low_overlap_review"):
            self.assertEqual(rows[key], report[key])
        self.assertEqual(len(q.blocks), 32)
        self.assertEqual(sum(b.measured_tag for b in q.blocks), 14)
        self.assertEqual(len(q.pitches), 38)
        self.assertEqual(len(q.road_ids), 87)
        self.assertEqual(len(q.ponds), 2)
        self.assertFalse(set(PENDING) & {b.key for b in q.blocks})
        questionable = next(b for b in q.blocks if b.key == 1386300563)
        self.assertEqual((questionable.levels, questionable.measured_tag), (6, False))
        self.assertEqual([b.label for b in q.blocks[:12]], [f"{i}号楼" for i in range(52, 64)])


REF = MODELS/(MESH+".zip")
OUTPUT = MODELS/"opencampus.zip"


@unittest.skipUnless(all((MODELS/f"opencampus-{v}.zip").exists() for v in ("siqin", "cinema")),
                     "requires tools/campus_closeups.py")
class Closeups(unittest.TestCase):
    def test_closeup_layers(self):
        with ZipFile(MODELS/"opencampus-siqin.zip") as src, ZipFile(MODELS/"opencampus-cinema.zip") as dest:
            before, after = [json.loads(z.read("scene.json")) for z in (src, dest)]
            self.assertEqual(before["materials"], after["materials"])
            self.assertEqual(before["objects"], after["objects"][:len(before["objects"])])
            for entry in src.infolist():
                if entry.filename != "scene.json":
                    self.assertEqual(entry.CRC, dest.getinfo(entry.filename).CRC, entry.filename)
            layers = after["objects"][len(before["objects"]):]
            keys = {r["key"] for r in layers}
            self.assertEqual(len(keys), len(layers))
            self.assertTrue(keys.isdisjoint(o["key"] for o in before["objects"]))
            self.assertTrue({"OC_FilmJ01", "OC_FilmJ02", "OC_FilmL03", "OC_FilmL04", "OC_FilmT04"} <= keys)
            self.assertTrue({f"OC_FilmT{i:02d}Roof" for i in range(1, 8)} <= keys)
            stats = after["info"]["OpenCampus"]["closeups"]
            self.assertEqual(len(layers), stats["new_meshes"])
            self.assertEqual(sum(r["count"] for r in layers), stats["new_faces"])
            self.assertEqual(stats["window_openings"], {"J01": 628, "J02": 408})
            for row in layers:
                key = row["key"]
                self.assertEqual(row["zone"], "26 建筑近景")
                self.assertEqual(row["props"]["kind"], "detail")
                p, m = (np.load(BytesIO(dest.read(key+suffix)), allow_pickle=False)
                        for suffix in ("_p.npy", "_m.npy"))
                self.assertEqual(p.shape, (row["count"], 4, 3))
                self.assertEqual(m.shape, (len(p),))
                self.assertTrue(np.isfinite(p).all())
                self.assertLess(int(m.max()), len(after["materials"]))
                cross = np.cross(p[:, 1]-p[:, 0], p[:, 2]-p[:, 0])
                self.assertGreater(np.linalg.norm(cross, axis=1).min(), 1e-7, key)
                corners = np.rint(p*10000).astype("i4").view("V12").reshape(-1, 4)
                self.assertEqual(len(np.unique(np.sort(corners), axis=0)), len(p), key)


@unittest.skipUnless(all((MODELS/f"opencampus-{v}.zip").exists() for v in ("cinema", "landmarks")),
                     "requires tools/landmarks.py")
class Landmarks(unittest.TestCase):
    def test_landmark_layers(self):
        with ZipFile(MODELS/"opencampus-cinema.zip") as src, ZipFile(MODELS/"opencampus-landmarks.zip") as out:
            before, after = [json.loads(z.read("scene.json")) for z in (src, out)]
            n = len(before["objects"])
            self.assertEqual(before["objects"], after["objects"][:n])
            for entry in src.infolist():
                if entry.filename != "scene.json":
                    self.assertEqual(entry.CRC, out.getinfo(entry.filename).CRC, entry.filename)
            layers = after["objects"][n:]
            stats = after["info"]["OpenCampus"]["landmarks"]
            self.assertEqual(stats["new_meshes"], len(layers))
            self.assertEqual(stats["new_faces"], sum(r["count"] for r in layers))
            self.assertEqual({r["key"] for r in layers if r["props"]["kind"] == "building"},
                             {"OC_Fuyou", "OC_Honghui"})
            self.assertEqual(Counter(r["zone"][:2] for r in layers), {"27": 5, "28": 4, "29": 2})
            self.assertGreater(stats["hour_faces"], 1000)
            self.assertGreater(stats["inscription_faces"], 1000)
            for row in layers:
                key = row["key"]
                p, m = (np.load(BytesIO(out.read(key+s)), allow_pickle=False) for s in ("_p.npy", "_m.npy"))
                self.assertEqual(p.shape, (row["count"], 4, 3))
                self.assertTrue(np.isfinite(p).all())
                self.assertEqual(m.shape, (len(p),))
                self.assertLess(m.max(), len(after["materials"]))
                cross = np.cross(p[:, 1]-p[:, 0], p[:, 2]-p[:, 0])
                self.assertGreater(np.linalg.norm(cross, axis=1).min(), 1e-7, key)
                corners = np.rint(p*10000).astype("i4").view("V12").reshape(-1, 4)
                self.assertEqual(len(np.unique(np.sort(corners), axis=0)), len(p), key)
                if key == "OC_FuyouDeck":
                    self.assertLess(p[:, :, 2].min(), 0)
                if key == "OC_Honghui":
                    self.assertFalse(Plan().road.intersects(sh.multipoints(p[:, :, :2].reshape(-1, 2)).convex_hull))


@unittest.skipUnless(OUTPUT.exists() and REF.exists(), "local archive checks require tools/expand.py")
class Archive(unittest.TestCase):
    @unittest.skipUnless((MODELS/"opencampus-siqin.zip").exists(), "requires tools/siqin_details.py")
    def test_siqin(self):
        with ZipFile(OUTPUT) as a, ZipFile(MODELS/"opencampus-siqin.zip") as b:
            base, refined = [json.loads(z.read("scene.json")) for z in (a, b)]
            old, new = [{r["key"]: r for r in doc["objects"]} for doc in (base, refined)]
            self.assertEqual(len(new), len(refined["objects"]))
            self.assertTrue(old.keys() <= new.keys())
            self.assertEqual(base["materials"], refined["materials"])
            self.assertEqual(old["L04"]["count"] - new["L04"]["count"], 48)
            stats = refined["info"]["OpenCampus"]["siqin"]
            added = new.keys()-old.keys()
            self.assertEqual(len(added), stats["new_meshes"])
            self.assertEqual(sum(new[key]["count"] for key in added), stats["new_faces"])
            self.assertTrue({"OC_Dial", "OC_DeckN", "OC_DeckS", "OC_Lid", "OC_Bank", "OC_Dorm"} <= new.keys())
            for i in range(4):
                h, m = (new[f"OC_Clock{i}{hand}"]["props"] for hand in "HM")
                self.assertEqual(h["pivot"], m["pivot"])
            for key in added:
                p = np.load(BytesIO(b.read(key+"_p.npy")), allow_pickle=False)
                self.assertEqual(p.shape, (new[key]["count"], 4, 3))
                self.assertTrue(np.isfinite(p).all())
                if key.endswith("Trim"):
                    corners = p.view("V12").reshape(-1, 4)
                    self.assertEqual(len(np.unique(np.sort(corners), axis=0)), len(p))
            for key, rec in new.items():
                if key.endswith("_end") and key.startswith("Avenue"):
                    self.assertEqual(b.read(key+"_i.npy"), b.read(key[:-4]+"_i.npy"))
                if key.startswith(("Reeds", "BankFern", "Sedge")):
                    v = np.load(BytesIO(b.read(key+"_i.npy")), allow_pickle=False)
                    self.assertEqual(v.shape, (rec["instances"], 8))
                    self.assertGreater(len(v), old[key]["instances"])

    def test_mesh_and_instances(self):
        q = Plan()
        self.assertEqual(sha(REF), SOURCE_SHA)
        with ZipFile(REF) as a, ZipFile(OUTPUT) as b:
            original, merged = [json.loads(z.read("scene.json")) for z in (a, b)]
            old = {r["key"]: r for r in original["objects"]}
            new = {r["key"]: r for r in merged["objects"]}
            self.assertEqual(len(new), len(merged["objects"]))
            details = {"OC_T04Entry", "OC_T04Books"}
            added = new.keys() - old.keys()
            stats = merged["info"]["OpenCampus"]
            self.assertEqual(stats["objects_added"], len(added))
            self.assertEqual(stats["faces_added"], sum(new[k]["count"] for k in added))
            self.assertEqual({k for k in added if not k.startswith("FZU_")}, details)
            self.assertEqual(len(added - details), 75)
            self.assertEqual(original["materials"], merged["materials"])
            self.assertEqual(sum(r["props"].get("kind") == "building" for r in new.values()), 116)
            self.assertEqual(b.testzip(), None)
            for key in q.original:
                self.assertEqual(old[key], new[key])
                for suffix in ("_p.npy", "_m.npy"):
                    self.assertEqual(a.read(key+suffix), b.read(key+suffix))

            def load(name):
                return np.load(BytesIO(b.read(name+".npy")), allow_pickle=False)

            for key, r in new.items():
                if key in added or key in ("Rd02", "Out01", "Out02", "Out04"):
                    p, m = load(key+"_p"), load(key+"_m")
                    self.assertEqual(p.shape, (r["count"], 4, 3))
                    self.assertEqual(len(m), len(p))
                    self.assertLess(m.max(), len(merged["materials"]))
                    self.assertTrue(np.isfinite(p).all())
                if r["instances"]:
                    self.assertEqual(load(key+"_i").shape, (r["instances"], 8))
            for key in details:
                self.assertEqual(new[key]["zone"], old["T04"]["zone"])
                self.assertEqual(new[key]["props"]["kind"], "detail")
            books = load("OC_T04Books_p").reshape(-1, 3)
            self.assertAlmostEqual(float(books[:, 2].min()), 3.418, places=3)
            desk = sh.MultiPoint(books[:, :2]).convex_hull
            paths = [sh.LineString(points) for key, (points, _) in merged["info"]["motion"].items()
                     if key.startswith("院内步行·中楼")]
            self.assertEqual(len(paths), 3)
            self.assertGreater(desk.distance(sh.union_all(paths)), 1.)
            for key in ("Student2", "Student4", "Student5", "Student8"):
                rows = load(key+"_i")
                self.assertEqual(len(rows), old[key]["instances"]+1)
                self.assertGreater(desk.distance(sh.Point(rows[-1, :2])), .3)
                self.assertLess(desk.distance(sh.Point(rows[-1, :2])), 1.1)
            for i in range(7):
                rows = load(f"camphor{i}_i")
                np.testing.assert_array_equal(rows, load(f"camphor{i}_end_i"))
                self.assertFalse(sh.intersects_xy(q.occupied, rows[:, 0], rows[:, 1]).any())
            for block in q.blocks:
                r = new[f"FZU_{block.key}"]
                self.assertLess(sh.from_wkt(r["footprint"]).hausdorff_distance(block.geom), .001)
                self.assertEqual(r["props"]["estimated"], not block.measured_tag)


if __name__ == "__main__":
    unittest.main()
