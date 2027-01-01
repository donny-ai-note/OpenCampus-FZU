"""Open a standalone model with Blender -b FILE -P tests/check_blend.py."""
import bpy
from pathlib import Path
import json

scene = bpy.context.scene
assert scene.unit_settings.system == "METRIC" and scene.unit_settings.scale_length == 1.
assert not bpy.data.libraries and not [img for img in bpy.data.images if img.filepath]
assert "OpenCampus · 许可与说明" in bpy.data.texts
objects = {o["编号"]: o for o in scene.objects}
assert len(objects) == len(scene.objects)
faces = sum(len(ob.data.polygons) for ob in scene.objects)
if scene.name == "旗山校区 · 校园地标":
    assert {c.name for c in scene.collection.children} == {
        "27 翠微湖 · 福友阁", "28 宏晖文体综合馆", "29 思勤湖 · 日晷刻面"}
    assert len(objects) == 14 and {"E01", "OC_Dial", "OC_Plaza", "OC_DialInlay", "OC_DialScale"} <= objects.keys()
    assert {k for k, o in objects.items() if o["类别"] == "building"} == {"OC_Fuyou", "OC_Honghui"}
    # Blender drops 388 duplicate or collapsed faces from the upstream E01 base.
    assert len(objects["E01"].data.polygons) == 98886
    assert all(len(obj.data.polygons) == obj["原始面数"] for k, obj in objects.items() if k != "E01")
    assert "宏晖" in bpy.data.texts["OpenCampus · 许可与说明"].as_string()
elif scene.name == "旗山校区 · 公共教学区":
    assert list(scene.collection.children.keys()) == ["04 公共教学区"]
    assert len(objects) == 19 and {f"T{i:02}" for i in range(1, 12)} <= objects.keys()
    for key in ("OC_T04Books", "OC_T04Entry"):
        assert objects[key]["类别"] == "detail" and "推定" in objects[key]["待核内容"]
        assert len(objects[key].data.polygons) == objects[key]["原始面数"]
else:
    source = Path(__file__).resolve().parents[1]/"data/expansion.json"
    report = json.loads(source.read_text(encoding="utf8"))
    assert len(scene.collection.children) == 5 and faces == report["faces_added"]
    assert len(objects) == report["objects_added"] == 75
    for b in report["buildings"]:
        ob = objects["FZU_"+str(b["osm"])]
        assert ob["类别"] == "building" and ob["片区"] == b["zone"]
        assert ("估算" in ob["尺度"]) == (b["source"] == "estimate")
        assert ob.dimensions.z > b["storeys"] * b["rise_m"]
for ob in scene.objects:
    assert ob.type == "MESH" and len(ob.data.materials) and "源面" in ob.data.attributes
    assert not ob.data.validate(verbose=True, clean_customdata=False), ob.name
print("PASS", len(objects), "editable objects and", faces, "faces; no external dependencies")
