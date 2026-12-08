# 音频调度与授权细节

## 分层
- BGM：长循环、低电平、可懒加载；环境：空间/场景氛围；交互：短、低延迟；演出：与镜头事件绑定。
- 总线：`sources → layerGain → masterGain → destination`。静音控制 master，暂停场景处理对应 layer。
- 淡入淡出用 `setValueAtTime` + `linearRampToValueAtTime`/`exponentialRampToValueAtTime`，避免从指数 ramp 的 0 开始。

## 同步
- 音频时钟与 `performance.now()` 不同源；关键声音按 `AudioContext.currentTime` 提前调度。
- 需要跨时钟对齐时读取 `getOutputTimestamp()`，保存 contextTime、performanceTime 和视觉事件时间戳。
- 定时器只负责前瞻排队，真正的音符开始时间交给音频参数/节点；不要靠 setTimeout 精准发声。

## 生命周期
首次手势内创建/resume；处理 suspended/interrupted/closed；后台恢复和路由重进不重复创建永久节点。停止后断开引用，避免无限累积。

## 素材台账
字段：`id / file / title / author / sourceUrl / license / attribution / commercialAllowed / modifications / acquiredAt / checksum`。CC BY 要署名、许可链接、修改说明；NC 在商业发布阻断。脚本生成音频记录脚本路径、seed、日期。
