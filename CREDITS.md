# 素材记录

初始测试场景由代码生成，无外部模型、地图、照片或贴图。
渲染依赖 [Three.js 0.160.1](https://www.npmjs.com/package/three/v/0.160.1)，采用 MIT 许可，保留原文件及 [许可全文](vendor/LICENSE)。

## OpenCampus-FZU 候选来源（尚未导入）

线索来自 [FZU-Campus-3D 素材清单](https://github.com/LYFshota/FZU-Campus-3D/blob/main/CREDITS.md)。从各发布方独立取数，不提取该项目的网格、纹理或加工数据。

| 来源 | 适用范围 | 发布前检查 |
| --- | --- | --- |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | 首选道路、水体、建筑轮廓。先检查旗山校区覆盖率和楼层字段 | 展示 © OpenStreetMap contributors 和许可链接。单独管理数据库，公开使用衍生数据库时核对 ODbL 共享要求 |
| [Poly Haven](https://polyhaven.com/license) | 植被、天空、材质 | CC0 资产，记录单项链接，排除网站预览图 |
| [Mint](https://mint.gg/free-3d-models/student-with-backpack) | 背包学生角色 | 此模型为 CC0，另测骨骼和动作适配 |
| [WorldCover 2021](https://esa-worldcover.org/en/data-access) | 校外绿地、水体分区 | CC BY 4.0，保留官方署名并标注处理方式 |
| [GHS-BUILT-H](https://human-settlement.emergency.copernicus.eu/ghs_buH2023.php) | 100 米网格，仅估算远景街区高度 | 下载时核实版本、引用及许可，不能据此推定单栋楼高 |
| [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/) | GLO-30 远山轮廓，含建筑和植被的表面高程 | 保留对应产品许可、来源及修改声明 |

实际导入时记录下载日期、版本、修改步骤、文件路径和发布署名。实拍、航拍、校区总图需单独核实来源和使用范围。

## 已导入的数据

[东门片区道路与建筑](data/README.md) © OpenStreetMap contributors，ODbL 1.0，独立于代码许可。
