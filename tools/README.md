# 重建完整 Blender 工程

## 直接重建思勤湖精修版

在 Linux 上按[首页步骤](../README.md)重建。已有本地工程时，先看[换机备份、重开检查和 Linux 实测结果](../docs/siqin-rebuild.md)。

Windows 用户可在仓库根目录打开 PowerShell，安装 Python 3.12、Git、curl 和 Blender 5.3.1 后运行下列命令。请按实际安装目录修改第一行。精修版的 Windows 步骤尚未实机验证。

```powershell
$env:BLENDER = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
py -3.12 -m venv .venv
$py = '.\.venv\Scripts\python.exe'
& $py -m pip install -r requirements.txt
& $py tools/r4.py build-siqin
```

[重建命令](r4.py)自动核验《循弧入湖》v1.0.0 源码和视觉资源，合并扩建区及教学区，再生成思勤湖细节、导出 Blender 工程并重新打开检查。它只下载视觉资源包。已有 `Qishan-Assets-R4.zip` 时，在命令末尾加 `--downloads 包所在目录`，脚本仍会检查 SHA-256。首次获取上游源码需要联网。

- 成功后打开 `.campus/r4/工程/OpenCampus-FZU-Siqin.blend`。集合 23 至 25 是新增细节，预览区间为第 9001 至 9300 帧。
- `build-siqin` 保留已有的基础网格 `opencampus.zip`。如果已有同名精修工程或网格，命令会停止。重新生成前请将精修工程、配套 `opencampus-siqin.zip` 和手工修改一同备份到其他目录，保留贴图的相对位置。
- 在项目 Python 环境里运行 `python -m unittest discover -s tests -v` 可检查数据、图集和两套网格。安装支持 OpenGL 4.3 的驱动后可运行 `python tools/photograph.py --refined campus` 试拍。安装带 `libx264` 的 FFmpeg 后运行 `python tools/siqin_flight.py --refined` 重拍 5 秒视频，结果在 `.campus/r4/out/siqin/`。

## 建筑近景版

先完成上面的思勤湖精修版重建。在仓库根目录启用同一 Python 环境，确认 `blender` 在 PATH 中，再运行以下命令。若已设置 `BLENDER` 环境变量，可以把 PowerShell 命令行首的 `blender` 换成 `& $env:BLENDER`。

```sh
python tools/campus_closeups.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py -- closeups
blender -b --factory-startup --disable-autoexec --python-exit-code 1 .campus/r4/工程/OpenCampus-FZU-Closeups.blend -P tests/check_portable.py
```

打开 `.campus/r4/工程/OpenCampus-FZU-Closeups.blend`。该文件保留 R4 的原始日照和全校航线。配套的 `opencampus-cinema.zip` 和同目录贴图要一起保存。两个生成步骤都会保留已有同名文件。重新生成前请先将旧版和手工修改备份移出。原有思勤湖网格不受影响。

在 Blender 里展开 `26 建筑近景`。新增 18 个对象，不改变原建筑编号、占地或楼层。收边和五金尺寸均为估计值。

| 位置 | 可编辑构件 | 物体编号 |
| --- | --- | --- |
| 晋江楼 | 主楼 628 个、裙房 408 个窗洞的窗套与滴水边，坡屋顶和退台 | `OC_FilmJ01`、`OC_FilmJ02`、`OC_FilmCrown`、`OC_FilmJ02Roof` |
| 教学区 | 七栋楼的檐口包边及中楼西门厅 | `OC_FilmT01Roof` 至 `OC_FilmT07Roof`、`OC_FilmT04` |
| 图书馆 | 南北馆遮阳构件、北馆内院、东阶连廊、采光顶检修轨和钟面 | `OC_FilmSouth`、`OC_FilmNorth`、`OC_FilmL02`、`OC_FilmL03`、`OC_FilmRooflight`、`OC_FilmL04` |

下面的命令按 R4 完整规格分别取 48 个像面样本、12 个水面反射样本和 6 个路面反射样本。输出位于 `.campus/r4/out/closeups/full/`。省略 `--full` 可以先快速检查构图。

```sh
python tools/photograph.py --closeups --full tower-windows mid-west clock library-portal library-panorama
```

