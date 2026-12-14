import * as T from 'three';
import {scene, scatter, group, shape, box, pole, puff, ground, lane, path, random, range, pick, tau, flush, shadow, obstacles, distanceToMill} from './garden.js';

function bush(x,z,s) {
  const y=ground(x,z);
  shadow(x,z,1.55*s,1.1*s,.57);
  const leaf=pick([0x60bb48,0x5abe55,0x74c748,0x62c243]);
  for(let i=0;i<9;i++) {
    const a=i*2.4, r=(i/11)**.5*s;
    const size=s*range(.33,.61);
    scatter(puff,i>5?0x55af44:leaf,x+Math.cos(a)*r,y+.45*(s-r),z+.65*Math.sin(a)*r,size,size*range(.88,1.4),size);
  }
  for(let i=0;i<7;i++) {
    const a=range(0,tau), h=range(.24,.87),r=s*(1-h*.76);
    scatter(puff,0xaadb4c,x+Math.cos(a)*r,y+h*s,z+Math.sin(a)*r*.76,.088*s,.2*s,.09*s,range(-.8,.8),a);
  }
}

export const trees=[];
const leafGeometry=new T.SphereGeometry(1,6,4);
const smile=new T.TubeGeometry(new T.CatmullRomCurve3([
  new T.Vector3(-.19,1.11,.456),new T.Vector3(0,1.012,.499),new T.Vector3(.19,1.11,.456)
]),12,.026,6);
const twig=new T.CylinderGeometry(.057,.1,.28,9);

function tree(x,z,s,pink=false) {
  const y=ground(x,z);
  const obstacle=[x,z,s*.5];obstacles.push(obstacle);
  shadow(x+s*.9,z-.65*s,2.8*s,1.68*s,.44,-.28);
  shadow(x,z,s,.6*s,.5);
  // Work in tree-local coordinates so the entire face sways with the trunk.
  const root=group(scene,x,y,z);
  root.scale.setScalar(s);
  root.rotation.order='YXZ';
  root.rotation.y=Math.atan2(-x,-z);
  const stump=group(scene,x,y,z);
  stump.scale.setScalar(s);stump.rotation.y=root.rotation.y;
  for(const side of [-1,1])scatter(puff,0x99552f,.42*side,.08,0,.18,.5,.2,-side*.65);
  flush(0,stump);
  // The standing trunk is one continuous mesh, from below ground to the crown.
  const trunk=shape(root,pole,0xbb7243,0,1.24,0,.5,2.9,.5);
  const face=group(root);
  trees.push({root,stump,trunk,face,obstacle,size:s,kind:'Baum'});
  for(const side of [-1,1]) {
    scatter(puff,0x321d25,.215*side,1.415,.444,.094,.124,.065,0,.47*side);
    scatter(leafGeometry,0xfffdf4,.219*side-.018,1.46,.498,.032);
    scatter(puff,0xff937c,.313*side,1.245,.367,.08,.04,.03,0,.7*side);
  }
  scatter(smile,0x391d21,0,0,0,1);
  flush(0,face);
  for(const side of [-1,1])scatter(pole,0xad6337,.58*side,1.93,0,.18,1.96,.18,-side*.74);
  scatter(twig,0x844027,0,1.255,.586,1,1,1,0,0,1.23);
  scatter(puff,0xf1b06a,0,1.306,.72,.05,.052,.017,0,0,-.34);
  scatter(puff,0x9bdb43,.065,1.365,.64,.042,.102,.027,-.83);
  const colors=pink?[0xff99b9,0xffbad1,0xff80a9]:pick([[0x76c735,0xa3d93c,0x59b738],[0x46b956,0x7dd84c,0x41a84c],[0x93d443,0xb9e348,0x76bf34]]);
  for(let i=0;i<16;i++) {
    const a=i*2.4,h=1-i/15,r=Math.sqrt(1-h*h)*1.24;
    const u=r*Math.cos(a),v=3+1.63*h+range(-.2,.18),w=.88*r*Math.sin(a);
    const b=range(.84,1.2);
    scatter(puff,colors[h>.69?1:h>.22?0:2],u,v,w,b,b*1.06,b);
    for(let j=0;j<5;j++) {
      const deg=a+range(-1,1),height=range(.12,.88),rad=b*Math.sqrt(1-height*height);
      scatter(leafGeometry,pink?0xffdaea:colors[1],u+rad*Math.cos(deg),v+b*height,w+rad*Math.sin(deg),.1,.2,.085,range(-1,1),a);
    }
  }
  flush(0,root);
  bush(x+.62*s,z+.24*s,s*.55);
  flush();
}

export function swayTrees(t) {
  for(const {root:tree,fallen} of trees) {
    if(fallen)continue;
    const phase=tree.position.x*.37+tree.position.z*.21;
    tree.rotation.z=.038*Math.sin(t*1.04+phase)+.012*Math.sin(t*1.72+phase);
  }
}

