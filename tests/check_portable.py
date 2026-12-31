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
print("PASS", len(textures), "local textures, embedded credits and", len(bpy.data.objects), "objects")
