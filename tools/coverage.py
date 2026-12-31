"""Draw the audit map from the committed snapshots. No network, tiles or Blender required."""
from xml.sax.saxutils import escape
import shapely as sh
from layout import Plan, PENDING, WEST, SOUTH, GYM, parts
from r4 import ROOT


def project(x, y):
    return 828 + .595*x, 562 - .595*y


def point(xy):
    x, y = project(*xy)
    return f"{x:.1f},{y:.1f}"


def paths(geom):
    for shape in parts(geom.simplify(.55)):
        if shape.geom_type == "Polygon":
            for ring in [shape.exterior, *shape.interiors]:
                yield "M" + " ".join(map(point, list(ring.coords)[:-1])) + "Z"
        elif shape.geom_type == "LineString":
            yield "M" + " ".join(map(point, shape.coords))


def render(q):
    rows = ['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 1390" width="1440" height="1390" role="img" aria-labelledby="title desc" lang="zh-CN">
<title id="title">福州大学旗山校区模型覆盖图</title>
<desc id="desc">深蓝色为 R4 原有建筑，橙色为新增建筑，斜线为暂缓建模的位置。18 至 22 对应 Blender 集合编号。</desc>
<defs>
  <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">
    <rect width="7" height="7" fill="#fff6df"/><rect width="2" height="7" fill="#c78426"/>
  </pattern>
  <pattern id="grid" width="119" height="119" x="828" y="562" patternUnits="userSpaceOnUse">
    <path d="M0 8V0H8 M111 0H119V8 M0 111V119H8 M111 119H119V111" fill="none" stroke="#d6d9cb" stroke-width="1.6"/>
  </pattern>
  <style>
    text {font-family:"Segoe UI","Microsoft YaHei","Noto Sans CJK SC",sans-serif;fill:#173b36}
    .tag {font-size:22px;font-weight:650;letter-spacing:3px}
    .legend {font-size:25px}
    .maplabel {font-size:25px;font-weight:700;stroke:#fcfaf3;stroke-width:8px;paint-order:stroke;stroke-linejoin:round}
    .leader {stroke:#294b43;stroke-width:2;fill:none}
  </style>
</defs>
<rect width="1440" height="1390" fill="#fcfaf3"/>
<rect x="38" y="35" width="1364" height="1256" fill="url(#grid)"/>
<g stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd">''']
    put = rows.append

    def area(geom, fill, stroke="none", width=1, extra=""):
        if not geom.is_empty:
            put(f'<path fill="{fill}" stroke="{stroke}" stroke-width="{width}" {extra} d="{" ".join(paths(geom))}"/>')

    area(q.site, "#eeeee1")
    area(sh.from_wkt(q.base["focus"]).intersection(q.site), "#e0e9df")
    area(sh.from_wkt(q.base["hill"]).intersection(q.site), "#cdddc9")
    area(q.ground, "#f5e2cd")
    area(sh.from_wkt(q.base["water"]), "#abd1d2")
    for f in q.ways.values():
        if f in q.ponds:
            area(f.geom, "#64b8be")
        if f.layer == "sport" and f not in q.pitches:
            area(f.geom, "#b2c9a7", "#9fb99a")
    for f in q.ways.values():
        if f.layer == "road":
            area(f.geom, "none", "#b4b6a6", 2.7 if f.tags["highway"] == "unclassified" else 1.5)
    area(q.road, "#938678")
    for geom in q.original.values():
        area(geom, "#345a64", "#fbfaf4", 1)
    for f in q.pitches:
        area(f.geom, "#5c9871" if f.tags.get("sport") != "soccer" else "#87bb8c", "#fff8ea", .95)
    for b in q.blocks:
        area(b.geom, "#da592e", "#fff9ed", 1)
    for k in PENDING:
        area(q.ways[k].geom, "url(#hatch)", "#ad7015", 1.3)
    area(q.site, "none", "#6c8372", 2.2)
    put("</g>")
    put('''<text x="72" y="94" class="tag">OPENCAMPUS   /   FZU</text>
<text x="67" y="167" font-size="53" font-weight="700">旗山校区覆盖图</text>
<path d="M72 198H424" stroke="#8b9a88"/>
<g transform="translate(1324 103)"><text y="-20" font-size="24" font-weight="700" text-anchor="middle">N</text>
<path d="M0 0L-15 57L0 47L15 57Z" fill="#174637"/><path d="M0 4L0 44L12 52Z" fill="#9fb3a3"/></g>''')
    for i, (color, name) in enumerate([
        ("#345a64", "R4 原有建筑"), ("#da592e", "本次新增建筑"),
        ("#5c9871", "新增运动场地"), ("#64b8be", "新增水面（集合 22）"),
        ("url(#hatch)", "暂缓建模的地物")
    ]):
        y = 227+i*42
        put(f'<rect x="73" y="{y}" width="27" height="23" fill="{color}" rx="2"/>')
        put(f'<text x="118" y="{y+21}" class="legend">{name}</text>')

    def mark(xy, tx, ty, label, right=False):
        x, y = project(*xy)
        anchor = "end" if right else "start"
        end = tx+8 if right else tx-8
        elbow = end+32 if right else end-32
        put(f'<path d="M{x:.1f} {y:.1f} L{elbow} {ty-7} H{end}" class="leader"/>')
        put(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5.5" stroke="#fff" stroke-width="2" fill="#183c32"/>')
        put(f'<text x="{tx}" y="{ty}" class="maplabel" text-anchor="{anchor}">{escape(label)}</text>')

    put('<text x="72" y="460" font-size="20">18 至 22 对应 Blender 集合编号</text>')
    mark((-848, -139), 264, 508, WEST, True)
    mark((-546, -838), 290, 1137, SOUTH, True)
    mark((-203, -889), 741, 1272, GYM)
    mark((356, -844), 1227, 1130, "21 东南水岸")
    mark((615, -579), 1255, 852, "21 医学院")
    mark((448, 138), 1250, 392, "东门")
    mark((11, -30), 1235, 601, "图书馆")
    mark((-223, 54), 522, 425, "教学区", True)
    put('''<path d="M76 1251H314 M76 1241V1257 M195 1241V1257 M314 1241V1257" stroke="#2e5549" stroke-width="3"/>
<g font-size="20" text-anchor="middle"><text x="76" y="1230">0</text><text x="195" y="1230">200</text><text x="314" y="1230">400 m</text></g>
<path d="M72 1308H1368" stroke="#c1c8ba"/>
<text x="72" y="1351" font-size="19">© OpenStreetMap contributors · ODbL 1.0　 /　 LILTJAYGOIN · R4 · CC BY 4.0　 /　 OpenCampus-FZU</text>
<text x="1367" text-anchor="end" y="1351" font-size="19">示意图 · 省略外围补景</text>
</svg>''')
    return "\n".join(rows)+"\n"


if __name__ == "__main__":
    (ROOT/"docs/coverage.svg").write_text(render(Plan()), encoding="utf8")
