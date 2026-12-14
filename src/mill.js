import * as T from 'three';
import {scene, millSite, group, shape, ball, box, pole, shadow} from './garden.js';
import {insideMill,squeak} from './audio.js';

const wood=0x87462a, plaster=0xffefc9;
const radius=1.95, opening=.74, spring=1.79, doorZ=1.85;
const root=group(scene,millSite.x,millSite.y,millSite.z);
root.rotation.y=-.44;
const hinge=group(root,-opening,0,doorZ);
const knobs=[];
const sails=group(root,0,5.72,2.16);
export const stool=group(root,.29,.07,-.65);
let open=false, angle=0, direction=1;
const swingDuration=1/2.1;

// The doorway and the moving panel share the same rounded profile.
function arch(parent,r,depth,z,color,outer) {
  const outline=new T.Shape();
  outline.moveTo(-r,0);
  outline.lineTo(-r,spring);
  outline.absarc(0,spring,r,Math.PI,0,true);
  outline.lineTo(r,0);
  if(outer) {
    outline.lineTo(outer,0);
    outline.lineTo(outer,spring);
    outline.absarc(0,spring,outer,0,Math.PI,false);
    outline.lineTo(-outer,0);
  }
  outline.closePath();
  const geo=new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false});
  return shape(parent,geo,color,0,0,z);
}

function room() {
  // Leave a sector out of the round wall, then bridge it above the arch.
  const halfWidth=.86,cut=Math.asin(halfWidth/radius);
  const front=Math.cos(cut)*radius;
  const wall=new T.CylinderGeometry(radius,radius,3.6,56,1,true,cut,2*(Math.PI-cut));
  function twoSided(geometry,color,y) {
    const mesh=shape(root,geometry,color,0,y,0);
    mesh.material=mesh.material.clone();
    mesh.material.side=T.DoubleSide;
  }
  twoSided(wall,plaster,1.77);
  const lintel=new T.Shape();
  lintel.moveTo(-halfWidth,spring);
  lintel.absarc(0,spring,halfWidth,Math.PI,0,true);
  lintel.lineTo(halfWidth,3.57);lintel.lineTo(-halfWidth,3.57);lintel.closePath();
  shape(root,new T.ExtrudeGeometry(lintel,{depth:.14,bevelEnabled:false}),plaster,0,0,front-.12);
  arch(root,opening,.27,front-.15,wood,halfWidth+.015);
  arch(hinge,opening,.096,-.048,0xba6332).position.x=opening;
  for(const side of [-1,1]) {
    knobs.push(ball(hinge,0xffcb51,1.25,1.025,.11*side,.093));
    for(const y of [.37,1.66])shape(hinge,box,0x6d392b,.162,y,.05*side,.32,.087,.032);
    for(let i=1;i<6;i++) {
      const x=2*opening*i/6,h=spring+Math.sqrt(opening**2-(x-opening)**2);
      shape(hinge,box,0x984f2b,x,h/2,.048*side,.012,h,.006);
    }
  }
  const floorRadius=1.935;
  shape(root,new T.CylinderGeometry(floorRadius,floorRadius,.08,64),0xd6985b,0,.023,0);
  shape(root,box,wood,0,.028,doorZ,opening*2,.075,.31);
  for(let i=-5;i<=5;i++) {
    const z=i*.35;
    const width=Math.sqrt(floorRadius**2-z*z)*2;
    shape(root,box,0xa56a40,0,.063,z,width,.002,.013);
  }
  shape(root,new T.CylinderGeometry(1.99,1.99,.16,56),wood,0,3.56,0);
  for(const y of [.15,3.34]) {
    const trim=new T.CylinderGeometry(1.91,1.91,.16,56,1,true,cut,2*(Math.PI-cut));
    twoSided(trim,0xb06538,y);
  }
  // A low wooden stool with three splayed legs and a rounded seat.
  ball(stool,0xac7347,0,.001,0,.46,.004,.4);
  for(let i=0;i<3;i++) {
    const leg=group(stool);leg.rotation.y=i*2*Math.PI/3;
    shape(leg,pole,wood,0,.248,.21,.049,.51,.049).rotation.x=-.21;
    ball(leg,0x6c3824,0,.026,.261,.059,.029,.059);
  }
  shape(stool,new T.CylinderGeometry(.325,.315,.097,32),0x954723,0,.509,0);
  ball(stool,0xe18940,0,.561,0,.329,.046,.329);
  for(let i=1;i<6;i++) {
    const frame=group(root);frame.rotation.y=i*Math.PI/3;
    shape(frame,box,wood,0,1.78,radius,.72,.89,.12);
    ball(frame,wood,0,2.22,radius,.36,.36,.065);
    for(const side of [-1,1]) {
      const window=group(frame,0,1.78,radius);
      if(side<0)window.rotation.y=Math.PI;
      shape(window,box,0x8cd8e4,0,0,.065,.58,.89,.07);
      ball(window,0x8cd8e4,0,.44,.065,.29,.29,.04);
      shape(window,box,wood,0,.05,.116,.66,.06,.05);
      shape(window,box,wood,0,.15,.116,.06,1.12,.05);
      shape(window,box,wood,0,-.45,.07,.89,.11,.28);
    }
  }
}

