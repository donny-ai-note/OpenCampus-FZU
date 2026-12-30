"""Open the standalone extension with Blender -b FILE -P tests/check_blend.py."""
import bpy
from pathlib import Path
import json

source = Path(__file__).resolve().parents[1]/"data/expansion.json"
report = json.loads(source.read_text(encoding="utf8"))
scene = bpy.context.scene
assert scene.unit_settings.system == "METRIC" and scene.unit_settings.scale_length == 1.
assert len(scene.objects) == report["objects_added"] == 75
assert not bpy.data.libraries and not [img for img in bpy.data.images if img.filepath]
assert len(scene.collection.children) == 5 and "OpenCampus · 许可与说明" in bpy.data.texts
objects = {o["编号"]: o for o in scene.objects}
assert len(objects) == len(scene.objects)
for b in report["buildings"]:
    ob = objects["FZU_"+str(b["osm"])]
    assert ob["类别"] == "building" and ob["片区"] == b["zone"]
    assert ("估算" in ob["尺度"]) == (b["source"] == "estimate")
    assert ob.dimensions.z > b["storeys"] * b["rise_m"]
for ob in scene.objects:
    assert ob.type == "MESH" and len(ob.data.materials) and "源面" in ob.data.attributes
    assert not ob.data.validate(verbose=True, clean_customdata=False), ob.name
assert sum(len(ob.data.polygons) for ob in scene.objects) == report["faces_added"]
print("PASS", len(objects), "editable objects and", report["faces_added"], "faces; no external dependencies")
