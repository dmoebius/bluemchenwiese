import * as T from 'three';
import {scene, group, sphere, clock, material} from './garden.js';
import {doorAction, nearestKnob, toggleDoor} from './mill.js';
import {pet} from './friends.js';
import {carrying,holdSaw} from './saw.js';

// Soft, camera-relative lighting keeps the white gloves readable against the sky.
const cotton=new T.ShaderMaterial({
  vertexShader:`
    varying vec3 n, eye;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      n=normalMatrix*normal;
      eye=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`
    varying vec3 n, eye;
    void main(){
      vec3 normal=normalize(n);
      float diffuse=dot(normal,normalize(vec3(-.32,.82,.48)));
      float rim=1.-max(0.,dot(normal,normalize(eye)));
      vec3 col=mix(vec3(.68,.74,.85),vec3(1.,.995,.967),smoothstep(-.75,.57,diffuse));
      col-=vec3(.16,.14,.1)*pow(rim,3.);
      gl_FragColor=vec4(col,1.);
    }`
});
const cuffShape=new T.TorusGeometry(.078,.026,12,32).rotateX(Math.PI/2);
const knit=material(0x408965);
const fingerShape=new T.CapsuleGeometry(.032,.058,6,16);
const thumbShape=new T.CapsuleGeometry(.039,.054,6,16);
function part(parent,geometry,x,y,z,material=cotton) {
  const mesh=new T.Mesh(geometry,material);
  parent.add(mesh);
  mesh.position.set(x,y,z);
  return mesh;
}
function glove(side) {
  const hand=group(scene);
  const model=group(hand);
  model.scale.x=side;
  part(model,sphere,0,0,0).scale.set(.104,.105,.058);
  part(model,sphere,0,-.062,0).scale.set(.08,.064,.052);
  part(model,cuffShape,0,-.103,0).scale.z=.82;
  const fingers=[];
  for(let i=-1;i<=1;i++) {
    const joint=group(model,i*.057,.061-.012*Math.abs(i),0);
    const finger=part(joint,fingerShape,0,.053,0);
    finger.scale.y=[1,1.1,.87][i+1];
    fingers.push(joint);
  }
  const thumb=group(model,-.074,-.017,-.008);
  part(thumb,thumbShape,0,.048,0);
  const sleeve=part(scene,new T.CylinderGeometry(.05,.05,1,16,1,true),0,0,0,knit);
  return {hand,side,thumb,fingers,sleeve};
}

const gloves=[glove(-1),glove(1)];
const gloveScale=1.1;
const smooth=T.MathUtils.smoothstep;
const up=new T.Vector3(0,1,0);
const target=new T.Vector3(), wrist=new T.Vector3(), shoulder=new T.Vector3();
const pose=new T.Quaternion(),rotation=new T.Euler();
const aim=new T.Camera();
let gesture=null;

export function resetHands() {gesture=null;}
export const gesturing=()=>!!gesture;

export function interact(camera,animal) {
  if(gesture)return;
  const door=doorAction(camera.position);
  if(!door&&!animal)return;
  const knob=door?nearestKnob(camera.position):null;
  const focus=(knob||animal.head).getWorldPosition(new T.Vector3());
  gesture={knob,animal:knob?null:animal,focus,start:clock.value,touched:false};
}

// Run the action at contact, not at key-down. Keep the moving knob or head
// as the hand's reference until release, even if the nearest object changes.
export function updateGesture(camera) {
  if(!gesture)return;
  const {knob,animal,start,focus}=gesture;
  const age=clock.value-start;
  const end=knob ? .85 : 1.88;
  const tooFar=knob ? !doorAction(camera.position) :
    Math.hypot(camera.position.x-animal.root.position.x,camera.position.z-animal.root.position.z)>2.8;
  if(age>=end || tooFar) {
    gesture=null;
    return;
  }
  if(!gesture.touched && age>=.36) {
    gesture.touched=true;
    if(knob)toggleDoor(camera.position);else pet(animal,clock.value);
  }
  gesture.reach=smooth(age,0,.36)*(1-smooth(age,knob ? .44 : end-.34,end));
  // Briefly frame the interaction even when the player is right by the door.
  aim.position.copy(camera.position);
  aim.lookAt(focus);
  const distance=camera.quaternion.angleTo(aim.quaternion);
  camera.quaternion.slerp(aim.quaternion,gesture.reach*Math.min(.91,1.24/distance));
  camera.updateMatrixWorld();
}

function contact(camera,side,age) {
  const {knob,animal}=gesture;
  if(knob) {
    // Let go after the first part of the swing instead of chasing the door.
    if(!gesture.release) {
      knob.getWorldPosition(target);
      if(age>=.44)gesture.release=target.clone();
    } else target.copy(gesture.release);
    // Place the inside of the fingers on the near hemisphere of the knob.
    target.lerp(camera.position,.122/Math.max(.22,target.distanceTo(camera.position)));
    pose.setFromEuler(rotation.set(-.43,-.15,.53+.26*smooth(age,.33,.54)));
    pose.premultiply(camera.quaternion);
    target.sub(wrist.set(0,.126*gloveScale,0).applyQuaternion(pose));
    return gloveScale;
  }
  const stroke=Math.sin((age-.36)*9+side*.42);
  const {head,bunny,size}=animal;
  // Sweep over the forehead between the ears, following the animated head.
  target.set(side*(.235+.066*stroke),bunny ? .272-.038*stroke : .474-.044*stroke,bunny ? .227 : .343);
  head.localToWorld(target);
  pose.setFromEuler(rotation.set(-.51+.18*stroke,-side*.23,side*(1.04+.12*stroke),'ZXY'));
  pose.premultiply(camera.quaternion);
  const scale=size*1.08*gloveScale;
  target.sub(wrist.set(0,.126,-.029).multiplyScalar(scale).applyQuaternion(pose));
  return scale;
}

export function animateHands(camera,walk,speed) {
  const t=clock.value, height=Math.tan(T.MathUtils.degToRad(camera.fov/2));
  const width=height*camera.aspect;
  const portrait=camera.aspect<.88;
  const spacing=portrait ? .31 : .73-.12*smooth(window.innerWidth,1440,1980);
  for(const {hand,side,fingers,thumb,sleeve} of gloves) {
    const swing=side*Math.sin(walk*.5)*speed;
    const lift=side*Math.cos(walk*.5)*speed;
    const depth=.205+.02*swing;
    const reach=gesture && (gesture.animal || side===1)?gesture.reach:0;
    const age=gesture?t-gesture.start:0;
    const grip=carrying()?1:gesture?.knob?reach*smooth(age,.24,.44):0;
    const x=side*(spacing-.072*swing);
    const y=(portrait ? -.81 : -.822)+.078*swing+.022*lift+.009*Math.sin(t*1.85);
    hand.position.set(x*width*depth,y*height*depth,-depth).applyMatrix4(camera.matrixWorld);
    hand.quaternion.setFromEuler(rotation.set(-.39+.11*lift,-side*.36,side*(.52-.11*swing),'ZXY'));
    hand.quaternion.premultiply(camera.quaternion);
    let scale=gloveScale*depth*Math.min(height*1.33,width*.99);
    if(carrying())scale=holdSaw(side,hand);
    if(reach>0) {
      const contactScale=contact(camera,side,age);
      // Interpolate perspective and depth separately to keep the reach smooth.
      const d=Math.max(.12,-wrist.copy(target).applyMatrix4(camera.matrixWorldInverse).z);
      const blend=reach*depth/(d*(1-reach)+reach*depth);
      hand.position.lerp(target,blend);
      hand.quaternion.slerp(pose,reach);
      scale=T.MathUtils.lerp(scale,contactScale,blend);
    }
    hand.scale.setScalar(scale);
    fingers.forEach((joint,i)=>{
      joint.rotation.z=(1-i)*(.22-.12*grip);
      joint.rotation.x=-.19-.065*i+.08*lift-.9*grip+.12*reach;
    });
    thumb.rotation.set(-.25-.66*grip,.08,.96-.35*grip);
    wrist.set(0,-.095,0).multiplyScalar(scale).applyQuaternion(hand.quaternion).add(hand.position);
    // Taper the sleeve in perspective so it never fills the screen on a long reach.
    const shoulderDepth=.15+.22*reach;
    const shoulderX=portrait ? (carrying() ? .56 : 1.36) : 1.24;
    const shoulderY=portrait ? 1.78 : 1.54;
    shoulder.set(side*width*shoulderX,-height*shoulderY,-1).multiplyScalar(shoulderDepth).applyMatrix4(camera.matrixWorld);
    const pos=sleeve.geometry.attributes.position;
    const radius=.094*shoulderDepth*Math.min(height,width)/scale;
    for(let i=0;i<=16;i++) {
      const a=i*Math.PI/8;
      pos.setXYZ(17+i,radius*Math.sin(a),-.5,radius*Math.cos(a));
    }
    pos.needsUpdate=true;
    sleeve.position.lerpVectors(shoulder,wrist,.5);
    sleeve.scale.set(scale,wrist.distanceTo(shoulder),scale);
    sleeve.quaternion.setFromUnitVectors(up,wrist.sub(shoulder).normalize());
  }
}
