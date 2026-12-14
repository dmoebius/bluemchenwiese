import * as T from 'three';
import {group,shape,ball,pole,box,clock,ground,material,scene,obstacles} from './garden.js';
import {animals} from './friends.js';
import {trees} from './landscape.js';
import {cuttingSound} from './audio.js';
import {flyDollars,recordLoss} from './ledger.js';
import {splash,drawDrops} from './spatter.js';

const smooth=T.MathUtils.smoothstep;
const view=new T.Vector3(),aim=new T.Camera();
let cut=null;
export const busy=()=>!!cut;

export function subject(camera) {
  let best=null,score=Infinity;
  for(const list of [animals,trees])for(const item of list) {
    if(item.fallen)continue;
    const p=item.root.position,d=Math.hypot(p.x-camera.position.x,p.z-camera.position.z);
    if(d>2.6 || d<.05)continue;
    view.copy(p);view.y+=item.size*(item.stump?1.21:item.bunny?.82:1);
    view.project(camera);
    if(view.z>=1||Math.abs(view.x)>.69||Math.abs(view.y)>1.12)continue;
    const rank=Math.hypot(view.x,view.y*.46)+d*.15;
    if(rank<score){score=rank;best=item;}
  }
  return best;
}

function fright(item) {
  const face=item.head||item.root;
  const expression=group(face);
  const {bunny,stump}=item;
  if(stump)item.face.visible=false;
  for(const eye of item.eyes||[])eye.visible=false;
  for(const m of face.children) {
    if(m.geometry?.type==='TubeGeometry')m.visible=false;
  }
  for(const side of [-1,1]) {
    const eye=stump?group(expression,.215*side,1.415,.49):group(expression,bunny?.188*side:.222*side,.01,bunny?.338:.393);
    eye.rotation.y=side*(stump?.44:.26);
    eye.scale.setScalar(stump?.15:bunny?.107:.127);
    ball(eye,0xffffff,0,0,0,1,1.25,.63);
    ball(eye,0x240e19,0,0,.59,.38,.46,.12);
    ball(eye,0xffffff,-.11,.19,.706,.091);
  }
  if(stump)ball(expression,0x410d17,0,1.016,.497,.122,.155,.038);
  else ball(expression,0x410d17,0,bunny?-.158:-.22,bunny?.34:.372,.088,.084,.025);
  return expression;
}

export function beginCut(item) {
  if(cut||item.fallen)return;
  item.fallen=true;
  const {root,head,size,stump}=item;
  const focus=root.position.clone();focus.y+=size*(stump?1.05:item.bunny?.77:.94);
  const expression=fright(item);
  const upper=head||root;
  const base=upper.position.clone();
  cut={item,focus,expression,base,start:clock.value,split:false};
  cuttingSound();
}

function separate(item) {
  const {root,stump,head,body,bunny}=item;
  if(stump) {
    item.trunk.scale.y=2.12;
    item.trunk.position.y=1.63;
    shape(stump,pole,0xbb7243,0,.19,0,.5,.8,.5);
    shape(stump,pole,0x8a001b,0,.599,0,.483,.024,.483);
    shape(root,pole,0xb20d22,0,.569,0,.492,.018,.492);
    // Freeze the vertex animation as well as the whole-tree sway.
    for(const m of root.children)if(m.isInstancedMesh)m.material=material();
  } else {
    ball(body,0x98031c,0,bunny?.66:1.04,bunny?.04:.377,bunny?.21:.36,.089,bunny?.19:.277);
    ball(head,0x88081b,0,bunny?-.345:-.403,0,bunny?.183:.242,.051,.16);
    const index=obstacles.indexOf(item.obstacle);
    if(index>=0)obstacles.splice(index,1);
  }
  splash();
}

function collapse(state,t) {
  const {item,base,expression}=state;
  const {root,head,body,stump,bunny,size}=item;
  const shake=Math.sin(t*49)*(1-smooth(t,.75,1.62));
  const fall=smooth(t,.52,1.54);
  if(stump) {
    // Pivot the trunk away from the stump, then rest the crown on the hill.
    const angle=1.26*fall+.038*shake;
    root.rotation.z=-angle;
    const dir=new T.Vector3(1,0,0).applyAxisAngle(T.Object3D.DEFAULT_UP,root.rotation.y);
    root.position.copy(base).addScaledVector(dir,.65*size*fall);
    const h=ground(base.x+dir.x*size*4,base.z+dir.z*size*4)-base.y;
    root.position.y+=fall*(.42*size+h*.52);
  } else {
    const roll=smooth(t,.59,1.46);
    body.rotation.z=roll*1.42+.08*shake;
    body.position.y=(bunny?.32:.608)*roll;
    head.rotation.z=.16*shake+roll*.54;
    head.rotation.x=-.16+.16*Math.sin(t*30)*(1-roll);
    head.position.copy(base);
    head.position.y+=.29*Math.sin(fall*Math.PI)+fall*(bunny?.38:.82);
    head.position.x-=fall*(bunny?.15:.33);
    head.position.z+=fall*.21;
    for(const [i,ear] of item.ears.entries())ear.rotation.z=(i?1:-1)*(.28*shake-.37-roll*.38);
  }
  expression.scale.y=1-.03*shake;
  flyDollars(t);
  if(t>=.5&&!state.split){state.split=true;separate(item);}
  if(t>=1.58&&!state.finished) {
    state.finished=true;
    recordLoss(item.kind);
    for(const eye of expression.children)if(eye.isGroup) {
      eye.clear();
      for(const sign of [-1,1])shape(eye,box,0x321421,0,0,.35,1.65,.26,.22).rotation.z=sign*.78;
    }
    const pool=ball(scene,0x980522,root.position.x,root.position.y+.012,root.position.z,size*.76,.022,size*.57);
    if(stump)pool.position.copy(stump.position).y+=.02;
    const {x,z}=pool.position;
    pool.rotation.z=ground(x+.5,z)-ground(x-.5,z);
    pool.rotation.x=ground(x,z-.5)-ground(x,z+.5);
  }
}

export function updateCut(camera) {
  drawDrops();
  if(!cut)return 0;
  const t=clock.value-cut.start;
  if(!cut.finished)collapse(cut,t);
  const weight=smooth(t,0,.32)*(1-smooth(t,1.13,1.76));
  aim.position.copy(camera.position);aim.lookAt(cut.focus);
  camera.quaternion.slerp(aim.quaternion,weight*.9);
  camera.updateMatrixWorld();
  if(t>=1.8)cut=null;
  return weight*smooth(t,.24,.66);
}

export function depleted() {
  return animals.every(a=>a.fallen) && trees.every(tree=>tree.fallen);
}