// Rehome distant scenery inside the playable meadow without consuming any
// random numbers: the rest of the seeded scene keeps its original layout.
function plantTree(x,z,s,pink) {
  if(Math.hypot(x,z)>30 || trees.some(t=>Math.hypot(t.root.position.x-x,t.root.position.z-z)<2.1)) {
    const start=Math.atan2(z,x);
    let best=-1;
    for(let i=0;i<256;i++) {
      const a=start+i*2.4,r=29-(i%13);
      const u=r*Math.cos(a),v=r*Math.sin(a);
      if((v<0&&Math.abs(u)<-v*.94) || lane(u,v)<2 || distanceToMill(u,v)<5)continue;
      const clearance=Math.min(...obstacles.map(([ox,oz])=>Math.hypot(u-ox,v-oz)));
      if(clearance>best) {x=u;z=v;best=clearance;}
      if(best>=3.6)break;
    }
  }
  tree(x,z,s,pink);
}

function fence(x,z,dx,dz,count) {
  const len=Math.hypot(dx,dz),a=Math.atan2(-dz,dx);
  for(let i=0;i<=count;i++) {
    const y=ground(x,z),height=range(1,1.15);
    obstacles.push([x,z,.11]);
    scatter(box,0xb97639,x,y+height*.45,z,.19,height*1.16,.19,range(-.05,.05),a);
    scatter(box,0xe2a35c,x,y+height,z,.212,.092,.212,0,a);
    shadow(x+.2,z-.1,.42,.2,.4,-.45);
    if(i<count) {
      const end=ground(x+dx,z+dz);
      for(const h of [.35,.78]) scatter(box,0xd59351,x+dx*.5,(y+end)*.5+h,z+dz*.5+.02,len+.05,.155,.112,Math.atan2(end-y,len),a);
    }
    x+=dx;z+=dz;
  }
}

export function scenery() {
  fence(-10,-8.4,1.62,-.62,5);
  fence(4.3,-12.55,1.55,.76,5);
  fence(7,-23,1.8,.14,5);
  fence(-15,13,1.6,.23,7);fence(9,10,.43,1.8,5);
  fence(-23,-9,.1,1.73,5);
  flush();
  tree(-7.8,-10.6,1.34);
  tree(8.6,-11.8,1.39,true);
  tree(-12.4,-19.5,1.01,true);
  tree(-8.65,-22,.82);
  tree(-3.55,-28,1.08);
  tree(14,-23,1.37);
  tree(16.9,-23,.82);
  for(let i=0;i<94;i++) {
    const x=range(-39,39),z=range(-39,39);
    if((z<4&&z>-32&&Math.abs(x)<-z*1.1+6)||Math.hypot(x,z)<8||lane(x,z)<2.1)continue;
    plantTree(x,z,range(.65,1.48),random()<.15);
  }
  bush(-4.5,-6.45,1.15);bush(-5.2,-6,1.05);bush(-3.55,-6.7,.67);
  bush(4.4,-6.9,1.13);bush(5.5,-7.4,1.4);bush(3.55,-7.2,.75);
  for(let i=0;i<223;i++) {
    const x=range(-32,32),z=range(-32,32);
    if(lane(x,z)<1.55 || Math.hypot(x,z)<7 || (z<0&&z>-19&&Math.abs(x)<3.3))continue;
    const size=range(.41,1.45);
    bush(distanceToMill(x,z)<4.5?x+8:x,z,size);
  }
  flush();
}

// Each flower is a single instanced mesh. Petals cup upwards around a raised heart.
function blossom(petals, center) {
  const points=[],normals=[],colors=[],indices=[];
  function vertex(x,y,z,n,c) {points.push(x,y,z);normals.push(...n);colors.push(...c);}
  function disc(x,y,z,rx,ry,angle,shade,rise,segments) {
    const start=points.length/3;
    const ca=Math.cos(angle),sa=Math.sin(angle);
    vertex(x,y,z+rise,[0,0,1],shade);
    for(let i=0;i<segments;i++) {
      const a=tau*i/segments,u=Math.cos(a),v=Math.sin(a);
      vertex(x+rx*u*ca-ry*v*sa,y+rx*u*sa+ry*v*ca,z+.012*u,
        [u*ca*.7-v*sa*.74,u*sa*.7+v*ca*.74,.65],shade);
      indices.push(start,start+i+1,start+1+(i+1)%segments);
    }
  }
  function leaf(side) {
    const n=points.length/3;
    for(const [x,y,z] of [[0,.19,0],[.13,.2,.04],[.27,.39,0],[.09,.315,.02]]) {
      vertex(x*side,y,z,[.2*side,.8,.4],[.29,.69,.13]);
    }
    indices.push(n,n+1,n+3,n+1,n+2,n+3);
  }
  if(!center){
    for(const [x,y] of [[-.015,-.035],[.015,-.035],[.011,.59],[-.011,.59]]) vertex(x,y,0,[0,.65,.5],[.32,.67,.155]);
    indices.push(0,1,2,0,2,3);leaf(-1);leaf(1);
  }
  const start=points.length/3;
  if(center) disc(0,0,.042,.069,.069,0,[1,.73,.06],.033,10);
  else {
    for(let j=0;j<petals;j++) {
      const a=j/petals*tau;
      disc(.105*Math.cos(a),.105*Math.sin(a),0,.098,petals===5?.079:.055,a,[1,1,1],.029,8);
    }
  }
  for(let i=start*3;i<points.length;i+=3) {
    for(const arr of [points,normals]) {
      const y=arr[i+1],z=arr[i+2];
      arr[i+1]=y*.76+z*.65;arr[i+2]=-y*.65+z*.76;
    }
    points[i+1]+=.56;
  }
  const g=new T.BufferGeometry();
  for(const [name,values] of Object.entries({position:points,normal:normals,color:colors}))g.setAttribute(name,new T.Float32BufferAttribute(values,3));
  g.setIndex(indices);return g;
}

