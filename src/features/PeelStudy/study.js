import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { shellGeometry, createPeelingShell } from './geometry.js';
import { createMaterials, studioEnvironment } from './materials.js';
import { createRawInterior } from './anatomy.js';

const $=s=>document.querySelector(s),stage=$('[data-stage]'),canvas=$('[data-canvas]'),grip=$('[data-grip]'),range=$('#opening'),openButton=$('[data-open]'),reset=$('[data-reset]');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const strings={
  ru:{title:'Медленное<br><em>открытие.</em>',intro:'У каждой формы есть внутренний мир.',hint:'Подхватите край. Потяните вниз. Не спешите.',range:'Открытие',reset:'Сначала',inside:'Содержание<br>питательно.',layers:'Целое состоит из нежного.',shell:'Скорлупа',membrane:'Оболочка',white:'Белок',chalaza:'Халазы',yolk:'Желток',back:'Вернуться к Культуре',footer:'Форма идеальна. Содержание питательно.',fallback:'Объёмный этюд здесь недоступен. Перед вами его разрез.',open:'Открыть медленно',direct:'Открыть',pause:'Остановить',again:'Посмотреть ещё раз',closed:'Скорлупа закрыта',opened:'Разрез открыт. Видны оболочка, сырой белок, желток и две халазы.',progress:n=>`Открыто ${n}%`,grip:'Потяните край вниз, чтобы снять оболочку',aria:'Степень раскрытия яйца',descriptions:{shell:'Матовая поверхность. Тонкий край. Первый слой тишины.',membrane:'Тонкая подскорлуповая оболочка сгибается. Твёрдые осколки сохраняют форму.',white:'Прозрачный сырой белок окружает желток.',chalaza:'Два скрученных белковых канатика удерживают желток в центре яйца.',yolk:'Цельный желток под тонкой желточной оболочкой.'}},
  en:{title:'A slow<br><em>discovery.</em>',intro:'Every form has an inner world.',hint:'Lift the edge. Draw it down. Take your time.',range:'Opening',reset:'Reset',inside:'Substance.<br>Sustenance.',layers:'The whole is made of delicate things.',shell:'Shell',membrane:'Membrane',white:'White',chalaza:'Chalazae',yolk:'Yolk',back:'Return to the Culture',footer:'Perfect form. Nourishing substance.',fallback:'The moving study is unavailable here. This is its cross-section.',open:'Peel slowly',direct:'Open',pause:'Pause',again:'See it again',closed:'The shell is closed',opened:'The section is open. The membrane, raw white, yolk and two chalazae are visible.',progress:n=>`${n}% open`,grip:'Pull the edge down to peel the shell',aria:'How far the egg is open',descriptions:{shell:'A matte surface. A fine edge. The first layer of quiet.',membrane:'The thin shell membrane bends. Its mineral fragments stay rigid.',white:'Translucent raw albumen surrounds the yolk.',chalaza:'Two twisted cords of albumen suspend the yolk at the centre.',yolk:'An intact yolk enclosed by its delicate vitelline membrane.'}}
};
let lang=new URL(location.href).searchParams.get('lang')==='en'?'en':'ru',selected='shell',progress=0,target=0,autoplay=false,resetting=false,drag=null,raf=0,lastTime=0,visible=true,renderer,scene,camera,subject,peeling,resizeObserver,observer,disposed=false;
let renders=0,frameTimes=[],lastAnnounced=-1,contextLost=false,pinnedLayer=null,ready=false;
const clamp=n=>Math.max(0,Math.min(1,n));
function copy(){
  const s=strings[lang];document.documentElement.lang=lang;
  document.title=lang==='ru'?'Медленное открытие — Яичная Культура':'A slow discovery — Egg Culture';
  document.querySelectorAll('[data-copy]').forEach(el=>{el.innerHTML=s[el.dataset.copy];});
  document.querySelectorAll('[data-home]').forEach(el=>{el.href=`/${lang}/`;if(el.classList.contains('brand'))el.textContent=lang==='ru'?'Яичная Культура':'Egg Culture';});
  document.querySelectorAll('[data-language]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.language===lang)));
  $('.languages').setAttribute('aria-label',lang==='ru'?'Язык':'Language');stage.setAttribute('aria-label',lang==='ru'?'Яйцо в разрезе':'An egg in cross-section');
  $('.anatomy').setAttribute('aria-label',lang==='ru'?'Слои яйца':'Layers of an egg');
  $('.poster').alt=lang==='ru'?'Яичная форма и её внутренние слои.':'The form of an egg and its inner layers.';
  grip.setAttribute('aria-label',s.grip);range.setAttribute('aria-label',s.aria);$('[data-description]').textContent=s.descriptions[selected];updateControls();
}
function updateControls(){
  const s=strings[lang],n=Math.round(target*100),done=progress>.997;
  range.value=String(Math.round(target*1000));range.style.setProperty('--position',`${target*100}%`);
  range.setAttribute('aria-valuetext',n===0?s.closed:n===100?s.opened:s.progress(n));
  openButton.textContent=autoplay?s.pause:done?s.again:reduce.matches?s.direct:s.open;
  openButton.setAttribute('aria-label',openButton.textContent);reset.disabled=target<.001&&progress<.001;
  if(n===0||n===100||Math.abs(n-lastAnnounced)>=25){$('[data-status]').textContent=n===0?s.closed:n===100?s.opened:s.progress(n);lastAnnounced=n;}
}
function selectLayer(key,move=false){
  selected=key;document.querySelectorAll('[data-layer]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.layer===key)));$('[data-description]').textContent=strings[lang].descriptions[key];
  if(move){setTarget({shell:0,membrane:.28,white:.65,chalaza:1,yolk:1}[key]);pinnedLayer=key;}
}
function setTarget(value){pinnedLayer=null;target=clamp(value);autoplay=false;resetting=false;if(reduce.matches)progress=target;updateControls();requestFrame();}
function requestFrame(){if(ready&&!raf&&!disposed&&!contextLost&&peeling&&renderer&&visible&&!document.hidden){lastTime=performance.now();raf=requestAnimationFrame(frame);}}
function draw(){
  peeling.update(progress);subject.rotation.y=-.16;subject.rotation.z=-.045;
  const currentLayer=progress<.15?'shell':progress<.38?'membrane':progress<.73?'white':'yolk';
  if(!pinnedLayer&&currentLayer!==selected)selectLayer(currentLayer);
  subject.position.y=.40;
  subject.updateMatrixWorld();
  const point=peeling.tip(progress);subject.localToWorld(point);point.project(camera);
  grip.style.left=`${(point.x*.5+.5)*100}%`;grip.style.top=`${(-point.y*.5+.5)*100}%`;
  grip.hidden=!drag&&(progress>.95||point.y<-.92);
  $('[data-invitation]').style.opacity=String(1-THREE.MathUtils.smoothstep(progress,0,.15));
  $('[data-section-note]').style.opacity=String(THREE.MathUtils.smoothstep(progress,.55,.82));
  renderer.render(scene,camera);renders++;stage.dataset.progress=progress.toFixed(4);
}
function frame(time){
  raf=0;if(disposed||!visible||document.hidden)return;
  const dt=Math.min(.05,(time-lastTime)/1000);lastTime=time;const start=performance.now();
  if(autoplay){target=clamp(target+dt/7);if(target>=1)autoplay=false;}
  const tau=resetting ? .14 : drag ? .035 : .065;
  progress=reduce.matches?target:THREE.MathUtils.lerp(progress,target,1-Math.exp(-dt/tau));
  if(Math.abs(progress-target)<.0004){progress=target;resetting=false;}
  draw();updateControls();frameTimes.push(performance.now()-start);if(frameTimes.length>180)frameTimes.shift();
  if(autoplay||Math.abs(progress-target)>.00001)raf=requestAnimationFrame(frame);
}
function resize(){
  const {width,height}=stage.getBoundingClientRect();if(!width||!height)return;
  const aspect=width/height,vertical=aspect<1?5.4:5.35;
  // Keep both the egg and the released fold in frame, even on a 320px screen.
  camera.left=-vertical*aspect/2;camera.right=vertical*aspect/2;camera.top=vertical/2;camera.bottom=-vertical/2;
  camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<650?1.6:2));renderer.setSize(width,height,false);requestFrame();
}
function snapshot(){
  renderer.setPixelRatio(1);renderer.setSize(640,640,false);
  camera.left=-2.7;camera.right=2.7;camera.top=2.7;camera.bottom=-2.7;camera.updateProjectionMatrix();
  renderer.render(scene,camera);const image=renderer.domElement.toDataURL('image/png');
  resize();draw();return image;
}
function fallback(){
  stage.dataset.ready='false';$('[data-fallback]').hidden=false;$('[data-controls]').hidden=true;grip.hidden=true;$('[data-invitation]').hidden=true;
  $('.poster').src='/drafts/peel-atelier-9c42/section-poster.png';$('.poster').classList.add('is-section');
  $('[data-copy=hint]').hidden=true;selectLayer('yolk');
}
function suspend(){if(raf)cancelAnimationFrame(raf);raf=0;drag=null;grip.dataset.dragging='false';}
function startPointer(event,handle){
  if(disposed||contextLost||!peeling||event.isPrimary===false||event.button>0||drag)return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,start:target,handle,moved:false,element:event.currentTarget};autoplay=false;resetting=false;pinnedLayer=null;
  event.currentTarget.setPointerCapture(event.pointerId);grip.dataset.dragging='true';updateControls();
}
function movePointer(event){
  if(!drag||drag.id!==event.pointerId)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(Math.hypot(dx,dy)>3)drag.moved=true;
  const distance=drag.handle?dy+dx*.25:-dx;
  target=clamp(drag.start+distance/(drag.handle?stage.clientHeight*.57:stage.clientWidth*.64));
  if(reduce.matches)progress=target;updateControls();requestFrame();
}
let suppressClick=false;
function endPointer(event){if(!drag||drag.id!==event.pointerId)return;suppressClick=drag.handle&&drag.moved;setTimeout(()=>{suppressClick=false;},100);const element=drag.element;drag=null;grip.dataset.dragging='false';if(element.hasPointerCapture(event.pointerId))element.releasePointerCapture(event.pointerId);requestFrame();}
function toggleOpen(){pinnedLayer=null;if(progress>.997){target=0;resetting=true;autoplay=false;}else if(autoplay){autoplay=false;}else if(reduce.matches){target=progress=1;}else autoplay=true;updateControls();requestFrame();}

