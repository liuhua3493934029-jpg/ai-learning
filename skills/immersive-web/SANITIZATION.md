# 敏感信息处理与完整性说明

## 1. 检查范围与结论

归档前对技能、脚本、模板、文档与证据 JSON 做了模式扫描，检查项包括：访问令牌与密钥、密码类赋值、私网地址、邮箱、个人账号与本机绝对路径。

- **令牌 / 密钥 / 密码**：未发现。归档中不含任何 GitHub token、API Key、云厂商凭证或账户口令。
- **私网地址**：未发现 `10.x`、`172.16–31.x`、`192.168.x` 内网地址。实验中出现的 `127.0.0.1:8765` 仅为本地静态服务器回环地址，非内网服务入口。
- **个人账号 / 邮箱**：归档不含作者个人账号或个人邮箱；仅在上游 GSAP 技能的官方元数据中保留 `info@greensock.com` 这一公开联系邮箱。
- **本机绝对路径**：文档与证据 JSON 中存在本机工作目录与技能目录路径，已按下表规则替换；技能代码与模板中无个人路径。
- **运行环境路径**：`lab/test.cjs` 保留 `<agent-workspace>` 内的 Playwright 全局模块回退路径与系统 Chromium 回退路径，用于在同类环境直接运行，非个人数据，未改动。

## 2. 路径替换规则

| 原始前缀 | 替换为 |
|---|---|
| 本机项目根目录 | `<archive-root>` |
| 用户技能安装目录 | `<user-skills-dir>` |
| 内置技能目录 | `<builtin-skills-dir>` |
| 本机用户主目录 | `~` |

## 3. 被改写的文件与前后哈希

仅替换上述路径，未改动任何其他文字、数值或结论。

| 文件 | 改写前 SHA-256 | 改写后 SHA-256 |
|---|---|---|
| `INSTALL.md` | `eed6953e034d…` | `520df28d416a…` |
| `TEST_REPORT.md` | `30e9bb80000c…` | `23c327c011ab…` |
| `research/architecture.md` | `911aaea0ac16…` | `34824d2a08dc…` |
| `research/motion-independent-review.md` | `6365892a76be…` | `50b3df248856…` |
| `evidence/install-final-smoke.json` | `14533e7c4e69…` | `d87016269e70…` |

## 4. 未改写的部分

- `library/` 下 13 个技能目录：与归档时的技能源逐字节一致，含 `SKILL.md`、`agents/`、`references/`、`scripts/`、`assets/` 与 `LICENSE`。
- `lab/src/*.partial.html`、`lab/build.py`、`lab/test.cjs`、`install.py`：逐字节一致。

## 5. 公开分发判定

- **GSAP 官方 Skills 文档**：MIT，可再分发，已保留各技能目录内的 `LICENSE`。
- **GSAP 动画库本体**：Webflow Standard “No Charge” 专有许可。本归档与发布 ZIP 均**不包含** `gsap.min.js` 等库文件，实验页仅从 jsDelivr 运行时加载，因此不构成库本体的再分发，无需剥离或替换。
- **Three.js**：MIT，同样从 CDN 加载，未捆绑。
- **自研技能与素材**：原创，无第三方角色、字体、图片或模型。

结论：本归档与其发布 ZIP 可公开分发；如后续需要离线自托管 GSAP，应另行遵循其专有许可，不要把库文件放入本目录。