function tuft() {
  const g=new T.BufferGeometry(),v=[],n=[],c=[];
  for(let i=-1;i<=1;i++) {
    v.push(i*.05-.047,0,0,i*.05+.047,0,0,i*.17,.3-Math.abs(i)*.09,-.08);
    n.push(0,.9,.4,0,.9,.4,0,1,0);c.push(.84,.88,.78,.79,.84,.8,1.1,1.02,.98);
  }
  for(const [name,values] of Object.entries({position:v,normal:n,color:c}))g.setAttribute(name,new T.Float32BufferAttribute(values,3));
  return g;
}

export function meadow() {
  const daisy=blossom(8,false),cosmos=blossom(5,false),heart=blossom(0,true),grass=tuft();
  const palette=[0xfffdf4,0xffffff,0xff698e,0xff91c6,0xffd62a,0xffb719,0xa58aff,0x8cafff,0xff684b];
  const pebble=new T.IcosahedronGeometry(1,0);
  for(let i=0;i<23000;i++) {
    const x=range(-33,33),z=range(-33,33),l=lane(x,z);
    if(l<1||distanceToMill(x,z)<2.25)continue;
    const s=range(.32,1.05);
    scatter(grass,pick([0x90d33d,0xb4dc41,0x68ba35,0x75bd2d,0xc6e757]),x,ground(x,z)-.02,z,s,s,s,0,range(0,tau));
  }
  function flower(x,z,s,color,angle){
    const geo=color===0xffffff||color===0xfffdf4||random()<.21?daisy:cosmos;
    const y=ground(x,z),lean=range(-.3,.3);
    scatter(geo,color,x,y,z,s,s,s,lean,angle);
    scatter(heart,0xffffff,x,y,z,s,s,s,lean,angle);
    if(Math.hypot(x,z)<24)shadow(x+.1*s,z,.26*s,.12*s,.31);
  }
  for(let i=0;i<810;i++) {
    const near=i<128;
    const x=near?range(-8,8):range(-34,34),z=near?range(-11,6):range(-34,34);
    const main=pick(palette),size=range(.33,.85);
    for(let j=0;j<7;j++) {
      const u=x+range(-1.1,1.1),v=z+range(-1,1);
      if(distanceToMill(u,v)<2.55||lane(u,v)<1.01||Math.hypot(u+2,v+4)<1.07||Math.hypot(u-1.68,v+3.55)<.77)continue;
      const s=size*range(.67,1.24);
      if(u*u+v*v<350) flower(u,v,s,random()<.74?main:pick(palette),range(-1.45,1.45)+(v>0?Math.PI:0));
      else {
        const y=ground(u,v),a=v>0?Math.PI:0;
        scatter(cosmos,main,u,y,v,s,s,s,0,a);
        scatter(heart,0xffffff,u,y,v,s,s,s,0,a);
      }
    }
  }
  for(let i=0;i<1150;i++) {
    const z=range(-34,34),x=path(z)+range(-1.6,1.6),l=lane(x,z);
    if(distanceToMill(x,z)<2.55)continue;
    if(l<.91) {
      const w=range(.018,.085)*(l+.6);
      scatter(pebble,pick([0xe4b678,0xfbe4a3,0xdba663,0xffeac0]),x,ground(x,z)+.005,z,w,.012+w*.09,w*.7,0,range(-1,1));
    } else if(l>1.04&&random()<.56 && Math.hypot(x+2,z+4)>.92 && Math.hypot(x-1.68,z+3.55)>.72)flower(x,z,range(.27,.68),pick(palette),range(-.8,.8));
  }
  for(const side of [-1,1])for(let i=0;i<32;i++) {
    const z=range(-3.15,-1.78),x=range(1.5,2.95)*side;
    if(lane(x,z)>1.04) {
      const s=range(.44,.92),color=pick(palette),angle=range(-.64,.64);
      if(i%2===0)flower(x,z,s,color,angle);
    }
  }
  flush(.075);
}
