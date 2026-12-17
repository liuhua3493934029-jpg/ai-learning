// Targeted browser exercise for the same reader module used by the atlas.
// The official page is intercepted to keep tests deterministic and read-only.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const {createServer}=require('node:http'),{readFileSync,existsSync}=require('node:fs');
const path=require('node:path');
const dist=path.resolve(__dirname,'../dist');
const harness=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
  <button id="post">明信片</button><a id="atlas">图鉴课程</a>
  <script type="module">
    import {lesson07Course,bindLesson07Link} from '/lesson07-course.js';
    import {createLesson07Reader} from '/lesson07-reader.js';
    const post=document.querySelector('#post'),atlas=document.querySelector('#atlas');
    bindLesson07Link(atlas,{label:'图鉴课程'});
    window.metadata=lesson07Course;
    window.reports={modal:[],continues:[],allow:true};
    window.reader=createLesson07Reader({
      canOpen:()=>reports.allow,
      onModalChange:v=>reports.modal.push(v),
      onContinue:source=>reports.continues.push({origin:source?.id,alreadyClosed:!reader.isOpen()})
    });
    post.onclick=()=>reader.open(post);
  </script>`;
const server=createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/'){res.setHeader('content-type','text/html');res.end(harness);return;}
 const file=path.resolve(dist,'.'+u.pathname);
 if(!file.startsWith(dist+path.sep)||!existsSync(file)){res.writeHead(404).end();return;}
 res.setHeader('content-type',({'js':'text/javascript','css':'text/css'})[file.split('.').pop()]||'application/octet-stream');
 res.end(readFileSync(file));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [width,height] of [[320,568],[390,844],[900,690]]){
   const phone=width<500;
   const ctx=await b.newContext({viewport:{width,height},hasTouch:phone,isMobile:phone,deviceScaleFactor:1});
   const p=await ctx.newPage();
   const origin='http://127.0.0.1:'+server.address().port;
   const errors=[],external=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await ctx.route('https://www.deeplearning.ai/**',r=>{
    external.push(r.request().url());
    return r.fulfill({contentType:'text/html',body:'<title>Simulated official course</title>'});
   });
   await p.goto(origin);
   await p.waitForFunction(()=>!!window.reader);
   assert.equal((await p.evaluate(()=>metadata.id)),'new-mcp');
   assert.equal((await p.evaluate(()=>metadata.slot)),'07');
   const url=await p.evaluate(()=>metadata.href),title=await p.evaluate(()=>metadata.title);
   const stored=await p.evaluate(()=>{
    localStorage.setItem('ai_learning_tracker_v2','{"version":2,"statuses":{"new-review":"done"}}');
    localStorage.setItem('ai_learning_course_progress_v1','{"version":1,"statuses":{"ai-code-review@1":"done"}}');
    return Object.entries(localStorage).sort();
   });
   const use=(sel)=>p.locator(sel)[phone?'tap':'click']();
   const dialog=p.locator('[data-lesson07-reader]'),anchor=p.locator('[data-lesson07-external]');
   assert.equal(await dialog.isVisible(),false);
   assert.deepEqual(external,[]);
   await use('#post');
   assert.equal(await dialog.isVisible(),true);
   assert.equal(await dialog.locator('h2').textContent(),title);
   assert.equal(await anchor.getAttribute('href'),url);
   assert.equal(await p.locator('#atlas').getAttribute('href'),url);
   assert.equal(await anchor.getAttribute('target'),'_blank');
   assert.equal(await anchor.getAttribute('rel'),'noopener noreferrer');
   const size=await dialog.evaluate(e=>({
    rect:e.getBoundingClientRect().toJSON(),body:e.scrollHeight,view:e.clientHeight
   }));
   assert(size.rect.left>=0 && size.rect.right<=width && size.rect.top>=0 && size.rect.bottom<=height);
   assert(size.body<=size.view+1,'dialog clipped at '+width);
   const [popup]=await Promise.all([ctx.waitForEvent('page'),use('[data-lesson07-external]')]);
   await popup.waitForLoadState();
   assert.equal(popup.url(),url);
   assert.equal(await popup.evaluate(()=>window.opener),null);
   await popup.close();
   assert.equal(await dialog.isVisible(),true,'returning keeps reader open');
   assert.deepEqual(await p.evaluate(()=>reports.continues),[]);
   await p.keyboard.press('Escape');
   await dialog.waitFor({state:'hidden'});
   assert.equal(await p.evaluate(()=>document.activeElement.id),'post');
   await use('#post');
   const r=await p.evaluate(()=>reader.open(document.querySelector('#post')));
   assert.equal(r,false,'opening twice must not open another modal');
   await use('[data-lesson07-onward]');
   await dialog.waitFor({state:'hidden'});
   assert.deepEqual(await p.evaluate(()=>reports.continues),[{origin:'post',alreadyClosed:true}]);
   assert.deepEqual(await p.evaluate(()=>reports.modal),[true,false,true,false]);
   const [dup]=await Promise.all([ctx.waitForEvent('page'),use('#atlas')]);
   await dup.waitForLoadState();
   assert.equal(dup.url(),url);await dup.close();
   assert.deepEqual(external,[url,url]);
   const unchanged=await p.evaluate(()=>Object.entries(localStorage).sort());
   assert.deepEqual(unchanged,stored);
   await p.evaluate(()=>{reports.allow=false});
   await use('#post');
   assert.equal(await dialog.isVisible(),false,'blocking mode still respected');
   await p.evaluate(()=>reader.dispose());
   assert.equal(await dialog.count(),0);
   assert.deepEqual(errors,[]);
   console.log(width+'x'+height,phone?'touch':'desktop','reader/link/focus/state pass');
   await ctx.close();
  }
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
