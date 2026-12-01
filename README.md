# 学习手记 · 五套主题

已有 AI 工作流学习站的增量更新，使用原生 HTML、CSS、JavaScript。保留经典、星空、DeepSeek「山海」和 Kimi「织理」，新增独立主题「构形 / FIELDWORK」。20 门课程与 2 条跳过记录、课程链接、全部学习和备份功能共用原来的数据模型。

| 主题 | 键值 | 体验 |
| --- | --- | --- |
| 经典 | `classic` | 原站双列课程卡和侧栏 |
| 星空 | `space` | 全屏航线与悬浮课程文字，纵向滑动驾驶 WebGL 镜头穿越行星和星云 |
| 山海 · DeepSeek | `terrain` | 等高线地图、测绘索引和宋体排印 |
| 织理 · Kimi | `weft` | 经纬网格、交错织样卡和梭线入场 |
| 构形 | `form` | 奶油纸与梅紫色的动态作品集；可拆解的立体雕塑、三幕封面、课程舞台和横向翻课 |

构形的课程页使用原始课程节点和原有操作，保留滑动、拖动、方向键和按钮翻页。翻课表演包含形体重组、舞台镜头和课程标题。封面支持播放、章节跳转、旋转、解构脉冲及记住收起状态；减少动态效果偏好、绘图降级和短横屏均有对应处理。首次选中构形时才初始化其交互；退出构形即停用绘图与主题样式，原主题的专属 CSS/JS 保持发布基线原样。

## 使用与预览

```sh
python3 start-preview.py --no-browser
```

打开 http://127.0.0.1:8000 ，可用 `--port 8001` 更换端口。通过主题选择器自由切换。手机织理使用「主题」按钮展开菜单，山海沿用页边纵向标签。可通过 `?theme=form`、`?theme=weft` 等链接指定初始主题，指定值会保存为本机偏好。没有构建步骤和第三方运行资源。

星空主题的「Codex + Skills 专项教程」提供「阅读动态漫画」入口。也可以使用 `?theme=space&world=comic` 直达《夜线》。用上一页、下一页、方向键或触屏横滑翻阅，最后一页的文件内保留原课程链接和学习进度。素材来源和使用范围见[《夜线》素材清单](comic-assets/ASSETS.md)。

同一 Wi-Fi 下临时手机预览：

```sh
python3 start-mobile-preview.py --host 0.0.0.0
```

使用脚本打印的地址和随机路径。源站只提供网页运行文件。生成完整离线 HTML：

```sh
python3 build-mobile-preview.py /tmp/learning-preview.html
```

单文件包含五主题、Worker 和绘图实现。预览与正式站属于不同来源，浏览器不会共享进度；可通过原有导出/导入功能迁移。正式发布沿用现有 GitHub Pages 路径及存储键，不重置已有学习记录。

## 数据和文件

主题偏好使用 `ai_learning_visual_theme`；进度保持 `ai_learning_tracker_v2` 的 `{version:2,statuses}` 结构，并兼容旧版 `ai_learning_tracker_v1`。构形封面偏好单独使用 `ai_learning_form_cover`。主题切换不写入学习进度。

- `index.html`：原经典样式、全部课程与学习/存储/备份代码，以及五套主题的页面结构。
- `space.css` / `space.js`：星空渲染；共用主题控制器、阅读位置和浏览器主题色。
- `terrain.css` / `terrain.js`、`weft.css` / `weft.js`：原作者主题，逐字保留。
- `form.css` / `form.js`：构形界面、路径导航、课程翻页、键盘语义和课程雕塑。
- `form-performance.css` / `form-performance.js`：三幕封面及其交互。
- `form-renderer.js` / `form-render-worker.js`：GPU/Canvas 绘图、Worker 和降级路径。
- `tests/five-theme-integration.cjs`：五主题全方向切换、手机入口、阅读位置、共享进度、备份和绘图隔离。
- `tests/form-*.cjs`：构形当前版本的课程、封面、短横屏、键盘、长标题、原生缩放和离线预览回归。
- `tests/space-smoke.cjs`、`tests/weft-smoke.cjs`、`tests/interaction-smoke.cjs`：保留原主题断言，增加第五主题及资源映射。

作者原有 `tests/screenshots/` 和性能样本保留。`VALIDATION.md` 记录此前四主题整合；本次验证和回退信息见 `FIVE_THEME_VALIDATION.md`。

## 运行测试

网站运行无需 Node.js；开发回归需要 Node.js、Playwright 及对应浏览器。已有依赖环境可以直接运行：

```sh
REVIEW_DIR=/tmp/learning-review CHROMIUM_PATH=/usr/bin/chromium node tests/weft-smoke.cjs
REVIEW_DIR=/tmp/learning-review CHROMIUM_PATH=/usr/bin/chromium node tests/interaction-smoke.cjs
CHROMIUM_PATH=/usr/bin/chromium node tests/space-smoke.cjs
FORM_REVIEW_DIR=/tmp/learning-review CHROMIUM_PATH=/usr/bin/chromium node tests/five-theme-integration.cjs
BROWSER=webkit FORM_REVIEW_DIR=/tmp/learning-review node tests/five-theme-integration.cjs
```

使用 `REVIEW_DIR` 把原主题测试的截图和性能结果写到临时目录，避免覆盖作者样本。构形测试支持 `BROWSER=webkit` 的部分可独立验证 WebKit；浏览器测试数据来自云环境，不代表真实手机的帧率承诺。
