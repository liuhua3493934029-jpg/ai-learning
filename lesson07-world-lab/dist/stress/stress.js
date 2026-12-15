const $=id=>document.getElementById(id);
const names={merged:'合批',base:'一代',full:'全绘',zoned:'分区'};
const variants={study:['base','merged','full','zoned'],merged:['merged'],all:['base','full','zoned'],pair:['full','zoned'],reverse:['zoned','full'],base:['base'],full:['full'],zoned:['zoned']};
const scenarios={passage:'跨海＋下潜',mixed:'全球巡航',static:'建筑与植被',traffic:'动态交通',sea:'海面与生态',sky:'天空岛与航线',close:'城市近景'};
const stages=['静止','旋转','拉近','近景转动','拉远','跨区'];
const phase=t=>{const p=t%16000;return p<2000?0:p<6200?1:p<8000?2:p<11700?3:p<13200?4:5};
const round=n=>n==null?null:Math.round(n*100)/100;
const pctl=(list,q)=>list.length?list[Math.ceil(q*list.length)-1]:null;
const range=v=>{if(!v.length)return null;let sum=0,min=Infinity,max=0;for(const n of v){min=Math.min(n,min);max=Math.max(n,max);sum+=n}return {min,max,mean:round(sum/v.length)}};
function summary(intervals){
 const sorted=intervals.slice().sort((a,b)=>a-b),n=sorted.length;
 if(!n)return {n};
 let longest=0,run=0,over50=0;
 for(const ms of intervals){run=ms>50?run+1:0;longest=Math.max(longest,run);if(run)over50++}
 const elapsed=intervals.reduce((a,b)=>a+b,0);
 return {n,elapsedMs:round(elapsed),fps:round(1000*n/elapsed),p50:round(pctl(sorted,.5)),p95:round(pctl(sorted,.95)),p99:round(pctl(sorted,.99)),over50,longest,worst:round(sorted[n-1])}
}
function plan(){
 const {value:variant}=$('variant'),seconds=+$('seconds').value,scenario=$('scenario').value,load=$('load').value;
 const rows=[];
 for(const scale of load==='sweep'?[1,2,3]:[+load])for(const mode of variants[variant]){
  if(mode==='base'&&(scenario==='passage'||rows.some(e=>e.mode==='base')))continue;
  const config={mode,scenario:mode==='base'?'baseline':scenario,load:mode==='base'?0:scale,seconds:scenario==='passage'?Math.max(40,seconds):seconds};
  rows.push({...config,label:mode==='base'?'一代 · 潮汐邮港':names[mode]+' · '+scenarios[scenario]+' '+scale+' 档'});
 }
 return rows;
}
function estimate(){
 const rows=plan(),seconds=rows.length*(rows[0]?.seconds+2||0);
 if(!rows.length){$('message').textContent='第一版没有下潜。请选择有当前版的对照方案。';return;}
 $('message').textContent=rows.length+' 组，约 '+(seconds>=100?round(seconds/60)+' 分钟':seconds+' 秒')+'（另加加载时间）。开始后请保持前台，不转屏、不操作。'
}
$('setup').onchange=estimate;estimate();

