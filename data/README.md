# 东门至东区教学楼 · 数据说明

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，本目录的衍生数据库 east.js 以 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。2026-12-28 从 Overpass 获取，快照时间写在 sources 中。保留 way ID，筛选轮廓和道路，以 119.19°E、26.062°N 为原点近似换算成米，向东和向南为正，四舍五入到 0.1 米。精度不代表测量精度。

将下面两条查询分别保存为 south.json 与 north.json，在仓库根目录执行 node tools/extract.mjs south.json north.json。上游会更新，重新生成后需检查节点顺序。

    [out:json][timeout:25];(way["building"](26.048,119.187,26.065,119.211);way["highway"](26.048,119.187,26.065,119.211);node["barrier"](26.048,119.187,26.065,119.211);way["natural"="water"](26.048,119.187,26.065,119.211););out geom;
    [out:json][timeout:25];(way["building"](26.064,119.190,26.069,119.196);way["highway"](26.064,119.190,26.069,119.196););out geom;

参考[校方示意图第 14 页](https://jxxy.fzu.edu.cn/__local/6/6C/B9/41D690FF1C990ADDCD3600974F4_09D727DF_DFD1F.pdf#page=14)辨认相对位置，未嵌入校方图像。东门附近起步，经北环路抵达东区教学楼前。道路取自 269461684、269464976 和 938330363，最后约 16 米为手工连接。门址、东 3 楼栋对应关系及入口待实地核验。路线用于漫游演示，不可用于导航。


## 校园地名和轮廓核对

通过[福州大学校园地图](https://map.fzu.edu.cn/)可查询地名。以下资料只用于核对文字和相对位置。网页离线读取本地数据，不请求校方地图或第三方瓦片。

| 对象 | 依据 | 场景采用范围 |
| --- | --- | --- |
| 图书馆 | [本馆概况](https://lib.fzu.edu.cn/bggk.htm)、[校区规划](https://hjz.fzu.edu.cn/info/1061/1782.htm)和 [OSM 938330356](https://www.openstreetmap.org/way/938330356) | 简化模型采用 OSM 主楼轮廓。精细模型来源见[素材记录](../CREDITS.md)，入口位置与塔楼高度仍有估算成分。 |
| 日晷广场 | [《循弧入湖》E01](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/landmarks.py) | 用于指代卧龙桥与图书馆之间的日晷所在区域，正式地名待核实。 |
| 福万广场 | [福大校友返校路线](https://es.fzu.edu.cn/info/1411/9972.htm) | 位于博学厅前，本次未单独建模。 |
| 思勤湖 | [校方湖面命名通知](https://xcb.fzu.edu.cn/info/1005/4924.htm) | 仅标注图书馆附近水域。东门附近另有奋楫湖，当前模型未还原两湖分界。 |
| 山北行政楼 | [校基建管理处地址](https://hjz.fzu.edu.cn/info/1061/1782.htm)和 [OSM 1386307885](https://www.openstreetmap.org/way/1386307885) | 添加建筑轮廓，楼高及外观为示意，位于步行范围外。 |
| 教学区 | [OSM 938330342](https://www.openstreetmap.org/way/938330342) 和 [938330344](https://www.openstreetmap.org/way/938330344) | 补充两处轮廓，保留通用外观，暂不指定楼号。 |

新增的三个轮廓来自 2026-12-30 读取的 [OSM Map API](https://api.openstreetmap.org/api/0.6/map.json?bbox=119.191,26.060,119.199,26.066)，way 版本依次为 1、2、2。按节点顺序使用上述坐标换算，原有 sources 时间仅对应原始 Overpass 快照。重新生成时，第一条 Overpass 查询已覆盖这三处建筑。

图书馆前的 [837820377](https://www.openstreetmap.org/way/837820377) 和 [837821912](https://www.openstreetmap.org/way/837821912) 标为两条平行步行桥线。将两线投影到花园坐标后，沿中轴方向约为 389 至 419 米，横向分别约为 18 米和 −4 米。以两桥中点横向 7 米为基准，参考[卧龙桥建模参数](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/wolong.py)将桥中心线放在 17.771 米和 −3.771 米处。地图、桥面、护栏和碰撞共用这组参数。

每幅桥面长 30 米、宽 6 米，桥面最高点比两端高约 2.05 米。钢拱主跨 25 米，矢高 4 米。日晷位于中轴方向 437 米、横向 7 米处，石盘直径约 7.4 米。以上均为模型尺寸，未经实测，刻线不能用于计时。

## 双桥全景的远山

[湖畔资源打包脚本](../tools/pack-lakeside.cjs)使用 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 9 张 Terrarium 高程瓦片。缩放级别为 11，横坐标 1701–1703，纵坐标 869–871。桥头附近的采样间距约为 69 米。高度按 `256 × R + G + B / 256 − 32768` 解码，单位为米。

以双桥全景机位（约 119.194334°E、26.06252°N）为中心，沿各个方向采样约 1.1 至 17.6 公里范围内的高程，把可见的山脊和坡面烘焙到天空贴图。山色和雾气由程序估算。漫游时远山随朝向变化，近距离位移不改变山脊轮廓。校园地面和道路标高仍沿用本项目的模型。数据提供方见[素材记录](../CREDITS.md#天空与湖畔材质)。
