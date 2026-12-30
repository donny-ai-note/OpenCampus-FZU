# 参与 OpenCampus-FZU

## 本地运行与检查

打开 [walk.html](walk.html) 验证真实路线。[demo.html](demo.html) 保留最早的虚构场景实验。部署静态文件时保留相对目录，避免把创作者平台工程、开发凭据或预览二维码放进仓库。

使用 Node.js 22 或更高版本运行无网络依赖的测试。

```sh
node --test tests/campus.test.mjs
```

测试覆盖路线插值、自由移动、碰撞、双指操作、镜头连续性、GLB 内容、自动行走及资源重试。修改网页后还可用 Playwright 运行浏览器检查。该测试额外依赖 `playwright-core`，已在 1.57.0 和 Edge 上运行。设置环境变量 `BROWSER_EXE` 指向本机 Edge 或 Chromium 可执行文件。

```sh
node tests/browser.cjs
node tests/browser.cjs --screenshots
```

第二条命令会更新 `docs/` 中的截图。测试导出的明信片写入临时目录，可通过 `FZU_PREVIEW` 指定其他输出目录。

## 调整场景

- [路线与镜头](src/route.js) 使用米为单位的平面坐标，向东和向南为正。修改道路时同时核对 [数据说明](data/README.md)、四个站点与两端的镜头。
- [场景](src/scenery.js) 将重复几何体按区域分组，使用实例化绘制。[天空](src/sky.js) 和 [行人](src/walkers.js) 不依赖远程纹理。
- 在 [地标](src/landmarks.js) 中新增可接近的实体时，同步向 [碰撞网格](src/navigation.js) 注册边界。移动和转向由两个独立的触点控制。
- 可以直接编辑 [Blender 源文件](models/east-gate.blend)，导出到 `models/east-gate.glb`，然后运行 `node tools/embed-gate.mjs`。请在提交前检查 GLB 与网页内嵌数据一致。

若要**从头生成**校名石，下载 [MaShanZheng-Regular.ttf](https://github.com/google/fonts/blob/main/ofl/mashanzheng/MaShanZheng-Regular.ttf)，用 Blender 运行下列命令。该过程会覆盖同名的 Blender 与 GLB 文件。已在 Blender 5.2.6 测试。

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/make_gate.py -- /path/to/MaShanZheng-Regular.ttf
blender --background --factory-startup --python-exit-code 1 --python tools/make_signs.py -- /path/to/MaShanZheng-Regular.ttf
node tools/embed-gate.mjs
```

## 图书馆与湖畔

### 简化模型

[图书馆脚本](tools/make_library.py)读取 `data/east.js` 的建筑 938330356，分别输出可编辑的 [Blender 文件](models/library.blend) 和网页使用的[实例数据](models/library.js)。脚本以入口中轴线 470 米处为原点，X 向右，Y 沿中轴线向前，Z 向上。数据中的长度用厘米，角度用百分之一度。修改脚本后运行下面的命令会覆盖两个输出。直接编辑 Blender 文件不会自动更新网页。

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/make_library.py
```

### 精细模型

直接编辑并保存 [Blender 精细模型](models/library-detail.blend)后，在仓库根目录执行以下命令。导出沿用上面的坐标系，将材质颜色和环境遮蔽写入网格，更新 `dist/library-detail.glb` 与 [网页离线数据](models/library-detail.js)。仅重新导出时无需上游工程。

```sh
python3.11 -m pip install bpy==4.3.0 numpy==1.26.4
python3.11 tools/library_detail.py
```

若需**从上游重新生成**整个图书馆，请先备份自己编辑的 Blender 文件。以下命令会执行[《循弧入湖》v1.0.0](https://github.com/LILTJAYGOIN/fzu-qishan-campus/tree/v1.0.0) 的建模脚本，并覆盖精细模型及两个导出文件。无需下载整套 Blender 场景。改编时请保留[署名与修改说明](CREDITS.md)。

```sh
python3.11 -m pip install shapely==2.1.2 mapbox-earcut==2.0.0
GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --branch v1.0.0 https://github.com/LILTJAYGOIN/fzu-qishan-campus.git ../fzu-qishan-campus
python3.11 tools/library_detail.py ../fzu-qishan-campus
```

### 重新打包天空与湖畔材质

网页已包含 [天空与湖畔材质](models/lakeside.js)。只有更换天空、地形或材质时才需要重新打包。下列命令在仓库根目录运行，下载[素材记录](CREDITS.md#天空与湖畔材质)中的原始文件到临时目录，生成并覆盖 `models/lakeside.js`。需要 Node.js 22、npm 和 curl。

```sh
set -e
assets=$(mktemp -d)
mkdir -p "$assets/terrain"
base=https://dl.polyhaven.org/file/ph-assets
curl -fsSL "$base/HDRIs/hdr/4k/sunflowers_puresky_4k.hdr" -o "$assets/sunflowers_puresky_4k.hdr"
curl -fsSL "$base/Models/jpg/1k/tree_small_02/tree_small_02_leaves_diff_1k.jpg" -o "$assets/tree_small_02_leaves_diff_1k.jpg"
curl -fsSL "$base/Textures/jpg/1k/concrete_floor_worn_02/concrete_floor_worn_02_diff_1k.jpg" -o "$assets/concrete_floor_worn_02_diff_1k.jpg"
for x in 1701 1702 1703; do
  for y in 869 870 871; do
    curl -fsSL "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/$x/$y.png" -o "$assets/terrain/$x-$y.png"
  done
done
npm install --prefix "$assets" three@0.160.1 sharp@0.34.5
NODE_PATH="$assets/node_modules" node tools/pack-lakeside.cjs "$assets"
```

### 湖区检查

[地标起点、岸线与桥面高度](src/route.js)由三维场景、碰撞与路线图共用。修改[湖畔场景](src/garden.js)后，请分别走过两座桥，检查护栏、推行坡道、日晷和花坛碰撞，并在 `?view=library&lite=1` 下确认简化模型可见。默认 WebGL 2 模式只在湖面附近且可能入镜时渲染倒影。简化模式不分配倒影渲染目标。

网页已内置渲染依赖。需要重新打包 GLTFLoader 时，向脚本传入本地解包的 Three.js 0.160.1 和 esbuild 0.25.12 目录。

```sh
node tools/bundle-loader.cjs /path/to/three /path/to/esbuild
```

## 提交格式

每次提交围绕一个能独立检查的改动。英文标题按范围从大到小排列，以小写祈使动词开头描述改动，末尾不加句号。标题后空一行，用短横线列出主要变更。长条目换行时缩进两个空格。

```text
campus: models: east_gate: add the granite entrance stone

- Build the rock and inscription as separate Blender meshes
- Export a GLB and embed the same bytes for offline use
- Check that the offline model matches the Blender export
```

范围可以按需缩短，例如 `web: map: preserve the selected distance`。有相关工单时可在正文补充关联。
