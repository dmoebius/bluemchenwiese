import * as T from 'three';
import {scene,clock,sky,drift,ground,terrain,obstacles} from './garden.js';
import {scenery,swayTrees,meadow} from './landscape.js';
import {buildMill,turnMill,doorAction,collideMill} from './mill.js';
import {wildlife,animateFriends} from './friends.js';
import {animateHands,interact,resetHands,updateGesture} from './hands.js';
import {volume} from './piano.js';
import {play,effectsVolume} from './audio.js';

const $=selector=>document.querySelector(selector);
const canvas=$('#world'), dialog=$('dialog'), hint=$('#hint'), actionButton=$('#action');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
const camera=new T.PerspectiveCamera(59,1,.045,230);
camera.rotation.order='YXZ';
function resize(){
  camera.aspect=innerWidth/innerHeight;
  camera.fov=camera.aspect<1.48?Math.min(86,2*Math.atan(.84/camera.aspect)*180/Math.PI):59;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(3000000/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight,false);
}
resize();
window.addEventListener('resize',()=>{resize();if(!moved)reset();});
sky();buildMill();scenery();meadow();terrain();wildlife();

let yaw,pitch,jump,vertical,bob,walk,nearest,moved;
const stick=new T.Vector2(),keys=new Set(),velocity=new T.Vector2();
function reset() {
  resetHands();
  yaw=0;pitch=camera.aspect<.85?-.07:-.12;jump=vertical=bob=walk=0;
  camera.position.set(0,1.55,Math.max(.34,3.46/camera.aspect-4.18));
  velocity.set(0,0);
  moved=false;hint.style.opacity=1;
}
reset();
const touch=matchMedia('(pointer: coarse)').matches;
if(touch){
  document.body.classList.add('touch');
  $('#help').textContent='Laufe mit dem Steuerkreis links und wische zum Umsehen. Tippe rechts auf den Pfeil zum Springen. In der Nähe von Tieren oder der Mühlentür erscheint eine Aktion.';
}
let music=true;
const musicButton=$('#music'),slider=$('#volume');
function setMusic(enabled) {
  music=enabled;
  musicButton.setAttribute('aria-pressed',music);
  musicButton.title=music?'Musik ausschalten':'Musik einschalten';
  volume(music?slider.value/100:0);
  if(music)play();
}
musicButton.onclick=()=>{
  if(!music && !Number(slider.value))slider.value=40;
  setMusic(!music);
};
slider.oninput=()=>setMusic(+slider.value>0);
$('#effects').oninput=e=>{effectsVolume(e.target.value/100);play();};
const full=$('#full');
if(!document.fullscreenEnabled)full.hidden=true;
full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.onfullscreenchange=()=>{
  full.title=document.fullscreenElement?'Vollbild beenden':'Vollbild';
  full.setAttribute('aria-label',full.title);
  full.querySelector('path').setAttribute('d',document.fullscreenElement?'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4':'M4 9V5q0-1 1-1h4m6 0h4q1 0 1 1v4m0 6v4q0 1-1 1h-4m-6 0H5q-1 0-1-1v-4');
};
$('#options').onclick=()=>{keys.clear();dialog.showModal();};
$('#reset').onclick=()=>{reset();dialog.close();};
dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
function input(){
  if(!moved){hint.style.opacity=0;moved=true;}
  play();
}
function leap(){if(jump===0)vertical=4.6;}
$('#jump').onpointerdown=()=>{input();leap();};
actionButton.onclick=()=>{input();interact(camera,nearest);};
window.addEventListener('keydown',e=>{
  if(dialog.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Escape' && !document.pointerLockElement){
    e.preventDefault();
    keys.clear();dialog.showModal();return;
  }
  if(e.code==='Space'&&document.activeElement.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible')&&!moved)return;
  if(!['KeyW','KeyA','KeyS','KeyD','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))return;
  e.preventDefault();
  if(e.repeat)return;
  input();keys.add(e.code);
  if(e.code==='Space') leap();
  if(e.code==='KeyE')interact(camera,nearest);
});
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>{keys.clear();stick.set(0,0);drag=null;};

let drag=null;
function look(x,y,factor=1) {
  const speed=.000028*$('#speed').value*factor;
  yaw-=x*speed; pitch=T.MathUtils.clamp(pitch-y*speed,-1.35,1.34);
}
canvas.onpointerdown=e=>{
  input();
  if(document.pointerLockElement){interact(camera,nearest);return;}
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};
};
canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||document.pointerLockElement)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)>1)drag.moved=true;
  look(dx,dy,e.pointerType==='touch'?1.9:1.3);
  drag.x=e.clientX;drag.y=e.clientY;
};
canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.moved){
    if(!actionButton.hidden)interact(camera,nearest);
    else if(e.pointerType==='mouse')canvas.requestPointerLock?.()?.catch(()=>{});
  }
  drag=null;
};
canvas.onpointercancel=()=>{drag=null;};
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)look(e.movementX,e.movementY);});
const joystick=$('#joystick');
joystick.onpointerdown=e=>{input();joystick.setPointerCapture(e.pointerId);joystick.onpointermove(e);};
joystick.onpointermove=e=>{
  if(!joystick.hasPointerCapture(e.pointerId))return;
  const rect=joystick.getBoundingClientRect();
  stick.set((e.clientX-rect.x-56)/39,(e.clientY-rect.y-56)/39).clampLength(0,1);
  joystick.firstChild.style.transform=`translate(${stick.x*39}px,${stick.y*39}px)`;
};
joystick.onlostpointercapture=()=>{stick.set(0,0);joystick.firstChild.style.transform='';};
const pressed=(k,a)=>Number(keys.has(k)||keys.has(a));
const desired=new T.Vector2();
function move(dt) {
  desired.copy(stick);
  desired.x+=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');
  desired.y+=pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
  desired.clampLength(0,1).multiplyScalar(3.15);
  velocity.lerp(desired,1-Math.exp(-dt*13));
  const p=camera.position;
  p.x+=dt*(velocity.x*Math.cos(yaw)+velocity.y*Math.sin(yaw));
  p.z+=dt*(velocity.y*Math.cos(yaw)-velocity.x*Math.sin(yaw));
  for(const [x,z,r] of obstacles) {
    const dx=p.x-x,dz=p.z-z,dist=Math.hypot(dx,dz);
    if(dist<r+.31&&dist>0){p.x=x+dx/dist*(r+.31);p.z=z+dz/dist*(r+.31);}
  }
  const radius=Math.hypot(p.x,p.z);
  if(radius>30){p.x*=30/radius;p.z*=30/radius;}
  const floor=collideMill(p);
  vertical-=dt*12.3;jump=Math.max(0,jump+vertical*dt);
  if(!jump)vertical=0;
  walk+=dt*velocity.length()*2.92;
  bob+=(Math.sin(walk)*velocity.length()*.011-bob)*(1-Math.exp(-dt*17));
  p.y=ground(p.x,p.z)+floor+1.55+jump+bob;
  camera.rotation.set(pitch,yaw,0);
  camera.updateMatrixWorld();
}
let last=performance.now();
function frame(now){
  const dt=Math.min(.075,(now-last)*.001);last=now;
  if(!dialog.open){
    clock.value+=dt;
    move(dt);drift(dt);turnMill(dt);swayTrees(clock.value);
    updateGesture(camera);
    nearest=animateFriends(clock.value,camera);
    animateHands(camera,walk,velocity.length()/3.15);
    const action=doorAction(camera.position)||(nearest?'Streicheln':'');
    actionButton.hidden=!action;
    if(actionButton.lastElementChild.textContent!==action)actionButton.lastElementChild.textContent=action;
    renderer.render(scene,camera);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
