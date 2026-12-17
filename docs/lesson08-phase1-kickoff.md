# 第十三声钟响 · 第一阶段开工回执和恢复点

## 要做什么
玩家亲自走进一座午夜前一秒的古城。第一个可玩的片段是雨幕广场到断桥：松开能力后世界停在新位置，角色仍能移动，倒流复桥后必须手动走过去。首要风险是移动、镜头、触控和实体碰撞能否在手机上同时成立，其次才是扩展城市。

## 仓库与依赖边界
- 原文：docs/lesson08-spec.md，提交 20d707ef9735b44b2e680a19fcb53686fff5b3cd（21 节逐字比对）。
- main 核查到 bf3006892000b20c4c7614116675f585c420ac1c；本实验分支基于第六至七课衔接历史点 19cd622，不把它误当最新七课。第七课车窗精确参考 experiment/nine-horizons-course-journey @ 3dc270e2965128b9cdca008ac3a8b9a0abdcd492。其 lesson07-world-lab/dist/atlas.js:53–75 在归还讲义后加载真正挂在车体上的褶皱帘，并在闭合时发送可取消的 nine-horizons:onward，带宿主层与状态；第一阶段不挂接。后续正式联调用最新七课版本，不替换其既有内容。
- docs/course-pack-architecture.md 的合同按槽位、独立课程包和通用阅读进度分离；现在不做第八课讲义。可继承的是静态独立入口、旧课生命周期和性能方法，不照搬球面轨道或轨道相机。
- .agents/skills 现有 frontend-design、galgame-continuity；后一项适合后期镜头交接，不承担游戏控制。
- 全部游戏文件新增放 lesson08-lab/；独立私人预览，未验收不合并、不改前七课、不替换正式站。

