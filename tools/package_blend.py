"""Bundle only the verified editable scene, its relative textures and attribution."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from r4 import CACHE, MODELS, R4, ROOT, sha


def main():
    name = "OpenCampus-FZU"
    log = R4/"核验/工程"
    report = json.loads((log/(name+"-重开.json")).read_text(encoding="utf8"))
    scene = MODELS/(name+".blend")
    if report["issues"] or report["sha"] != sha(MODELS/"opencampus.zip"):
        raise ValueError("Please verify the current export first")
    if scene.stat().st_mtime_ns > (log/(name+"-重开.json")).stat().st_mtime_ns:
        raise ValueError("Blender project changed after audit")
    paths = {}
    for relative in report["relative"]:
        if not relative.startswith("//"):
            raise ValueError(relative)
        texture = (MODELS / relative[2:]).resolve()
        inside = texture.relative_to(MODELS.resolve())
        if texture.suffix.lower() not in (".png", ".jpg", ".jpeg", ".hdr", ".exr", ".webp"):
            raise ValueError(texture)
        paths[inside.as_posix()] = texture
    if len(paths) != report["images"]:
        raise ValueError("Incomplete texture inventory")
    output = CACHE/"dist"/(name+"-Blender.zip")
    output.parent.mkdir(parents=True, exist_ok=True)
    temp = output.with_suffix(".partial")
    with ZipFile(temp, "w", ZIP_DEFLATED, compresslevel=1) as z:
        z.write(scene, scene.name, compress_type=0)
        for key, path in paths.items():
            z.write(path, key)
        for rel in ("CREDITS.md", "LICENSE", "licenses/R4-MIT.txt", "licenses/NotoSansSC-OFL.txt",
                    "data/README.md", "data/teaching-signs.ttf",
                    "data/qishan.geojson", "data/r4-index.json", "data/expansion.json"):
            z.write(ROOT/rel, rel)
        z.write(log/(name+"-重开.json"), "audit.json")
    with ZipFile(temp) as z:
        if z.testzip() is not None:
            raise ValueError("Archive verification failed")
    temp.replace(output)
    print(output, output.stat().st_size, sha(output))


if __name__ == "__main__":
    main()
