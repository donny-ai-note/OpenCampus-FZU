# 旗山校区导览

[返回项目首页](../README.md) · [打开在线图集](https://donny-ai-note.github.io/OpenCampus-FZU/) · [查看校区全景](renders/overview.png)

## 在 Blender 里找一栋楼

用 Blender 打开 [Qishan-extension.blend](../models/Qishan-extension.blend)，把鼠标移到 3D 视图，按 `Home` 查看全部片区。右上角的大纲视图里有 5 个集合。比如要找 52 号楼，展开 `18 西区宿舍`，选中对应对象，按小键盘的 `.` 键就能拉近查看。

| 集合 | 内容 |
| --- | --- |
| [18 西区宿舍](renders/west.png) | 52 至 63 号楼，每栋可单独编辑 |
| [19 西南生活区](renders/homes.png) | 13 个建筑对象，包括公寓、快递服务中心和校内公交停车场 |
| [20 南区运动场](renders/south.png) | 2 个建筑对象、20 个篮球场、16 个网球场、田径场和场内足球场 |
| [21 东南片区](renders/pond.png) | 医学院和临水的 4 个建筑对象 |
| 22 扩建区地面与水岸 | 绿地、步道、两处水面，以及 87 条道路在建模范围内的路段 |

独立文件共有 75 个网格对象，使用基础材质。下图展示扩建区与 R4 合并后的效果，可以看到周围的建筑和沿路的树木。

| 西区宿舍 | 西南生活区 |
| --- | --- |
| ![西区成排的宿舍楼](renders/west.png) | ![西南片区的公寓和池塘](renders/homes.png) |
| **南区运动场** | **东南水岸** |
| ![田径场、足球场和球场群](renders/south.png) | ![水岸边的建筑和林带](renders/pond.png) |

## 在哪里能看到东门和思勤湖？

东门、思勤湖和图书馆的模型来自 LILTJAYGOIN 的[《循弧入湖》R4](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0)。要在 Blender 里同时编辑这些地标与扩建区，请[重建完整工程](../tools/README.md)。这两张近景和另外五张航拍图都由 OpenCampus-FZU 在合并场景中[设置机位并渲染](../tools/photograph.py)。

| 东门广场 | 思勤湖与图书馆 |
| --- | --- |
| ![从侧面看东门的校名石与门廊](renders/east-gate.png) | ![从卧龙桥上空看日晷广场与图书馆钟楼](renders/siqin.png) |

## 哪些地方还要核对？

[放大覆盖图](coverage.svg)可以看到深蓝色的 R4 原有建筑、橙色的新增建筑和斜线标出的 7 处待核地物。西区部分街块缺少可靠轮廓，北侧三栋建筑、长湾山一带的泳池和建筑、福友阁暂缓建模。

![旗山校区覆盖图，标出原有建筑、扩建区和暂缓建模的地物](coverage.svg)

14 组控制点的配准均方根残差约为 6.04 米。立面、层高、植被和场地细节含估算。可以[逐栋核对楼层记录](../data/expansion.json)，或阅读[数据来源与对齐方法](../data/README.md)。

原创模型与渲染图采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0。详见[素材与署名](../CREDITS.md)。
