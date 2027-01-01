# OpenCampus-FZU

福州大学旗山校区的开源三维模型，可在 Blender 中逐栋编辑。

[看图集](https://donny-ai-note.github.io/OpenCampus-FZU/) · [教学区模型（15.3 MB）](models/Qishan-teaching.blend) · [扩建模型（7.9 MB）](https://raw.githubusercontent.com/donny-ai-note/OpenCampus-FZU/main/models/Qishan-extension.blend) · [重建完整工程](tools/README.md)

![隔着福万广场俯瞰沿弧线排开的七栋公共教学楼](docs/renders/teaching.png)

**教学区模型**从西三延伸到东三。打开集合 `04 公共教学区`，选中 `T04` 查看中楼。新增的[门厅导向牌](docs/renders/mid-hall.png)和[开学领书点](docs/renders/mid-books.png)可以分别隐藏或编辑。

**扩建模型**包含西区宿舍、西南生活区、南区运动场和东南水岸。两份独立模型都使用基础材质，在 Blender 中按 `Home` 可查看全貌。图集由 OpenCampus-FZU 在含人物、植被和周边地标的完整场景中[取景渲染](tools/photograph.py)。

## 换一台电脑重建思勤湖精修版

精修版包含完整校园、图书馆与钟楼、卧龙桥、日晷和湖岸。打开后默认进入 5 秒晴天航线。仓库保存建模脚本、数据、字体和机位，完整场景及视频在本地生成。

**已经在 Blender 里改过模型？** 换电脑前先按[迁移与核验指南](docs/siqin-rebuild.md)备份工程。Git 不会同步 `.campus/` 里的文件。

在 Linux 上准备 Python 3.12、Git、curl 和 Blender 5.3.1。把 `blender` 加入 PATH，或将环境变量 `BLENDER` 设为可执行文件的完整路径。首次重建会下载并校验固定版本的 R4 源码和约 520 MiB 的视觉资源。

```sh
git clone https://github.com/donny-ai-note/OpenCampus-FZU.git
cd OpenCampus-FZU
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python tools/r4.py build-siqin
```

成功后打开 `.campus/r4/工程/OpenCampus-FZU-Siqin.blend`。保留同目录下的贴图和 `opencampus-siqin.zip`，后续手动改模可用它回写。查看[Windows 步骤和航拍命令](tools/README.md)或[核对重建结果](docs/siqin-rebuild.md)。

如需近看晋江楼窗套、中楼门厅、图书馆采光顶和钟楼，可以在此基础上[生成建筑近景版](tools/README.md)。新增构件放在独立的 `26 建筑近景` 集合中，支持在 Blender 里逐项隐藏、修改和回写。构件尺寸根据原模型推定。

**[校园地标模型（10.3 MB）](models/Qishan-landmarks.blend)** 包含翠微湖福友阁、宏晖文体综合馆和思勤湖日晷。打开后先看到福友阁，在大纲视图选中其他对象后按小键盘 `.` 可定位。[查看三处渲染与建模依据](docs/landmarks.md)。

[![福友阁的青瓦、圆洞门与临水廊桥](docs/landmarks/fuyou.jpg)](docs/landmarks.md)

## 校园建到了哪里？

我们在 LILTJAYGOIN 的[《循弧入湖》v1.0.0](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0)（R4）基础上，补建了西区宿舍、西南生活区、南区运动场和东南水岸。

基础版合并后有 **116 个建筑对象**，其中 84 个来自 R4，32 个由本项目新增。一栋楼可能由多个对象组成。新增建筑中，14 个有公开楼层记录，另外 18 个使用估算值。可选的校园地标版加上福友阁和宏晖馆，共 **118 个建筑对象**。

[查看建筑缺项和核对依据](docs/buildings.md) · [逐栋查清单](data/buildings.csv) · [查看覆盖图](docs/coverage.svg) · [按片区看模型](docs/README.md) · [核对楼层和来源](data/README.md)

## 仓库导航

| 目录 | 可以找到什么 |
| --- | --- |
| [models/](models/) | 可直接打开的教学区和扩建区 Blender 文件 |
| [docs/](docs/) | 校区覆盖图、分区渲染图和 Blender 集合编号 |
| [data/](data/) | 校园地图、R4 建筑索引、逐栋估算依据和待核对清单 |
| [tools/](tools/) | 重建完整工程、导出模型和渲染图集的步骤与脚本 |
| [tests/](tests/) | 网页、地理数据和 Blender 文件的检查脚本 |
| [licenses/](licenses/) | 上游代码与标牌用字的许可原文 |

下载整个仓库后，用浏览器打开 [index.html](index.html) 就能离线看图。想纠正楼层、补充建筑或更新图集，请看[参与指南](CONTRIBUTING.md)。

## 致谢与许可

感谢 **LILTJAYGOIN** 开源[《循弧入湖 · 福州大学旗山校区》](https://github.com/LILTJAYGOIN/fzu-qishan-campus/releases/tag/v1.0.0)，让我们能沿用原作的校园场景、建模工具和渲染程序。感谢 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)提供校界、建筑轮廓和道路数据。

程序采用 [MIT](LICENSE)，可授权的原创模型和渲染图采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，地图数据 © OpenStreetMap contributors，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。[查看署名示例、修改记录与第三方素材来源](CREDITS.md)。
