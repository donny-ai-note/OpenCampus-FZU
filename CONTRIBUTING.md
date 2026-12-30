# 编辑与离线摄影

上游固定为 LILTJAYGOIN/fzu-qishan-campus v1.0.0，提交 `6de4f055c05183c9c3d2e524b6b36b3809647985`。上游网格与 Blender 工程共享一个场景原点，X 向东、Y 向北、Z 向上，1 单位为 1 米。地面使用相对标高。

## 准备 R4

使用 Windows 版 Blender 5.3.0、CPython 3.13、Git、curl 和支持 OpenGL 4.3 的显卡验证。在仓库根目录用 PowerShell 执行以下命令。将 BLENDER 指向本地可执行文件。如果 blender 已在 PATH 中可以跳过该行。

```powershell
$env:BLENDER = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
python -m venv .venv
$py = '.\.venv\Scripts\python.exe'
& $py -m pip install -r requirements.txt
& $py tools/r4.py prepare
& $py tools/r4.py verify
```

准备脚本只检出建模、摄影及其支持文件，按 SHA-256 验证两个[发行包](https://github.com/LILTJAYGOIN/fzu-qishan-campus/releases/tag/v1.0.0)，合计约 1.15 GB。已有压缩包时给 prepare 添加 `--downloads 路径`。只需生成网格或渲染时可用 `--mesh-only` 省去原始 Blender 包和原版工程检查。下载和场景缓存均在被忽略的 `.campus/` 中。

原版工程位于 `.campus/r4/工程/循弧入湖_工作版_AV11_R4.blend`。保留工程内相对贴图路径，修改前另存。新版本会检查单独的对象、材质、实例、相机轨迹和动作采样。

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
