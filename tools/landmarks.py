"""Add the lakeside pavilion, sports hall and dial inlays to the close-up scene."""
from math import cos, sin, tau

import numpy as np

import fuyou
import honghui
from campus_closeups import MODELS, OUTPUT as SOURCE, extend, read
from siqin_details import AXIS, geo
from gnomon import H, SLOPE

OUTPUT = "opencampus-landmarks.zip"
ZONE = "29 思勤湖 · 日晷刻面"


def dial(scene, src):
    def layer(title, name):
        return scene.new("OC_Dial"+title, ZONE, name, AXIS, kind="detail",
                         src="R4 · E01 日晷原刻槽和时辰分区",
                         check="金属包边、刻度、铆接和填色为示意，未作计时校准")

    # 从石盘已有三角面提取铭文轮廓。无需字体，保留每个字原来的角度和宽度。
    letters = layer("Inlay", "日晷 · 十二时辰、校名与纪年嵌字")
    p = read(src, "E01_p")
    m = read(src, "E01_m")
    x, y = AXIS.local(p[:, :, 0].astype(float), p[:, :, 1].astype(float))
    z = p[:, :, 2]-H+SLOPE*x
    counts = []
    for top, height, low, high in [(.124, .009, 2.22, 2.55), (-.009, .013, 3., 3.46)]:
        sel = (np.abs(z-top) < .0001).all(1) & (m == geo.colors["dialGranite"])
        radius = np.hypot(x[sel], y[sel])
        if not radius.size or radius.min() < low or radius.max() > high:
            raise ValueError("Unexpected inscription geometry in E01")
        face = p[sel].copy()
        face[:, :, 2] += height
        # 用边界边封闭新增的字厚，配对的三角形内边无需再挤出。
        indices = np.concatenate([p[sel][:, [i, (i+1)%3]] for i in range(3)])
        ends = indices.view("V12").reshape(-1, 2)
        _, edge_ids, times = np.unique(np.sort(ends), axis=0, return_index=True, return_counts=True)
        skirt = indices[edge_ids[times == 1]][:, [0, 1, 1, 0]].copy()
        skirt[:, 2:, 2] += height
        letters.mesh.arr.append((skirt, np.full(len(skirt), geo.colors["bronze"], dtype=m.dtype)))
        letters.mesh.arr.append((face, np.full_like(m[sel], geo.colors["coffee"])))
        counts.append(len(face))

    rings = layer("Scale", "日晷 · 刻度、铜包边与晷针底座")
    g = geo.Scene().new("table", ZONE, "日晷局部坐标")

    def ring(r, w, bottom, top, material):
        def sample(n, radius, h):
            a = n*tau/192
            return radius*cos(a), radius*sin(a), h

        for k in range(192):
            for u, v, h1, h2, mat in [(r, r, bottom, top, "bronze"),
                                      (r, r-w, top, top, material), (r-w, r-w, top, bottom, "bronze")]:
                g.quad(sample(k, u, h1), sample(k+1, u, h1),
                       sample(k+1, v, h2), sample(k, v, h2), mat)

    ring(3.631, .038, .077, .093, "brass")
    ring(3.535, .014, .077, .094, "coffee")
    ring(2.817, .043, .135, .157, "brass")
    ring(2.732, .023, .139, .156, "bronze")
    ring(2.082, .039, .092, .116, "brass")
    ring(1.939, .019, .096, .106, "bronze")
    ring(.462, .047, .092, .118, "brass")
    g.tube(0, 0, .159, .191, .352, "bronze", 64, .33)
    g.tube(0, 0, .191, .208, .314, "brass", 64)
    g.tube(0, 0, .207, .263, .204, "bronze", 48, .149)
    for j in range(8):
        t = g.at(0, 0, j*45)
        t.tube(.261, 0, .207, .231, .032, "iron", 6)
        t.tube(.261, 0, .231, .24, .023, "brass", 8)

    # 原盘的时辰界线间距不均匀。只在相邻界线间细分，不改变原盘的指向。
    hours = [-106.3, -120.8, -149.7, -196.1, -234.3, -261.2, -278.1, -314., -347.5,
             -396.5, -425., -439., -466.]
    divisions = [(a+b)/2 for a, b in zip(hours, hours[1:])]
    for start, end in zip(divisions, divisions[1:]+[divisions[0]-360]):
        t = g.at(0, 0, start)
        t.block(1.245, 0, .112, 1.67, .021, .011, "brass")
        t.tube(2.797, 0, .156, .177, .046, "bronze", 12, .039)
        t.tube(2.797, 0, .177, .186, .028, "brass", 10)
        for j in range(1, 10):
            f = g.at(0, 0, start+(end-start)*j/10)
            f.box(1.941, -.007, .096, 2.031, .007, .112, "bronze")
            if j == 5:
                f.box(1.837, -.013, .096, 2.031, .013, .116, "brass")
    # 与原石盘共用同一斜面，不让内圈在东边悬浮或在西边陷入石材。
    vertices, materials = g.mesh.asarray()
    x, y = vertices[:, :, 0].copy(), vertices[:, :, 1].copy()
    vertices[:, :, 2] += H-SLOPE*x
    vertices[:, :, 0], vertices[:, :, 1] = AXIS.p(x, y)
    rings.mesh.arr.append((vertices, materials))
    return counts


def generate(src):
    scene = geo.Scene()
    fuyou.generate(scene)
    honghui.generate(scene)
    hours, name = dial(scene, src)
    # 廊桥共用栏柱、折面共用棱线。保留第一张面，略去原刻字中不足 0.05 mm² 的退化三角形。
    for mesh in scene.mesh.values():
        p, m = mesh.asarray()
        normal = np.cross(p[:, 1]-p[:, 0], p[:, 2]-p[:, 0])
        corners = np.rint(p*10000).astype("i4").view("V12").reshape(-1, 4)
        _, ids = np.unique(np.sort(corners), axis=0, return_index=True)
        keep = np.sort(ids[np.linalg.norm(normal[ids], axis=1) > 1e-7])
        mesh.arr[:] = [(p[keep], m[keep])]
    return scene, dict(hour_faces=hours, inscription_faces=name)


def build(base=MODELS/SOURCE, output=MODELS/OUTPUT):
    extend(base, output, "closeups", "landmarks", generate)


if __name__ == "__main__":
    build()
