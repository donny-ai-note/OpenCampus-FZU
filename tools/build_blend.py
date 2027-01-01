"""Build the full campus, its detailed variants or standalone assets."""
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import bpy
from mathutils import Matrix, Vector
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


def clock_pivots(scene):
    from math import radians
    # 把八根指针的物体原点放到钟轴，局部 Y 轴垂直表盘。网格世界坐标保持不变。
    with ZipFile(MODELS/scene["共用网格"]) as z:
        hands = {r["key"]: r["props"] for r in json.loads(z.read("scene.json"))["objects"]
                 if r["key"].startswith("OC_Clock")}
    for obj in scene.objects:
        if obj.get("编号") in hands:
            meta = hands.pop(obj["编号"])
            pivot = Matrix.Translation(Vector(meta["pivot"])) @ Matrix.Rotation(radians(meta["yaw"]), 4, 'Z')
            obj.data.transform(pivot.inverted() @ obj.matrix_world)
            obj.matrix_world = pivot
            obj["调时"] = "初始 10 时 08 分，绕局部 Y 轴旋转"
    assert not hands


@bpy.app.handlers.persistent
def closeups(*_):
    # 保留 R4 原有太阳和相机。近景网格与晴天工程分别保存。
    scene = bpy.context.scene
    scene.name = "旗山校区 · 建筑近景"
    clock_pivots(scene)
    bpy.data.texts["OpenCampus · 许可与说明"].write(
        "集合 26 建筑近景。晋江楼窗套、教学区檐口、图书馆及钟楼节点沿已有网格补建。\n"
        "板缝、五金、检修构件和立面进深按比例推定。可按编号 OC_Film 单独选择。\n")


@bpy.app.handlers.persistent
def siqin(*_):
    from blend_motion import curve
    from siqin_flight import FPS, FRAMES, START, SUN, flight

    scene = bpy.context.scene
    scene.name = "旗山校区 · 思勤湖"
    sun = next(o for o in scene.objects if o.type == "LIGHT" and o.data.type == "SUN")
    sun.name = sun.data.name = "思勤湖 · 晴天日光"
    sun.data.energy, sun.data.color = 4., (1., .962, .916)
    sun.location = Vector(SUN)*300
    sun.rotation_euler = (-sun.location).to_track_quat("-Z", "Y").to_euler()
    clock_pivots(scene)

    # 母版动作按 24 fps 编排。重映射时间让载具、行人及原航线仍按原速播放。
    rate = scene.render.fps
    scene.render.frame_map_old, scene.render.frame_map_new = rate, FPS
    scene.render.fps = FPS
    scene.frame_end = round(scene.frame_end*FPS/rate)
    for marker in scene.timeline_markers:
        marker.frame = round(marker.frame*FPS/rate)
    camera = bpy.data.objects.new("思勤湖 · 5 秒航拍", scene.camera.data.copy())
    camera.data.animation_data_clear()
    camera.data.lens = flight(START)[2]
    scene.camera.users_collection[0].objects.link(camera)
    scene.camera = camera
    frames = np.arange(FRAMES) + START*FPS + 1
    points, angles = [], []
    for frame in frames:
        eye, goal, _ = flight((frame-.5)/FPS)
        points.append(eye)
        angles.append(Vector(goal-eye).to_track_quat("-Z", "Y").to_euler())
    for prop, values in [("location", points), ("rotation_euler", angles)]:
        for i, samples in enumerate(zip(*values)):
            curve(camera, prop, i, frames*rate/FPS, samples, "思勤湖")
    scene.use_preview_range = True
    scene.frame_preview_start, scene.frame_preview_end = int(frames[0]), int(frames[-1])
    scene.frame_set(int(frames[0]))
    bpy.data.texts["OpenCampus · 许可与说明"].write(
        "思勤湖晴天外景。集合 23 至 25 包含地标、水岸、教学楼和远景新增细节。\n"
        "石材、屋面、时钟读数、植物和远景窗列含推定。指针可绕局部 Y 轴调节。\n"
        "预览区间为 5 秒航线，主校区相机保留。晴天样片由同一网格经 R4 渲染。\n")
    scene["思勤湖"] = "晴天 · 5 秒 · 60 fps"


