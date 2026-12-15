# 第七课 · 潮汐邮港

独立可运行原型，不接入第六课或网站导航。界面仅用于观察世界，不包含剧情、讲义入口或小游戏。

## 运行

使用静态 HTTP 服务打开 `dist/index.html`，不要使用 `file:` 协议。全部运行依赖自带，无外链、构建步骤、账号或本地进度写入。Three.js r180（MIT；`dist/vendor/LICENSE.three.txt`），第三方框架从官方 npm 包固定版本获取。程序化场景、星图、界面均为本项目原创。未引入参考站代码或资源。

- 鼠标／单指拖动旋转；滚轮／双指靠近关注的球面位置；下方按钮可缩放及回正。
- 「暂停」关闭交通、船和云的时间推进；不阻止查看。后台停止绘制，返回时钳制时间步长。
- `?perf=1` 显示帧时间 P50/P95/P99、>50 ms 帧数、Draw Calls、三角面、分辨率倍率；`?perf=1&fixed=1` 关闭自动调整渲染分辨率，便于复测。Draw Calls 与三角面来自 Three.js 当前帧；不是 GPU 耗时、总显存或 Android 设备读数。
- `node checks/globe-check.mjs` 是开工前几何小样测试，与最终画面的运动检查分开。
- 性能复测：同设备同浏览器，分别冷开和暖开，初始停 10 秒，转向背面再回正，各做 3 轮从整球收至街区、回到整球；隐藏页 15 秒后恢复。分别记录设备、视口、刷新率和值，不把录屏/软件渲染/移动模拟当 Android 真机分数。

## 设计与后续接口

视觉优先看：海湾前低后高的构图、港区灯光、道路和桥的纵深、荒野反面不空。近景看车顺路而行、可看高楼立面，退出近景不跳位。暂不提供落地漫游。

第六课目前用 `dusk:transition-ready` 传出朝向、球心、直径和渲染方式。本原型不监听事件，也不改变正式课程；后续需要匹配旧星球最后可见帧后再移交交互，并显式退出旧渲染循环。标题与学习内容仍应由课程包管理。

参考：[TinyWorld 四版](https://ohmyunicorn.com/labs/dream-loop/tinyworld-astra63/)，[Little Ritual](https://developers.openai.com/showcase/little-ritual)，[Three.js 实例化](https://threejs.org/docs/pages/InstancedMesh.html)。