修改已有的静态近景物体后，先把 Blender 工程另存为 `my-closeups.blend`。以下示例将钟面金属件回写到新网格，保留原有网格和时间轴。回写工具会核对初始网格的哈希。

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 my-closeups.blend -P tools/blend_to_r4.py -- --base .campus/r4/工程/opencampus-cinema.zip OC_FilmL04
python tools/photograph.py --edited --closeups clock
```

## 校园地标版

直接编辑三处地标可以打开 [Qishan-landmarks.blend](../models/Qishan-landmarks.blend)。它不依赖外部贴图。需要在校园环境中查看时，先完成上面的建筑近景版，保留 `opencampus-cinema.zip` 和贴图，再运行以下命令。

```sh
python tools/landmarks.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py -- landmarks
blender -b --factory-startup --disable-autoexec --python-exit-code 1 .campus/r4/工程/OpenCampus-FZU-Landmarks.blend -P tests/check_portable.py
python tools/photograph.py --landmarks --full fuyou honghui dial-detail
```

完整工程与配套网格 `opencampus-landmarks.zip` 保存在 `.campus/r4/工程/`，生成步骤保留已有同名文件。静帧保存在 `.campus/r4/out/landmarks/full/`。沿用近景版的回写步骤时，把 `--base` 改成地标版网格路径，选择[地标编号](../docs/landmarks.md)，再用 `--edited --landmarks` 摄影。

需要重建独立文件时，先备份并移走现有的 `models/Qishan-landmarks.blend`，然后运行以下两步。只做核验可以直接运行第二步。

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py -- landmarks-only
blender -b --factory-startup --disable-autoexec --python-exit-code 1 models/Qishan-landmarks.blend -P tests/check_blend.py
```

## 分步重建基础版

