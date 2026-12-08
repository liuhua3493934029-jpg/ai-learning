# 来源与许可证

核实日期：2026-12-07。详见项目 `research/04-game-collab-testing.md`。

- 固定步长概念：Glenn Fiedler, Fix Your Timestep! https://gafferongames.com/post/fix_your_timestep/ （文章概念引用，无代码复制）。
- Phaser：https://github.com/photonstorm/phaser ，MIT：https://phaser.io/download/license 。当前轻量实验不引入。
- PixiJS：https://github.com/pixijs/pixijs ，MIT；官方 Skills：https://github.com/pixijs/pixijs-skills ，MIT。
- matter-js：https://github.com/liabru/matter-js ，MIT；Rapier：https://rapier.rs/docs/ ，Apache-2.0。按需选择，不能混用同名不同组织包。
- Pointer Events Level 3（W3C Recommendation）：https://www.w3.org/TR/pointerevents3/ 。
- Gamepad API（W3C Working Draft）：https://www.w3.org/TR/gamepad/ ，只作渐进增强。
- Web Audio：https://www.w3.org/TR/webaudio/ ；Vibration：https://www.w3.org/TR/vibration/ 。
- rAF：https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#animation-frames 。

`game-loop.js` 为本项目生成的固定步长实现，无第三方依赖。物理/动画引擎、精灵和音频素材的许可证须分别记录，引擎开源不等于素材可任意使用。
