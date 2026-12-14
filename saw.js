import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {scene,group,shape,box,pole,ground,distanceToMill,clock,obstacles,millSite} from './garden.js';
import {stool} from './mill.js';
import {engine} from './audio.js';

const orange=0xf25a12, rubber=0x22262b, iron=0x474b50, steel=0xbec4c5;
const model=group(scene);
const gripPoints=[group(model,-.167,.158,-.074),group(model,.032,.031,.292)];
const teeth=group(model);
const work=new T.Vector3(),rotation=new T.Euler();
let held=false,fall=null,raised=0;

function block(color,x,y,z,w,h,d,r=0) {
  if(!r)return shape(model,box,color,x,y,z,w,h,d);
  return shape(model,new RoundedBoxGeometry(w,h,d,2,r),color,x,y,z);
}
function tube(color,r,points) {
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  shape(model,new T.TubeGeometry(path,32,r,10,false),color,0,0,0);
}
function badge() {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const c=canvas.getContext('2d');
  c.fillStyle='#1c2023';c.fillRect(0,0,512,128);
  c.font='italic 900 84px sans-serif';c.fillStyle='#fff8e1';c.fillText('YIELD',16,96);
  c.fillStyle='#ff6a18';c.fillText('  500',287,96);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(.168,.042),new T.MeshBasicMaterial({map}));
  mesh.position.set(0,.156,.027);mesh.rotation.x=-Math.PI/2;model.add(mesh);
}
export function placeSaw() {
  block(rubber,0,-.082,0,.29,.1,.37,.023);
  block(orange,0,.013,0,.307,.2,.378,.036);
  block(orange,0,.111,.014,.246,.089,.273,.024);
  block(iron,0,-.079,.282,.107,.067,.28,.017);
  block(rubber,0,.025,.302,.077,.059,.222,.019);
  block(orange,0,-.016,.398,.076,.144,.064,.016).rotation.x=-.13;
  block(0xff371c,0,.05,.212,.036,.03,.062,.009);
  tube(rubber,.025,[[-.12,-.094,.089],[-.176,-.073,.074],[-.184,.116,-.055],[-.15,.19,-.092],
    [.134,.19,-.092],[.182,.14,-.063],[.166,-.074,.065],[.12,-.094,.089]]);
  block(iron,0,.107,-.18,.257,.152,.026,.012).rotation.x=-.21;
  for(let i=-3;i<=3;i++)block(rubber,i*.03,.139,-.19,.015,.074,.026,.005).rotation.x=-.21;
  block(rubber,0,.116,.156,.19,.016,.009);
  for(let i=0;i<6;i++) {
    block(0x4c281c,0,.155,-.09+i*.011,.16,.003,.006);
    block(rubber,0,.018+i*.012,.188,.182,.006,.004);
  }
  for(const side of [-1,1]) {
    block(iron,side*.15,-.019,-.016,.025,.143,.265,.012);
    for(let i=0;i<9;i++)block(rubber,side*.164,-.019,-.094+i*.021,.01,.105,.013,.004);
    for(const z of [-.119,.108])shape(model,pole,steel,side*.17,.012,z,.014,.016,.014).rotation.z=Math.PI/2;
    shape(model,pole,rubber,side*.097,.078,.187,.033,.037,.033).rotation.x=Math.PI/2;
    block(iron,side*.097,.078,.207,.046,.013,.01);
  }
  for(const [w,h,color] of [[.018,.132,rubber],[.023,.115,steel]]) {
    block(color,0,-.022,-.473,w,h,.64);
    shape(model,new T.CylinderGeometry(h/2,h/2,w,30),color,0,-.022,-.793).rotation.z=Math.PI/2;
  }
  for(const side of [-1,1]) {
    for(let i=0;i<26;i++)shape(teeth,box,i%2?iron:rubber,0,-.022+side*.068,-.19-i*.023,.026,.015,.015).rotation.x=side*.43;
    for(let i=0;i<6;i++)shape(model,pole,iron,side*.012,-.022+.029*Math.sin(i*1.047),-.793+.029*Math.cos(i*1.047),.005,.004,.005).rotation.z=Math.PI/2;
  }
  badge();
  stool.localToWorld(model.position.set(0,.74,0));
  model.rotation.y=1.05;
}

