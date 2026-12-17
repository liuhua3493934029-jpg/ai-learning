# 九境星球 · 生活生态第二批性能和可见性

同一冻结构建切换 ?wave=1 和 ?wave=2，均使用 ?social=6。第一批两组居民和世界内容保持开启；仅切换潮汐邮港和风铃王国新增居民、局部场景道具。测试为云端 Chromium 131 / ANGLE SwiftShader 软件渲染，不是 Android 真机。390 × 844 触屏模拟，固定档 DPR1，自动档达到 DPR0.85 后测试。同模式比较，不跨模式。

实际通过页面巡游入口，先切到红桥邮港，再切到风铃王国。每处均关闭巡游列表，等待镜头稳定 + 3秒后，连续采集180次帧间隔；1/2/2/1反序对照，共2,880帧间隔。有色绘制与实际居民像素使用独立运行测试，不污染计时。

间隔采用最近秩，不平均两轮分位数。三角、上传字节和 Draw Calls 均为每帧 P95；上传字节是整场景 bufferSubData 数据量，不代表 GPU 占用，非 VRAM。

|画质|机位|波次|n|FPS|P50ms|P95ms|P99ms|max|>50ms|>60ms|>100ms|Draw calls|三角|上传B|JS ms/帧|DPR|有效单元/档位/更新居民人数|
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
|fixed|港口|1|360|30.68|33.3|50|83.3|100.1|15|10|2|71|169657|63156|1.83|1|—|
|fixed|港口|2|360|19.32|50|100|133.3|150|128|114|17|71|170929|71440|2.4|1|harbor-lookout:1/6/0|
|fixed|王国|1|360|32.14|33.3|50|66.7|100.1|14|8|1|57|138658|26340|1.52|1|—|
|fixed|王国|2|360|28.72|33.3|50.1|66.8|100.1|20|14|1|57|140890|40476|1.95|1|kingdom-bakery-square:2/3/3; kingdom-picnic-lawn:2/3/3|
|auto|港口|1|360|30.13|33.3|50|66.7|116.7|15|9|1|72|169921|62852|1.77|0.85|—|
|auto|港口|2|360|32.68|33.3|50|66.7|116.6|12|7|1|72|171181|70984|1.9|0.85|harbor-lookout:1/6/0|
|auto|王国|1|360|36.67|33.3|49.9|50.1|83.3|4|3|0|56|138442|26340|1.43|0.85|—|
|auto|王国|2|360|35.12|33.3|49.9|50.1|83.4|5|3|0|56|140686|40476|1.6|0.85|kingdom-bakery-square:2/3/3; kingdom-picnic-lawn:2/3/3|

## 固定港口延长预热，反向复测

首轮固定港口的异常不只在首帧：第一个新版本180间隔按每30一组，P50为49.9、50、66.7、66.7、83.3、66.7ms；当时未采集CPU状态，不能追溯归因。追加固定DPR1港口单机位、9秒预热的 B-A-A-B，计算每组 /proc/stat 空闲与 steal 差分。可见容器无 cpu.stat 限流细目，主机计数不能直接归因具体任务。

|波次|FPS|P95|P99|>50|>100|主机idle|主机steal|上传B P95|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|2|29.27|50.1|66.7|11|1|11.51%|2.57%|71168|
|1|30.08|50|66.6|5|1|11.8%|3.07%|62884|
|1|32.24|50|66.6|4|0|11.43%|2%|62884|
|2|28.27|66.6|83.4|12|0|14.34%|3.83%|71440|

14.92fps的极端降幅未重现；固定港口两轮仍轻微变慢，不宜称“无损”。自动档未见尾帧劣化，建议真机预览重点检查红桥一带停留、拖动与连续放大，再决定是否扩充。实际总人口上限和长时热降频尚未核验。

## 资源传输

