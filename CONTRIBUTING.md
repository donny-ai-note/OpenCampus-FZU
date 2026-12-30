# 编辑与离线摄影

上游固定为 LILTJAYGOIN/fzu-qishan-campus v1.0.0，提交 `6de4f055c05183c9c3d2e524b6b36b3809647985`。上游网格与 Blender 工程共享一个场景原点，X 向东、Y 向北、Z 向上，1 单位为 1 米。地面使用相对标高。

## 准备 R4

使用 Windows 版 Blender 5.3.0、CPython 3.13、Git、curl 和支持 OpenGL 4.3 的显卡验证。在仓库根目录用 PowerShell 执行以下命令。将 BLENDER 指向本地可执行文件。如果 blender 已在 PATH 中，可以把变量设为 blender。

```powershell
$env:BLENDER = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
python -m venv .venv
$py = '.\.venv\Scripts\python.exe'
& $py -m pip install -r requirements.txt
& $py tools/r4.py prepare
& $py tools/r4.py verify
```

准备脚本只检出建模、摄影及其支持文件，按 SHA-256 验证两个[发行包](https://github.com/LILTJAYGOIN/fzu-qishan-campus/releases/tag/v1.0.0)，合计约 1.15 GB。已有压缩包时给 prepare 添加 `--downloads 路径`。只需生成网格或渲染时可用 `--mesh-only` 省去原始 Blender 包和原版工程检查。下载和场景缓存均在被忽略的 `.campus/` 中。

原版工程位于 `.campus/r4/工程/循弧入湖_工作版_AV11_R4.blend`。保留工程内相对贴图路径，修改前另存。核验会检查单独的对象、材质、实例、相机轨迹和动作采样。

## 扩建与导出

如只想编辑扩建部分，直接打开 [Qishan-extension.blend](models/Qishan-extension.blend)。默认视图对准西区，按 Home 可以查看其余区域。完整工程需保留 R4 的纹理目录，重建前可用 prepare 的 `--mesh-only` 参数。

```powershell
& $py tools/expand.py
& $py -m unittest discover -s tests -v
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py
& $py tools/r4.py verify --expanded
& $py tools/package_blend.py
```

生成的工程为 `.campus/r4/工程/OpenCampus-FZU.blend`，另有带贴图、数据、许可和核验报告的 `.campus/dist/OpenCampus-FZU-Blender.zip`。完整工程以发行包和本仓库脚本重建，生成物不进入 Git 历史。保留原始 R4 场景。重复运行导出时，请先把已有的同名 .blend 另存到其他位置。

1. 在 [layout.py](tools/layout.py) 选择地物、设置候选层数和地面范围。在 [models.py](tools/models.py) 改立面、球场和路网构造。
2. [expand.py](tools/expand.py) 生成新增网格与独立合并包，保留原始建筑，更新 [扩建清单](data/expansion.json)。合并包只用于离线摄影和生成工作文件。再次生成会更新这些派生文件。
3. 在 Blender 的 18 至 22 号集合内按楼栋编辑。对象属性保存来源、估计尺度和待核备注。完整场景还包含原作植被、相机和场景布置。独立小文件使用固有色，方便独立编辑。
4. 若要重建小文件，先移出已有的 `models/Qishan-extension.blend`，再运行以下两条命令。只做核验时运行第二条即可。

```powershell
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py -- extension
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 models/Qishan-extension.blend -P tests/check_blend.py
```

## 覆盖图与航拍

```powershell
& $py tools/coverage.py
& $py tools/photograph.py overview west south homes pond --full
```

覆盖图只依赖已收录的数据及 NumPy、Shapely。渲染使用合并场景，五个机位写入 `.campus/r4/out/full/`，同名预览和渲染可重新生成。省去 `--full` 会输出到 preview。核对通过的静帧保存在 [docs/renders](docs/renders/)。

只有更新数据索引时才需要重新运行 `tools/atlas.py`。如需复现原始裁剪，运行 `tools/survey.py <福建快照文件路径>`。更新快照前应逐项核对校界、控制点、地物标识与既有几何体，见[数据说明](data/README.md)。

## 原始场景试拍

```powershell
& $py tools/r4.py frame 5957 --quality full
& $py tools/r4.py frame 7841 --quality full
```

输出在 `.campus/r4/out/`。帧号从 0 开始，Blender 帧号加 1。默认预览采样为 4/2/1，完整输出为 48/12/6。已有输出会保留，复拍前请移走旧图。机位与光影由摄影程序及 GLSL 计算，直接用 Blender 渲染会得到不同结果。Blender 中的编辑不会自动回写到摄影网格。

## 提交约定

每次提交围绕一个独立可检查的改动。英文标题按范围从大到小排列，使用祈使动词，标题后空一行，正文列出主要变更。

```text
campus: models: add the west residential blocks

- Generate one editable object per building footprint
- Record floor estimates and source identifiers
```
