"""Build the library in avenue coordinates, in metres. Export instancing data too.

The plan comes from data/east.js. The shapes and heights above it are an
interpretation of the library photograph linked in CREDITS.md.
"""
import json
import math
from pathlib import Path

import bpy
from mathutils import Euler, Vector

root = Path(__file__).resolve().parents[1]
data = json.loads((root / 'data/east.js').read_text(encoding='utf8').split('const east=')[1])
outline = next(b['points'] for b in data['buildings'] if b['id'] == 938330356)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
colors = {
    'limestone': 0xc5b9a9, 'piers': 0xd7cabb, 'seam': 0x847870,
    'bronze': 0x705342, 'frames': 0x30414a, 'gold': 0xffc458,
    'slate': 0x45585c, 'shade': 0x263845, 'flashing': 0xb4b0a1,
    'glass': 0x435461, 'sky': 0x617481, 'deep': 0x283742, 'honey': 0xeeac63,
}
materials = {}
for role, rgb in colors.items():
    mat = bpy.data.materials.new(role)
    mat.use_nodes = True
    srgb = [((rgb >> shift) & 255) / 255 for shift in (16, 8, 0)]
    linear = [v/12.92 if v < .04045 else ((v+.055)/1.055)**2.4 for v in srgb] + [1]
    mat.diffuse_color = linear
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = linear
    shader.inputs['Roughness'].default_value = .17 if role in ('glass','sky','deep') else .62
    shader.inputs['Metallic'].default_value = .55 if role in ('bronze','gold','frames') else .03
    materials[role] = mat

# The horizontal origin is 470 m along the garden axis. +Y heads into campus.
shapes = []
parts = {}
def mesh_part(name, coords, faces, role):
    vertices, polys, slots = parts.setdefault(name, ([], [], []))
    base = len(vertices)
    vertices.extend(coords)
    polys.extend(tuple(i + base for i in face) for face in faces)
    slots.extend([list(colors).index(role)] * len(faces))


def block(name, x, h, f, w, height, depth, role, yaw=0, tilt=0):
    # Store centimetres and hundredths of a degree. Quantize the Blender
    # geometry identically so the runtime doesn't need a second model loader.
    record = [round(v * 100) for v in (x, h, f-470, w, height, depth)]
    record.append(list(colors).index(role))
    if yaw or tilt:
        record.extend([round(yaw * 100), round(tilt * 100)])
    shapes.append(record)
    x, h, y, w, height, depth = [v/100 for v in record[:6]]
    rot = Euler((0, -math.radians(tilt), math.radians(yaw)), 'XYZ').to_matrix()
    center = Vector((x, y, h))
    corners = [center + rot @ Vector((u*w/2, v*depth/2, k*height/2))
               for k in (-1,1) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]
    mesh_part(name, corners, [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),
                               (2,3,7,6),(3,0,4,7)], role)


axis = math.atan2(.954, -.299)
plan = [((x-806)*math.cos(axis) - (z+167)*math.sin(axis),
         -(x-806)*math.sin(axis) - (z+167)*math.cos(axis) - 470) for x,z in outline[:-1]]
if sum(x*b - y*a for (x,y),(a,b) in zip(plan,plan[1:]+plan[:1])) < 0:
    plan.reverse()
n = len(plan)
mesh_part('OSM 938330356 | five-storey core', [(x,y,h) for h in [0,24] for x,y in plan],
          [tuple(reversed(range(n))), tuple(range(n,2*n))] +
          [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)], 'limestone')

# The two reading wings follow the oblique edges of the OSM footprint.
for side, start, end, name in [(-1,11,12,'South reading rooms'),(1,8,7,'North reading rooms')]:
    def point(i):
        x, z = outline[i]
        return ((x-806)*math.cos(axis)-(z+167)*math.sin(axis),
                -(x-806)*math.sin(axis)-(z+167)*math.cos(axis))
    x0, y0 = point(start)
    x1, y1 = point(end)
    angle = math.atan2(y1-y0, abs(x1-x0))*side
    length = math.hypot(x1-x0, y1-y0)
    def panel(u, h, v, w, height, d, role, tilt=0):
        block(name, x0+side*u*math.cos(angle)-v*math.sin(angle), h,
              y0+side*u*math.sin(angle)+v*math.cos(angle), w,height,d,role,math.degrees(angle),tilt)
    center = length*.5
    panel(center, .64, -.27, length, 1.26, 1.17, 'slate')
    panel(center, 23.81, -.93, length+1, .62, 3.95, 'frames')
    panel(center, 24.21, -.84, length+1.18, .25, 4.23, 'flashing')
    span = length - 18
    bays = round(span/5.7)
    width = span/bays
    panel(center, 12.1, -.18, span+.4, 22.4, .59, 'shade')
    for k in range(5):
        h = 2.82 + k*4.37
        for j in range(bays):
            pos = 9 + width*(j+.5)
            tint = ['deep','glass','glass','sky','honey'][(j*11+k*2+(j*k)%3)%5]
            if tint == 'honey' and (j+k)%4:
                tint = 'glass'
            panel(pos, h, -.56, width-.32, 3.82, .15, tint)
            panel(pos, h, -.71, .13, 3.86, .17, 'frames')
            panel(pos, h+.99, -.75, width-.25, .13, .12, 'frames')
        panel(center, h+2.04, -.81, span, .36, 1.22, 'piers')
    for j in range(bays+1):
        u = 9 + j*width
        panel(u, 11.95, -1.34, .74, 23, 2.1, 'piers')
        panel(u+.32, 12, -2.44, .12, 22.86, .13, 'seam')
        for sign in (-1,1):
            panel(u+sign*.59, 22.03, -1.9, 1.84, .31, 1, 'limestone', side*sign*47)
    for u in [4.41, length-4.41]:
        panel(u, 12.3, -.79, 8.9, 24.6, 1.86, 'limestone')
        for j in range(-2,3):
            panel(u+j*1.55,12.3,-1.735,.033,24.55,.045,'seam')
        for k in range(1,6):
            panel(u, k*4.22, -1.77, 8.88, .17, .17, 'seam')
        panel(u, 24.69, -.7, 9.1, .28, 2.6, 'piers')