同一份静态构建，两种波次均下载、解析同样的模块文件，只切换注册和现场运行，因此不是部署前后首次下载差值。以下为本地 gzip/禁缓存实际传输（含统计头部，非生产 CDN）；首帧只表示本地冷开页时间，不是用户网络加载时间。

- fixed wave1: 410478 B, 首帧 1410.3 ms；新增场景模块子集：[['/0/life/social-plaza.js', 3758], ['/0/life/social-tea.js', 3989], ['/0/life/social-kingdom.js', 4411], ['/0/life/social-harbor.js', 3821]]
- fixed wave2: 410478 B, 首帧 862.7 ms；新增场景模块子集：[['/0/life/social-tea.js', 3989], ['/0/life/social-kingdom.js', 4411], ['/0/life/social-plaza.js', 3758], ['/0/life/social-harbor.js', 3821]]
- fixed wave2: 410478 B, 首帧 775.8 ms；新增场景模块子集：[['/0/life/social-plaza.js', 3758], ['/0/life/social-tea.js', 3989], ['/0/life/social-kingdom.js', 4411], ['/0/life/social-harbor.js', 3821]]
- fixed wave1: 410478 B, 首帧 1106.1 ms；新增场景模块子集：[['/0/life/social-tea.js', 3989], ['/0/life/social-plaza.js', 3758], ['/0/life/social-kingdom.js', 4411], ['/0/life/social-harbor.js', 3821]]
- auto wave1: 410478 B, 首帧 871.2 ms；新增场景模块子集：[['/0/life/social-tea.js', 3989], ['/0/life/social-plaza.js', 3758], ['/0/life/social-kingdom.js', 4411], ['/0/life/social-harbor.js', 3821]]
- auto wave2: 410478 B, 首帧 827.6 ms；新增场景模块子集：[['/0/life/social-tea.js', 3989], ['/0/life/social-plaza.js', 3758], ['/0/life/social-harbor.js', 3821], ['/0/life/social-kingdom.js', 4411]]
- auto wave2: 410478 B, 首帧 781.6 ms；新增场景模块子集：[['/0/life/social-plaza.js', 3758], ['/0/life/social-tea.js', 3989], ['/0/life/social-kingdom.js', 4411], ['/0/life/social-harbor.js', 3821]]
- auto wave1: 410478 B, 首帧 724.1 ms；新增场景模块子集：[['/0/life/social-tea.js', 3989], ['/0/life/social-plaza.js', 3758], ['/0/life/social-harbor.js', 3821], ['/0/life/social-kingdom.js', 4411]]

## 居民可见性（独立离屏像素核查）

相机采用游玩中可到达位置，保留真实深度、遮挡和原有灯光。对每个居民变更显示颜色一次，检查实际写入颜色的屏幕像素，阈值 max(|ΔR|,|ΔG|,|ΔB|) ≥10/255，排除常驻控件外框。常驻 UI 的遮挡结果为保守近似。用固定 390×844 离屏像素证明是否可见，不等于真机辨识率。

