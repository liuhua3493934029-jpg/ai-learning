#!/usr/bin/env node
/* Portable smoke capture: node capture.cjs URL OUTPUT_DIR [--mobile] */
const fs = require('fs');
const path = require('path');
let playwright;
try { playwright = require('playwright'); }
catch (_) { playwright = require('/opt/vm/preinstall/npm-global/lib/node_modules/playwright'); }
(async()=>{
 const [url,out,...flags]=process.argv.slice(2);if(!url||!out)throw new Error('Usage: node capture.cjs URL OUTPUT_DIR [--mobile]');
 const mobile=flags.includes('--mobile');fs.mkdirSync(out,{recursive:true});
 const executablePath=process.env.CHROMIUM_PATH||(fs.existsSync('/usr/local/bin/chromium')?'/usr/local/bin/chromium':undefined);
 const browser=await playwright.chromium.launch({headless:true,executablePath,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile,recordVideo:{dir:out}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(url,{waitUntil:'networkidle',timeout:60000});await page.screenshot({path:path.join(out,'capture.png')});
 const metrics=await page.evaluate(async()=>{const deltas=[];let last=performance.now(),start=last;await new Promise(resolve=>{function f(now){deltas.push(now-last);last=now;if(now-start>1800)resolve();else requestAnimationFrame(f)}requestAnimationFrame(f)});const sorted=deltas.slice(2).sort((a,b)=>a-b),avg=sorted.reduce((a,b)=>a+b,0)/Math.max(1,sorted.length);return{averageFps:+(1000/avg).toFixed(1),p95FrameMs:+(sorted[Math.floor(sorted.length*.95)]||0).toFixed(2),overflow:document.documentElement.scrollWidth>innerWidth+1};});
 const video=page.video();await context.close();const originalPath=await video.path();const finalPath=path.join(out,'capture.webm');await video.saveAs(finalPath);if(originalPath!==finalPath)fs.rmSync(originalPath,{force:true});await browser.close();
 const result={url,mobile,errors,metrics};fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));if(errors.length)process.exitCode=2;
})().catch(e=>{console.error(e);process.exit(1)});
