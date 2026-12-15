# 潮汐邮港 · 第二阶段｜全球布局与性能架构

独立试验，不是第七课成品。第一阶段验收点 `b5a1edde17c5f8020c52c4e1a93610fb79e5ac61` 不动；本目录仅添加第二阶段。前六课、课程数据、线上站点和接入接口不改。

## 运行

```sh
sh build.sh
npm test
python3 -m http.server 8770 --directory dist
```

无需 npm 下载运行时依赖。浏览器打开根目录：拖/捏，世界图鉴可直接观察九个焦点。区域分布为候选地图；压力测试以同源分时 iframe 启动 V1 / V2，不能分享内存或同时渲染。第一版 `dist/phase1/` 从仓库原始目录复制，构建时生成、不重复入库。自动化截图和性能采集可选 Playwright + Chromium，使用 `checks/` 中脚本（见各自头部）。WebGL2 不可用仍有地图与静态证据。

- `/map/`：世界布局、交通意向和图例。
- `/gallery/`：桌面／手机模拟视口截图，均非 Android 真机。
- `/vertical/#reef`：在浅礁对准时连续滚轮／捏合下潜；连续反向缩放可返回，只有该局部水面更改透明度。它是单独的验证场，全球页的礁湾不会把玩家自动传送进去。
- `/vertical/#sky`：同球面经纬的空岛，空艇环行，测试环绕、放大，允许看岛底。全球图的空岛使用同一生成器和位置。
- `/stress/`：固定画布分辨率策略、负载档位、场景选择、等时长操作，结果能导出；真机请保持前台、避免屏幕录制、扩展软件与系统省电干扰，冷启动和热运行分开记录。
- `/?perf=1&fixed=1&load=3&mode=zoned&scenario=mixed` 单画布 HUD；比较时将 `mode` 改为 `full` 或 `merged`。特别场景：`static|traffic|sky|sea|close|mixed`。单画布 HUD 为移动窗口，正式对照以 stress 结果为准。

## 区域生产接口

`regions.js` 使用有符号经度、纬度，东 +X，北 +Y，零经线 +Z，全球名义半径 10。图鉴观察点不是施工坐标，跨区路线的地面站／水面码头必须单独实测。地标模块输出区域根节点、可关闭的细节 mesh 及释放函数；基础裸地半径由 `sampleRadius(lon,lat)` 提供。区域美术接收统一的当地参考色、坐标基准、尺度与相机机位，不自己改全局太阳或相机。

阶段三候选流程：先冻结候选地貌和港口净空，再并行城堡／古镇／未来城样板，统一地标剪影与低、高清层次后拓展余区。地区作者交互验收需至少提供远近和绕背三个角度，外加跨区邻接、接地、交叉路径和移动端测量。课程内容以后使用现有课程包接口，不嵌进地标或交通代码。不为此阶段预制课程入口。

## 资源与许可

当前模型、地图图形和轨迹均为程序生成的原型资源，没有引用参考站素材或代码；沿用第一版 Three.js r180，在 `dist/phase1/vendor/LICENSE.three.txt` 有 MIT 许可。模块探索参考 Three.js [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html)、[LOD](https://threejs.org/docs/pages/LOD.html)、Cesium [Horizon Culling](https://cesium.com/blog/2013/04/25/horizon-culling/)；参考其方法，不复制实现。离线浏览器测试依赖由执行环境提供，不打包给访客。未引入外部 GLB 或强制安装任何 Skill。
