# 素材记录

## 场景与模型

- [校名石](models/east-gate.blend)由本项目在 Blender 中独立生成。石体、景墙、教学楼立面、植物、行人和简化天空等原创造型及代码随项目采用 [MIT 许可](LICENSE)。地图衍生数据和字体保留各自的许可。
- 金色「福州大学」四字、[校训](https://www.fzu.edu.cn/info/1044/1004.htm)、场景路牌和日晷字样使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 的字形转成网格。Copyright 2018 The Ma Shan Zheng Project Authors，附 [SIL Open Font License 1.1](models/OFL.txt)。仓库未附字体文件。题字为场景示意，未使用校徽或校方题字原图。
- 东门外观及轴线构图参考[福州大学基建管理处](https://hjz.fzu.edu.cn/)与 [Fuzhou University 介绍页](https://leverageedu.com/universities/fuzhou-university/)的校园照片。照片未嵌入项目。文档配图和兴趣卡场景图均为本项目渲染截图。

## 图书馆与湖畔

### 《循弧入湖》的使用范围

[《循弧入湖 · 福州大学旗山校区》v1.0.0](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0) · LILTJAYGOIN，AI 参与制作 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。感谢作者公开制作工程和[素材许可说明](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/CREDITS.md)。上游程序的[MIT 许可与版权声明](models/LICENSE-fzu-qishan-campus.txt)随仓库保留。

- **图书馆**。本项目用[转换脚本](tools/library_detail.py)调用上游 [landmarks.library](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/landmarks.py)，单独生成 L01–L04 的 15 个网格。以日晷为基准转换坐标，排除系统字体，合并重合顶点，调整材质并将环境遮蔽烘焙至顶点颜色。[Blender 精细模型](models/library-detail.blend)、导出的 GLB 和[离线压缩数据](models/library-detail.js)均保留原作署名和改编说明，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 分享。
- **卧龙桥和日晷广场**。[湖畔场景](src/garden.js)依据 [wolong.py](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/wolong.py) 的桥梁参数、[gnomon.py](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/gnomon.py) 的日晷轮廓和时辰角度、[waterfront.py](https://github.com/LILTJAYGOIN/fzu-qishan-campus/blob/v1.0.0/制作/waterfront.py) 的分区与铺装布局，在 Three.js 中重建，并按本地岸线调整台阶、坡道、花坛和碰撞边界。相关造型与布置的改编沿用上方署名。
- 本项目未从上游工程打包第三方纹理、人物、车辆、音频、影片或实拍照片。下列天空与材质素材从各自的来源单独下载。湖区截图由本项目渲染，其中的改编模型沿用以上署名。

### 天空与湖畔材质

感谢 Poly Haven 和下列作者按 [CC0 1.0](https://polyhaven.com/license) 分享素材。[打包脚本](tools/pack-lakeside.cjs)将加工后的图像转成 WebP，嵌入[本地资源](models/lakeside.js)。

| 素材 | 作者 | 在本项目中的用途 |
| --- | --- | --- |
| [Sunflowers (Pure Sky)](https://polyhaven.com/a/sunflowers_puresky) | Sergej Majboroda 原作，Jarod Guest 处理天空 | 取 4K HDR 上半球，调整曝光、色调与朝向，叠加远山，用于天空背景和窗玻璃反光。 |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers | 从叶片颜色贴图中裁出一枝，重绘透明轮廓，组合出湖畔树冠。 |
| [Concrete Floor Worn 02](https://polyhaven.com/a/concrete_floor_worn_02) | Dimitrios Savva | 将颜色贴图缩至 512 像素，用明暗纹理表现桥体涂层、石材和岸边水渍。 |

远山使用 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 Terrarium 高程数据，按[数据说明](data/README.md#双桥全景的远山)计算山脊和坡面明暗。全球 GMTED2010 与 SRTM 数据由美国地质调查局（USGS）提供，全球 ETOPO1 数据来自美国国家海洋和大气管理局（NOAA）。参见[数据署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。

### 自建模型与实景参考

- [图书馆简化模型](models/library.blend)与[建模脚本](tools/make_library.py)由本项目制作。主楼平面沿用 OSM 建筑 938330356。[福州大学图书馆本馆概况](https://lib.fzu.edu.cn/bggk.htm)用于核对主楼层数，[《图书馆与读者》第 3 页](https://lib.fzu.edu.cn/__local/2/C4/97/65D22BFE5C26CB21BACB4A8E66D_E1B7425D_14CF10.pdf#page=3)的外景照片用于判断塔楼、两翼柱廊和入口的相对位置。拍摄时间未知。塔高、窗格、钟面和背面细节按比例估计。
- 中轴线、桥、湖岸与音乐厅参考[校内考场位置示意图第 14 页](https://jxxy.fzu.edu.cn/__local/6/6C/B9/41D690FF1C990ADDCD3600974F4_09D727DF_DFD1F.pdf#page=14)中的相对方位。水体边界、步道、音乐厅立面与导览牌为示意。上述参考图片没有嵌入仓库。
- [会议场地实景照片](https://www.maynoothuniversity.ie/miec/sino-irish-conference-2025/venue)用于核对双桥弧度、金属栏杆、日晷、门廊与钟塔方位。另感谢 [LYFshota 的 FZU-Campus-3D](https://github.com/LYFshota/FZU-Campus-3D) 提供公开效果图作为视觉对照。

## 地图

[东门片区道路与建筑](data/README.md) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。位置辨认参考[校方公开资料第 14 页](https://jxxy.fzu.edu.cn/__local/6/6C/B9/41D690FF1C990ADDCD3600974F4_09D727DF_DFD1F.pdf#page=14)。

[FZU-Campus-3D 素材清单](https://github.com/LYFshota/FZU-Campus-3D/blob/main/CREDITS.md)提供了查找公开数据的线索。本仓库从上游独立提取道路与建筑数据，没有使用该项目的网格、代码、照片或加工数据。

## 运行依赖

- [Three.js 0.160.1](https://www.npmjs.com/package/three/v/0.160.1) 及同版本的 GLTFLoader 采用 [MIT 许可](vendor/LICENSE)。加载器使用 [esbuild 打包脚本](tools/bundle-loader.cjs) 复用网页中的 Three.js 实例。