// Count submissions, not GPU completion. Only instrument the disposable test iframe.
function meter(gl){
 const counters={draws:0,tri:0};
 for(const [key,idx,im] of [['drawArrays',2],['drawElements',1],['drawArraysInstanced',2,3],['drawElementsInstanced',1,4]]){
  const fn=gl[key];
  gl[key]=function(...args){
   const count=args[idx],instances=im===undefined?1:args[im];
   counters.draws++;
   if(args[0]===gl.TRIANGLES)counters.tri+=count*instances/3;
   else if(args[0]===gl.TRIANGLE_STRIP||args[0]===gl.TRIANGLE_FAN)counters.tri+=Math.max(0,count-2)*instances;
   return fn.apply(this,args);
  }
 }
 return counters;
}
function command(w,canvas,k){
 // Same input schedule, at 10 Hz independent of FPS. Wheel factor is normalized by both controllers.
 const j=k%160;
 const key=key=>canvas.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
 const wheel=deltaY=>canvas.dispatchEvent(new w.WheelEvent('wheel',{clientX:w.innerWidth/2,clientY:w.innerHeight/2,deltaY,bubbles:true,cancelable:true}));
 if(j>=20&&j<62)key('ArrowRight');
 else if([62,65,68,71].includes(j))wheel(-200);
 else if(j>=80&&j<117)key('ArrowLeft');
 else if([117,120,123,126].includes(j))wheel(200);
 else if(j>=132&&j<158)key('ArrowLeft');
 else if(j===158)key('Home');
}
function traffic(w) {
 const nav=w.performance.getEntriesByType('navigation'),r=w.performance.getEntriesByType('resource'),entries=[...nav,...r];
 const sum=k=>entries.reduce((s,e)=>s+(e[k]||0),0);
 return {resources:entries.length,transferBytes:sum('transferSize'),bodyBytes:sum('encodedBodySize'),decodedBytes:sum('decodedBodySize'),zeroTransfer:entries.filter(e=>!e.transferSize).length};
}
function measure(cfg,index,total,signal){
 return new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe');
  frame.title=cfg.label;frame.tabIndex=-1;frame.inert=true;
  frame.src=cfg.mode==='base'?'../phase1/index.html?perf=1&fixed=1':'../index.html?perf=1&fixed=1&mode='+cfg.mode+'&load='+cfg.load+'&scenario='+cfg.scenario;
  const label=(index+1)+' / '+total+'　'+cfg.label+'\n';
  $('status').textContent=label+'加载中';
  $('bar').value=0;
  let done=false,deadline,raf=0;
  function finish(err,result){
    if(done)return;done=true;clearTimeout(deadline);signal.removeEventListener('abort',abort);
    if(raf)frame.contentWindow?.cancelAnimationFrame(raf);
    frame.remove();if(err)reject(new Error(err));else resolve(result);
  }
  const abort=()=>finish(signal.reason||'已停止');
  signal.addEventListener('abort',abort,{once:true});
  deadline=setTimeout(()=>finish('加载超时，试试更低的负载。'),70000);
  frame.onload=()=>{
    if(done)return;
    const w=frame.contentWindow;
    const waiting=()=>{
      if(done)return;
      try{
       if(w.document.body?.dataset.ready==='true')return start(w);
       const text=w.document.querySelector('#status')?.textContent||'';
       if(/未能启动|失败/.test(text))return finish('无法启动 WebGL 2，请换用支持 3D 的浏览器。');
       raf=w.requestAnimationFrame(waiting);
      }catch(e){finish(e.message)}
    };waiting();
  };
  $('stage').replaceChildren(frame);
  function start(w){
   const canvas=w.document.querySelector('#view canvas'),gl=canvas?.getContext('webgl2');
   if(!gl)return finish('没有可测的 WebGL 2 场景');
   const bench=w.__tinyPlanetBench;
   if(cfg.mode!=='base'&&!bench)return finish('未加载当前版性能接口');
   if(w.document.querySelector('#motion')?.getAttribute('aria-pressed')==='true')return finish('检测到“减少动态效果”。未启动动态压测，请先在设备上允许动态效果。');
   const ex=gl.getExtension('WEBGL_debug_renderer_info');
   const renderer=ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
   const software=/swiftshader|llvmpipe|softpipe|software|WARP\b/i.test(renderer);
   const width=w.innerWidth,height=w.innerHeight,buffer=[canvas.width,canvas.height],ratio=w.devicePixelRatio;
   const counter=meter(gl),warmStart=w.performance.now(),startHeap=w.performance.memory?.usedJSHeapSize;
   const trace=[],observations=[];
   const warmTraffic=traffic(w),duration=cfg.seconds*1000;
   let startTs=null,prev=null,commandIndex=0,refresh=-1,samplesAt=0,missedTicks=0,batchedEvents=0,readyTraffic;
   const passage=cfg.scenario==='passage',pStage=['港口','横渡看城市','靠近礁湾','穿过水线','海床','原路浮回'];
   const titles=passage?pStage:stages;
   let stageIndex=0,lastStage=0,reachedFloor=false,returned=false,advances=0;
   const f=id=>w.document.getElementById(id);
   const next=()=>f('route-next').click();
   const waypoint=i=>f('route-steps').children[i].click();
   function applyPassage(elapsed){
    const j=bench.journey(),stamp=elapsed-lastStage;
    const advance=n=>{stageIndex=n;lastStage=elapsed;advances++;};
    if(stageIndex===0&&j.selected<0){waypoint(0);return;}
    if(stageIndex===0&&stamp>=4500&&j.reached){waypoint(1);advance(1);return;}
    if(stageIndex===1&&stamp>=5600&&j.reached){waypoint(2);advance(2);return;}
    if(stageIndex===2&&stamp>=5100&&j.reached){next();advance(3);return;}
    if(stageIndex===3&&j.inside){reachedFloor=true;advance(4);return;}
    if(stageIndex===4&&stamp>=6100){next();advance(5);return;}
    if(stageIndex===5&&!j.diving&&elapsed>26000)returned=true;
   }
   const getPhase=t=>passage?stageIndex:phase(t);
   clearTimeout(deadline);deadline=setTimeout(()=>finish('测试超时，请尝试降低负载。'),duration+85000);
   canvas.addEventListener('webglcontextlost',()=>finish('渲染上下文丢失，这组数据无效。'),{once:true});
   const tick=ts=>{
    if(done)return;
    try{
     if(w.document.hidden||document.hidden||w.innerWidth!==width||w.innerHeight!==height||canvas.width!==buffer[0]||canvas.height!==buffer[1])return finish('窗口或分辨率改变，本组结果未计入。');
     const calls=counter.draws,triangles=counter.tri;counter.draws=0;counter.tri=0;
     if(ts-warmStart<2000||startTs===null&&!calls){
      if(refresh<0){$('status').textContent=label+'预热中';refresh=0}
     }else{
      if(startTs===null){startTs=prev=ts;readyTraffic=traffic(w)}
      const elapsed=ts-startTs,second=Math.trunc(elapsed/1000);
      if(refresh!==second||!elapsed){
       refresh=second;
       $('bar').value=100*Math.min(1,elapsed/duration);
       $('status').textContent=label+titles[getPhase(elapsed)]+'　'+Math.ceil(Math.max(0,duration-elapsed)/1000)+' 秒';
      }
      if(calls){
       if(prev!==ts)trace.push([round(ts-prev),getPhase(prev-startTs),calls,Math.round(triangles)]);
       prev=ts;
       if(elapsed>=samplesAt){
        const s=bench?.stats()||w.tidalPlanet?.sample();
        observations.push({ms:round(elapsed),heap:w.performance.memory?.usedJSHeapSize??null,active:s?.active,dynamic:s?.dynamic,detail:s?.detailRegions,geometries:s?.geometries,textures:s?.textures});
        samplesAt=elapsed+500;
       }
      }else missedTicks++;
      if(elapsed>=duration&&calls){
       const overall=summary(trace.map(d=>d[0]));
       if(!overall.n)return finish('有效绘制帧不足，无法比较');
       const s=bench?.stats()||w.tidalPlanet?.sample();
       const phases=titles.map((label,i)=>({label,...summary(trace.filter(d=>d[1]===i).map(d=>d[0]))}));
       return finish(null,{...cfg,renderer,software,ua:navigator.userAgent,width,height,buffer,ratio,firstSubmitMs:round(s?.firstFrame??s?.initial),warmupMs:round(startTs-warmStart),warmTraffic,readyTraffic,endTraffic:traffic(w),startHeap,endHeap:w.performance.memory?.usedJSHeapSize,overall,phases,missedTicks,batchedEvents,passageDone:passage?reachedFloor&&returned:null,passageCheckpoints:passage?advances:null,calls:range(trace.map(v=>v[2])),triangles:range(trace.map(v=>v[3])),lastSample:s,observations,traceColumns:['frameMs','stageIndex','draws','triangles'],trace});
      }
      if(passage)applyPassage(elapsed);else {
      const end=Math.min(Math.floor(elapsed/100),cfg.seconds*10-1);
      if(end>commandIndex)batchedEvents+=end-commandIndex;
      for(;commandIndex<=end;commandIndex++)command(w,canvas,commandIndex);
      }
     }
     raf=w.requestAnimationFrame(tick);
    }catch(e){finish(e.message)}
   };
   raf=w.requestAnimationFrame(tick);
  }
 });
}
const text=r=>r.label+'：'+r.overall.fps+' fps，P50/P95/P99 '+r.overall.p50+'/'+r.overall.p95+'/'+r.overall.p99+' ms，>50ms '+r.overall.over50+' 次，连续最长 '+r.overall.longest+'；'+r.calls.mean+' 次绘制，'+Math.round(r.triangles.mean)+' 面（均值）；'+r.buffer.join('×')+' px，首绘 '+(r.firstSubmitMs??'未知')+' ms。';
function show(){
 const results=window.stressResult;
 $('results').hidden=!results.length;$('list').replaceChildren();
 for(const r of results){
  const el=document.createElement('article'),m=r.overall;
  const details=document.createElement('details');
  const title=document.createElement('h3');title.textContent=r.label;
  const line=document.createElement('p');line.innerHTML='<b>'+m.fps+' fps</b>　P95 <b>'+m.p95+' ms</b>　长帧 <b>'+m.over50+'</b> 次';
  const draws=document.createElement('p');draws.textContent='平均每帧 '+r.calls.mean+' 次绘制 · '+Math.round(r.triangles.mean).toLocaleString()+' 三角面';
  details.innerHTML='<summary>分段数据与环境</summary><table><thead><tr><th>动作</th><th>帧数</th><th>FPS</th><th>P95 ms</th><th>&gt;50 ms</th></tr></thead><tbody>'+r.phases.map(m=>'<tr><td>'+m.label+'</td><td>'+m.n+'</td><td>'+(m.fps??'—')+'</td><td>'+(m.p95??'—')+'</td><td>'+(m.over50??'—')+'</td></tr>').join('')+'</tbody></table>';
  function note(t){const p=document.createElement('p');p.textContent=t;details.append(p)}
  note(m.n+' 帧间隔 · P50 '+m.p50+' / P99 '+m.p99+' ms · 最差 '+m.worst+' ms · 连续长帧最多 '+m.longest+' 个。');
  note(r.buffer.join('×')+' px · 首绘 '+(r.firstSubmitMs??'未知')+' ms · 传输 '+round(r.endTraffic.transferBytes/1024)+' KiB（含缓存影响）。');
  if(r.passageDone!==null)note(r.passageDone?'路线已完整抵达海床并返回。':'未走完整条路线，不可当作完整路径成绩。');
  note('渲染器：'+r.renderer+'。');
  el.append(title,line,draws,details);
  if(r.software||m.n<60||r.batchedEvents){const p=document.createElement('p');p.textContent=[r.software?'软件渲染':'',m.n<60?'样本少于 60':'',r.batchedEvents?'部分输入合并处理':''].filter(Boolean).join(' · ');el.append(p)}
  $('list').append(el);
 }
}
window.stressResult=[];
let ctrl;
$('setup').onsubmit=async e=>{
 e.preventDefault();if(ctrl)return;
 const rows=plan();if(!rows.length){estimate();return;}window.stressResult=[];ctrl=new AbortController();
 document.body.dataset.state='running';$('run').hidden=false;$('lab').hidden=true;
 let message='测试结束，仅在本机记录。',state='done';
 try {
  for(const [i,cfg] of rows.entries()){
   const r=await measure(cfg,i,rows.length,ctrl.signal);
   window.stressResult.push(r);
  }
  if(new Set(window.stressResult.map(r=>r.buffer.join('x'))).size>1)message='各组背板尺寸不同，请固定窗口重新测试，暂勿横向比较。';
 } catch(err) { message=err.message;state='error' }
 finally{
  ctrl=null;$('run').hidden=true;$('lab').hidden=false;$('message').textContent=message;show();
  document.body.dataset.state=state;
  if(window.stressResult.length)$('message').scrollIntoView({block:'start'});
 }
};
$('stop').onclick=()=>ctrl?.abort('已停止，保留完成的组。');
document.addEventListener('visibilitychange',()=>{if(document.hidden)ctrl?.abort('测试切入后台，本组结果未计入。')});
$('copy').onclick=async()=>{
 try{const data=window.stressResult;await navigator.clipboard.writeText(data[0].renderer+'\n'+data.map(text).join('\n'));$('copy').textContent='已复制'}catch{$('copy').textContent='请导出数据'}
 setTimeout(()=>$('copy').textContent='复制摘要',1500);
};
$('save').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(window.stressResult)],{type:'application/json'}));a.download='planet-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};

