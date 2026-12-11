# 来源与许可

## 上游

| 项 | 值 |
|---|---|
| 仓库 | https://github.com/Misakago/langcore-live2d-studio |
| 技能路径 | `.agents/skills/nb3-live2d-studio/` |
| Commit | `ec1bff5f851ddcb194d3d09a230516acc41e8ac0` |
| Commit 时间 | 2026-12-11 10:15:38 +08:00 |
| Commit 作者 | Misaka |
| Commit 标题 | feat(workshop,ops): single-source pieces.json, platform filters, sync/inbox scripts, UTM attribution, FAQ & contributor spotlight |
| 包版本 | 1.0.0（`package.json`） |
| 许可证 | AGPL-3.0-only |

## 本次收录范围

| 本地路径 | 上游来源 | 处理 |
|---|---|---|
| `upstream/SKILL.md` | `.agents/skills/nb3-live2d-studio/SKILL.md` | 原样，未改 |
| `upstream/references/*.md` | 同名 references（4 个文件） | 原样，未改 |
| `implementation/src/engine/*.ts` | `src/engine/{bezierWarp,webglRenderer,physics,faceTracker,speech,viseme}.ts` | 原样，未改 |
| `implementation/scripts/rigkit/` | `scripts/rigkit/` | 原样，未改 |
| `implementation/scripts/process_rig.mjs` | 同名文件 | 原样，未改 |
| `implementation/tests/rigkit.test.mjs` | 同名文件 | 原样，未改 |
| `implementation/upstream-package.json` | `package.json` | 原样，仅改名 |
| `LICENSE-AGPL-3.0.txt` | `LICENSE` | 原样 |
| `SKILL.md` | — | **本地适配层，新写** |

未收录：`public/`（41MB 角色与 MediaPipe 资源）、`server/`、UI 组件与整站代码。完整源码见 `archive/langcore-live2d-studio-src-ec1bff5.tar.gz`。

## 哈希

- 技能目录（17 个文件，排除 `provenance.json`）的 sha256 记录在 `provenance.json` 的 `sourceHash` 与 `manifest/skills.json` 对应条目中；本文不写死，避免自引用。
- 归档哈希见 `archive/SHA256SUMS.txt`
- 每次同步后由 `node scripts/verify-install.mjs` 复核

## 许可义务提醒

AGPL-3.0-only 属强 copyleft：修改、分发、或通过网络向用户提供服务时，需提供完整对应源码并保留许可声明。把本技能副本嵌入商业产品前，请让使用者确认合规路径。
