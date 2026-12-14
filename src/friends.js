import * as T from 'three';
import {scene, group, ball, ground, range, pick, tau, shape, puff, obstacles} from './garden.js';
import {recordPet} from './ledger.js';

export const animals=[];
const butterflies=[], hearts=[];
const cocoa=0x46282a, cream=0xfff6e7,rose=0xff939b;
const shadePlane=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
const shade=new T.ShaderMaterial({
  transparent:true, depthWrite:false,
  vertexShader:`varying vec2 point; void main(){point=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 point;void main(){gl_FragColor=vec4(.12,.26,.1,.48*(1.-smoothstep(.2,1.,length(point))));}`
});
function line(parent,points,r,color) {
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return shape(parent,new T.TubeGeometry(curve,10,r,6,false),color,0,0,0);
}
function eye(head,x,y,z,r) {
  const g=group(head,x,y,z);
  g.rotation.y=Math.sign(x)*.22;
  g.scale.setScalar(r);
  ball(g,0x33202b,0,0,0,1,1.18,.57);
  ball(g,0x643834,0,-.43,.22,.76,.65,.34);
  ball(g,0x211923,0,.1,.19,.92,.96,.43);
  ball(g,0xffffff,-.32,.47,.57,.315);
  ball(g,0xfffef5,.39,-.29,.57,.143);
  return g;
}

function animal(bunny,x,z,size,angle,hero=false) {
  const root=group(scene,x,ground(x,z),z);
  const obj=group(root);
  obj.scale.setScalar(size);
  obj.rotation.y=angle;
  const body=group(obj);
  const head=group(body,0,bunny?.81:1.015,bunny?.096:.36);
  const eyes=[],ears=[];
  const shadeMesh=new T.Mesh(shadePlane,shade);
  const radius=(bunny?.43:.715)*size;
  shadeMesh.scale.set(radius*1.41,1,radius*1.2);
  shadeMesh.position.set(.08,.032,-.055);root.add(shadeMesh);
  shadeMesh.rotation.z=(ground(x+.2,z)-ground(x-.2,z))/.4;
  shadeMesh.rotation.x=(ground(x,z-.2)-ground(x,z+.2))/.4;
  const wool=0xfffcf1;
  if(bunny) {
    ball(body,cream,0,.378,-.04,.336,.41,.3);
    ball(body,0xffffff,0,.34,.116,.25,.28,.167);
    ball(body,wool,0,.26,-.35,.18);
    ball(head,wool,0,0,0,.45,.389,.375);
    for(const side of [-1,1]) {
      const ear=group(head,.175*side,.223,-.05);
      ball(ear,cream,0,.282,0,.133,.37,.109);
      ball(ear,0xffa7ad,0,.309,.047,.082,.281,.073);
      ears.push(ear);
      ball(body,cream,.222*side,.112,.116,.159,.119,.206);
      ball(body,cream,.232*side,.389,.193,.098,.18,.106).rotation.z=-side*.48;
      eyes.push(eye(head,.188*side,.009,.322,.073));
      ball(head,rose,.272*side,-.085,.291,.066,.035,.021).rotation.y=.58*side;
      line(head,[[0,-.084,.382],[side*.045,-.11,.374],[side*.082,-.084,.368]],.009,cocoa);
    }
    ball(head,0xad5a4a,0,-.061,.385,.04,.029,.024);
  } else {
    ball(body,wool,0,.79,-.111,.644,.639,.76);
    for(let i=0;i<40;i++) {
      const h=1-2*(i+.5)/40,a=i*2.4,r=Math.sqrt(1-h*h);
      shape(body,puff,wool,Math.cos(a)*r*.54,.78+h*.48,-.116+Math.sin(a)*r*.62,range(.183,.261));
    }
    for(const side of [-1,1])for(const fore of [-1,1]) {
      ball(body,0x995d42,side*.346,.346,fore*.4-.09,.125,.26,.122);
      ball(body,0x573737,side*.346,.145,fore*.4-.07,.137,.137,.14);
    }
    ball(head,0xffd19d,0,0,0,.519,.467,.432);
    for(const side of [-1,1]) {
      const ear=group(head,side*.384,.172,0);
      ball(ear,0xd88e68,side*.18,0,0,.258,.129,.104);
      ball(ear,0xffada1,side*.19,-.019,.054,.193,.077,.061);
      ears.push(ear);
      eyes.push(eye(head,.222*side,.005,.38,.09));
      ball(head,rose,.32*side,-.115,.324,.077,.041,.023).rotation.y=side*.6;
      line(head,[[0,-.13,.427],[side*.056,-.17,.414],[side*.111,-.134,.41]],.011,cocoa);
    }
    ball(head,0x553333,0,-.104,.431,.061,.041,.036);
    for(let i=-2;i<=2;i++) {
      ball(head,wool,i*.188,.424-i*i*.045,.196-.045*i*i,.191,.185,.212);
    }
    ball(head,wool,.009,.498,-.012,.28,.211,.25);
  }
  const obstacle=[x,z,radius+.4];obstacles.push(obstacle);
  animals.push({root,obj,body,head,eyes,ears,bunny,hero,angle,size,kind:bunny?'Häschen':'Schaf',phase:range(0,tau),
    blink:range(2,6),happy:-5,x,z,obstacle});
}

