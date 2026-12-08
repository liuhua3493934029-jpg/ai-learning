# 来源与许可证

核实日期：2026-12-07。

- Playwright：https://github.com/microsoft/playwright ，Apache-2.0；官方文档：https://playwright.dev 。
- 截图：https://playwright.dev/docs/screenshots ；视觉对比：https://playwright.dev/docs/test-snapshots 。
- 录屏：https://playwright.dev/docs/videos （无音轨）；Trace：https://playwright.dev/docs/trace-viewer 。
- 设备模拟：https://playwright.dev/docs/emulation ；Browser Context：https://playwright.dev/docs/browser-contexts 。
- pixelmatch：https://github.com/mapbox/pixelmatch ，ISC；视觉阈值须按画幅和环境校准。
- Playwright MCP：https://github.com/microsoft/playwright-mcp ，Apache-2.0；当前技能不强制安装 MCP。
- Pointer Events：https://www.w3.org/TR/pointerevents3/ ；rAF：https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#animation-frames 。

`capture.cjs` 为本项目生成的 Playwright 调用脚本，优先使用项目 `playwright` 依赖，当前环境回退到预装路径。性能结果是固定运行口径下的证据，不是目标真机承诺；视觉和音频听感保留人工复核。
