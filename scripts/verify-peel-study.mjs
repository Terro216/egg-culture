// Read-only browser verification. All non-GET requests and external origins
// are blocked, including when checking the published study.
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium }=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin=process.env.PEEL_ORIGIN??'http://127.0.0.1:4486';
const out=process.env.PEEL_EVIDENCE??'/tmp/egg-peel-verification';
const captureOnly=process.env.PEEL_CAPTURE_ONLY==='1';
const route='/drafts/peel-atelier-9c42/';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const evidence=[],errors=[],failures=[];
async function open(name,width,height,options={}){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block',...options});
  ctx.setDefaultTimeout(15000);
  await ctx.route('**/*',r=>{const q=r.request(),u=new URL(q.url());return u.origin===origin&&['GET','HEAD'].includes(q.method())?r.continue():r.abort();});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(`${name}: ${e.message}`));p.on('response',r=>{if(r.status()>=400&&!(captureOnly&&r.url().endsWith('shell-poster.png')))failures.push(`${name}: ${r.status()} ${new URL(r.url()).pathname}`);});
  const response=await p.goto(origin+route,{waitUntil:'networkidle'});assert.equal(response.status(),200);
  assert.match(await p.locator('meta[name=robots]').getAttribute('content'),/noindex/);
  if(options.javaScriptEnabled!==false)await p.waitForFunction(()=>window.peelStudy,{timeout:30000});
  await p.evaluate(()=>document.fonts.ready);return {ctx,p};
}
async function settle(p,value){await p.waitForFunction(v=>Math.abs(peelStudy.progress-v)<.000001,value);}
async function pose(p,value){await p.locator('#opening').fill(String(value*1000));await settle(p,value);await p.locator('#opening').blur();}
async function shot(p,name){assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${name}: horizontal overflow`);await p.screenshot({path:`${out}/${name}.png`,fullPage:true});}
async function touchDrag(ctx,p,x,y,dx,dy){
  const cdp=await ctx.newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=14;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/14,y:y+dy*i/14}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
}
try{
  const viewports=captureOnly?[['desktop',1440,1100],['mobile',390,844]]:[['desktop',1440,1000],['mobile',390,844],['narrow',320,568],['tablet',768,1024],['landscape',844,390]];
  for(const [name,width,height] of viewports){
    if(process.env.PEEL_ONLY&&name!==process.env.PEEL_ONLY)continue;
    console.log(`Checking ${name}`);
    const {ctx,p}=await open(name,width,height,{hasTouch:width<900,isMobile:width<500});
    for(const fraction of [0,.28,.6,1]){await pose(p,fraction);await shot(p,`${name}-${Math.round(fraction*100)}`);}
    assert.equal(await p.evaluate(()=>peelStudy.chalazae),2,'the raw interior must contain both chalazae');
    assert.ok(await p.evaluate(()=>peelStudy.fragments)>=50,'the shell must consist of rigid fragments');
    if(name==='desktop'&&captureOnly){
      if(captureOnly){
        const frames=[];
        for(const value of [.05,.15,.28,.42,.6,.75,.84,.91,.96,1]){
          await pose(p,value);const frame=await p.locator('[data-stage]').screenshot();frames.push(`<figure><img src="data:image/png;base64,${frame.toString('base64')}"><figcaption>${Math.round(value*100)}%</figcaption></figure>`);
        }
        const contact=await ctx.newPage();await contact.setViewportSize({width:1440,height:480});
        await contact.setContent(`<style>body{margin:0;background:#f0ead6;color:#746850;display:grid;grid-template-columns:repeat(5,1fr);font:14px system-ui}figure{margin:0;text-align:center}img{display:block;width:100%}figcaption{padding:4px}</style>${frames.join('')}`);
        await contact.screenshot({path:`${out}/motion-sheet.png`,fullPage:true});await contact.close();
      }
      const section=await p.evaluate(()=>peelStudy.snapshot());await writeFile(`${out}/section-poster.png`,Buffer.from(section.split(',')[1],'base64'));
      await pose(p,0);const png=await p.evaluate(()=>peelStudy.snapshot());await writeFile(`${out}/shell-poster.png`,Buffer.from(png.split(',')[1],'base64'));
    }
    if(!captureOnly){
      if(await p.locator('[data-reset]').isEnabled())await p.locator('[data-reset]').click();await settle(p,0);
      await p.locator('#opening').focus();await p.keyboard.press('End');await settle(p,1);await p.keyboard.press('Home');await settle(p,0);
      await p.keyboard.press('ArrowRight');assert.equal(await p.locator('#opening').inputValue(),'1');
      await pose(p,0);await p.locator('[data-grip]').focus();await p.keyboard.press('ArrowDown');await settle(p,.05);await p.keyboard.press('End');await settle(p,1);
      await p.locator('[data-reset]').click();await settle(p,0);
      await p.locator('[data-grip]').scrollIntoViewIfNeeded();
      const b=await p.locator('[data-grip]').boundingBox(),stage=await p.locator('[data-stage]').boundingBox();
      if(width<500){
        await touchDrag(ctx,p,b.x+b.width/2,b.y+b.height/2,5,stage.height*.3);
      }else{
        await p.mouse.move(b.x+32,b.y+32);await p.mouse.down();await p.mouse.move(b.x+38,b.y+32+stage.height*.3,{steps:20});await p.mouse.up();
      }
      await p.waitForFunction(()=>peelStudy.progress>.4,undefined,{timeout:10000});assert.equal(await p.evaluate(()=>peelStudy.playing),false,'drag must not trigger autoplay');
      await p.locator('[data-reset]').click();await settle(p,0);
      await p.locator('[data-open]').click();await p.waitForFunction(()=>peelStudy.progress>.04);await p.locator('[data-open]').click();assert.equal(await p.evaluate(()=>peelStudy.playing),false);
      const paused=await p.evaluate(()=>peelStudy.target);await settle(p,paused);
      const count=await p.evaluate(()=>peelStudy.renders);await p.waitForTimeout(250);assert.equal(await p.evaluate(()=>peelStudy.renders),count,'settled study should not render continuously');
      if(name==='mobile'){
        await p.setViewportSize({width:844,height:390});await p.waitForTimeout(100);assert.ok(Math.abs(await p.evaluate(()=>peelStudy.progress)-paused)<.001);await shot(p,'rotated-mid-peel');await p.setViewportSize({width,height});
      }
      await p.locator('[data-layer=yolk]').click();await p.locator('[data-stage]').scrollIntoViewIfNeeded();await settle(p,1);assert.equal(await p.locator('[data-layer=yolk]').getAttribute('aria-pressed'),'true');
      await p.locator('[data-layer=chalaza]').click();await settle(p,1);assert.equal(await p.locator('[data-layer=chalaza]').getAttribute('aria-pressed'),'true');assert.match(await p.locator('[data-description]').textContent(),/канатика/);
      await p.locator('[data-language=en]').click();assert.equal(await p.locator('html').getAttribute('lang'),'en');assert.match(await p.title(),/slow discovery/);await shot(p,`${name}-en`);
      if(name==='mobile'){
        await p.evaluate(()=>scrollTo(0,0));const before=await p.evaluate(()=>scrollY);await touchDrag(ctx,p,25,510,0,-180);await p.waitForTimeout(200);assert.ok(await p.evaluate(()=>scrollY)>before+40,'vertical touch scrolling must remain available');
      }
    }
    evidence.push({name,width,height,triangles:await p.evaluate(()=>peelStudy.triangles),drawCalls:await p.evaluate(()=>peelStudy.calls),maxRenderMs:await p.evaluate(()=>Math.max(...peelStudy.frameTimes))});await ctx.close();
  }
  if(!captureOnly){
    const {ctx,p}=await open('reduced',390,844,{reducedMotion:'reduce'});
    await p.locator('[data-open]').click();await settle(p,1);assert.equal(await p.evaluate(()=>peelStudy.playing),false);await shot(p,'reduced-open');
    await p.locator('[data-reset]').click();await settle(p,0);
    await p.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await p.locator('[data-fallback]').waitFor({state:'visible'});assert.equal(await p.locator('[data-controls]').isVisible(),false);
    await p.locator('.poster').evaluate(async image=>{await image.decode();if(!image.currentSrc.endsWith('/section-poster.png'))throw new Error('The fallback must show the current raw interior');});
    await shot(p,'webgl-fallback');await ctx.close();
    const nojs=await open('no-js',390,844,{javaScriptEnabled:false});await shot(nojs.p,'no-js');await nojs.ctx.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  await writeFile(`${out}/report.json`,JSON.stringify({origin,evidence,errors,failures},null,2));console.log(JSON.stringify({evidence,errors,failures}));
}finally{await browser.close();}