function butterfly(x,y,z,s,c) {
  const g=group(scene,x,y,z), wings=[];
  g.scale.setScalar(s);
  ball(g,cocoa,0,0,0,.015,.013,.088);
  for(const side of [-1,1]) {
    const wing=group(g);wings.push(wing);
    ball(wing,c,.086*side,0,-.037,.104,.017,.071).rotation.y=side*.59;
    ball(wing,c,.064*side,0,.045,.067,.014,.06);
    ball(wing,0xfff5a9,side*.116,.017,-.052,.026,.008,.021);
  }
  butterflies.push({g,wings,x,y,z,phase:range(0,tau)});
}

export function wildlife() {
  animal(false,-2.04,-4.33,1.06,.54,true);
  animal(true,1.73,-3.65,.921,-.52,true);
  animal(false,6.25,-9.84,.8,-1.04);
  animal(false,7.72,-9.13,.67,-.65);
  animal(true,-2.91,-8.34,.86,.91);
  for(const [x,z] of [[-6.48,-16],[8,-18],[12,-7],[-9,2],[4,7],[-9,13],[11,13],[-19,-11],[16,23],[15,-26],[-14,-26],[22,3]]) {
    animal(false,x,z,range(.8,1.19),range(-2,2));
    animal(true,x+1.85,z+1,range(.78,1),range(-2,2));
  }
  butterfly(-1.04,2.05,-5.86,1.08,0xff8c21);
  butterfly(2.88,1.92,-5.5,.91,0xff73b2);
  butterfly(.74,1.35,-7.5,.69,0xffd029);
  for(let i=0;i<24;i++) {
    const x=range(-23,23),z=range(-25,25);
    butterfly(x,ground(x,z)+range(.75,2),range(.7,1.2),pick([0xff708d,0x62dbff,0xffb513,0xad81fb]));
  }
}

