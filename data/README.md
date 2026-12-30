# 旗山校区底图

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

[r4-index.json](r4-index.json) 从 LILTJAYGOIN 的[《循弧入湖》R4](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0) 提取，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 提供。保留 84 个建筑对象的投影、原作重点区和四组补景的包围盒。包围盒只描述对象范围，不能据此判断其中的每一栋楼已建模。

[配准脚本](../tools/atlas.py) 在校区尺度内把经纬度线性换算成米，再用 14 组对应建筑的面积质心求二维相似变换。所有地物共享同一组平移、旋转、缩放参数。控制点均方根残差约 6.04 米，反映这组匹配的拟合情况，不能用作测绘精度。两套数据的粒度和年代不同，不宜把轮廓数量直接相加或据此计算全校完成率。
