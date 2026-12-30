# OpenCampus-FZU

福州大学旗山校区的开源三维校园模型。建筑、道路、水岸和运动场按米制坐标组织，可在 Blender 中逐栋编辑，也可用 OpenGL 与 GLSL 离线渲染。

[查看校区图集](https://donny-ai-note.github.io/OpenCampus-FZU/) · [下载独立扩建模型（7.9 MB）](https://raw.githubusercontent.com/donny-ai-note/OpenCampus-FZU/main/models/Qishan-extension.blend) · [重建完整 Blender 工程](CONTRIBUTING.md) · [素材与许可](CREDITS.md)

![旗山校区西南上空，西区宿舍、教学区与南区运动场](docs/renders/overview.png)

## 模型覆盖

底图采用 LILTJAYGOIN [《循弧入湖 · 福州大学旗山校区》v1.0.0](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0) 的 R4 场景。合并工程保留原作 84 个建筑对象，新增 32 个，共 **116 个可独立编辑的建筑对象**。一座楼可能由多个对象组成，外围成片补景不计入这个数字。

| 区域 | 本次扩建 |
| --- | --- |
| 西区 | 52 至 63 号楼，按独立轮廓建模 |
| 西南生活区 | 13 个建筑对象，含公寓、快递服务中心和公交停车场 |
| 南区 | 2 个建筑对象、20 个篮球场、16 个网球场、田径场和场内足球场 |
| 东南片区 | 医学院与沿水岸分布的 4 个建筑对象，合计 5 个 |
| 道路与水域 | 87 条来源道路的局部路段、2 处水面，以及沿路和场地布置的树木 |

![旗山校区覆盖图，橙色为新增建筑，斜线为暂缓地物](docs/coverage.svg)

[查看可放大的覆盖图](docs/coverage.svg) · [逐栋查看来源与层数](data/expansion.json) · [对齐方法与缺口](data/README.md)

这是一份社区重建模型。校界和新增轮廓来自 OpenStreetMap。14 组控制点的均方根残差约为 6.04 米。新增建筑中有 14 个采用公开楼层标签，其余 18 个为估算。立面、层高、树木和场地细部均为示意。西区部分街块仍缺少可靠楼栋轮廓，北侧三处建筑、长湾山一带的泳池和建筑、福友阁暂缓建模。

## 分区预览

| 西区宿舍 | 南区运动场 |
| --- | --- |
| ![西区](docs/renders/west.png) | ![南区](docs/renders/south.png) |
| 西南生活区 | 东南水岸 |
| ![生活区](docs/renders/homes.png) | ![水岸](docs/renders/pond.png) |
| 东门 · R4 原场景 | 思勤湖与图书馆 · R4 原场景 |
| ![东门](docs/renders/east-gate.png) | ![图书馆](docs/renders/siqin.png) |

## 打开与编辑

- **独立扩建文件**包含 5 个集合、75 个网格对象和基础材质，可离线打开。默认对准西区，在 Blender 中按 Home 查看所有片区。
- **完整工程**用[固定版本的原始发行包](https://github.com/LILTJAYGOIN/fzu-qishan-campus/releases/tag/v1.0.0)与本仓库脚本合并。包含原有校区、扩建区域、贴图、植被和摄影机。详见[本地重建与核验](CONTRIBUTING.md)。

## 署名

模型和图集基于 LILTJAYGOIN 的《循弧入湖》扩建，新增部分由 OpenCampus-FZU 贡献者制作，原创视觉内容按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，使用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。项目程序按 [MIT](LICENSE) 提供。第三方素材与修改记录见 [CREDITS.md](CREDITS.md)。