const heartShape=new T.Shape();
heartShape.moveTo(0,-1);
heartShape.bezierCurveTo(-2, .45,-.66,1.6,0,.57);
heartShape.bezierCurveTo(.66,1.6,2,.45,0,-1);
const heartGeometry=new T.ShapeGeometry(heartShape);
export function pet(animal,t) {
  if(!animal||t-animal.happy<1.2)return;
  recordPet();
  animal.happy=t;
  for(let i=-1;i<=1;i++) {
    const {x,y,z}=animal.root.position;
    const m=shape(scene,heartGeometry,i===0?0xff4562:0xff8195,x+.32*i,y+(animal.bunny?1.21:1.48)*animal.size,z,.001);
    hearts.push({m,start:t+Math.abs(i)*.19,y:m.position.y});
  }
}
const view=new T.Vector3();
export function animateFriends(t,camera,motorRunning,dt) {
  let closest=null,minDistance=2.55;
  for(const a of animals) {
    if(a.fallen)continue;
    const {root,obj,head,body,phase,bunny,hero}=a;
    const tick=t+phase;
    const cycle=tick%6.8;
    if(!hero&&bunny) {
      const step=Math.floor(tick/6.8)+(1-Math.cos(Math.min(1,cycle/.52)*Math.PI))*.5;
      root.position.x=a.obstacle[0]=a.x+.67*Math.cos(step*1.57);
      root.position.z=a.obstacle[1]=a.z+.67*Math.sin(step*1.57);
      root.position.y=ground(a.obstacle[0],a.obstacle[1]);
    }
    const dx=camera.position.x-root.position.x,dz=camera.position.z-root.position.z;
    const d=Math.hypot(dx,dz);
    const bearing=Math.atan2(dx,dz);
    // Turn by the shortest arc, including across the ±π boundary.
    const turn=(motorRunning?bearing:a.angle)-obj.rotation.y;
    obj.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*9));
    if(d>28){ root.visible=false;continue; }
    root.visible=true;
    if(d<minDistance) {
      view.set(root.position.x,root.position.y+a.size,root.position.z).project(camera);
      if(Math.abs(view.x)<1.05 && Math.abs(view.y)<1.3 && view.z<1) {closest=a; minDistance=d;}
    }
    const happy=t-a.happy<1.55;
    const hop=bunny&&cycle<.52?Math.sin(cycle*6.04):0;
    body.position.y=.012*Math.sin(tick*2.65)+.18*hop;
    body.scale.y=1+.017*Math.sin(tick*2.53)+.042*hop;
    const target=bearing-obj.rotation.y;
    const attention=motorRunning?1:T.MathUtils.smoothstep(9-d,0,6);
    head.rotation.y=T.MathUtils.clamp(Math.atan2(Math.sin(target),Math.cos(target)),-.8,.8)*attention+.07*Math.sin(tick*1.4);
    head.rotation.z=.076*Math.sin(tick*1.55)+(happy?.2*Math.sin(10*t):0);
    head.rotation.x=-.12+.047*Math.cos(tick*1.3)+(d<2?-.21:0);
    if(!motorRunning&&!hero&&!bunny&&d>4)head.rotation.x+=.84*Math.max(0,Math.sin(.79*tick));
    if(t>a.blink+.15)a.blink=t+range(2.8,6.5);
    for(let i=0;i<2;i++) {
      const side=i===0?-1:1;
      a.ears[i].rotation.z=-side*((bunny?.22:.32)+.084*Math.sin(3*tick+i)+.1*hop+(happy?.21*Math.sin(t*15):0));
      const e=a.eyes[i];e.scale.y=e.scale.x*(happy?.18:1-.96*Math.max(0,1-Math.abs(t-a.blink)/.085));
    }
  }
  for(const {g,wings,x,y,z,phase} of butterflies) {
    const u=t+phase;
    g.position.set(x+.46*Math.cos(u*.81),y+.18*Math.sin(u*2.2),z+.43*Math.sin(u));
    g.rotation.set(.61,Math.sin(u),.38*Math.cos(u*2));
    wings[0].rotation.z=-(wings[1].rotation.z=.48+.68*Math.sin(18*u));
  }
  for(let i=hearts.length-1;i>=0;i--) {
    const {m,start,y}=hearts[i],u=t-start;
    m.quaternion.copy(camera.quaternion);
    m.position.y=y+u*.62;
    m.scale.setScalar(.095*Math.sin(Math.PI*T.MathUtils.clamp(u/1.4,0,1)));
    if(u>=1.4){scene.remove(m);hearts.splice(i,1);}
  }
  return closest;
}
