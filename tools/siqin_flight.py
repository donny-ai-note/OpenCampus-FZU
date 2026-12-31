"""用 OpenCampus 合并网格重拍思勤湖晴天航线，输出 5 秒 1080p60 无声样片。"""
import argparse
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from types import SimpleNamespace

import numpy as np

from r4 import ENGINE, R4

FPS, LENGTH, START = 60, 5, 150
FRAMES = FPS * LENGTH
SUN = (.71, -.54, .82)
OUTPUT = R4 / "out/preview/siqin-5s-1080p60.mp4"


def flight(t):
    u = (t - START) / LENGTH
    # 向西南推进并稍稍抬高，保留右侧钟楼和前景日晷。
    v = u + .18*u*(1-u)
    eye = np.array([186.-29*v-6*v*v, 91.-53*v+10*v*v, 22.6+2.6*v])
    target = np.array([65.-7*v, 22.-4*v, 6.45+1.05*v])
    return eye, target, 25.


def lake_camera(scene, *, moving):
    sys.path.insert(0, str(ENGINE))
    import fullflight as ff
    import render
    from hillside import make

    class Lake(ff.Photography):
        def bake(self, index, center, width=355.):
            if index == 0:
                self.sun = render.unit(ff.vec(SUN))
                self.ridges.release()
                self.ridges, self.demST = make(self.ctx, ENGINE/"data/terrain.npz", self.sun, render.upload)
            super().bake(index, center, width)

        def visibility(self):
            super().visibility()
            # R4 释放了当前帧缓冲，Mesa 需要重新绑定有效目标。
            self.shadow[2].use()

        def lightmap(self, cam):
            if not moving:
                return super().lightmap(cam)
            # 全段在同一张近景日照图内，阴影贴图无需随相机移动。
            if not hasattr(self, "fixed_sun"):
                super().lightmap(flight(START + LENGTH/2))
                self.fixed_sun = True

        def panes(self, t):
            if not moving or scene != "opencampus":
                return super().panes(t)
            # 旧样片保留原来的间接光，供同机位对照。
            self.facets.planes = []
            self.facets.needed = False

    ff.FORMAT = (1920, 1080)
    ff.SIZE, ff.LIT, ff.SKY = 4096, 335., 1728
    ff.REF, ff.WET, ff.GRAIN = (.58, .28, .48) if moving else (.58, .35, .66)
    if moving:
        ff.SHUTTER = .48 * ff.FPS / FPS
        ff.MASTER = SimpleNamespace(look=flight)
    camera = Lake(probes=2, scene=scene)
    camera.exposure = .795
    return camera


def frames(scene="opencampus"):
    camera = lake_camera(scene, moving=True)
    import fullflight as ff
    from finishlook import grade

    for i in range(FRAMES):
        # 原场景按 24 fps 计时，按输出帧的快门中点取样，不改变人物和水波的速度。
        f = (START + (i+.5)/FPS)*ff.FPS - .5
        yield grade(camera.image(f, 2 if scene == "opencampus" else 4, 1, 1))


def encode(images, output):
    if output.exists():
        raise FileExistsError(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as folder:
        path = Path(folder) / output.name
        cmd = ["ffmpeg", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", "1920x1080", "-r", str(FPS), "-i", "-", "-an",
               "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
               "-colorspace", "bt709", "-color_trc", "bt709", "-color_primaries", "bt709",
               "-c:v", "libx264", "-crf", "15", "-preset", "slow", "-threads", "6",
               "-movflags", "+faststart", "-metadata", "title=思勤湖 · 福州大学旗山校区",
               "-metadata", "comment=OpenCampus-FZU · 改编自 LILTJAYGOIN《循弧入湖》v1.0.0 "
               "(CC BY 4.0) · © OpenStreetMap contributors (ODbL) · "
               "https://github.com/donny-ai-note/OpenCampus-FZU/blob/main/CREDITS.md", str(path)]
        count = 0
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
            for count, rgb in enumerate(images, 1):
                assert rgb.shape == (1080, 1920, 3) and rgb.dtype == np.uint8
                encoder.stdin.write(rgb.tobytes())
                if count % 30 == 0:
                    print(f"{count}/{FRAMES}", flush=True)
        if encoder.returncode:
            raise subprocess.CalledProcessError(encoder.returncode, cmd)
        assert count == FRAMES
        path.rename(output)
    print(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--refined", action="store_true", help="使用思勤湖精修网格")
    source.add_argument("--edited", action="store_true", help="使用 Blender 回写网格")
    args = parser.parse_args()
    version = "siqin" if args.refined else "edited" if args.edited else None
    scene = "opencampus-" + version if version else "opencampus"
    output = R4/"out"/version/OUTPUT.name if version else OUTPUT
    encode(frames(scene), output)
