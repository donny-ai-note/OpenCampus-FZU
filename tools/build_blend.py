"""Build the full campus or standalone extension/teaching assets."""
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import bpy
from mathutils import Vector
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from r4 import ENGINE, MODELS, ROOT

sys.path.insert(0, str(ENGINE))
import import_blend
from blend_mesh import build

CREDITS = """OpenCampus-FZU · 福州大学旗山校区 · 社区重建
https://github.com/donny-ai-note/OpenCampus-FZU
扩建区沿用 R4 米制坐标，+X 东 / +Y 北 / +Z 上。18 至 22 为新增集合。
轮廓来自 © OpenStreetMap contributors (ODbL 1.0) https://www.openstreetmap.org/copyright
可下载数据和估算记录见项目 data/ 目录。尺度、立面和布置含推定。
基于 LILTJAYGOIN《循弧入湖》v1.0.0 (CC BY 4.0) https://github.com/LILTJAYGOIN/fzu-qishan-campus
变更包括新建筑、球场、道路、水岸和重叠补景清理。独立文件使用基础色，不含外围原景。
04 公共教学区沿用 R4 楼群。OpenCampus 补建中楼门厅细节，按教务处记录示意开学领书场景。
模型中可授权的原创部分 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
第三方来源及许可 https://github.com/donny-ai-note/OpenCampus-FZU/blob/main/CREDITS.md
"""


@bpy.app.handlers.persistent
def credit(*_):
    scene = bpy.context.scene
    scene["项目"] = "OpenCampus-FZU · 旗山校区"
    scene["资料路径"] = "https://github.com/donny-ai-note/OpenCampus-FZU/blob/main/CREDITS.md"
    scene["使用状态"] = "社区扩建 · 尺度和布局含估算"
    label = "OpenCampus · 许可与说明"
    if label not in bpy.data.texts:
        bpy.data.texts.new(label).write(CREDITS)


class Palette:
    """Standalone palette without dependencies on the upstream texture directory."""
    def __init__(self, rows):
        self.mat = rows
        self.cache = {}

    def get(self, index):
        if index not in self.cache:
            name, r, g, b, _, roughness, _ = self.mat[index]
            mat = bpy.data.materials.new(name)
            mat.diffuse_color = tuple((v / 255.)**2.2 for v in (r, g, b)) + (1.,)
            mat.roughness = roughness
            self.cache[index] = mat
        return self.cache[index]


def standalone(part):
    teaching = part == "teaching"
    path = ROOT / f"models/Qishan-{part}.blend"
    if path.exists():
        raise FileExistsError(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "旗山校区 · 公共教学区" if teaching else "旗山校区 · 扩建区"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "METERS"
    stats = []
    with ZipFile(MODELS/("opencampus.zip" if teaching else "additions.zip")) as z:
        doc = json.loads(z.read("scene.json"))
        paint = Palette(doc["materials"])
        zones = {}

        def get(key):
            return np.load(BytesIO(z.read(key+".npy")), allow_pickle=False)

        for rec in doc["objects"]:
            zone = rec["zone"]
            if teaching and zone != "04 公共教学区":
                continue
            if zone not in zones:
                zones[zone] = bpy.data.collections.new(zone)
                scene.collection.children.link(zones[zone])
            name = import_blend.label(rec)
            mesh, center = build(name, rec, get, paint, None, stats)
            ob = bpy.data.objects.new(name, mesh)
            ob.location = center
            import_blend.annotate(ob, rec)
            zones[zone].objects.link(ob)
    if teaching and not {"OC_T04Entry", "OC_T04Books"} <= {r["id"] for r in stats}:
        raise ValueError("Rebuild opencampus.zip with tools/expand.py before exporting the teaching area")
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.clip_end, space.clip_start = 8000., .2
                space.shading.color_type = "MATERIAL"
                space.shading.show_cavity = True
                space.overlay.show_floor = False
                space.overlay.show_axis_x = space.overlay.show_axis_y = False
                space.overlay.show_cursor = False
                view = space.region_3d
                view.view_perspective = "ORTHO"
                look = (-.75, .65, -.83) if teaching else (.48, .67, -.74)
                view.view_rotation = Vector(look).to_track_quat("-Z", "Y")
                view.view_location = Vector((-100., 102., 8.) if teaching else (-824., -146., 6.))
                view.view_distance = 275. if teaching else 298.
    credit()
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, check_existing=False)
    print(len(stats), "meshes", sum(a["faces"] for a in stats), "Blender faces", path.stat().st_size, "bytes")


if __name__ == "__main__":
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Use a blank background process")
    args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    if args in (["extension"], ["teaching"]):
        standalone(args[0])
    elif args:
        raise ValueError("Expected extension or teaching")
    else:
        bpy.app.handlers.save_pre.append(credit)
        import_blend.main(MODELS/"OpenCampus-FZU.blend", set(), "opencampus")