要单独生成基础合并工程、核验上游原工程或打包基础版，请依次完成下面三步。只编辑一个片区时，可以直接打开[教学区模型](../models/Qishan-teaching.blend)或[扩建模型](../models/Qishan-extension.blend)，按[分区导览](../docs/README.md)找到目标楼栋。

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
python tools/photograph.py teaching mid-steps mid-hall mid-books overview west south homes pond east-gate siqin --full
```

生成的覆盖图会更新到 [docs/coverage.svg](../docs/coverage.svg)，渲染图保存在 `.campus/r4/out/full/`。再次运行会更新同名文件和[扩建清单](../data/expansion.json)。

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

[expand.py](expand.py) 在 `.campus/r4/工程/` 中生成扩建区网格 `additions.zip` 和中楼新增细节 `teaching.zip`，再与 R4 合并为 `opencampus.zip`。每次运行都会重新生成这些文件并更新[扩建清单](../data/expansion.json)。清单只统计扩建区。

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
- **迁移基础版**时，复制并解压 `.campus/dist/OpenCampus-FZU-Blender.zip`。包内附带贴图、数据、许可与核验报告。此包不含思勤湖精修工程和手工修改。

各片区共用米制坐标，X 向东、Y 向北、Z 向上，地面使用相对标高。中楼细节在集合 04 中，扩建区在集合 18 至 22 中。对象属性记录了来源和待核备注。`.campus/` 下的文件由 Git 忽略，手工修改后请另存备份。

## 导出或核验独立模型

导出前先完成环境准备、网格下载和合并。脚本会拒绝覆盖已有文件，请把要更新的模型移到备份目录。**只核验现有模型时**，设好 `BLENDER` 变量后，直接运行对应的第二条命令。

**教学区**从合并网格中提取集合 04。[teaching.py](teaching.py) 使用 R4 中楼的局部坐标，在平台上放置领书桌、教材、标牌和学生。标牌用字由[本地字体子集](../data/teaching-signs.ttf)生成，导出后是可编辑的三角面。独立文件不含人物和植物。

```powershell
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py -- teaching
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 models/Qishan-teaching.blend -P tests/check_blend.py
```

**扩建区**从 `additions.zip` 导出集合 18 至 22。

```powershell
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py -- extension
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 models/Qishan-extension.blend -P tests/check_blend.py
```

## 把 Blender 修改导回摄影网格

[导出脚本](blend_to_r4.py)按物体自定义属性中的 **编号** 替换静态网格。请保留生成完整工程时使用的 `opencampus.zip`，将 `OpenCampus-FZU.blend` 另存为同目录下的 `edited.blend`。在 Blender 中编辑并保存。例如修改图书馆钟楼后，运行下面的命令导出 `L04` 并从思勤湖机位试拍。

```powershell
& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 .campus/r4/工程/edited.blend -P tools/blend_to_r4.py -- L04
& $py tools/photograph.py --edited siqin
```

Linux 下可在激活的 Python 环境中运行同样的参数，将命令开头的 `& $env:BLENDER` 和 `& $py` 分别换成 `blender` 和 `python`。

- 新网格写入 `.campus/r4/工程/opencampus-edited.zip`。已有同名文件时脚本会停止。再次导出前请给旧网格改名，或在编号后加 `--output 其他路径.zip`。使用默认文件名时，加 `--edited` 的试拍结果在 `.campus/r4/out/edited/preview/`，原网格和原预览都保留。
- 一次可指定多个编号，例如 `-- L04 E02`。每次都从原网格生成副本，请列出本次要保留的全部修改对象。脚本校验工程记录的 SHA-256。原包移到别处时，可在编号后加 `--base 原包路径`。重新运行 `expand.py` 会重新打包，请提前备份原包。
- 导出采用当前帧的世界坐标和修改器计算结果，按对象整体替换三角面和四边面。多边形请先三角化。只读已有 R4 材质的 ID，调整 Blender 着色节点不会改变摄影材质。独立分区工程、实例、动画和带额外顶点或贴图数据的对象不适用。
- 可用 `& $env:BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tests/check_blend_to_r4.py` 检查转换和文件保护，无需下载校园资源。

## 更新覆盖图和渲染图

[覆盖图](../docs/coverage.svg)只依赖仓库内的数据、NumPy 和 Shapely。无需下载 R4。

```powershell
& $py tools/coverage.py
```

生成合并网格后，运行 [photograph.py](photograph.py) 渲染图集。脚本的 `VIEWS` 记录相机位置、目标位置和焦距。图集使用合并后的 `opencampus.zip`，中楼门厅和领书点的曝光按廊下光线单独设置。

```powershell
& $py tools/photograph.py teaching mid-steps mid-hall mid-books overview west south homes pond east-gate siqin --full
```

可以只传一个或几个机位。省去 `--full` 可快速试拍。下面的命令只看中楼门厅和领书点。

```powershell
& $py tools/photograph.py mid-hall mid-books
```

两种模式都输出 1920 × 1080 的 PNG 图像，保存在 `.campus/r4/out/` 下。正式图的采样数更高。

| 子目录 | 画面 | 水面 | 路面 |
| --- | ---: | ---: | ---: |
| `preview/`（预览） | 4 | 2 | 1 |
| `full/`（正式图） | 48 | 12 | 6 |

再次渲染会覆盖输出目录中的同名文件。核对构图、遮挡和画质后，把正式图片放入 [docs/renders/](../docs/renders/)。摄影程序使用 OpenGL 和 GLSL 计算光影。Blender 中的手动修改不会自动写回网格，直接用 Blender 渲染也会得到不同的画面。

## 思勤湖晴天外景和 5 秒航拍

已执行 `build-siqin` 的读者可直接跳到下面的拍摄命令。要从现有基础网格分步生成精修工程，先按第 3 步生成含教学区的 `opencampus.zip`，再运行以下命令。这里用 `blender` 表示 Blender 可执行文件。

```sh
python tools/siqin_details.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_blend.py -- siqin
blender -b --disable-autoexec .campus/r4/工程/OpenCampus-FZU-Siqin.blend --python-exit-code 1 -P tests/check_portable.py
```

打开 `.campus/r4/工程/OpenCampus-FZU-Siqin.blend` 即可查看完整校园。集合 23 放置图书馆、钟楼、双桥和日晷细节，24 放置水线块石，25 放置教学区窗框和远景楼群细节。岸坡植物复用集合 16 中的原型。石材、设备、树冠和远景窗列按原场景比例推定。钟面暂设为上午 10 时 08 分，八根指针均可绕局部 Y 轴旋转。

工程保留原航线。默认相机以 25 mm 焦距从卧龙桥上方向日晷广场和图书馆推进，预览区间为第 9001 至 9300 帧。Blender 与 R4 都读取精修网格，光照和着色会有差异。请保留工程旁的贴图及配套网格 `opencampus-siqin.zip`。再次生成前把旧工程与配套网格一同备份。

```sh
python tools/photograph.py --refined campus aerial library library-roof library-entry clock bridge under-bridge bridge-reflection sundial shore
python tools/siqin_flight.py --refined
```

照片和 `siqin-5s-1080p60.mp4` 在 `.campus/r4/out/siqin/`。照片每像素采样 8 次。视频沿用 R4 的 OpenGL 渲染器，逐帧计算水面倒影和主要玻璃面反射，输出 300 帧 1920 × 1080 的无声画面。照片会覆盖同名文件，视频会保留旧片并停止。省略航拍命令的 `--refined` 可用原网格重拍，输出目录为 `.campus/r4/out/preview/`。

手动改模后，另存为同目录下的 `edited.blend`。例如修改首个钟面的两根指针后，可指定精修网格作为底稿，再试拍特写和整段航线。

```sh
blender -b --disable-autoexec .campus/r4/工程/edited.blend --python-exit-code 1 -P tools/blend_to_r4.py -- OC_Clock0H OC_Clock0M --base .campus/r4/工程/opencampus-siqin.zip
python tools/photograph.py --refined --edited clock
python tools/siqin_flight.py --edited
```

回写后，照片保存在 `.campus/r4/out/edited/siqin/`，视频保存在 `.campus/r4/out/edited/`。导出限制见上文「把 Blender 修改导回摄影网格」。

## 更新底图或建筑索引

日常建模可以复用已有的[校区数据](../data/README.md)。需要重新提取 R4 建筑索引时才运行 `& $py tools/atlas.py`。如需重做地图裁剪，运行 `& $py tools/survey.py <福建快照文件路径>`。更换快照前先核对校界、控制点、地物标识与既有几何体。

[返回项目首页](../README.md) · [参与建模](../CONTRIBUTING.md) · [素材与署名](../CREDITS.md)
