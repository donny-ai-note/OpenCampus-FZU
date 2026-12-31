# 思勤湖精修版的迁移与核验

想从公开版本开始建模，按[Linux 重建步骤](../README.md)或 [Windows 重建步骤](../tools/README.md)操作。想在另一台电脑上继续编辑现有模型，先复制手工修改。

## 带走手工修改

1. 在 Blender 里保存修改。建议将手工版本另存为工程目录下的 `edited.blend`，保留原工程。
2. 复制整个 `.campus/r4/工程/` 目录，保留子目录结构。它包含精修工程 `OpenCampus-FZU-Siqin.blend`、配套网格 `opencampus-siqin.zip` 和相对路径贴图。另存到目录外的文件和新增外部素材也要一起带走。
3. 在新电脑上把备份放到仓库之外，打开手工版本，检查贴图和修改过的部件。这样可以单独重建一份公开版，保留手工版本。

需要继续用 R4 拍摄时，在新仓库安装项目依赖后执行 `python tools/r4.py prepare --mesh-only`。按[工具说明](../tools/README.md)导出修改过的静态对象，把命令中的 `edited.blend` 路径换成备份里的手工版本，用 `--base` 指向随工程带来的 `opencampus-siqin.zip`。

工程记录了配套网格的 SHA-256。遇到网格不匹配提示时，找回当时生成工程的 ZIP。只改文件名无法恢复配对。`.campus/` 由 Git 忽略，已渲染的照片和视频如需保留，另行复制 `.campus/r4/out/siqin/`。

## 已有仓库，更新到最新公开版本

在仓库根目录检查 `git status`，先保存本地改动。在 `main` 分支执行 `git pull --ff-only`。拉取后，已有的 Blender 工程仍保留原来的模型。需要重建时，先移走已备份的精修工程和配套 ZIP，或在新克隆的目录里操作。

在已激活的项目 Python 环境中运行以下命令。首次构建需要联网下载固定版本的 R4 源码和约 520 MiB 的视觉资源。若已有 `Qishan-Assets-R4.zip`，可给 `build-siqin` 追加 `--downloads` 和压缩包所在目录。

```sh
python -m pip install -r requirements.txt
python tools/r4.py build-siqin
python -m unittest discover -s tests -v
```

重建命令会启动 Blender 并重新打开新工程。出现 `FileExistsError` 时，检查是否还留有同名精修工程或 ZIP。出现 `No module named 'numpy'` 时，用 `python -m pip show numpy` 检查当前解释器的环境，再用同一个 `python` 安装依赖和运行脚本。

## 核对画面

打开 `.campus/r4/工程/OpenCampus-FZU-Siqin.blend`。默认相机从卧龙桥上方向日晷广场和图书馆推进，预览区间为第 9001 至 9300 帧。集合 23、24、25 分别包含地标、水岸和入镜建筑的新增细节。

在支持 OpenGL 4.3 的环境中，先渲染全景和钟楼特写。确认构图后，用带 `libx264` 的 FFmpeg 输出 5 秒无声视频。

```sh
python tools/photograph.py --refined campus clock
python tools/siqin_flight.py --refined
```

在 `.campus/r4/out/siqin/` 查看 `campus.png`、`clock.png` 和 `siqin-5s-1080p60.mp4`。照片会覆盖同名文件，视频遇到同名文件会停止。以上命令读取脚本生成的精修网格。要拍摄已导出的手工修改，照片命令使用 `--refined --edited`，视频命令将 `--refined` 换成 `--edited`。

## 2026 年 12 月 31 日复现记录

在 Linux、Python 3.12.15、Blender 5.3.1 上，从 GitHub 拉取 [`0e00b99`](https://github.com/donny-ai-note/OpenCampus-FZU/commit/0e00b9941560b7db9b5abb39c8671f3f783b58b4)，使用新虚拟环境及重新下载的上游资源完成重建。

| 核验项 | 本次结果 |
| --- | --- |
| 工程重开 | 2,170 个对象，62 个外部素材可用，晴天相机和日光方向通过检查 |
| 两次独立构建 | 基础和精修两份网格 ZIP 分别逐字节一致，重新生成扩建清单后 Git 工作区干净 |
| 手工编辑流程 | 用第二次生成的配套网格成功导出第一次工程中的时针和分针 |
| 静帧与视频 | 同机重拍的全景和钟楼特写逐像素一致。航拍抽检了第 1、151、300 帧 |
| 自动化测试 | 完成重建后 9 项全部通过。未生成网格时，2 项网格测试会跳过 |

这次比对使用同一台 Linux 电脑的独立目录。不同显卡和驱动可能产生像素差异。Windows 上的精修版重建尚未实机验证。
