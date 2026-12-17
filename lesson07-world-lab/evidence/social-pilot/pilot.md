# 第四阶段第二轮 · 双街区软件渲染对照

82abb10 未改动版与冻结稿（源文件 SHA-256 见 tier-hashes.log）在同一台云机、同一入口测试。不是 Android 真机成绩。固定档 ?fixed 禁用自动降档与环境声，DPR 1；自动档保留原入口，DPR 从 1 等待降到 0.85 后测量。两种档位应各自比较，不能互作基线。

Chromium 131 / ANGLE SwiftShader（软件渲染），390 × 844，触屏模拟。每次打开首页，用页面内巡游控件点未来城，再点青瓦水巷；固定档仅恢复该控件可见性。镜头到达后关闭路线列表，预热 3 s，然后每站连续采 120 个 rAF 间隔。首轮：旧版、每区 +2、+4、+6；第二轮逆序 +6、旧版。每 10 帧验证一次活动分区，含首尾 13 次，试点当区高精细居民数必须与各档一致。新旧端点每站共 240 个间隔；+2/+4 每站各 120 个。

## 端点合并与逐档对照

分位数按原始间隔汇总后的最近秩计算，不取两次分位数平均。间隔单位 ms；帧间隔按 0.1 ms 取整，故 50.1 也计为 >50，另保留 >60。Draw、三角及整个 WebGL 上下文 bufferSubData 字节为每帧 P95，非显存、GPU 耗时。脚本为 CDP ScriptDuration 差值除以帧数，非整帧 CPU 时间。

|模式|区域|每区新增|n|fps|P50|P95|P99|max|>50|>60|>100|Draw|三角|上传 B|脚本 ms/帧|
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|fixed|未来|旧版|240|35.38|33.3|50|50.1|66.7|5|1|0|57|134798|49916|1.7|
|fixed|未来|2|120|34.29|33.3|33.4|50.1|66.7|2|1|0|58|135554|54704|1.89|
|fixed|未来|4|120|33.8|33.3|50|66.6|66.6|4|2|0|58|135070|48472|1.69|
|fixed|未来|6|240|34.04|33.3|49.9|66.7|100|6|3|0|57|137126|64660|1.98|
|fixed|水巷|旧版|240|29.81|33.3|50|66.7|83.3|10|6|0|49|149626|19728|1.465|
|fixed|水巷|2|120|29.27|33.3|50|50.1|66.7|5|1|0|49|150442|24896|1.53|
|fixed|水巷|4|120|29.88|33.3|50|83.4|100|4|3|0|49|151058|28696|1.53|
|fixed|水巷|6|240|29.94|33.3|50|66.7|83.4|10|6|0|49|151658|32496|1.67|
|auto|未来|旧版|240|39.34|16.7|33.4|66.6|83.3|3|3|0|58|134430|49916|1.55|
|auto|未来|2|120|36.74|33.3|50|66.7|99.9|4|2|0|57|136078|64052|1.72|
|auto|未来|4|120|38.71|33.3|33.4|50|66.6|1|1|0|58|135594|52120|1.71|
|auto|未来|6|240|38.61|33.2|33.4|50.1|66.7|4|1|0|57|137686|68536|1.685|
|auto|水巷|旧版|240|32.22|33.3|50|66.7|100|8|4|0|49|149626|16764|1.435|
|auto|水巷|2|120|32.43|33.3|33.4|50|66.6|1|1|0|49|150442|24896|1.47|
|auto|水巷|4|120|33.96|33.3|33.5|50|50|0|0|0|48|151034|20564|1.48|
|auto|水巷|6|240|30.71|33.3|50|66.7|100|7|4|0|49|151658|32116|1.57|

## 视野遮挡抽样