## 方案、替代与验证
- 首选 Three.js r180 + Rapier 0.19.3 的运动学胶囊 **碰撞体**（非角色画面）。固定物理时间步；环境分区局部时间与对象独立有符号时间轴；渲染和碰撞同一采样位置；玩家、控制和检查点永远不冻结。移动平台位移补偿与重叠处理尚未验证。
- Three.js [Animation System](https://threejs.org/manual/pages/animation-system.html)，Rapier [Character Controller](https://rapier.rs/docs/user_guides/javascript/character_controller/) 支持地面吸附、坡度与台阶。实际 compat 模块下载后验证 Apache-2.0；单文件 2,238,719 字节，gzip 约 836 kB，整站体积未知。备选 [Babylon.js](https://doc.babylonjs.com/)（若现路线的控制/工具成本不合适），[Godot Web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html) 暂不首选（独立运行时和站点嵌入都需要另测），未声称跑过对照。
- 骨骼候选 [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers)，作者页面标 CC0、有 glTF；未采用作最终角色，其比例也过于玩具化。正式样板优先测试人形比例合适的已授权骨骼加临时旅行装，关卡与 rig 解耦。资产上线前实查每个文件的许可、包大小、动作、步幅与过渡。
- 美术落地：深蓝夜色、接近角色高度的暖金灯火；以湿石板、石拱门、低位凝结雨和远方亮钟盘组织视线；结合模块化建筑、烘焙光照与局部水面。不要满屏 Bloom、依赖方块城或把暂用骨骼模型当最终设计。
- 最小实验见 lesson08-lab/preflight/bridge-spike.html @ 1abf665。复跑：在它同目录创建 package/，从 npm 的 three 0.180.0 取 package/build/{three.module.js,three.core.js}，从 @dimforge/rapier3d-compat 0.19.3 取 package/rapier.mjs；用静态 HTTP 服务器打开，不发公共站。Chromium 131 + SwiftShader（390×844、1440×900）和 Node 通过：断桥脚下坠落；倒流后运动学角色沿相同输入行走到另一边，最低中心高度 0.9096；中途冻结保持、转正连续、碎块碰撞体与模型坐标一致。测试占位体非样板角色；没有完成触屏、艺术、手机帧率或平台带人验证。
- 手机预算是暂定调查线，不是成绩：首屏冷传输先按 ≤8 MiB 设计；正常实际场景先以 ≤100 calls / ≤180k tris 作为排查线；目标真机 P95 ≤22 ms、P99 ≤34 ms，16.7 ms 为可持续目标；最终根据相同固定路径的真实对照校准，不以关掉雨或其他核心效果美化成绩。

## 实施与验收
1. 先做输入、相机和角色碰撞：键鼠与多指同时走/转/跳/按住能力、捕获取消/失焦，墙面球形扫掠、独立返回检查点；再引入正常人形骨骼和速度混合。
2. 接入局部雨和喷泉、独立断桥时间轴，实测撤回、重叠保护、坠落恢复和实体过桥。
3. 整体制作雨幕广场、石拱与天际钟塔；加空间音响；连续游戏画面审查，多角度循环观察后再完善。产出独立私有预览、实拍截图、许可证与性能表；软件转移动模拟和 Android 真机分别记录。
4. 子代理明确请求 GPT-6.3 Astra / High，被当前 Codex 环境拒绝，不能声称使用成功；当前主工作由我推进，主模型无法在本轮自证。没有需要用户现在决定的事项；本轮不定正式主角或未来重力玩法。
5. 整体止步第一阶段等待用户实机验收，不建设第二阶段正式城市。

## 接续
文档和实验已保存。下一刀应从 lesson08-lab/ 的独立场景入口起步，不更改 preflight 证据。优先实测固定步长移动、真实碰撞与双指独立控制，再扩充环境与人物资产；每个可回退结果单独提交。若浏览器执行机没有系统 Chrome，可以在 /tmp 为本地 QA 装 @sparticuz/chromium@131.0.1；本轮 Playwright 默认下载失败后已用该方案完成实验。不要将这份内部实验直接交付为可玩游戏。

### 第二个检查点：运动、镜头与局部时间
- `317b6731fd2bc1329d5428ef4aebda37700f2c94`：新增运动学角色控制、镜头球形避障、独立局部时间轴及六块能实际承重的复原石板。取消拖动和取消跳跃不会把未消费输入带到下一帧；快速松手的正常跳跃仍保留。恢复与倒流同时按下时，只对已选中的石桥优先倒流，其他近处对象继续恢复；未选对象不会倒放。
- Node 真 Rapier 0.19.3 和 mock 输入共 8 项测试通过。实际角色碰撞通过：跳起再落地、身体不穿墙，坠落自动回检查点，真实球形扫掠遇墙快速收近/离墙缓出；同一种走路输入在断桥时落下，恢复后实际走过去。中途冻结和同时按键验证通过，移动石块会避让玩家身体及脚下的支撑。
- 在 `lesson08-lab` 下准备上面所述 `preflight/package/rapier.mjs`，运行 `node --test checks/*.test.mjs`。留意初始游戏要等 Rapier 首步后才允许控制；测试的物理碰撞胶囊不是画面中的角色。
- 待做：浏览器场景与实测触摸、真实人形及骨骼动画、雨幕广场美术/音频/性能。当前检查点仍不是可交付的原型，不能声称手机测试。渲染输入应缓存一次性跳跃直到物理步，页面隐藏时清输入及时间积压；相机用角色姿态插值，并在检查点跳变时 snap。

### 第三个检查点：浏览器真输入链路
- `db8e777196a91e3c7dccf24c535c7389982b92d5`：`lesson08-lab/integration.html?qa=1` 仅供内部联调；依赖仍本地放 `preflight/package/`。启动 `python -m http.server 8765` 后运行 `python checks/integration.py`（需要 Playwright 和 Chromium；通过 `CHROMIUM` 覆盖路径）。
- Chromium 131 SwiftShader、桌面 1100×680：真实键盘走到桥口、按住 R 倒流、松开、再用键盘在实体桥面上走到 x=6.41，地面状态正常、没有重生或脚本传送。390×844、DPR 1 移动模拟通过三指同时摇杆/转相机/恢复时间，再取消触点，能力停止，角色减速至停；控制台无未捕获异常。模拟竖屏图已检查。不是 Android 实机或性能预算数据；按钮位置与两拇指实际手感未得到验证。
- 工程场景和模型刻意低保真，**不对用户发布**。下一步先替换人形及动作、建立主游玩广场、视线层次和钟塔，再测触屏跳跃与手机通关。角色候选：[Quaternius RPG Character Pack](https://quaternius.com/packs/rpgcharacters.html) 官方页确认 CC0、骨骼及 glTF，尚未验证实际动画；另一个比例更自然的候选是 [Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) + [Fantasy Outfits](https://quaternius.com/packs/modularcharacteroutfitsfantasy.html) + [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html)，需验证合法免费包、重定向及网格尺寸。优先拿角色在同一测试机位比较，后续重做实际石板广场、哥特建筑、喷泉及雨声。

#### 骨骼候选实际比对（尚未选定角色）
- 已用 Three.js GLTFLoader 和 AnimationMixer 各自装入并采样 Quaternius 的 Rogue、Ranger，横向比较同光照、同身高。两者皆为 32 骨骼蒙皮；主蒙皮网格分别约 1,058 / 1,618 三角面，原始自包含资源约 2.57 / 2.99 MB。具备 Idle、Walk、Run，但没有 Jump、Fall、Land，造型偏玩具且脸部表现粗糙，与本课需求不合。只作兼容性旁证，不放入交付画面。
- 原作者 [CC0 授权页](https://quaternius.com/packs/rpgcharacters.html)。原共享盘当前下载配额耗尽，未尝试绕过。测试样本取自 [明确可再分发的 CC0 发布副本](https://github.com/euuuuuuan/cairnfall-public/blob/main/CREDITS.md) 所列 `assets/vendor/quaternius_rpg/{Rogue,Ranger}.gltf`。两文件未入本仓库。
- 下一步优先对比真实比例的通用角色/服饰套件和动作合并，或由 Blender 自建原创样板旅行服饰配成熟 CC0 骨骼动作。运行机 `blender --version` 已实证为 4.3.2。动画锁定根运动防止重复位移，按实际速度配步频，不拿已有射击或翻滚动画当能力或跳跃。注意保留不携带武器、暗蓝夜色中能看清服装轮廓及四肢的剪影。后续最终主角形象仍待确认。

### 第四个检查点：骨骼旅人、雨夜广场和声场初版
- `cdb2d3eb7555b158163965d6f855acc265ebcfc4`：`lesson08-lab/integration.html?qa=1&stage=plaza` 为内部美术联调，在工程对照入口上增加实际可玩的广场。石板、尖拱门窗、灯火、钟塔、冻结雨滴、断桥及喷泉均为实际三维场景；太阳直射不是设计目标，暖灯与冷青夜色同场。当前画面比灰盒更接近方向，但建筑重复、灯影仍平、桥断口层次不足，尚不发预览。
- 新原创临时旅人使用一个可替换蒙皮网格，19 骨骼、9,824 三角面；走跑、空中、落地、抬手、围巾及大衣轻量骨骼驱动。Node 检查每顶点权重总和及动作状态通过；浏览器从正反方向检查外观。此角色是可测试样板，不是经确认的最终角色设计；脚步与步态还需要实看连续录像，近墙镜头及人物脚底要再查。
- 喷泉复用自己的时间轨迹而不是重播：按住恢复时飞滴/顶部机械轴前进，松手冻结在实际进度。合成脚步、局部雨与喷泉、发动反馈及石块低频声；验证首次操作后浏览器音频上下文变为 running，未替用户试听音色或验证 Android 自动播放。
- 真实浏览器驱动覆盖：Chromium 131 SwiftShader，桌面 1200×750 用键盘放水、瞬间冻结流水并保留进度、倒流桥后实际走至 x=6.77（未重生）；390×844、DPR 1 模拟触屏同时推动摇杆与跳跃、落地再取消触控，成功。抽样桌面起点 23 次绘制 / 44,061 三角面，过桥后 15 / 42,493；移动模拟落地 20 / 43,101。仅单机位绘制计数，不是帧时或手机真机。浏览器验证：在本目录启动端口 8765 后跑 `python checks/plaza.py`；依赖同前，支持自设 `CHIME_PLAZA_URL` 与 `CHROMIUM`。
- 下一步提高实际观感：为连成片的窗户区域增加差异、喷泉加反光和场景导视、让断桥碎块从入口能辨认、精修灯光/薄雾、停住的世界不再只有雨，并完成窄屏按钮发现性、触控全通关、低位试图穿墙和详细性能测试。把艺术版调整成正式独立入口，整理依赖许可证与可离线打包方式，再考虑私有预览。
