# 安装与调用说明

## 当前豆包云主机

当前环境内置技能目录只读；本任务没有修改任何内置技能。新技能已安装到：

`<user-skills-dir>`

本目录中技能放在 `library/`。如需在另一台同类环境手动安装：

```bash
python3 skills/immersive-web/install.py --target <user-skills-dir>
```

只安装总控与所需模块可重复使用 `--skill`：

```bash
python3 skills/immersive-web/install.py --target /path/to/skills-dir \
  --skill immersive-web --skill cinematic-web-motion --skill gsap-timeline --skill immersive-web-qa
```

安装器拒绝覆盖同名目录。已有同名技能时先审查差异并选择新目录，不要强行覆盖。`--dry-run` 只检查计划。

## 校验

豆包新建技能可用当前环境的创建器校验：

```bash
python3 <builtin-skills-dir>/skill-creator-for-work/scripts/check_display_name.py \
  /path/to/skills-dir/immersive-web '沉浸网站总控'
python3 <builtin-skills-dir>/skill-creator-for-work/scripts/quick_validate.py \
  /path/to/skills-dir/immersive-web --new
```

四个 GSAP 技能保留上游 frontmatter，仅增加豆包显示配置，用普通 `quick_validate.py <目录>`，不要加 `--new`。

## 调用

- 显式：`使用 $immersive-web 为我制作……`，或先读取该技能的 SKILL.md。
- 隐式：由宿主根据 frontmatter `description` 触发；是否支持当前会话热加载取决于宿主版本。
- 若新目录未出现在当前会话，重新开启 Agent/会话或按宿主文档刷新技能列表。不得把复制成功等同于已注册。
- 本任务已通过新 Agent 读取安装的 `gsap-timeline`、`gsap-performance` 并用于独立代码审查，验证实际可调用；技能面板卡片标题未做 UI 核验。

## Codex / TRAE / 其他 Agent

1. 解压 ZIP，将所需完整目录导入该宿主配置的技能目录；不要只复制 SKILL.md 而漏掉 scripts/references/assets。
2. 若宿主支持 Agent Skills 标准，保留英文 slug 和 frontmatter；`agents/` 只是显示适配，不影响核心流程。
3. 宿主有专属导入命令时，以该版本官方文档为准；本包不假定所有 Codex/TRAE 版本共用同一路径。
4. Python 工具只依赖标准库；`capture.cjs` 需要 Node 和 Playwright。优先在项目安装 Playwright，当前云主机也支持预装路径回退。
5. 启动新会话做一次显式调用和脚本测试，确认注册、触发、资源路径和权限。

## 实验运行

在归档目录 `skills/immersive-web`（或解压后的包根目录）：

```bash
python3 -m http.server 8765 --bind 127.0.0.1
# 先构建实验页，再访问 /lab/index.html
python3 lab/build.py
node lab/test.cjs
```

实验通过 jsDelivr 加载 GSAP 3.13.0 与 Three.js 0.160.1，需要网络；其余视觉与声音均为程序化原创。未修改任何正式网站。