document.querySelectorAll('[data-language]').forEach(b=>b.addEventListener('click',()=>{lang=b.dataset.language;const url=new URL(location.href);if(lang==='en')url.searchParams.set('lang','en');else url.searchParams.delete('lang');history.replaceState(null,'',url);copy();}));
document.querySelectorAll('[data-layer]').forEach(b=>b.addEventListener('click',()=>selectLayer(b.dataset.layer,Boolean(peeling)&&!contextLost)));
range.addEventListener('input',()=>setTarget(Number(range.value)/1000));
openButton.addEventListener('click',toggleOpen);grip.addEventListener('click',()=>{if(!suppressClick)toggleOpen();suppressClick=false;});
reset.addEventListener('click',()=>{pinnedLayer=null;autoplay=false;resetting=true;target=0;if(reduce.matches)progress=0;selectLayer('shell');updateControls();requestFrame();});
grip.addEventListener('pointerdown',e=>startPointer(e,true));canvas.addEventListener('pointerdown',e=>startPointer(e,false));
for(const element of [grip,canvas]){element.addEventListener('pointermove',movePointer);element.addEventListener('pointerup',endPointer);element.addEventListener('pointercancel',endPointer);element.addEventListener('lostpointercapture',endPointer);}
grip.addEventListener('keydown',e=>{const values={ArrowDown:target+.05,ArrowRight:target+.05,ArrowUp:target-.05,ArrowLeft:target-.05,Home:0,End:1};if(e.key in values){e.preventDefault();setTarget(values[e.key]);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else requestFrame();});
reduce.addEventListener('change',()=>{autoplay=false;if(reduce.matches)progress=target;updateControls();requestFrame();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend();contextLost=true;autoplay=false;fallback();});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
copy();

async function initialize(){
  try{
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
    scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-4,4,3,-3,.1,40);camera.position.set(0,.2,12);camera.lookAt(0,0,0);
    const env=studioEnvironment(renderer);scene.environment=env.texture;scene.environmentIntensity=.45;
    scene.add(new THREE.HemisphereLight(0xfffdf5,0xc8bc9f,1.45));
    RectAreaLightUniformsLib.init();
    const key=new THREE.RectAreaLight(0xfffcf2,5,4,5);key.position.set(-3,4,6);key.lookAt(0,0,0);scene.add(key);
    const materials=createMaterials();
    subject=new THREE.Group();scene.add(subject);
    const back=new THREE.Mesh(shellGeometry(true),materials.back);subject.add(back);
    const interior=createRawInterior(materials);subject.add(interior);
    peeling=createPeelingShell(materials.shell,materials.membrane);subject.add(peeling.group);
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);
    observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)requestFrame();else suspend();},{rootMargin:'100px'});observer.observe(stage);
    resize();
    // Compile and upload every surface while the static poster is visible.
    // The first touch must not pay for the membrane/albumen shaders.
    await renderer.compileAsync(scene,camera);
    if(disposed||contextLost)return;
    peeling.update(.55);renderer.render(scene,camera);
    ready=true;draw();requestFrame();stage.dataset.ready='true';$('[data-controls]').hidden=false;
    // Read-only diagnostics for visual QA; no user identifiers or persistence.
    Object.defineProperty(window,'peelStudy',{value:{get progress(){return progress;},get target(){return target;},get playing(){return autoplay;},get renders(){return renders;},get frameTimes(){return [...frameTimes];},get triangles(){return renderer.info.render.triangles;},get calls(){return renderer.info.render.calls;},get fragments(){return peeling.fragments.length;},get chalazae(){return interior.children.filter(c=>c.name.startsWith('chalaza-')).length;},snapshot},configurable:true});
  }catch(error){console.error('Peel study unavailable',error);renderer?.dispose();renderer=null;fallback();}
}
void initialize();
window.addEventListener('pagehide',event=>{suspend();if(event.persisted)return;disposed=true;resizeObserver?.disconnect();observer?.disconnect();scene?.traverse(object=>{object.geometry?.dispose();const mats=object.material?(Array.isArray(object.material)?object.material:[object.material]):[];for(const mat of mats){for(const value of Object.values(mat))if(value?.isTexture)value.dispose();mat.dispose();}});scene?.environment?.dispose();renderer?.dispose();});
window.addEventListener('pageshow',event=>{if(event.persisted)requestFrame();});
