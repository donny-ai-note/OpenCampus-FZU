# OpenCampus-FZU

**福州大学旗山校区的开源 3D 漫游。** 从东门附近出发，沿北环路转入教学区，走到教学楼前。全程约 455 米，自动漫游约 46 秒。下载一次即可在浏览器中离线体验。

[下载项目 ZIP](https://github.com/donny-ai-note/OpenCampus-FZU/archive/refs/heads/main.zip) · [地图数据说明](data/README.md) · [反馈路线问题](https://github.com/donny-ai-note/OpenCampus-FZU/issues)

| 东门出发 | 沿途路线 | 到达教学楼 |
| :---: | :---: | :---: |
| ![林荫道旁的东门路牌](docs/walk.png) | ![北环路及教学区的二维路线图](docs/map.png) | ![教学楼前的终点视角](docs/arrival.png) |

## 打开体验

解压 ZIP，保留文件夹结构，用支持 WebGL 的浏览器打开 **[walk.html](walk.html)**。无需安装依赖或启动服务器。

- **自动漫游**　点击「自动行走」，镜头会沿路线转弯。途中可以暂停，拖动画面观察四周。
- **手动行走**　按住 ↑ / ↓ 或 W / S 沿路线前进、后退。点击「回起点」恢复初始视角。
- **查看路线**　点击「路线图」或打开 [map.html](map.html)，拖动滑块查看每个路段的位置。

## 还原范围

当前版本是一段固定路线的三维白模。道路走向与建筑轮廓取自 OpenStreetMap，二维地图和三维场景共用一份数据。场景中的楼高、窗户、树木和路牌均为示意。东门起点与具体楼栋入口尚待实地核对，地图末尾约 16 米的虚线表示估算路段。

这是独立制作的非官方项目，仅供校园漫游体验，不用于实地导航。

## 参与完善

熟悉这条路线？欢迎在 [Issues](https://github.com/donny-ai-note/OpenCampus-FZU/issues) 中留下画面右上角的米数、朝向和你看到的差异。这样其他人可以在同一位置复现问题。

## 代码与数据

项目使用 Three.js 和原生 JavaScript。场景与行走逻辑见 [walk.js](walk.js)，地图提取脚本见 [tools/extract.mjs](tools/extract.mjs)。早期的 [林荫道测试页](index.html) 使用虚构场景，独立于校园路线。

- 原创代码采用 [MIT 许可](LICENSE)。Three.js 保留[原许可](vendor/LICENSE)。
- 地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，衍生数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。详见[数据来源与处理过程](data/README.md)。
