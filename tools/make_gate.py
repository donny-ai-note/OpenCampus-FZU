"""Build the east gate stone. Pass a local MaShanZheng-Regular.ttf after --."""
import math
import pathlib
import sys

import bpy

dest = pathlib.Path(__file__).resolve().parents[1] / "models"
dest.mkdir(exist_ok=True)
font_file = pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0


def finish(name, rgb, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1.0)
    mat.roughness = 0.86 if not metallic else 0.34
    mat.metallic = metallic
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    bsdf.inputs["Roughness"].default_value = mat.roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


# Profile in metres, with an intentionally broad, flat face for the inscription.
profile = [
    (-4.56, 0.02), (-4.72, 0.88), (-4.56, 2.11), (-4.76, 2.89),
    (-4.28, 3.36), (-3.32, 3.54), (-2.63, 3.40), (-1.84, 3.25),
    (-0.74, 3.29), (0.04, 3.20), (1.31, 3.26), (2.61, 3.52),
    (3.62, 3.68), (4.10, 3.34), (4.48, 2.70), (4.50, 2.05),
    (4.73, 1.28), (4.70, 0.66), (4.55, 0.01), (2.76, -0.12),
    (1.44, 0.10), (0.23, 0.02), (-1.48, 0.12), (-3.24, -0.02)
]
n = len(profile)
vertices = []
faces = []
shades = []
layers = [(.88, -1), (.923, -.944), (.984, -.72), (1, -.2),
          (.976, .46), (.91, .91), (.785, 1)]
for layer, (s, y) in enumerate(layers):
    for i, (x, z) in enumerate(profile):
        v = math.sin(13 * i + layer * 7)
        v *= [0, .18, .79, 1, 1, .46, 0][layer]
        vertices.append((x*s + .14*v, y + .13*v, (z-1.6)*s + 1.6 + .14*v))
    if not layer:
        faces.append(tuple(reversed(range(n))))
        shades.append(0)
        continue
    for i in range(n):
        a, b = (layer-1)*n + i, (layer-1)*n + (i+1) % n
        faces.extend([(a,b,a+n), (a+n,b,b+n)])
        shades.extend([1+(i*13+layer)%4, 1+(i*i+layer)%4])
faces.append(tuple(range((len(layers)-1)*n,len(layers)*n)))
shades.append(1)
mesh = bpy.data.meshes.new("Granite")
mesh.from_pydata(vertices, [], faces)
mesh.update()
stone = bpy.data.objects.new("Granite / East Gate", mesh)
bpy.context.collection.objects.link(stone)
for i, v in enumerate([.126, .194, .116, .072, .22]):
    stone.data.materials.append(finish("Granite %d" % i, (v*1.12, v*.90, v*.77)))
for poly, color in zip(mesh.polygons, shades):
    poly.material_index = color

# Convert the four characters to paths so the scene has no runtime font dependency.
text = bpy.data.curves.new("Inscription", "FONT")
text.font = bpy.data.fonts.load(str(font_file))
text.body = "福州大学"
text.align_x = "CENTER"
text.align_y = "CENTER"
text.space_character = 1.045
text.resolution_u = 3
text.extrude = .017
text.bevel_depth = 0
text.bevel_resolution = 0
sign = bpy.data.objects.new("Inscription / Ma Shan Zheng", text)
bpy.context.collection.objects.link(sign)
sign.data.materials.append(finish("Warm gold", (1.0, .59, .062), .12))
bpy.context.view_layer.objects.active = sign
sign.select_set(True)
bpy.ops.object.convert(target="MESH")
sign = bpy.context.object
bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
sign.dimensions = (7.44, 1.92, .085)
sign.rotation_euler = (math.pi/2, 0, 0)
sign.location = (0, -1.036, 1.68)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
# A dark bronze reveal makes the raised strokes readable at an angle.
reveal = sign.copy()
reveal.data = sign.data.copy()
reveal.name = "Inset bronze"
reveal.data.materials.clear()
reveal.data.materials.append(finish("Burnished bronze", (.087, .043, .008), .2))
reveal.location = (-.022, -1.009, 1.639)
bpy.context.collection.objects.link(reveal)
sign.select_set(False)
# Two courses of dressed stone anchor the raw granite in the planting bed.
for level, width, depth, z, tone in [(0, 10.11, 2.88, -.037, .055), (1, 9.81, 2.53, .112, .135)]:
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,z))
    slab = bpy.context.object
    slab.name = "Stone course %d" % level
    slab.dimensions = (width, depth, .164)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bevel = slab.modifiers.new("Eased edges", "BEVEL")
    bevel.width = .03
    bevel.segments = 2
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    slab.data.materials.append(finish("Basalt %d" % level,(tone,tone*1.03,tone*1.08)))
bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest / "east-gate.blend"), compress=True)
bpy.ops.export_scene.gltf(filepath=str(dest / "east-gate.glb"), export_format="GLB",
                          export_yup=True, export_cameras=False, export_lights=False)
