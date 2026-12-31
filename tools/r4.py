"""Prepare the immutable R4 reference, verify its editable scene or render a frame."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".campus"
R4 = CACHE / "r4"
ENGINE = R4 / "制作"
MODELS = R4 / "工程"
URL = "https://github.com/LILTJAYGOIN/fzu-qishan-campus"
TAG = "v1.0.0"
REV = "6de4f055c05183c9c3d2e524b6b36b3809647985"
PACKAGES = {
    "Qishan-Assets-R4.zip": "7ac293bcbc8b6a0b4d84b1458885db1e874dc3a20f5cba40e8f5a823a50371dd",
    "Qishan-Blender-R4.zip": "c4747e96ca7c9e65d7119bb4e83ea1822afa538815b6652bdc1a6e41eaaca2f7",
}
ORIGINAL = "循弧入湖_工作版_AV11_R4.blend"
MESH = "qishan_R4"
BLENDER = os.environ.get("BLENDER", "blender")


def run(args, cwd=R4):
    subprocess.run(args, cwd=cwd, check=True,
                   env=dict(os.environ, PYTHONUTF8="1", GIT_LFS_SKIP_SMUDGE="1"))


def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def source():
    CACHE.mkdir(exist_ok=True)
    if not R4.exists():
        run(["git", "clone", "--filter=blob:none", "--no-checkout", "--depth", "1",
             "--single-branch", "--branch", TAG, URL + ".git", R4], CACHE)
    head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=R4, text=True).strip()
    if head != REV:
        raise RuntimeError(f"Unexpected R4 commit {head}")
    if not (ENGINE / "render.py").is_file():
        run(["git", "sparse-checkout", "set", "--no-cone", "/制作/", "!/制作/flow_audio.py",
             "!/制作/flow_score.py", "!/制作/score.py", "!/制作/rainsound.py", "/工程/修订/",
             "/tools/", "/剪辑/成片/F2/AfterRain.cube", "/LICENSE", "/CREDITS.md", "/README.md",
             "/SHA256SUMS", "/credits/", "/docs/BUILD.md"])
        run(["git", "checkout", "--detach", REV])
    run(["git", "diff", "--exit-code", "--quiet", REV, "--", "制作", "tools", "SHA256SUMS"])


def package(folder, name):
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / name
    if not path.exists():
        tmp = path.with_suffix(".part")
        run(["curl", "--fail", "--location", "--retry", "3", "--output", tmp,
             f"{URL}/releases/download/{TAG}/{name}"])
        if sha(tmp) != PACKAGES[name]:
            raise ValueError(f"Unexpected download for {name}")
        tmp.rename(path)
    elif sha(path) != PACKAGES[name]:
        raise ValueError(f"Incorrect checksum, leaving {path} unchanged")
    return path


def install(folder, with_blend):
    source()
    package(folder, "Qishan-Assets-R4.zip")
    run([sys.executable, "tools/setup_assets.py", "--folder", folder])
    if with_blend:
        # The visual pack already provided the texture files here. The upstream
        # Blender audit requires all relative paths to resolve inside this folder.
        archive = package(folder, "Qishan-Blender-R4.zip")
        target = MODELS / ORIGINAL
        entry = "工程/" + ORIGINAL
        with ZipFile(archive) as z:
            sums = dict(line.split("  ", 1)[::-1] for line in
                        z.read("files.sha256").decode().splitlines() if line)
            if not target.exists():
                tmp = target.with_suffix(".part")
                with z.open(entry) as src, tmp.open("wb") as dest:
                    shutil.copyfileobj(src, dest, 1024**2)
                if sha(tmp) != sums[entry]:
                    raise ValueError("Blender file checksum mismatch")
                tmp.rename(target)
            elif sha(target) != sums[entry]:
                raise ValueError(f"Keep edits in a separate project. Not overwriting {target}")
    run([sys.executable, "制作/cameras.py"])


def verify(blend, mesh):
    (R4 / "核验/工程").mkdir(parents=True, exist_ok=True)
    checks = ["-P", ROOT/"tests/check_portable.py"] if mesh == "opencampus" else []
    run([BLENDER, "-b", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1",
         MODELS / blend, *checks, "-P", "制作/blend_verify.py", "--", mesh + ".zip"])


def build_siqin(folder):
    scene = MODELS/"OpenCampus-FZU-Siqin.blend"
    for target in (scene, MODELS/"opencampus-siqin.zip"):
        if target.exists():
            raise FileExistsError(f"请先将精修工程和配套网格一起备份移出，保留已有文件 {target}")
    if not shutil.which(BLENDER):
        raise SystemExit("请将 Blender 加入 PATH，或设置 BLENDER 为可执行文件路径")
    install(folder, with_blend=False)
    # 建模模块依赖上一步取回的 R4 源码。旧工程回写需要原来的合并包。
    from expand import build
    from siqin_details import refine
    with TemporaryDirectory(dir=MODELS) as tmp:
        base = MODELS/"opencampus.zip"
        if base.exists():
            base = Path(tmp)/base.name
        build(base)
        refine(base)
    blender = [BLENDER, "-b", "--factory-startup", "--disable-autoexec", "--python-exit-code", "1"]
    run([*blender, "-P", ROOT/"tools/build_blend.py", "--", "siqin"], ROOT)
    run([*blender, scene, "-P", ROOT/"tests/check_portable.py"], ROOT)
    print(scene)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    tasks = parser.add_subparsers(required=True, dest="task")
    downloads = argparse.ArgumentParser(add_help=False)
    downloads.add_argument("--downloads", type=Path, default=CACHE / "downloads")
    tasks.add_parser("build-siqin", parents=[downloads], help="重建思勤湖精修工程并在 Blender 中重开检查")
    setup = tasks.add_parser("prepare", parents=[downloads])
    setup.add_argument("--mesh-only", action="store_true", help="Skip the original .blend archive")
    audit = tasks.add_parser("verify")
    audit.add_argument("--expanded", action="store_true", help="Audit the rebuilt OpenCampus scene")
    render = tasks.add_parser("frame")
    render.add_argument("frame", type=int)
    render.add_argument("--quality", choices=("preview", "full"), default="preview")
    args = parser.parse_args()
    if args.task == "prepare":
        install(args.downloads.resolve(), not args.mesh_only)
    elif args.task == "build-siqin":
        build_siqin(args.downloads.resolve())
    elif args.task == "verify":
        if args.expanded:
            verify("OpenCampus-FZU.blend", "opencampus")
        else:
            verify(ORIGINAL, MESH)
    else:
        run([sys.executable, "tools/frame.py", str(args.frame), "--quality", args.quality])


if __name__ == "__main__":
    main()