export function buildMill() {
  shadow(millSite.x+.8,millSite.z,3.8,2.7,.5);
  room();
  shape(root,new T.CylinderGeometry(1.3,1.94,2.31,48),plaster,0,4.75,0);
  shape(root,pole,wood,0,5.89,0,1.58,.21,1.58);
  shape(root,pole,0xbd422b,0,6.05,0,1.65,.17,1.65);
  ball(root,0xf25636,0,6,0,1.59,1.34,1.59);
  shape(root,pole,wood,0,7.52,0,.055,.99,.055);
  ball(root,0xffcb45,0,8.06,0,.13);
  shape(root,box,0xff6549,.43,7.77,0,.78,.37,.04);
  shape(root,pole,wood,0,5.72,1.78,.11,.85,.11).rotation.x=Math.PI/2;
  sails.rotation.z=.62;
  for(let i=0;i<4;i++) {
    const arm=group(sails);arm.rotation.z=i*Math.PI/2;
    shape(arm,box,wood,0,1.79,0,.135,3.58,.15);
    shape(arm,box,0xfff2d2,.36,2.35,0,.62,2.38,.063);
    shape(arm,box,wood,.68,2.35,0,.069,2.43,.079);
    for(let j=0;j<=5;j++) shape(arm,box,0xa15633,.36,1.17+j*.47,.042,.68,.06,.05);
  }
  ball(sails,wood,0,0,0,.34);ball(sails,0xf3ae46,0,0,.24,.21);
  root.updateMatrixWorld();
}

export function turnMill(dt) {
  sails.rotation.z-=dt*.19;
  angle=T.MathUtils.clamp(angle+dt*(open?1:-1)/swingDuration,0,1);
  hinge.rotation.y=-direction*Math.PI/2*T.MathUtils.smoothstep(angle,0,1);
}

const local=new T.Vector3();
export function doorAction(position) {
  const {x,z}=root.worldToLocal(local.copy(position));
  if(Math.abs(x)>1.27 || Math.hypot(x,z-doorZ)>2.35)return '';
  return open?'Tür schließen':'Tür öffnen';
}
export function facingDoor(camera) {
  const p=root.worldToLocal(local.copy(camera.position));
  if(Math.abs(p.z-doorZ)<.34)return true;
  const dir=camera.getWorldDirection(new T.Vector3()).applyQuaternion(root.quaternion.clone().invert());
  return dir.z*(doorZ-p.z)-dir.x*p.x>.35*Math.hypot(p.x,doorZ-p.z);
}
export function toggleDoor(position) {
  // Swing away from the player, including when they stand against the door.
  if(!open)direction=root.worldToLocal(local.copy(position)).z>doorZ ? -1 : 1;
  open=!open;
  squeak(open,swingDuration);
}
export function nearestKnob(position) {
  hinge.worldToLocal(local.copy(position));
  return knobs[local.z>0?1:0];
}

export function collideMill(position) {
  const p=root.worldToLocal(local.copy(position));
  const distance=Math.hypot(p.x,p.z);
  insideMill(distance<radius && p.z<doorZ);
  if(distance>4)return 0;
  const margin=.27,passage=opening-margin;
  const alongLeaf=(p.z-doorZ)*direction;
  if(angle>=.8 && alongLeaf>0 && alongLeaf<opening*2 && Math.abs(p.x+opening)<margin) {
    p.x=-opening+(p.x<-opening?-margin:margin);
  }
  // Keep the player on their side of the wall, except in the doorway.
  if(p.z>1.37 && Math.abs(p.x)<opening) {
    if(p.z<radius+margin && distance>radius-margin)p.x=T.MathUtils.clamp(p.x,-passage,passage);
    if(angle<.8)p.z=p.z>doorZ?Math.max(p.z,doorZ+margin):Math.min(p.z,doorZ-margin);
  } else if(Math.abs(distance-radius)<margin) {
    const limit=distance<radius?radius-margin:radius+margin;
    p.x*=limit/distance;p.z*=limit/distance;
  }
  const dx=p.x-stool.position.x,dz=p.z-stool.position.z,d=Math.hypot(dx,dz);
  if(d<.49) {
    p.x=stool.position.x+.49*(d?dx/d:1);p.z=stool.position.z+.49*(d?dz/d:0);
  }
  const floor=.064*(1-T.MathUtils.smoothstep(Math.hypot(p.x,p.z),1.92,2.2));
  position.copy(root.localToWorld(p));
  return floor;
}
