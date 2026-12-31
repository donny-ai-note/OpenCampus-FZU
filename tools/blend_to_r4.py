"""Export edited static objects from a full OpenCampus .blend to a new R4 archive."""
import argparse
import json
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from r4 import MODELS, sha


def geometry(obj, depsgraph, palette_size):
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    try:
        mesh.transform(evaluated.matrix_world)
        if not mesh.polygons:
            raise ValueError(f"{obj.name}: empty mesh")
        vertices = np.asarray([v.co[:] for v in mesh.vertices], dtype=np.float32)
        positions = np.empty((len(mesh.polygons), 4, 3), dtype=np.float32)
        materials = np.empty(len(mesh.polygons), dtype=np.uint16)
        slots = [s.material.original.get("ID") if s.material else None for s in evaluated.material_slots]
        for face in mesh.polygons:
            corners = list(face.vertices)
            if len(corners) == 3:
                corners.append(corners[-1])  # R4 encodes triangles with a repeated last corner.
            if len(corners) != 4:
                raise ValueError(f"{obj.name}: triangulate face {face.index} before exporting")
            index = face.material_index
            mid = slots[index] if index < len(slots) else None
            if not isinstance(mid, int) or not 0 <= mid < palette_size:
                raise ValueError(f"{obj.name}: slot {index} needs an existing R4 material")
            positions[face.index] = vertices[corners]
            materials[face.index] = mid
        if not np.isfinite(positions).all():
            raise ValueError(f"{obj.name}: non-finite coordinates")
        return positions, materials
    finally:
        evaluated.to_mesh_clear()


def export(base, output, keys):
    if output.exists():
        raise FileExistsError(output)
    scene = bpy.context.scene
    if scene.get("哈希") != sha(base):
        raise ValueError("Use the full OpenCampus .blend and the exact archive it was built from")
    depsgraph = bpy.context.evaluated_depsgraph_get()
    with ZipFile(base) as src:
        doc = json.loads(src.read("scene.json"))
        records = {r["key"]: r for r in doc["objects"]}
        updates = {}
        for key in keys:
            record = records.get(key)
            objects = [o for o in scene.objects if o.get("编号") == key]
            if record is None or len(objects) != 1 or objects[0].type != "MESH":
                raise ValueError(f"{key}: expected exactly one matching R4 mesh")
            # Other R4 streams depend on the original face order and instance layout.
            if (any(record.get(k) for k in ("instances", "anim", "attributes", "outfit")) or
                    record["props"].get("template") or "pose" in record["props"]):
                raise ValueError(f"{key}: only static meshes without auxiliary streams are supported")
            p, m = geometry(objects[0], depsgraph, len(doc["materials"]))
            with src.open(key+"_p.npy") as f:
                old = np.load(f, allow_pickle=False)
            if p.shape == old.shape:
                # Ignore sub-0.01 mm round-off from Blender's local origin conversion.
                same = np.max(np.abs(p-old), axis=(1, 2)) <= 1e-5
                p[same] = old[same]
            low, high = p.min((0, 1)), p.max((0, 1))
            record.update(count=len(p), low=low.tolist(), high=high.tolist(),
                          dims=(high-low).round(3).tolist())
            updates[key+"_p.npy"] = p
            updates[key+"_m.npy"] = m
            print(f"{key} · {record['name']} · {len(p)} faces")

        # Open exclusively after all requested objects have passed validation.
        with output.open("xb") as stream:
            try:
                with ZipFile(stream, "w", ZIP_DEFLATED, compresslevel=1) as dst:
                    for name in src.namelist():
                        if name in updates:
                            with dst.open(name, "w") as f:
                                np.save(f, updates[name], allow_pickle=False)
                        elif name == "scene.json":
                            dst.writestr(name, json.dumps(doc, ensure_ascii=False, indent=1))
                        else:
                            dst.writestr(name, src.read(name))
            except BaseException:
                stream.close()
                output.unlink()
                raise
    print(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("keys", nargs="+", help="Object IDs (编号), e.g. L04 E02")
    parser.add_argument("--base", type=Path, default=MODELS/"opencampus.zip")
    parser.add_argument("--output", type=Path, default=MODELS/"opencampus-edited.zip")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    export(args.base, args.output, args.keys)
