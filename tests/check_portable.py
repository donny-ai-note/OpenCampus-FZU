"""Open the expanded scene in Blender and check attribution and local dependencies."""
from pathlib import Path
import bpy

root = Path(bpy.data.filepath).resolve().parent
textures = [Path(bpy.path.abspath(i.filepath)).resolve() for i in bpy.data.images if i.filepath]
assert len(textures) == 62
assert all(p.is_file() and p.is_relative_to(root) for p in textures)
assert not bpy.data.libraries and not bpy.data.sounds
credit = bpy.data.texts["OpenCampus · 许可与说明"].as_string()
assert "LILTJAYGOIN" in credit and "OpenStreetMap" in credit and "CC BY 4.0" in credit
sites = bpy.context.scene.get("共用网格") == "opencampus-landmarks.zip"
assert sum(ob.get("类别") == "building" for ob in bpy.data.objects) == (118 if sites else 116)
assert sum(ob.get("编号", "").startswith("FZU_") for ob in bpy.data.objects) == 75
assert {"OC_T04Entry", "OC_T04Books"} <= {ob.get("编号") for ob in bpy.data.objects}
scene = bpy.context.scene
if sites or scene.get("共用网格") in ("opencampus-siqin.zip", "opencampus-cinema.zip"):
    import json
    from io import BytesIO
    from zipfile import ZipFile
    import numpy as np
    from mathutils import Vector
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"tools"))
    from blend_to_r4 import geometry
    from r4 import sha

    assert scene["哈希"] == sha(root/scene["共用网格"]), "Blender 与精修网格不配套"
    with ZipFile(root/scene["共用网格"]) as src:
        doc = json.loads(src.read("scene.json"))
        meshes = doc["objects"]
        objects = {obj.get("编号"): obj for obj in scene.objects}
        if sites:
            assert {"OC_Fuyou", "OC_Honghui", "OC_DialScale", "OC_DialInlay"} <= objects.keys()
            assert "福友阁" in credit and "宏晖" in credit
        depsgraph = bpy.context.evaluated_depsgraph_get()
        assert sum(o.get("编号", "").startswith("OC_Clock") for o in scene.objects) == 8
        for record in meshes:
            key = record["key"]
            if not key.startswith(("OC_Clock", "OC_Film", "OC_Fuyou", "OC_Honghui", "OC_Dial")):
                continue
            obj = objects[key]
            if key.startswith("OC_Clock"):
                pivot = Vector(record["props"]["pivot"])
                assert (obj.matrix_world.translation-pivot).length < .0001
            # 钟轴有局部旋转，必须按完整世界矩阵逐面核验。
            points, materials = geometry(obj, depsgraph, len(doc["materials"]))
            for values, name in [(points, "_p.npy"), (materials, "_m.npy")]:
                original = np.load(BytesIO(src.read(key+name)), allow_pickle=False)
                np.testing.assert_allclose(values, original, atol=.0001, rtol=0, err_msg=key)
    if sites or scene["共用网格"] == "opencampus-cinema.zip":
        layers = {row["key"]: row["count"] for row in meshes if row["key"].startswith("OC_Film")}
        objects = bpy.data.collections["26 建筑近景"].objects
        assert layers and len(objects) == len(layers)
        for obj in objects:
            assert len(obj.data.polygons) == layers.pop(obj["编号"])
        assert not layers
if scene.get("共用网格") == "opencampus-siqin.zip":
    from siqin_flight import FPS, FRAMES, START, SUN, flight
    assert scene.render.fps == FPS and scene.use_preview_range
    assert scene.frame_preview_start == START*FPS+1 and scene.frame_preview_end == START*FPS+FRAMES
    assert scene.camera.name == "思勤湖 · 5 秒航拍"
    assert scene.frame_current == scene.frame_preview_start
    sun, = [o for o in scene.objects if o.type == "LIGHT" and o.data.type == "SUN"]
    direction = sun.matrix_world.to_quaternion() @ Vector((0, 0, 1))
    assert (direction-Vector(SUN).normalized()).length < .0001
    for i in (0, FRAMES//2, FRAMES-1):
        scene.frame_set(scene.frame_preview_start+i)
        eye, goal, lens = flight(START+(i+.5)/FPS)
        cam = scene.camera
        assert (cam.matrix_world.translation-Vector(eye)).length < .001
        axis = cam.matrix_world.to_quaternion() @ Vector((0, 0, -1))
        assert (axis-Vector(goal-eye).normalized()).length < .0001
        assert cam.data.lens == lens
print("PASS", len(textures), "local textures, embedded credits and", len(bpy.data.objects), "objects")
