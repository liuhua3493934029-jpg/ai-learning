# 童话镇第一课 · 离线光影

**用途**：将建筑接缝、拱门边缘的近距离环境遮蔽和王座厅、书房已有灯位的暖色反射烘焙到原有顶点 RGB。无额外模型、阴影贴图、运行时脚本或逐帧计算。只加深镜头附近的村镇、工坊、城堡、王座厅、书房及街面局部；水面、云、半透明光束、植被、动态角色、书页投影不在写入范围。不是全屏调色或光线追踪运行模式。

**完全离线重建**：在本目录执行，需小端机器、C++17 编译器、Node.js。原始文件可从实验前 Git 版本提取，不能把已烘焙的结果再次作为输入。生成工具在发布站不需要运行。

```sh
git show d9109bd:space-world-assets/kingdom/world.bin.gz > /tmp/kingdom-pristine.bin.gz
c++ -std=c++17 -O3 bake-light.cpp -o bake-light
node bake.cjs /tmp/kingdom-pristine.bin.gz /tmp/kingdom-candidate.bin.gz
node verify.cjs /tmp/kingdom-pristine.bin.gz /tmp/kingdom-candidate.bin.gz
```

发布实验用 `space-world-assets/kingdom/world-baked.bin.gz`，保留原始 `world.bin.gz`；访问 `kingdomArt=original` 即可回看原光照。原始 SHA-256 被锁在两个脚本内；原始资源更新后需重新校准灯位和绘制区域，不能跳过校验。

**方法**：为原始三角形构建包围盒树，使用面积加权法线和 32 个半球方向估计近处遮蔽。只按现有顶点计算，不动三角形、索引、LOD 或 UV。用已知灯位和窗位写入低频暖反射，并在美术混合阶段单独保护亮窗、红毯、粉刷墙。初次样图中王座厅墙壁偏灰、红毯过紫，降低王座厅混入量至 36%，红毯至 17%。低密度大墙面只有几个着色点，不会生成细致的屏幕空间接触阴影；动态角色也不会改变离线光照。

**成本**：原始 2,457,651 B，新文件 2,672,801 B (+210.1 KiB)，解压后均为 6,069,772 B。相同 277 个批次，核对 176,042 个修改顶点，所有改动只在选定批次 RGB 字节。网络、解压耗时需实测，不能把渲染调用数不变当作已证明的真机帧率结论。编译器、CPU 的浮点差异和 gzip 实现可能影响逐字节再生，优先检查 `verify.cjs` 结构断言及实际画面。

原始文件 SHA-256 2fa2492591f35db26df17bad58e4b04c60537eb5f6939da3f0d1cbfd05baf74f

本次输出 SHA-256 748e97abf87a0c33cce9191ccf425d83d3e7b30d71bc5b54b3a75a6c629b3430

本次解压内容 SHA-256 7448280c5708a686de1406bf754e011f92ce9e4121384bb7a16fbb204d4e9b45
