# OpenCampus-FZU

**福州大学旗山校区的开源 3D 地图。** 从东门广场出发，绕过金字校名石，沿湖畔步道过卧龙桥到图书馆，或沿北环路走到教学楼前。默认用第三人称漫游，也可以切换到第一人称，或沿约 455 米的路线自动行走。

![东门广场的金字校名石、花坛与远处的钟楼](docs/walk.png)

## 打开体验

[在线漫游](https://donny-ai-note.github.io/OpenCampus-FZU/) · [查看路线图](https://donny-ai-note.github.io/OpenCampus-FZU/map.html) · [双桥全景](https://donny-ai-note.github.io/OpenCampus-FZU/?view=panorama) · [从图书馆出发](https://donny-ai-note.github.io/OpenCampus-FZU/?view=library)

[下载仓库 ZIP](https://github.com/donny-ai-note/OpenCampus-FZU/archive/refs/heads/main.zip) 并解压，保留目录结构，用支持 WebGL 的浏览器打开 [index.html](index.html)。网页版可离线运行，无需安装依赖或启动服务器。

| 林荫道 | 北环路的路线图 | 东区教学楼 |
| :---: | :---: | :---: |
| ![林荫道与绿化带](docs/grove.png) | ![东门至教学楼的路线图](docs/map.png) | ![教学楼前的台阶和花树](docs/arrival.png) |

- **切换视角**　点击右上角的「第三人称」或按 V，可以在人物跟拍和第一人称之间切换。拖动画面能绕人物环看，切换视角会保留所在位置和导览进度。
- **实时小地图**　右下角地图始终朝北，箭头标出人物位置和镜头朝向。点击地图放大或缩小。靠近地标时，画面会显示名称。
- **地标**　点右上角的「地标」，从湖畔步道、双桥全景、卧龙桥、日晷广场、图书馆或音乐厅开始自由行走。选「回到路线」可以回到最近的导览点。
- **手机**　左手拖摇杆前后左右移动，右手拖画面转向和俯仰。两只手可以同时操作。点「转身」看身后。在地标起点点「回正」可恢复原来的构图，第三人称自由行走时则回到人物身后。
- **电脑**　W / A / S / D 或方向键控制移动，按住 Shift 快走。鼠标拖动环顾四周，也可按 Q / E 左右旋转。按 Esc 回正视角。
- **自动导览**　点击「自动行走」或按空格，约 46 秒走完全程。手动移动会接管镜头。「回到路线」将你带回最近的导览位置并暂停。
- **快速定位**　点选四个站点或拖动进度条。也可以在[路线图](https://donny-ai-note.github.io/OpenCampus-FZU/map.html)中选择出发点。自由行走时，已走距离按实际位移累计，进度条指示最近的导览位置。
- **保存画面**　点击「明信片」导出 PNG，保留当前视角、地点和里程。

[手机竖屏预览](docs/mobile.png) · [从东门向外看](docs/outside.png)

## 思勤湖畔

[![从双桥之间望向日晷、图书馆与钟塔](docs/panorama.png)](https://donny-ai-note.github.io/OpenCampus-FZU/?view=panorama)

选择「双桥全景」，从思勤湖岸的石栏旁望向卧龙桥和图书馆。切到[第一人称](https://donny-ai-note.github.io/OpenCampus-FZU/?view=panorama&camera=first)，可以越过石栏看钢拱、钟塔和树冠在水面上的倒影。往后退两米，地标名称会重新出现。

切到「卧龙桥」，沿桥面走到对岸，绕过日晷和弧形花坛，就能看到图书馆入口上方的采光顶。

| 卧龙桥 | 日晷广场 |
| :---: | :---: |
| [![钢拱、扶手与桥头石阶](docs/bridge.png)](https://donny-ai-note.github.io/OpenCampus-FZU/?view=bridge) | [![日晷的铜针、时辰与校名](docs/dial.png)](https://donny-ai-note.github.io/OpenCampus-FZU/?view=dial) |
| **图书馆** | **湖畔步道** |
| [![图书馆南北馆、中庭和入口台阶](docs/library.png)](https://donny-ai-note.github.io/OpenCampus-FZU/?view=library) | [![思勤湖面和步道](docs/lake.png)](https://donny-ai-note.github.io/OpenCampus-FZU/?view=lake) |

可直接打开 `walk.html?view=lake`，或将 `view` 换成 `panorama`、`bridge`、`dial`、`library`、[`music`](docs/music.png)。这些地标与导览共用同一场景，支路不计入 455 米导览里程。

WebGL 2 模式会加载本地天空和材质，靠近湖区时还会尝试解压精细图书馆。浏览器不支持 gzip 流式解压或加载失败时，保留简化模型。性能较低的设备可打开 `walk.html?view=panorama&lite=1`，使用简化模型、植被和天空，关闭实时倒影与动态阴影。

## 模型来源与致谢

特别感谢 **[LILTJAYGOIN](https://github.com/LILTJAYGOIN)** 公开[《循弧入湖 · 福州大学旗山校区》v1.0.0](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0) 的建模脚本和参考说明。能逐项对照桥拱、日晷和图书馆的相对位置，得益于作者把这些细节的重建过程也分享了出来。

| 场景 | 引用内容与本项目的改动 |
| --- | --- |
| 图书馆精细模型 | 用上游[图书馆脚本](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/landmarks.py)单独生成 L01–L04，保留南馆、北馆与西翼、中庭、采光顶和钟塔。对齐本项目坐标，移除系统字体题字，调整材质并烘焙明暗，生成 [15 个可编辑部件](models/library-detail.blend)和离线网页模型。 |
| 卧龙桥 | 参考[双桥的间距、桥宽、钢拱和台阶参数](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/wolong.py)，在 Three.js 中重建桥体、栏杆、台阶和推行坡道，接入本项目的行走与碰撞。 |
| 日晷与广场 | 参考[日晷的盘面倾角、铜针和刻线布局](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/gnomon.py)及[广场铺装和花坛布局](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/waterfront.py)，在[湖畔场景](src/garden.js)中重新绘制几何体与文字。 |

《循弧入湖》由 LILTJAYGOIN 创作，AI 参与制作。上游原创模型与场景布置按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名使用，建模程序采用 [MIT 许可](models/LICENSE-fzu-qishan-campus.txt)。本项目保留自建的[图书馆简化模型](models/library.blend)、地图、导览与渲染逻辑。上方截图由 OpenCampus-FZU 实时渲染。

也感谢 **[LYFshota](https://github.com/LYFshota/FZU-Campus-3D)** 公开 FZU-Campus-3D 的校园效果图和资料索引，帮助我们对照画面、查找公开数据。我们没有复制该项目的代码、模型、照片、贴图或加工数据。

感谢 [Poly Haven](https://polyhaven.com/) 的 Sergej Majboroda、Jarod Guest、Rico Cilliers 和 Dimitrios Savva 提供天空、枝叶与混凝土纹理（CC0）。感谢 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 提供高程数据，帮助我们从桥头位置计算远山轮廓。

感谢 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)绘制校园道路与建筑轮廓，感谢 [Ma Shan Zheng 字体作者](https://github.com/google/fonts/tree/main/ofl/mashanzheng)和 [Three.js 贡献者](https://github.com/mrdoob/three.js)为校园题字和网页漫游提供支持。各项许可和实景参考见[素材记录](CREDITS.md)。

## 还原范围

目前可探索东门、中央花园、湖边、图书馆、音乐厅和东区教学楼周边的室外区域。建筑暂未开放室内。主要道路与部分建筑轮廓取自 [OpenStreetMap](data/README.md)。桥面标高、日晷刻线、湖岸、音乐厅位置与街景仍有估算成分，日晷仅作展示。导览里程沿地图折线计算，末段约 16 米为估算连接线，门址和具体楼栋入口有待实地核对。

双桥与图书馆之间的场地在模型中称为「日晷广场」。[福万广场位于博学厅前](https://es.fzu.edu.cn/info/1411/9972.htm)，本次未单独建模。山北行政楼及新增的两处教学区建筑采用 OpenStreetMap 轮廓。详见[来源与待核对项](data/README.md#校园地名和轮廓核对)。

本项目由爱好者独立制作，与校方无隶属关系，仅供漫游体验，请勿用于实地导航。

## 项目结构

OpenCampus-FZU 是静态网页应用。浏览器从本地数据读取道路和建筑轮廓，用 Three.js 绘制校园，再把行走位置同步到小地图。Blender 和 Python 用于制作模型，浏览时无需安装，也无需连接后端服务。

| 目录或文件 | 内容 |
| --- | --- |
| [src](src) | 三维场景、移动与碰撞、[跟随镜头](src/tour.js)、[学生模型与步态](src/student.js)、行人及光照 |
| [models](models) | 可编辑的 Blender 校名石和图书馆、GLB、离线模型数据与湖畔材质 |
| [data](data) | 地图快照、坐标系和数据提取说明 |
| [漫游页面](walk.html)与[交互脚本](walk.js) | 键盘、鼠标、触屏控制，明信片导出和离线模型加载 |
| [路线图](map.html)与[地图绘制](src/map.js) | 路线总览与实时小地图共用道路、建筑和湖岸数据 |
| [tools](tools) | 地图提取、模型生成与离线打包 |
| [tests](tests) | 路线、资源、控制和浏览器回归测试 |

报错或画面有偏差时，请附上米数、朝向和截图。开发、建模和提交格式见[贡献指南](CONTRIBUTING.md)。

## 许可

原创代码采用 [MIT 许可](LICENSE)。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，衍生数据库采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。字体、模型和第三方库的来源及许可见[素材记录](CREDITS.md)。