|文件|机位|世界时间|新居民像素（0=不可见）|原有居民像素（只列非零）|
|---|---|---:|---|---|
|wave-mask1|港口|3.57|—|harbor-angler[0] 70 / harbor-kite[0] 29 / harbor-kite[1] 46 / harbor-delivery[0] 65|
|wave-mask1|港口|8.2|—|harbor-angler[0] 70 / harbor-kite[0] 30 / harbor-kite[1] 45 / harbor-delivery[0] 65|
|wave-mask1|王国|13.98|—|kingdom-pasture[0] 163|
|wave-mask1|王国|17.68|—|kingdom-pasture[0] 161|
|wave-mask2|港口|2.8|harbor-lookout[0] 54 / harbor-lookout[1] 48 / harbor-lookout[2] 62 / harbor-lookout[3] 34 / harbor-lookout[4] 41 / harbor-lookout[5] 60|harbor-angler[0] 70 / harbor-kite[0] 33 / harbor-kite[1] 46 / harbor-delivery[0] 65|
|wave-mask2|港口|6.88|harbor-lookout[0] 58 / harbor-lookout[1] 51 / harbor-lookout[2] 62 / harbor-lookout[3] 34 / harbor-lookout[4] 44 / harbor-lookout[5] 60|harbor-angler[0] 70 / harbor-kite[0] 29 / harbor-kite[1] 45 / harbor-delivery[0] 65|
|wave-mask2|港口|11.18|harbor-lookout[0] 57 / harbor-lookout[1] 47 / harbor-lookout[2] 62 / harbor-lookout[3] 31 / harbor-lookout[4] 44 / harbor-lookout[5] 50|harbor-angler[0] 71 / harbor-kite[0] 30 / harbor-kite[1] 46 / harbor-delivery[0] 53|
|wave-mask2|王国|16.42|kingdom-bakery-square[0] 127 / kingdom-bakery-square[1] 155 / kingdom-bakery-square[2] 91 / kingdom-picnic-lawn[0] 92 / kingdom-picnic-lawn[1] 89 / kingdom-picnic-lawn[2] 145|kingdom-pasture[0] 167|
|wave-mask2|王国|20|kingdom-bakery-square[0] 126 / kingdom-bakery-square[1] 153 / kingdom-bakery-square[2] 106 / kingdom-picnic-lawn[0] 112 / kingdom-picnic-lawn[1] 88 / kingdom-picnic-lawn[2] 145|kingdom-pasture[0] 171|
|wave-mask2|王国|24.07|kingdom-bakery-square[0] 122 / kingdom-bakery-square[1] 147 / kingdom-bakery-square[2] 137 / kingdom-picnic-lawn[0] 92 / kingdom-picnic-lawn[1] 89 / kingdom-picnic-lawn[2] 157|kingdom-pasture[0] 191|
|wave-maskzoom|港口|7.23|harbor-lookout[0] 0 / harbor-lookout[1] 0 / harbor-lookout[2] 0 / harbor-lookout[3] 0 / harbor-lookout[4] 0 / harbor-lookout[5] 0|harbor-kite[0] 46 / harbor-kite[1] 80|
|wave-maskzoom|港口|11.8|harbor-lookout[0] 0 / harbor-lookout[1] 0 / harbor-lookout[2] 0 / harbor-lookout[3] 0 / harbor-lookout[4] 0 / harbor-lookout[5] 0|harbor-kite[0] 46 / harbor-kite[1] 82 / harbor-delivery[0] 87|
|wave-maskzoom|港口|16.15|harbor-lookout[0] 0 / harbor-lookout[1] 0 / harbor-lookout[2] 0 / harbor-lookout[3] 0 / harbor-lookout[4] 0 / harbor-lookout[5] 0|harbor-kite[0] 48 / harbor-kite[1] 82|
|wave-maskzoom|王国|25.77|kingdom-bakery-square[0] 166 / kingdom-bakery-square[1] 195 / kingdom-bakery-square[2] 193 / kingdom-picnic-lawn[0] 130 / kingdom-picnic-lawn[1] 138 / kingdom-picnic-lawn[2] 222|kingdom-pasture[0] 252|
|wave-maskzoom|王国|29.63|kingdom-bakery-square[0] 166 / kingdom-bakery-square[1] 219 / kingdom-bakery-square[2] 176 / kingdom-picnic-lawn[0] 130 / kingdom-picnic-lawn[1] 124 / kingdom-picnic-lawn[2] 219|kingdom-pasture[0] 231|
|wave-maskzoom|王国|34.13|kingdom-bakery-square[0] 166 / kingdom-bakery-square[1] 219 / kingdom-bakery-square[2] 176 / kingdom-picnic-lawn[0] 141 / kingdom-picnic-lawn[1] 126 / kingdom-picnic-lawn[2] 217|kingdom-pasture[0] 221|