# Slender tower with a split spine, dark vertical slots and four clock faces.
def tower(x, h, y, w, height, depth, role, a=0, tilt=0):
    block('Clock tower',x+52,h*.84,530+y,w,height*.84,depth,role,a,tilt)


tower(-1.5, 27.3, 0, 5.95, 54.6, 8.25, 'limestone')
tower(2.01, 23.2, .2, 2.05, 46.4, 7.05, 'shade')
tower(3.51, 27.63, 0, 1.32, 55.26, 8.93, 'piers')
tower(.02, 49.82, 0, 8.16, 9.26, 8.72, 'limestone')
tower(-.16, 54.66, 0, 8.82, .46, 8.99, 'bronze')
tower(3.46, 55.16, -.08, .46, 1.52, 9.04, 'gold')
tower(3.43, 60.11, -.16, .15, 9.45, .15, 'flashing')
for k in range(1,11):
    tower(.01,k*4.28,0,8.98,.146,8.45,'seam')
    tower(2.15,k*4.28,-3.93,1.38,.62,.97,'piers')
for i in range(4):
    a = math.pi*.5*i
    def dial(x,h,v,w,d,role,tilt=0):
        tower(x*math.cos(a)-v*math.sin(a),h,x*math.sin(a)+v*math.cos(a),
              w,d,.21,role,i*90,tilt)
    for j in range(12):
        theta = math.pi*j/6
        dial(2.78*math.cos(theta),49.96+2.78*math.sin(theta),-4.57,
             .82 if j%3 == 0 else .56,.29,'frames',j*30)
    dial(-.68,50.38,-4.72,1.86,.29,'frames',-32)
    dial(.94,50.57,-4.74,2.43,.24,'frames',33)
    dial(0,49.96,-4.93,.54,.54,'gold',45)

# Recessed entrance and open truss between the two reading wings.
def porch(x,h,f,w,height,d,role,tilt=0):
    block('Entrance gallery',x,h,f,w,height,d,role,0,tilt)


porch(0, 22.7, 480, 19, .55, 16, 'frames')
porch(0, 16, 491, 13, 11.8, .6, 'deep')
for k in (13,17,21):
    porch(0,k,490,13,.26,1.64,'piers')
    porch(0,k+.51,489.25,13,.1,.13,'frames')
for i in range(-5,6):
    porch(i*1.1, 15, 490.6, .13, 9, .2, 'frames')
porch(0, 11, 480, 16, 1, 14, 'piers')
porch(0, 9.8, 474, 15, 1.9, 1, 'frames')
porch(0, 5, 487, 14, 10, .3, 'deep')
for i in range(3):
    porch(0, 2.4+i*2.4, 486.65, 13, .16, .3, 'frames')
for i in range(-3,4):
    porch(i*1.8, 4.9, 486.7, .13, 9.8, .25, 'piers')
    for sign in (-1,1):
        porch(i*1.8+sign*.45, 21.23, 472.6, .15, 2.7, .25, 'frames', -sign*21)
for sign in (-1,1):
    porch(sign*5.85, 11.2, 473, .86, 22.4, .86, 'piers')

for name, (vertices, polygons, slots) in parts.items():
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], polygons)
    for material in materials.values():
        mesh.materials.append(material)
    for poly, slot in zip(mesh.polygons, slots):
        poly.material_index = slot
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

bpy.ops.wm.save_as_mainfile(filepath=str(root / 'models/library.blend'), compress=True)
payload = {'palette': list(colors.values()), 'blocks': shapes}
(root/'models/library.js').write_text(
    '// Generated by tools/make_library.py. Dimensions in cm, angles in 0.01 degrees.\n'
    'const libraryModel = '+json.dumps(payload, separators=(',',':'))+'\n', encoding='utf8')
print('Library facade blocks:',len(shapes))
