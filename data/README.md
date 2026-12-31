# 旗山校区数据

| 想查什么 | 打开哪个文件 |
| --- | --- |
| 旗山校区哪些楼还缺模型，双子火山和科技园如何核对 | [核对结果与来源索引](../docs/buildings.md) |
| 按楼名、分区、楼号、模型状态或 Blender 编号查找 | [buildings.csv](buildings.csv) |
| 由地图编号反查清单、相交对象及覆盖比例 | [footprints.csv](footprints.csv) |
| 楼层数来自地图标注还是估算 | [expansion.json](expansion.json) 的 `buildings` |
| 原始地图上的校界、建筑轮廓、道路和场地 | [qishan.geojson](qishan.geojson) |
| 《循弧入湖》R4 原有建筑的位置和范围 | [r4-index.json](r4-index.json) |
| 中楼标牌用字 | [teaching-signs.ttf](teaching-signs.ttf)，[字体来源与修改说明](../CREDITS.md) |

## 以 52 号楼为例

在扩建清单里搜索 `52号楼`，可以找到地图编号 `1090410406`，所属集合是 `18 西区宿舍`。`storeys` 为 6，`source` 为 `building:levels`，说明六层来自公开地图的标注。若 `source` 为 `estimate`，楼层数来自估算。`rise_m` 是建模时采用的单层高度，单位为米。

用同一个编号在校园地图里查找原始轮廓。想看楼栋所在的片区，可以打开[覆盖图](https://github.com/donny-ai-note/OpenCampus-FZU/blob/main/docs/coverage.svg)。如果发现偏差，欢迎[反馈或修正](https://github.com/donny-ai-note/OpenCampus-FZU/blob/main/CONTRIBUTING.md)。

## 开放地图

[qishan.geojson](qishan.geojson) 收录 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的数据，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。经纬度顺序为经度、纬度，WGS 84。源文件取自 [Geofabrik 福建数据](https://download.geofabrik.de/asia/china/fujian.html)，快照时间为 2026-12-29 21:22:51 UTC。此仓库保留裁剪结果，重建模型不需要下载全省数据。

[抽取脚本](../tools/survey.py) 用 SHA-256 核对原始快照。以 [关系 12658065](https://www.openstreetmap.org/relation/12658065) 的两条外环为范围，根据内部代表点选取面，并裁剪道路线。保留 way ID、原始相关标签及分类。提取范围限于独立闭合 way 与道路中心线，未自动拼接其他多边形关系。

| 分类 | 数量 | 计数单位 |
| --- | ---: | --- |
| 校界 | 2 | 东西两片外环 |
| 建筑 | 72 | 轮廓，有些覆盖一组建筑 |
| 道路 | 182 | 来源 way，校界内可分段 |
| 运动场地 | 41 | 面，含嵌套球场 |
| 水域 | 5 | 面 |

## R4 对齐

[r4-index.json](r4-index.json) 从 LILTJAYGOIN 的[《循弧入湖》R4](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0) 提取，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 提供。保留 84 个建筑对象的投影、原作重点区、长湾山范围、水面投影和四组补景的包围盒。包围盒只描述对象范围，不能据此判断其中的每一栋楼已建模。

[配准脚本](../tools/atlas.py) 在校区尺度内把经纬度线性换算成米，再用 14 组对应建筑的面积质心求二维相似变换。所有地物共享同一组平移、旋转、缩放参数。控制点均方根残差约 6.04 米，反映这组匹配的拟合情况，不能用作测绘精度。两套数据的粒度和年代不同，不宜把轮廓数量直接相加或据此计算全校完成率。

## 扩建范围和待核项

[expansion.json](expansion.json) 列出配准参数、每个控制点的残差、扩建对象的来源和估算项。地图派生字段与 qishan.geojson 一同按 ODbL 1.0 提供。楼层、层高、造型和材质可以在 [layout.py](../tools/layout.py) 与 [models.py](../tools/models.py) 中调整。

- 32 个新增建筑独立成组。52 至 63 号楼和西南两栋公寓有楼层标签。其余 18 个使用类型估计，所有层高、外窗、屋面、阳台及设备均为示意。way 1386300563 的楼层字段为“26号楼”，仅用作暂定楼号。
- 38 个运动场地面包含 20 个篮球场、16 个网球场、田径场外轮廓和内部足球场。跑道弧线按足球场轴向拟合，个别位置略超出外轮廓。道路计数为 87 个来源 way 在建模区内的片段。两处新增池塘使用示意水位。树木由固定随机种子布置，树种与实际株数未经核实。
- `pending` 标明 7 处暂缓地物，含北侧三栋、两处泳池、南坡建筑和福友阁。另有 6 个公开建筑轮廓与 R4 投影相交面积不足自身的 40%，列入 `low_overlap_review`。这些区域保留原模型，不据此额外建楼。
- 基础合并网格保留 R4 的 84 个建筑对象，对 Out01、Out02、Out04 三组重叠补景和 Rd02 局部绿化带作了裁剪。清单中的移除实例数按模板行计数，树干与枝叶可能对应同一株植物。添加的行道树仅存在于合并场景。
- [思勤湖精修脚本](../tools/siqin_details.py)在单独的网格中替换钟楼原有指针，调整日晷、远景楼群材质和植被实例。新增部件不另计为建筑。数量见精修包中 `scene.json` 的 `info.OpenCampus.siqin`。
