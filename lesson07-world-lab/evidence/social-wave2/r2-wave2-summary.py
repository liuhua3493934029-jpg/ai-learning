from pathlib import Path
from statistics import mean
from math import ceil
import json
def read(name): return json.loads(Path(name+'.json').read_text())
def perc(seq,q): return sorted(seq)[ceil(len(seq)*q)-1]
import sys
rows=read(sys.argv[1] if len(sys.argv)>1 else 'wave2')
fmt=lambda x: ('%.2f'%x).rstrip('0').rstrip('.')
section=['# 九境星球 · 生活生态第二批性能和可见性', '',
'同一冻结构建切换 ?wave=1 和 ?wave=2，均使用 ?social=6。第一批两组居民和世界内容保持开启；仅切换潮汐邮港和风铃王国新增居民、局部场景道具。测试为云端 Chromium 131 / ANGLE SwiftShader 软件渲染，不是 Android 真机。390 × 844 触屏模拟，固定档 DPR1，自动档达到 DPR0.85 后测试。同模式比较，不跨模式。', '',
'实际通过页面巡游入口，先切到红桥邮港，再切到风铃王国。每处均关闭巡游列表，等待镜头稳定 + 3秒后，连续采集180次帧间隔；1/2/2/1反序对照，共2,880帧间隔。有色绘制与实际居民像素使用独立运行测试，不污染计时。', '',
'间隔采用最近秩，不平均两轮分位数。三角、上传字节和 Draw Calls 均为每帧 P95；上传字节是整场景 bufferSubData 数据量，不代表 GPU 占用，非 VRAM。', '',
'|画质|机位|波次|n|FPS|P50ms|P95ms|P99ms|max|>50ms|>60ms|>100ms|Draw calls|三角|上传B|JS ms/帧|DPR|有效单元/档位/更新居民人数|',
'|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|']
for mode in ['fixed','auto']:
 for stop,label in [(0,'港口'),(4,'王国')]:
  for tier in ['1','2']:
   a=[s for r in rows if r['tier']==tier and r['mode']==mode for s in r['scenes'] if s['summary']['stop']==stop]
   ff=[f for s in a for f in s['data']['frames']]
   if not ff: continue
   dt=[f[0] for f in ff]
   states={}
   for s in a:
    for cells in s['summary']['newCellsSample']:
     for c in cells:
      states.setdefault(c[0],set()).add(tuple(c[1:4]))
   state='; '.join(k+':'+',' .join('/'.join(map(str,t)) for t in sorted(v)) for k,v in states.items()) or '—'
   vals=[mode,label,tier,len(dt),fmt(1000/mean(dt)),*[perc(dt,q) for q in (.5,.95,.99,1)],*[sum(t>d for t in dt) for d in (50,60,100)],*[perc([f[i] for f in ff],.95) for i in (1,2,4)],fmt(mean(r['summary']['scriptMsPerFrame'] for r in a)),','.join(map(str,sorted({f[3] for f in ff}))),state]
   section.append('|'+'|'.join(map(str,vals))+'|')
if Path('wave2-preroll.json').exists():
 section.extend(['','## 固定港口延长预热，反向复测','','首轮固定港口的异常不只在首帧：第一个新版本180间隔按每30一组，P50为49.9、50、66.7、66.7、83.3、66.7ms；当时未采集CPU状态，不能追溯归因。追加固定DPR1港口单机位、9秒预热的 B-A-A-B，计算每组 /proc/stat 空闲与 steal 差分。可见容器无 cpu.stat 限流细目，主机计数不能直接归因具体任务。','', '|波次|FPS|P95|P99|>50|>100|主机idle|主机steal|上传B P95|','|---|---:|---:|---:|---:|---:|---:|---:|---:|'])
 for r in read('wave2-preroll'):
  t=r['scenes'][0]['summary']; d=[b-a for a,b in zip(t['hostBefore']['ticks'],t['hostAfter']['ticks'])]
  vals=[r['tier'],*[t[k] for k in ('fps','p95','p99','over50','over100')],fmt(100*d[3]/sum(d))+'%',fmt(100*d[7]/sum(d))+'%',t['uploadedBytesP95']]
  section.append('|'+'|'.join(map(str,vals))+'|')
 section.extend(['','14.92fps的极端降幅未重现；固定港口两轮仍轻微变慢，不宜称“无损”。自动档未见尾帧劣化，建议真机预览重点检查红桥一带停留、拖动与连续放大，再决定是否扩充。实际总人口上限和长时热降频尚未核验。'])
section.extend(['','## 资源传输','','同一份静态构建，两种波次均下载、解析同样的模块文件，只切换注册和现场运行，因此不是部署前后首次下载差值。以下为本地 gzip/禁缓存实际传输（含统计头部，非生产 CDN）；首帧只表示本地冷开页时间，不是用户网络加载时间。',''])
for r in rows:
 section.append(f"- {r['mode']} wave{r['tier']}: {r['load']['transfer']} B, 首帧 {fmt(r['load']['firstFrame'])} ms；新增场景模块子集："+str(r['load']['sources']))
section.extend(['','## 居民可见性（独立离屏像素核查）','','相机采用游玩中可到达位置，保留真实深度、遮挡和原有灯光。对每个居民变更显示颜色一次，检查实际写入颜色的屏幕像素，阈值 max(|ΔR|,|ΔG|,|ΔB|) ≥10/255，排除常驻控件外框。常驻 UI 的遮挡结果为保守近似。用固定 390×844 离屏像素证明是否可见，不等于真机辨识率。','', '|文件|机位|世界时间|新居民像素（0=不可见）|原有居民像素（只列非零）|','|---|---|---:|---|---|'])
names=['wave-mask1','wave-mask2','wave-maskzoom']
for name in names:
 if not Path(name+'.json').exists(): continue
 for r in read(name):
  vals=[]
  for existing in [False,True]:
   items=[]
   for a in r['output']:
    if (a['cell'] not in ('harbor-lookout','kingdom-bakery-square','kingdom-picnic-lawn'))!=existing:continue
    pix=a['pixels']-a.get('underUI',0)
    if existing and not pix:continue
    items.append(a['cell']+'['+str(a['order'])+'] '+str(pix))
   vals.append(' / '.join(items) or '—')
  section.append('|'+name+'|'+{0:'港口',4:'王国'}[r['stop']]+'|'+fmt(r['worldTime'])+'|'+'|'.join(vals)+'|')
Path('wave2.md').write_text('\n'.join(section)+'\n')

