import * as T from 'three';
import {scene, scatter, group, ball, shape, box, pole, puff, sphere, ground, lane, path, random, range, pick, tau, flush, shadow, obstacles} from './garden.js';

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

function tree(x,z,s,pink=false) {
  const y=ground(x,z);
  obstacles.push([x,z,s*.33]);
  shadow(x+s*.9,z-.65*s,2.8*s,1.68*s,.44,-.28);
  shadow(x,z,s,.6*s,.5);
  scatter(pole,0xa96a40,x,y+1.24*s,z,.29*s,2.9*s,.29*s,.055);
  for(const side of [-1,1]) {
    scatter(pole,0xa96a40,x+.42*side*s,y+1.9*s,z,.145*s,1.96*s,.145*s,-side*.74);
    scatter(puff,0x99552f,x+.25*side*s,y+.08*s,z,.18*s,.5*s,.2*s,-side*.65);
  }
  const colors=pink?[0xff99b9,0xffbad1,0xff80a9]:pick([[0x76c735,0xa3d93c,0x59b738],[0x46b956,0x7dd84c,0x41a84c],[0x93d443,0xb9e348,0x76bf34]]);
  for(let i=0;i<16;i++) {
    const a=i*2.4,h=1-i/15,r=Math.sqrt(1-h*h)*s*1.24;
    const u=x+r*Math.cos(a),v=y+s*(2.85+1.63*h+range(-.2,.18)),w=z+.88*r*Math.sin(a);
    const b=range(.84,1.2)*s;
    scatter(puff,colors[h>.69?1:h>.22?0:2],u,v,w,b,b*1.06,b);
    for(let j=0;j<5;j++) {
      const deg=a+range(-1,1),height=range(.12,.88),rad=b*Math.sqrt(1-height*height);
      scatter(puff,pink?0xffdaea:colors[1],u+rad*Math.cos(deg),v+b*height,w+rad*Math.sin(deg),.1*s,.2*s,.085*s,range(-1,1),a);
    }
  }
  bush(x+.45*s,z+.24*s,s*.62);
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

let sails;
function mill(x,z) {
  const y=ground(x,z);
  obstacles.push([x,z,1.75]);
  shadow(x+.8,z,3.8,2.7,.5);
  const root=group(scene,x,y,z);
  root.rotation.y=-.44;
  const wood=0x87462a;
  shape(root,new T.CylinderGeometry(1.23,1.84,6,32),0xffefc9,0,2.37,0);
  for(const [h,r,c,t] of [[.12,1.87,0xd09260,.46],[3.64,1.54,wood,.18],[5.32,1.57,wood,.21],[5.5,1.65,0xbd422b,.17]]) {
    shape(root,pole,c,0,h,0,r,t,r);
  }
  ball(root,0xf25636,0,5.46,0,1.59,1.34,1.59);
  shape(root,pole,wood,0,6.97,0,.055,.99,.055);
  ball(root,0xffcb45,0,7.51,0,.13);
  shape(root,box,0xff6549,.43,7.22,0,.78,.37,.04);
  for(let i=0;i<6;i++) {
    const frame=group(root);frame.rotation.y=i*Math.PI/3;
    const door=i===0;
    const w=door?1.1:.62,h=door?1.66:.81,d=door?1.76:1.57,bottom=door?-.1:1.8;
    for(const j of [0,1]) {
      const ww=w-.15*j,c=j?(door?0xba6332:0x71bfca):wood;
      shape(frame,box,c,0,bottom+h/2,d+j*.055,ww,h,.16);
      ball(frame,c,0,bottom+h,d+j*.055,ww*.5,ww*.5,.11);
    }
    if(door) ball(frame,0xffcf5e,.26,.92,1.96,.09);
    else {
      shape(frame,box,wood,0,2.24,1.74,.66,.066,.05);
      shape(frame,box,wood,0,2.33,1.74,.066,1.1,.05);
      shape(frame,box,wood,0,1.78,1.69,.89,.14,.32);
    }
  }
  sails=group(root,0,4.86,2.06);
  sails.rotation.z=.62;
  for(let i=0;i<4;i++) {
    const arm=group(sails);arm.rotation.z=i*Math.PI/2;
    shape(arm,box,wood,0,1.79,0,.135,3.58,.15);
    shape(arm,box,0xfff2d2,.36,2.35,0,.62,2.38,.063);
    shape(arm,box,wood,.68,2.35,0,.069,2.43,.079);
    for(let j=0;j<=5;j++) shape(arm,box,0xa15633,.36,1.17+j*.47,.042,.68,.06,.05);
  }
  ball(sails,wood,0,0,0,.34);ball(sails,0xf3ae46,0,0,.24,.21);
}

export function turnMill(dt) {sails.rotation.z-=dt*.19;}

export function scenery() {
  mill(5,-27);
  fence(-10,-8.4,1.62,-.62,5);
  fence(4.3,-12.55,1.55,.76,5);
  fence(7,-23,1.8,.14,5);
  fence(-15,13,1.6,.23,7);fence(9,10,.43,1.8,5);
  fence(-23,-9,.1,1.73,5);
  tree(-8.6,-10.6,1.34);
  tree(9.7,-11.8,1.39,true);
  tree(-12.4,-19.5,1.01,true);
  tree(-8.65,-22,.82);
  tree(-3.55,-28,1.08);
  tree(14,-23,1.37);
  tree(16.9,-23,.82);
  for(let i=0;i<94;i++) {
    const x=range(-39,39),z=range(-39,39);
    if((z<4&&z>-32&&Math.abs(x)<-z*1.1+6)||Math.hypot(x,z)<8||lane(x,z)<2.1)continue;
    tree(z<-32&&Math.abs(x)<8?x+10:x,z,range(.65,1.48),random()<.15);
  }
  bush(-4.5,-6.45,1.15);bush(-5.2,-6,1.05);bush(-3.55,-6.7,.67);
  bush(4.4,-6.9,1.13);bush(5.5,-7.4,1.4);bush(3.55,-7.2,.75);
  for(let i=0;i<223;i++) {
    const x=range(-32,32),z=range(-32,32);
    if(lane(x,z)<1.55 || Math.hypot(x,z)<7 || (z<0&&z>-19&&Math.abs(x)<3.3))continue;
    const size=range(.41,1.45);
    bush(Math.hypot(x-5,z+27)<3.5?x+4:x,z,size);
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
    indices.push(n,n+1,n+3,n+1,n+2,n+3,n+3,n+1,n,n+3,n+2,n+1);
  }
  if(!center){
    for(const [x,y] of [[-.015,-.035],[.015,-.035],[.011,.59],[-.011,.59]]) vertex(x,y,0,[0,.65,.5],[.32,.67,.155]);
    indices.push(0,1,2,0,2,3,0,2,1,0,3,2);leaf(-1);leaf(1);
  }
  const start=points.length/3;
  if(center) disc(0,0,.042,.069,.069,0,[1,.73,.06],.033,10);
  else {
    for(let j=0;j<petals;j++) {
      const a=j/petals*tau;
      disc(.105*Math.cos(a),.105*Math.sin(a),0,.098,petals===5?.079:.055,a,[1,1,1],.029,10);
    }
    const front=[...indices];
    for(let j=front.length-petals*30;j<front.length;j+=3) indices.push(front[j],front[j+2],front[j+1]);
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
  g.setIndex([0,1,2,3,4,5,6,7,8,2,1,0,5,4,3,8,7,6]);
  for(const [name,values] of Object.entries({position:v,normal:n,color:c}))g.setAttribute(name,new T.Float32BufferAttribute(values,3));
  return g;
}

export function meadow() {
  const daisy=blossom(8,false),cosmos=blossom(5,false),heart=blossom(0,true),grass=tuft();
  const palette=[0xfffdf4,0xffffff,0xff698e,0xff91c6,0xffd62a,0xffb719,0xa58aff,0x8cafff,0xff684b];
  const pebble=new T.IcosahedronGeometry(1,0);
  for(let i=0;i<23000;i++) {
    const x=range(-33,33),z=range(-33,33),l=lane(x,z);
    if(l<1)continue;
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
  for(let i=0;i<1280;i++) {
    const near=i<245;
    const x=near?range(-8,8):range(-34,34),z=near?range(-11,6):range(-34,34);
    const main=pick(palette),size=range(.33,.85);
    for(let j=0;j<9;j++) {
      const u=x+range(-1.1,1.1),v=z+range(-1,1);
      if(lane(u,v)<1.01||Math.hypot(u+2,v+4)<1.07||Math.hypot(u-1.68,v+3.55)<.77)continue;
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
