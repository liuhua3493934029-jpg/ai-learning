/* Bake the existing Cell rig at its exact screen projection. Requires Playwright and FFmpeg. */
const {chromium} = require('playwright');
const {spawn, execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.resolve(process.argv[2] || path.join(root, 'comic-assets', 'bridge'));
const frameRate = 30;
const frames = 31;
const views = [
  {name: 'wide', width: 1280, height: 800},
  {name: 'portrait', width: 390, height: 844},
  {name: 'landscape', width: 844, height: 390}
];

async function bake(browser, url, directory, view) {
  const {name, width, height} = view;
  const page = await browser.newPage({viewport:{width,height}});
  const corners = [];
  try {
    // Expose the actual cell renderer to the offline capture only.
    await page.route('**/space-worlds/cell.js?*', async route => {
      const response = await route.fetch();
      await route.fulfill({response, body:(await response.text()) +
        '\n{const original=spaceWorldScenes.cell.create;spaceWorldScenes.cell.create=(...args)=>window.cellOfferRig=original(...args);}'});
    });
    await page.goto(url + '?theme=space&world=cell');
    await page.waitForFunction(() => window.cellOfferRig &&
      document.querySelector('.space-world-phone').style.getPropertyValue('--world-phone-w'), null, {timeout:60000});
    for (let index=0; index<frames; index++) {
      const result = await page.evaluate(({progress,width,height}) => {
        const projected = window.cellOfferRig.offerPhone(progress);
        window.captureBuffer ??= document.createElement('canvas');
        const target = window.captureBuffer;
        if (target.width !== width || target.height !== height) {
          target.width = width;
          target.height = height;
        }
        target.getContext('2d').drawImage(document.querySelector('.space-world-picture'),0,0,width,height);
        return {image:target.toDataURL('image/jpeg',.95), quad:projected.corners};
      }, {progress:index/(frames-1), width, height});
      const filename = 'frame-' + String(index).padStart(2,'0') + '.jpg';
      fs.writeFileSync(path.join(directory,filename),Buffer.from(result.image.split(',')[1],'base64'));
      corners.push(result.quad.flat().map(value => Number(value.toFixed(3))));
    }
    execFileSync('ffmpeg',['-v','error','-y','-framerate',String(frameRate),
      '-i',path.join(directory,'frame-%02d.jpg'),'-an','-c:v','libx264','-crf','21',
      '-pix_fmt','yuv420p','-movflags','+faststart',path.join(output,'phone-'+name+'.mp4')]);
    console.log(name + ' · ' + width + '×' + height + ' · ' + frames + ' frames');
    return {...view,corners};
  } finally {
    await page.close();
  }
}

(async () => {
  const server = spawn('python3',['start-preview.py','--port','0','--no-browser'],
    {cwd:root,stdio:['ignore','pipe','ignore']});
  const directory = fs.mkdtempSync(path.join(os.tmpdir(),'cell-phone-capture-'));
  let browser;
  try {
    const url = await new Promise((resolve,reject) => {
      server.once('error',reject);
      server.once('exit',code=>reject(Error('Preview server exited: '+code)));
      server.stdout.on('data',buffer=>{
        const address=buffer.toString().match(/http:\/\/127\.0\.0\.1:\d+\//);
        if (address) resolve(address[0]);
      });
    });
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args:['--no-sandbox','--enable-unsafe-swiftshader']});
    fs.mkdirSync(output,{recursive:true});
    const shots=[];
    for (const view of views) shots.push(await bake(browser,url,directory,view));
    fs.writeFileSync(path.join(output,'phone-offer.json'),JSON.stringify({fps:frameRate,shots})+'\n');
  } finally {
    await browser?.close();
    server.kill();
    fs.rmSync(directory,{recursive:true,force:true});
  }
})().catch(error=>{
  console.error(error);
  process.exitCode=1;
});
