"""Public teaching block. Keep the entrance and term-start furnishings separately editable."""
from random import Random

from models import geo
from r4 import ROOT
from midcourt import BEAM, C, F, Z

ZONE = "04 公共教学区"
FONT = str(ROOT / "data/teaching-signs")
DESK = F.at(17.9, 7.81, 90, Z)
STUDENTS = {
    "Student4": (*DESK.p(-1.09, .78, .006), F.a+8, 1., 1., 1., .12),
    "Student8": (*DESK.p(.81, .72, .006), F.a-27, 1., 1., 1., .23),
    "Student5": (*DESK.p(.18, -.85, .006), F.a+164, 1., 1., 1., .72),
    "Student2": (*DESK.p(1.42, -1.37, .006), F.a+211, .97, .97, .97, .29),
}


def entrance(g):
    # The two recessed glazed bays underneath the bridge are in R4 midcourt.atrium.
    for side in (-1, 1):
        door = g.at(14.425, C+side*8.64, 90)
        door.block(0, -.08, .007, 2.52, .24, .098, "granite")
        door.block(0, -.062, 2.49, 2.5, .15, .115, "alloy")
        for s in (-1, 1):
            door.block(s*.31, -.035, .155, .54, .065, .19, "grayframe")
            door.block(s*.4, -.126, 2.414, .3, .078, .084, "metal")
            door.tube(s*.134, -.194, .73, 1.57, .024, "alloy")
            for h in (.82, 1.48):
                door.rod((s*.134, -.194, h), (s*.134, 0, h), .02, "steel")
            for x in (.31, .927):
                door.block(s*x, -.009, 1.12, .542, .012, .082, "silvergrey")
                door.block(s*x, -.009, 1.22, .542, .012, .018, "deepblue")

    # Face the plaza. Local right leads to T05 (东一), left to T03 (西一).
    sign = g.at(20.35, C, 90, 3.32)
    sign.block(0, 0, 0, 5.22, .132, .61, "alloy")
    sign.block(0, -.067, .018, 5.18, .012, .574, "navyblue")
    sign.block(0, -.077, .018, 1.22, .016, .574, "red")
    sign.write("中楼", 0, -.09, .306, .32, "chalk", FONT, span=1.28)
    for s, title in ((-1, "西一至西三"), (1, "东一至东三")):
        sign.tube(s*1.84, 0, .61, BEAM-Z-3.32-.90, .018, "alloy")
        sign.write(title, s*1.409, -.079, .306, .225, "chalk", FONT)
        sign.block(s*2.211, -.081, .282, .32, .009, .048, "chalk")
        for dz in (-.135, .135):
            sign.beam((s*2.24, -.081, .306+dz), (s*2.39, -.081, .306), .012, .049, "chalk")


def distribution(g):
    rng = Random(107)
    for i, title in enumerate(("化工学院", "材料学院")):
        t = g.at(i*1.72-.86, 0)
        t.block(0, 0, .717, 1.68, .74, .038, "wood")
        for x in (-.688, .688):
            for y in (-.285, .285):
                t.tube(x, y, .0, .717, .024, "steel")
                t.tube(x, y, 0, .044, .033, "black")
            t.rod((x, -.28, .21), (x, .28, .21), .016, "metal")
        t.block(0, -.361, .21, 1.67, .018, .503, "sign")
        t.write("教材发放", 0, -.376, .469, .208, "chalk", FONT, span=1.4)
        t.block(.454, -.276, .755, .47, .11, .173, "chalk")
        t.write(title, .454, -.337, .847, .087, "ink", FONT)
        sheet = t.at(-.28, -.204, -8+i*16, .755)
        sheet.block(0, 0, 0, .31, .22, .008, "chalk")
        for row in range(8):
            y = -.082 + row*.022
            sheet.flat(-.128, y, .13, y+.002, .009, "grayframe")
        sheet.rod((.016, -.042, .014), (.129, .011, .014), .006, "navyblue")
        for j, cover in enumerate(("deepblue", "cream", "green", "slateblue", "red", "cobalt")):
            x, y = j*.269-.681, rng.uniform(.05, .193)
            height = rng.uniform(.019, .037)
            for k in range(rng.randint(3, 10)):
                book = t.at(x+rng.uniform(-.013, .013), y, rng.uniform(-6, 6), .755+k*height)
                book.block(0, 0, 0, .204, .274, height, cover)
                book.panel(-.098, .102, -.138, .002, height-.002, "chalk")
                book.at(.103, 0, 90).panel(-.134, .134, 0, .002, height-.002, "cream")
                book.flat(-.075, -.084, .075, -.071, height+.001, "yellow")
        for j in range(2):
            box = t.at(j*.51-.245, -.071, 3-j*4)
            box.block(0, 0, 0, .468, .364, .335, "sand")
            box.block(0, 0, 0, .07, .368, .339, "cream")
            box.panel(-.201, -.084, -.185, .137, .221, "chalk")


def make():
    sc = geo.Scene()
    floor = F.at(z=Z)
    entrance(sc.new("OC_T04Entry", ZONE, "中楼 · 门厅与导向牌", floor, kind="detail",
                    src="R4 midcourt.atrium、T03 至 T05", check="门五金与吊牌形式为推定"))
    distribution(sc.new("OC_T04Books", ZONE, "中楼 · 开学领书点", DESK,
                        kind="detail", src="https://jwch.fzu.edu.cn/info/1042/13876.htm",
                        check="据中107外大厅发书记录布置，桌位、数量和式样为推定"))
    return sc
