"""Rebuild the detailed library from a local 循弧入湖 v1.0.0 checkout, or re-export edited meshes."""
import base64
import gzip
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / 'models/library-detail.blend'
CREDIT = ('《循弧入湖》 · LILTJAYGOIN，AI 参与制作 · '
          'https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0 · '
          'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · '
          'OpenCampus-FZU 改编：提取 L01–L04，重定位、去除系统字形、调整材质、轻量化。')


def rebuild(checkout):
    sys.path.insert(0, str(checkout / '制作'))
    import geo
    import collegefront
    import landmarks

    # No platform fonts or external textures in the portable asset.
    geo.glyph = collegefront.glyph = lambda *_: ()
    scene = geo.Scene()
    landmarks.library(scene)
    dial = geo.base(503, 765, 16.88).at(.55, -1.91)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.context.scene['credit'] = CREDIT
    materials = {}
    for key, part in scene.mesh.items():
        points, ids = part.asarray()
        # +X right, +Y towards the library. Origin at avenue(470), sundial at (7,-33).
        x, y, z = points.transpose(2, 0, 1)
        east, north = dial.local(x, y)
        coords = np.stack([north+7, -east-33, z], axis=-1).reshape(-1, 3)
        assert np.isfinite(coords).all()
        vertices, indices = np.unique(coords, axis=0, return_inverse=True)
        faces = [list(dict.fromkeys(row)) for row in indices.reshape(-1, 4).tolist()]
        valid = [i for i, face in enumerate(faces) if len(face) >= 3]
        mesh = bpy.data.meshes.new(key)
        mesh.from_pydata(vertices.tolist(), [], [faces[i] for i in valid])
        slots, slot_ids = np.unique(ids[valid], return_inverse=True)
        for index in slots:
            if index not in materials:
                name, r, g, b, kind, rough, metal = geo.material_table[index]
                mat = bpy.data.materials.new(name)
                mat.diffuse_color = [*(pow(c/255, 2.2) for c in (r, g, b)), 1]
                mat.roughness, mat.metallic = rough, metal
                materials[index] = mat
            mesh.materials.append(materials[index])
        mesh.polygons.foreach_set('material_index', slot_ids.astype('i4'))
        mesh.validate()
        mesh.update()
        obj = bpy.data.objects.new(key+' '+part.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
    assert all(bpy.data.meshes.get(k) for k in ('L01','L02','L03','L04'))
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_distance = 172
            area.spaces.active.region_3d.view_location = (0, 65, 10)
            area.spaces.active.shading.color_type = 'MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(MODEL), compress=True)


def exposure(mesh):
    """Estimate diffuse occlusion of deep window reveals and the atrium on export."""
    tree = BVHTree.FromPolygons([v.co for v in mesh.vertices], [p.vertices[:] for p in mesh.polygons])
    sun = [Vector((x, y, z)).normalized() for x in (-1, 0, 1) for y in (-1, 0, 1)
           for z in (-1, 0, 1) if x or y or z]
    values = np.ones(len(mesh.polygons), dtype='f4')
    for face in mesh.polygons:
        n = face.normal
        origin = face.center + n*.015
        cover = total = 0.
        for ray in sun:
            w = n.dot(ray)
            if w <= 0:
                continue
            hit = tree.ray_cast(origin, ray, 6.)[3]
            if hit is not None:
                cover += w * (1 - hit/6.)
            total += w
        values[face.index] -= .68*cover/max(total, .01)
    return values


def export():
    # Bake the palette to corner colours so each wing needs just one draw.
    finish = bpy.data.materials.new('Library · baked shading')
    finish.roughness = .79
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        mesh = obj.data
        colors = np.array([m.diffuse_color[:] for m in mesh.materials], dtype='f4')
        ids = np.empty(len(mesh.polygons), dtype='i4')
        counts = np.empty_like(ids)
        mesh.polygons.foreach_get('material_index', ids)
        mesh.polygons.foreach_get('loop_total', counts)
        attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        tint = colors[ids]
        tint[:, :3] *= exposure(mesh)[:, None]
        attr.data.foreach_set('color', np.repeat(tint, counts, axis=0).ravel())
        mesh.materials.clear()
        mesh.materials.append(finish)
    glb = ROOT / 'dist/library-detail.glb'
    glb.parent.mkdir(exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(glb), export_materials='EXPORT',
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_normals=False, export_animations=False, export_copyright=CREDIT)
    data = base64.b64encode(gzip.compress(glb.read_bytes(), compresslevel=6, mtime=0)).decode()
    MODEL.with_suffix('.js').write_text(f"// {CREDIT}\nconst libraryDetailGzip = '{data}'\n", encoding='utf8')


if __name__ == '__main__':
    if len(sys.argv) == 2:
        rebuild(Path(sys.argv[1]).resolve())
    else:
        bpy.ops.wm.open_mainfile(filepath=str(MODEL), use_scripts=False)
    export()
