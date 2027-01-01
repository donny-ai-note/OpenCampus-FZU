# 素材与署名

## 《循弧入湖 · 福州大学旗山校区》

LILTJAYGOIN 创作，AI 参与制作。[v1.0.0 源码](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0) · [发行页](https://github.com/LILTJAYGOIN/fzu-qishan-campus/releases/tag/v1.0.0) · [上游权利说明](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/CREDITS.md)

- 上游自有代码和着色器使用 MIT 许可。保留 [LILTJAYGOIN 与贡献者的版权声明和许可全文](licenses/R4-MIT.txt)。
- 可授权的原创模型、场景布置、摄影轨迹、剧照与文档采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本项目固定上游版本、校验数据并重建工作目录。东门、思勤湖与图书馆等地标沿用 R4 模型。
- 保留完整来源、作者、作品名、许可链接和修改说明。上游权利不涵盖第三方标志、题字或校方背书。图片用于说明非官方校园重建。
- 原始素材由准备脚本从上游发行页按需获取。原始实拍照片、研究图纸、影片及声音不随本项目分发。

## 第三方资产

图集页眉的福州大学校徽来自[福州大学官网「校标校训」](https://www.fzu.edu.cn/info/1044/1004.htm)。校徽仅用于标识学校，不代表校方背书。项目的开放许可不涵盖该标志。

| 内容 | 许可和来源 |
| --- | --- |
| 纹理与环境天空 | Poly Haven，[CC0](https://polyhaven.com/license)，见[明细](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/credits/surfaces.json) |
| 车辆与街具、基础人物 | 上游收录时标记为 CC0，见 [Tevy](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/credits/tevy.json) 与 [Mint](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/credits/mint.json) 的分项记录 |
| 远山 | [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，数据归属见下文 |
| 中楼导向牌、横幅和桌牌 | [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)，© 2014–2021 Adobe，[SIL OFL 1.1](licenses/NotoSansSC-OFL.txt)。项目将字重固定为 650，合并重叠笔画，仅保留所需的 17 个汉字。 |

Mapzen Terrain Tiles. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data courtesy of the National Oceanic and Atmospheric Administration. [Attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)

## 校园地理数据

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，由 [Geofabrik](https://download.geofabrik.de/asia/china/fujian.html) 提供福建快照。裁剪后的校园数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。R4 建筑索引取自上游，按 CC BY 4.0 署名。[原始标识、抽取和对齐方法](data/README.md)。

## 本项目

[MIT](LICENSE) 适用于本仓库原创程序。OpenCampus-FZU 贡献者可授权的新增三维造型、场景布置及渲染图使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。校区要素和扩建清单中的地图数据按 ODbL 1.0 开放，见 [data/](data/)。各第三方资产沿用其原许可。

相对 R4 的调整包括新增宿舍、南区运动设施、道路和水岸，裁去相交的绿化带和背景建筑，调整树木等静态实例。扩建文件沿用上游色板、建模接口和坐标。

教学区文件保留 R4 集合 04 的 17 个网格，包括七栋公共教学楼、附属建筑、连廊、台阶和采光顶。OpenCampus-FZU 增加了门厅五金、东西楼导向牌和可单独隐藏的领书布置，完整场景另放置了四位学生。感谢福州大学教务处公开[教材发放安排](https://jwch.fzu.edu.cn/info/1042/13876.htm)。通知用于核对领书地点和学院名称，未据此确定门牌、标识样式或桌位。

思勤湖精修版在 R4 与合并网格上继续制作。OpenCampus-FZU 补建图书馆立面和采光顶、钟楼指针、卧龙桥、日晷、岸石及入镜建筑细部，调整湖边植物和树冠。晴天光照、11 个检查机位与 5 秒航线由本项目设置，样片使用 R4 渲染器逐帧输出。原作的完整校园航线仍保留在 Blender 工程中。

建筑近景版沿用思勤湖精修网格。OpenCampus-FZU 依据已有的窗洞、女儿墙和楼层位置，为晋江楼、七栋公共教学楼和图书馆补建立面、屋面、连廊与钟面构件。新增部分在集合 26 中单独保存。板缝、固定件、百叶和检修轨等均按比例推定，未做现场测绘。近景摄影采用 R4 的原有日照和显示曲线。

校园地标版沿用 R4 的 E01 石盘、原有时辰和题字轮廓。OpenCampus-FZU 增加嵌字和晷针座，按地图与公开照片建造福友阁和宏晖文体综合馆外景，另行绘制馆名。福友阁参考 © OpenStreetMap contributors 的 [1386307884 号轮廓](https://www.openstreetmap.org/way/1386307884)。[参考资料与估算范围](docs/landmarks.md)列出校方和航拍来源。参考照片没有打包进工程或用作纹理。

## 图集制作

OpenCampus-FZU 在合并场景中设置了[固定机位](https://github.com/donny-ai-note/OpenCampus-FZU/blob/main/tools/photograph.py)。所有图集照片均在本地用 R4 的 OpenGL 渲染器、着色器和色彩曲线重新生成，未使用原作剧照、成片截图或原摄影轨迹。校区覆盖图由[绘图脚本](https://github.com/donny-ai-note/OpenCampus-FZU/blob/main/tools/coverage.py)依据对齐后的 OpenStreetMap 数据和 R4 建筑索引绘制。

建议署名如下。

> OpenCampus-FZU 贡献者，基于 LILTJAYGOIN 的[《循弧入湖》](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0)扩建，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0。详见[修改与第三方来源](https://github.com/donny-ai-note/OpenCampus-FZU/blob/main/CREDITS.md)。