def siqin_report():
    # R4 保存后仍按原航线写入帧数和镜头数，按工程中实际使用的时间轴修正。
    scene = bpy.context.scene
    assert "思勤湖" in scene
    path = MODELS.parent/"核验/工程/OpenCampus-FZU-Siqin-生成.json"
    report = json.loads(path.read_text(encoding="utf8"))
    report.update(cameras=sum(o.type == "CAMERA" for o in scene.objects),
                  fps=scene.render.fps, frames=scene.frame_end,
                  preview=[scene.frame_preview_start, scene.frame_preview_end])
    path.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf8")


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


def landmark_notes():
    bpy.data.texts["OpenCampus · 许可与说明"].write(
        "集合 27 至 29 为福友阁、宏晖文体综合馆和日晷刻面。日晷底盘沿用 R4 的 E01。\n"
        "轮廓和细部参照校方公开资料与校园航拍推定，模型未经实测，日晷未校准。\n"
        "https://github.com/donny-ai-note/OpenCampus-FZU/blob/main/docs/landmarks.md\n")


@bpy.app.handlers.persistent
def landmarks(*_):
    closeups()
    bpy.context.scene.name = "旗山校区 · 校园地标"
    landmark_notes()


def standalone(part):
    teaching = part == "teaching"
    sites = part == "landmarks"
    path = ROOT / f"models/Qishan-{part}.blend"
    if path.exists():
        raise FileExistsError(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "旗山校区 · 公共教学区" if teaching else "旗山校区 · 扩建区"
    if sites:
        scene.name = "旗山校区 · 校园地标"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "METERS"
    stats = []
    source = {"teaching": "opencampus.zip", "extension": "additions.zip", "landmarks": "opencampus-landmarks.zip"}
    with ZipFile(MODELS/source[part]) as z:
        doc = json.loads(z.read("scene.json"))
        paint = Palette(doc["materials"])
        zones = {}

        def get(key):
            return np.load(BytesIO(z.read(key+".npy")), allow_pickle=False)

        for rec in doc["objects"]:
            zone = rec["zone"]
            if sites:
                if rec["key"] in ("E01", "OC_Dial", "OC_Plaza"):
                    zone = "29 思勤湖 · 日晷刻面"
                elif not zone.startswith(("27 ", "28 ", "29 ")):
                    continue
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
                if sites:
                    view.view_rotation = Vector((.91, -.15, -.41)).to_track_quat("-Z", "Y")
                    view.view_location = Vector((260.81, -558.77, 5.7))
                    view.view_distance = 35.
    credit()
    if sites:
        landmark_notes()
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, check_existing=False)
    print(len(stats), "meshes", sum(a["faces"] for a in stats), "Blender faces", path.stat().st_size, "bytes")


if __name__ == "__main__":
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Use a blank background process")
    args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    if args in (["extension"], ["teaching"]):
        standalone(args[0])
    elif args == ["landmarks-only"]:
        standalone("landmarks")
    elif args in ([], ["siqin"], ["closeups"], ["landmarks"]):
        bpy.app.handlers.save_pre.append(credit)
        if args == ["landmarks"]:
            bpy.app.handlers.save_pre.append(landmarks)
            import_blend.main(MODELS/"OpenCampus-FZU-Landmarks.blend", set(), "opencampus-landmarks")
        elif args == ["closeups"]:
            bpy.app.handlers.save_pre.append(closeups)
            import_blend.main(MODELS/"OpenCampus-FZU-Closeups.blend", set(), "opencampus-cinema")
        elif args:
            bpy.app.handlers.save_pre.append(siqin)
            import_blend.main(MODELS/"OpenCampus-FZU-Siqin.blend", set(), "opencampus-siqin")
            siqin_report()
        else:
            import_blend.main(MODELS/"OpenCampus-FZU.blend", set(), "opencampus")
    else:
        raise ValueError("Expected extension, teaching, siqin, closeups, landmarks or landmarks-only")
