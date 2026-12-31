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
assert sum(ob.get("类别") == "building" for ob in bpy.data.objects) == 116
assert sum(ob.get("编号", "").startswith("FZU_") for ob in bpy.data.objects) == 75
assert {"OC_T04Entry", "OC_T04Books"} <= {ob.get("编号") for ob in bpy.data.objects}
scene = bpy.context.scene
if scene.get("共用网格") == "opencampus-siqin.zip":
    from mathutils import Vector
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"tools"))
    from r4 import sha
    from siqin_flight import FPS, FRAMES, START, SUN, flight

    assert scene["哈希"] == sha(root/scene["共用网格"]), "Blender 与精修网格不配套"
    assert scene.render.fps == FPS and scene.use_preview_range
    assert scene.frame_preview_start == START*FPS+1 and scene.frame_preview_end == START*FPS+FRAMES
    assert scene.camera.name == "思勤湖 · 5 秒航拍"
    assert scene.frame_current == scene.frame_preview_start
    sun, = [o for o in scene.objects if o.type == "LIGHT" and o.data.type == "SUN"]
    direction = sun.matrix_world.to_quaternion() @ Vector((0, 0, 1))
    assert (direction-Vector(SUN).normalized()).length < .0001
    assert sum(ob.get("编号", "").startswith("OC_Clock") for ob in scene.objects) == 8
    for i in (0, FRAMES//2, FRAMES-1):
        scene.frame_set(scene.frame_preview_start+i)
        eye, goal, lens = flight(START+(i+.5)/FPS)
        cam = scene.camera
        assert (cam.matrix_world.translation-Vector(eye)).length < .001
        axis = cam.matrix_world.to_quaternion() @ Vector((0, 0, -1))
        assert (axis-Vector(goal-eye).normalized()).length < .0001
        assert cam.data.lens == lens
print("PASS", len(textures), "local textures, embedded credits and", len(bpy.data.objects), "objects")