单独的非计时检查。取相同相机、场景和深度遮挡，分别更换每位居民模型实例的颜色，比较两次绘制中最大色差 ≥ 10/255 的像素数。两次无变化对照必须完全一致；排除页面内常驻控件的矩形范围。离屏检查固定在 390×844，未模拟手机分辨率、色彩感知和注意力。像素数不是人物识别率，也不能将“模型已更新”直接当作“看得见”。

|区域|世界时间 s|新居民像素（按场景和创建顺序）|原有居民（非零）|
|---|---:|---|---|
|旧未来|3.37|—|parcel-future-dispatch[0] 140|
|旧未来|6.68|—|parcel-future-dispatch[0] 140|
|旧水巷|10.6|—|canal-salute[0] 136|
|旧水巷|15.02|—|canal-salute[0] 117|
|新未来|3.08|canal-board[0] 0 / canal-board[1] 0 / future-plaza[0] 201 / future-plaza[1] 155 / future-plaza[2] 190 / future-plaza[3] 129 / future-plaza[4] 219 / future-plaza[5] 190|parcel-future-dispatch[0] 140|
|新未来|6.63|canal-board[0] 0 / canal-board[1] 0 / future-plaza[0] 211 / future-plaza[1] 152 / future-plaza[2] 191 / future-plaza[3] 137 / future-plaza[4] 223 / future-plaza[5] 191|parcel-future-dispatch[0] 140|
|新未来|9.97|canal-board[0] 0 / canal-board[1] 0 / future-plaza[0] 209 / future-plaza[1] 163 / future-plaza[2] 174 / future-plaza[3] 134 / future-plaza[4] 223 / future-plaza[5] 191|parcel-future-dispatch[0] 133|
|新未来|13.25|canal-board[0] 0 / canal-board[1] 0 / future-plaza[0] 215 / future-plaza[1] 167 / future-plaza[2] 134 / future-plaza[3] 134 / future-plaza[4] 223 / future-plaza[5] 191|parcel-future-dispatch[0] 133|
|新水巷|18.17|canal-teahouse[0] 195 / canal-teahouse[1] 214 / canal-teahouse[2] 201 / canal-garden[0] 172 / canal-board[0] 159 / canal-board[1] 164|canal-salute[0] 140|
|新水巷|22.13|canal-teahouse[0] 184 / canal-teahouse[1] 212 / canal-teahouse[2] 139 / canal-garden[0] 160 / canal-board[0] 166 / canal-board[1] 173|canal-salute[0] 119|
|新水巷|25.92|canal-teahouse[0] 179 / canal-teahouse[1] 206 / canal-teahouse[2] 139 / canal-garden[0] 152 / canal-board[0] 182 / canal-board[1] 188|canal-salute[0] 112|
|新水巷|30.23|canal-teahouse[0] 177 / canal-teahouse[1] 206 / canal-teahouse[2] 139 / canal-garden[0] 183 / canal-board[0] 178 / canal-board[1] 164|canal-salute[0] 49|

## 复测

Node 22 + Playwright，依次构建实验基线与候选的 lesson07-world-lab/dist，必要时 export CHROMIUM_PATH=/path/to/chromium；用下列命令，测量期间避免其他占用渲染器的任务。

    SCENES=1,5 FRAMES=120 RUNS=0:-,1:2,1:4,1:6 OUT=tier.json node r2-tiers.cjs old-dist new-dist
    SCENES=1,5 FRAMES=120 RUNS=1:6,0:- OUT=repeat.json node r2-tiers.cjs old-dist new-dist
    node r2-cpu.mjs new-dist >tier-cpu.log
    SCENES=1,5 SHOTS=4 OUT=maskfinal.json node r2-mask-v2.cjs new-dist
    SCENES=1,5 SHOTS=2 OUT=maskorigin.json node r2-mask-v2.cjs old-dist

Node 单测仅涵盖局部场景建模、姿态、矩阵与属性更新，非 GPU 测试。云端短时采样不能排除长时间、频繁切换和 Android 设备特有问题。
