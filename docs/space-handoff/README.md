# 星空两课开发交接

这个分支包含第一课《童话王国》完整角色、建筑、航线、加冕与交互笔记本，以及第二课《未知囚室》第一人称剧情、横屏手机阅读和性能优化。第二课的翻页入口、声音开关、跳过和重播由当前版本统一集成。

## 本地预览

在仓库根目录运行。

```sh
python3 start-preview.py --port 8093 --no-browser
python3 build-mobile-preview.py /tmp/ai-learning-space.html --theme space
```

浏览器打开 http://127.0.0.1:8093/?theme=space。网页使用仓库内的场景包、材质、模型、音频及渲染库。可从清单核对来源、授权及童话王国重新烘焙所需的原始包。离线 HTML 可由第二条命令重新生成。 [素材及授权](../../space-world-assets/ASSETS.md)

## 验收资料

- 第一课 [有声飞行实录](space-kingdom-complete-flight.mp4)、[独立加冕样板](space-kingdom-coronation-sample.html)、[人物同机位对比](space-kingdom-cast-comparison.jpg)、[环境同机位对比](space-kingdom-environment-comparison.jpg) 和 [性能报告](space-kingdom-complete-performance.md)。
- 第二课 [性能版实录](space-cell-performance-flight.mp4)、[性能报告](space-cell-performance-report.md) 和 [素材审计](space-second-world-asset-audit.md)。

## 恢复记录

- 两课最新源码及运行素材的提交为 `b5af6c77988b11f4f17769d94711129160db5318`。Git 基础版本 `030603d1191c46060ce8e0648423b2187e5348a4` 保留了最初验收的完整童话航线。
- [第一课重制前恢复包](space-kingdom-before-recovery.tar.gz) 保存本轮完整资产重制前的童话王国运行文件、测试、烘焙工具和素材清单，也保留当时的第二课入口配置。恢复时先复制到独立工作树，再解压并核对覆盖范围。当前工作树中的第二课模型和声音无需替换。 恢复包 SHA-256 为 `222acd313138bda8a40487f52561f1b8b937d43bb6a6a3a34b66a7863a5f25c4`。
- 实录、对比图和恢复包都保存在本分支。完整网站的单文件预览可以从根目录重新导出。

## 回归命令

设置 `NODE_PATH` 指向已安装 Playwright 的目录，必要时设置 `CHROMIUM_PATH` 指向本地 Chromium。这组测试覆盖两课航线、翻页、重播、跳过、阅读、共享进度及其它主题。

```sh
python3 tests/run-regression.py /tmp/ai-learning-regression --suite published
BROWSER=chromium node tests/five-theme-integration.cjs
```
