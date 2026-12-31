# 重建完整 Blender 工程

要把西区宿舍、南区运动场与 R4 的东门、思勤湖、图书馆放进同一份工程，请依次完成下面三步。只想编辑扩建区，可以直接[下载独立模型](https://raw.githubusercontent.com/donny-ai-note/OpenCampus-FZU/main/models/Qishan-extension.blend)，按[分区导览](../docs/README.md)找到目标楼栋。

以下三步在 **仓库根目录** 的同一个 PowerShell 窗口中运行。已验证的环境为 Windows、Blender 5.3.0、CPython 3.13、Git、curl 和支持 OpenGL 4.3 的显卡。

<details>
<summary>在 Linux 上只重建图集</summary>

使用 Python 3.12、Git、curl 和 OpenGL 4.3 即可。在仓库根目录执行以下命令。跳过 Blender 工程包后，只需下载约 520 MiB 的场景资源。

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python tools/r4.py prepare --mesh-only
python tools/expand.py
python tools/coverage.py
python tools/photograph.py overview west south homes pond east-gate siqin --full
```

生成的覆盖图会更新到 [docs/coverage.svg](../docs/coverage.svg)，七张渲染图保存在 `.campus/r4/out/full/`。再次运行会更新同名文件和[扩建清单](../data/expansion.json)。

</details>

## 1. 准备环境

把 `BLENDER` 改为本地可执行文件的路径。如果 Blender 已加入 PATH，变量可直接设为 `'blender'`。

```powershell
$env:BLENDER = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
python -m venv .venv
$py = '.\.venv\Scripts\python.exe'
& $py -m pip install -r requirements.txt
```

## 2. 下载并核验原场景

[准备脚本](r4.py)固定使用 LILTJAYGOIN [《循弧入湖》v1.0.0](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0) 的提交 `6de4f055c05183c9c3d2e524b6b36b3809647985`。首次运行会下载两个[发行包](https://github.com/LILTJAYGOIN/fzu-qishan-campus/releases/tag/v1.0.0)，合计约 1.15 GB，并核对 SHA-256。已有压缩包时，在 `prepare` 后加 `--downloads 目录路径`。

```powershell
& $py tools/r4.py prepare
& $py tools/r4.py verify
```

原工程保存在 `.campus/r4/工程/循弧入湖_工作版_AV11_R4.blend`。核验会检查对象、材质、实例、相机轨迹和动作采样。

只需生成网格或渲染时，可运行 `& $py tools/r4.py prepare --mesh-only`，跳过原版 Blender 包和上面的 `verify`。接着生成扩建网格即可。

## 3. 合并、导出和打包

[expand.py](expand.py) 生成扩建网格 `additions.zip` 和合并网格 `opencampus.zip`，并更新[扩建清单](../data/expansion.json)。两份网格都保存在 `.campus/r4/工程/`。每次运行都会重新生成这些文件。

```powershell
& $py tools/expand.py
& $py -m unittest discover -s tests -v
```

如果之前导出过完整工程，请先把改过的 `OpenCampus-FZU.blend` 另存。接着用 [build_blend.py](build_blend.py) 导出，在 Blender 中重新打开核验，最后用 [package_blend.py](package_blend.py) 打包。

```powershell
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py
& $py tools/r4.py verify --expanded
& $py tools/package_blend.py
```

- **本机编辑**时，打开 `.campus/r4/工程/OpenCampus-FZU.blend`，保留贴图的相对路径。
- **换电脑**时，复制并解压 `.campus/dist/OpenCampus-FZU-Blender.zip`。包内附带贴图、数据、许可与核验报告。

原工程和扩建区共用米制坐标，X 向东、Y 向北、Z 向上，地面使用相对标高。新增对象在第 18 至 22 号集合中，属性里记录了来源、尺度和待核备注。`.campus/` 下的文件由 Git 忽略，手工修改后请另存备份。

## 单独更新扩建模型

先完成上面的环境准备、下载和网格生成。导出脚本会拒绝覆盖已有文件，请先将 [Qishan-extension.blend](../models/Qishan-extension.blend) 移到备份目录。**只检查现有模型时，准备好 `BLENDER` 变量后直接运行第二条命令。**

```powershell
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py -- extension
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 models/Qishan-extension.blend -P tests/check_blend.py
```

## 更新覆盖图和渲染图

[覆盖图](../docs/coverage.svg)只依赖仓库内的数据、NumPy 和 Shapely。无需下载 R4。

```powershell
& $py tools/coverage.py
```

生成合并网格后，运行 [photograph.py](photograph.py) 渲染图集。七个机位都在脚本的 `VIEWS` 中定义，每项依次为相机位置、目标位置和焦距。图集使用合并后的 `opencampus.zip`，包括东门和思勤湖在内的所有画面都由这些机位直接生成。

```powershell
& $py tools/photograph.py overview west south homes pond east-gate siqin --full
```

可以只传一个或几个机位。省去 `--full` 可快速试拍，例如只看东门和思勤湖。

```powershell
& $py tools/photograph.py east-gate siqin
```

两种模式都输出 1920 × 1080 的 PNG 图像，保存在 `.campus/r4/out/` 下。正式图的采样数更高。

| 子目录 | 画面 | 水面 | 路面 |
| --- | ---: | ---: | ---: |
| `preview/`（预览） | 4 | 2 | 1 |
| `full/`（正式图） | 48 | 12 | 6 |

再次渲染会覆盖输出目录中的同名文件。核对构图、遮挡和画质后，把正式图片放入 [docs/renders/](../docs/renders/)。摄影程序使用 OpenGL 和 GLSL 计算光影。Blender 中的手动修改不会自动写回网格，直接用 Blender 渲染也会得到不同的画面。

## 更新底图或建筑索引

日常建模可以复用已有的[校区数据](../data/README.md)。需要重新提取 R4 建筑索引时才运行 `& $py tools/atlas.py`。如需重做地图裁剪，运行 `& $py tools/survey.py <福建快照文件路径>`。更换快照前先核对校界、控制点、地物标识与既有几何体。

[返回项目首页](../README.md) · [参与建模](../CONTRIBUTING.md) · [素材与署名](../CREDITS.md)
