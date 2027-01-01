# 参与 OpenCampus-FZU

## 发现楼号、层数或位置有误

先看[覆盖图](docs/coverage.svg)，再到[扩建清单](data/expansion.json)搜索楼名或地图编号。例如，52 号楼对应 `1090410406`，在 Blender 的 `18 西区宿舍` 集合里。

欢迎[提交 Issue](https://github.com/donny-ai-note/OpenCampus-FZU/issues/new)，写清片区、楼名、目前的偏差和可核对的依据。没有楼号时，可以在覆盖图上圈出位置。

## 修改模型或图集

| 想改什么 | 从哪里开始 |
| --- | --- |
| 在 Blender 里编辑一栋楼 | 按[分区导览](docs/README.md)找到集合，编辑后另存 |
| 选择建筑、修正估算楼层或调整地面范围 | [layout.py](tools/layout.py) |
| 修改立面、屋顶、球场或道路造型 | [models.py](tools/models.py) |
| 校正中楼导向牌、门厅五金或领书点 | [teaching.py](tools/teaching.py) |
| 调整思勤湖地标、水岸、入镜建筑和植被 | [siqin_details.py](tools/siqin_details.py) |
| 修改晋江楼窗套、教学区屋面、钟楼及图书馆近景 | [campus_closeups.py](tools/campus_closeups.py) |
| 调整晴天航线、相机和采样 | [siqin_flight.py](tools/siqin_flight.py) |
| 调整原场景与扩建区的衔接、补景和树木 | [expand.py](tools/expand.py) |
| 核对地图裁剪、坐标对齐和原有建筑 | [数据说明](data/README.md)、[survey.py](tools/survey.py)、[atlas.py](tools/atlas.py) |
| 更新覆盖图、拍摄机位或图集页面 | [coverage.py](tools/coverage.py)、[photograph.py](tools/photograph.py)、[index.html](index.html) |

如果改动需要出现在下次重建的模型里，请同步修改对应数据或脚本。手动编辑的 Blender 文件不会自动更新摄影网格。`data/expansion.json` 由脚本生成，重建时会覆盖手工修改。

## 提交前检查

按[重建指南](tools/README.md)第一步准备 Python 环境。在同一个 PowerShell 窗口中运行以下命令，无需下载 R4 就可以检查文档链接、图集和地理数据。

```powershell
& $py -m unittest discover -s tests -v
```

- 更新建筑或道路后，重新生成网格和覆盖图，查看[扩建清单](data/expansion.json)中的来源、估算项和重叠情况。原始网格和合并网格都在本地时，测试还会检查合并结果。
- 导出模型后，按[重建指南](tools/README.md)核验相应的 Blender 文件。更新图集后，在浏览器中打开 [index.html](index.html) 检查图片和下载入口。
- 引入新素材时，在[素材与署名](CREDITS.md)中写明来源、许可和改动。

每次提交围绕一个独立可检查的改动。英文标题按范围从大到小排列，使用祈使动词，标题后空一行，正文列出主要变更。

```text
campus: models: add the west residential blocks

- Generate one editable object per building footprint
- Record floor estimates and source identifiers
```
