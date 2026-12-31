"""Run in background Blender with factory settings. No R4 downloads required."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from unittest import TestCase
from zipfile import ZipFile

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"tools"))
from blend_to_r4 import export
from r4 import sha


def check(folder):
    scene = bpy.context.scene
    mesh = bpy.data.meshes.new("test")
    mesh.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 0, 2)],
                     [], [(0, 1, 2, 3), (0, 1, 4)])
    obj = bpy.data.objects.new("renamed", mesh)
    scene.collection.objects.link(obj)
    obj["编号"] = "A"
    obj.location = (10, 5, 0)
    mat = bpy.data.materials.new("stone")
    mat["ID"] = 1
    mesh.materials.append(mat)
    bpy.context.view_layer.update()

    base, result = folder/"source.zip", folder/"result.zip"
    doc = dict(materials=["glass", "stone"], objects=[dict(key="A", name="original", props={}, count=1)])
    with ZipFile(base, "w") as z:
        z.writestr("scene.json", json.dumps(doc))
        z.writestr("other", b"unchanged")
        for name, data in [("A_p", np.zeros((1, 4, 3), "f4")), ("A_m", np.zeros(1, "u2"))]:
            with z.open(name+".npy", "w") as f:
                np.save(f, data)

    rejects = TestCase().assertRaises
    scene["哈希"] = "stale"
    with rejects(ValueError):
        export(base, result, ["A"])
    scene["哈希"] = sha(base)
    with rejects(ValueError):
        export(base, result, ["A", "missing"])
    export(base, result, ["A"])
    with rejects(FileExistsError):
        export(base, result, ["A"])
    assert sha(base) == scene["哈希"]
    with ZipFile(result) as z:
        assert z.read("other") == b"unchanged"
        rec, = json.loads(z.read("scene.json"))["objects"]
        assert rec["count"] == 2 and rec["dims"] == [1, 1, 2]
        assert rec["low"] == [10, 5, 0] and rec["high"] == [11, 6, 2]
        with z.open("A_p.npy") as f:
            p = np.load(f, allow_pickle=False)
        assert p.dtype == np.float32 and p.shape == (2, 4, 3)
        assert p[1].tolist() == [[10, 5, 0], [11, 5, 0], [10, 5, 2], [10, 5, 2]]
        with z.open("A_m.npy") as f:
            assert np.load(f, allow_pickle=False).tolist() == [1, 1]
    del mat["ID"]
    with rejects(ValueError):
        export(base, folder/"invalid.zip", ["A"])


with TemporaryDirectory() as tmp:
    check(Path(tmp))
print("Blender → R4 checks passed")