export const carrying=()=>held;
export function canPickUp(camera) {
  if(held||fall||camera.position.distanceTo(model.position)>2.65)return false;
  if((distanceToMill(model.position.x,model.position.z)<1.95)!==(distanceToMill(camera.position.x,camera.position.z)<1.95))return false;
  work.copy(model.position).sub(camera.position);
  if(Math.hypot(work.x,work.z)<.6 && camera.getWorldDirection(work).y<-.45)return true;
  work.copy(model.position).project(camera);
  return work.z<1 && Math.abs(work.x)<1.08 && Math.abs(work.y)<1.2;
}
export function takeSaw() {
  held=true;raised=clock.value;
  engine(true);
}

function landing(camera) {
  const {x,z}=camera.position,inside=distanceToMill(x,z)<1.95;
  const seat=stool.getWorldPosition(new T.Vector3());
  const dir=camera.getWorldDirection(new T.Vector3());
  const yaw=Math.atan2(dir.x,dir.z);
  // Try the ground in front first. Avoid dropping through the wall or stool.
  for(const distance of [1.28,.93,.64,0])for(const offset of [0,.55,-.55,1.2,-1.2,2.3,-2.3,Math.PI]) {
    const u=x+distance*Math.sin(yaw+offset),v=z+distance*Math.cos(yaw+offset);
    const r=distanceToMill(u,v);
    if(inside ? r>1.43||Math.hypot(u-seat.x,v-seat.z)<.57 : r<2.47||Math.hypot(u,v)>30)continue;
    if(obstacles.some(([a,b,s])=>Math.hypot(u-a,v-b)<s+.28))continue;
    return new T.Vector3(u,ground(u,v)+(inside ? .208 : .144),v);
  }
  return new T.Vector3(x,ground(x,z)+(inside ? .208 : .144),z);
}
export function dropSaw(camera) {
  held=false;
  engine(false);
  const end=landing(camera);
  const yaw=Math.atan2(end.x-millSite.x,end.z-millSite.z)+Math.PI/2;
  const slope=(ground(end.x+.4*Math.sin(yaw),end.z+.4*Math.cos(yaw))-ground(end.x-.4*Math.sin(yaw),end.z-.4*Math.cos(yaw)))/.8;
  fall={start:clock.value,from:model.position.clone(),rotation:model.quaternion.clone(),scale:model.scale.x,end,
    rest:new T.Quaternion().setFromEuler(rotation.set(-Math.atan(slope),yaw,0,'YXZ'))};
}

export function animateSaw(camera,walk,speed,cut=0) {
  const t=clock.value;
  if(fall) {
    const u=Math.min(1,(t-fall.start)/.48);
    model.position.lerpVectors(fall.from,fall.end,u);
    model.position.y+=u*(1-u)*1.44;
    model.quaternion.slerpQuaternions(fall.rotation,fall.rest,u);
    model.scale.setScalar(T.MathUtils.lerp(fall.scale,1,u));
    if(u>=1)fall=null;
  }
  if(!held)return;
  const lift=T.MathUtils.smoothstep(t-raised,0,.32);
  const bob=speed*Math.sin(walk),swing=speed*Math.sin(walk*.5);
  const size=Math.min(1,camera.aspect*.92)*Math.tan(camera.fov*Math.PI/360)/.566;
  model.position.set(.131+.021*swing-.065*cut,-.215+.012*bob+.046*cut-(1-lift)*.28+(.0015+.005*cut)*Math.sin(t*104),0);
  model.position.multiplyScalar(size*.48);model.position.z=-.242;
  const portrait=1-T.MathUtils.smoothstep(camera.aspect,.48,.88);
  model.position.x-=portrait*.036*(1-cut);
  model.position.y-=portrait*.101*(1-cut);
  model.position.applyMatrix4(camera.matrixWorld);
  model.scale.setScalar(.225*size);
  model.quaternion.setFromEuler(rotation.set(.29+.023*bob+.008*Math.sin(t*88),.54+.056*swing,-.12+.032*swing+cut*1.18,'YXZ'));
  model.quaternion.premultiply(camera.quaternion);
  teeth.position.z=(t*4%1)*.023;
}

export function holdSaw(side,hand) {
  gripPoints[side<0?0:1].getWorldPosition(hand.position);
  hand.quaternion.copy(model.quaternion).multiply(new T.Quaternion().setFromEuler(
    side<0 ? rotation.set(-.52,.22,-.72) : rotation.set(-1.12,-.2,.31)));
  return model.scale.x*.83;
}
