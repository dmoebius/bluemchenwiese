import * as T from 'three';

export const scene = new T.Scene();
export const clock = {value: 0};
export const obstacles = [];
let seed = 513;
export function random() {
  seed = Math.imul(1664525, seed) + 1013904223 | 0;
  return (seed >>> 0) / 4294967296;
}
export const range = (a,b) => a + (b-a)*random();
export const pick = list => list[Math.floor(random()*list.length)];
export const tau = 2*Math.PI;
export const rgb = c => new T.Color(c).convertLinearToSRGB();
export function group(parent, x=0, y=0, z=0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x,y,z);
  return g;
}

// All scenery shares the same soft, warm key light and aerial perspective.
const lighting = `
  vec3 light(vec3 base,vec3 n,vec3 world) {
    vec3 view = normalize(cameraPosition-world);
    float l = dot(n,vec3(-.55,.77,.33));
    float shade = smoothstep(-.65,.55,l);
    float rim = pow(1.-max(0.,dot(n,view)),3.);
    return base * mix(vec3(.69,.685,.76),vec3(1.015,.998,.945),shade)
      + vec3(.052,.047,.036)*max(l,0.) + vec3(.069,.102,.08)*rim
      + vec3(.04,.025,.015)*max(0.,-n.y);
  }
  vec3 mist(vec3 c,vec3 world) {
    float d = length(world-cameraPosition);
    return mix(c,vec3(.79,.924,1.),1.-exp(-pow(d*.016,1.78)));
  }
`;
const materials = new Map();
export function material(tint = 0xffffff, wind = 0, painted = false) {
  const key = `${tint},${wind},${painted}`;
  if (!materials.has(key)) materials.set(key, new T.ShaderMaterial({
    uniforms: { tint:{value:rgb(tint)}, time:clock, wind:{value:wind} },
    vertexColors: painted,
    side: painted ? T.DoubleSide : T.FrontSide,
    vertexShader: `
      uniform vec3 tint;
      uniform float wind, time;
      varying vec3 vColor;
      ${lighting}
      void main(){
        vec4 pos = vec4(position,1.);
        vec3 n = normal, base = tint;
        #ifdef USE_COLOR
          base *= color;
        #endif
        #ifdef USE_INSTANCING
          pos=instanceMatrix*pos;
          mat3 rot=mat3(instanceMatrix);
          n=rot*(n/vec3(dot(rot[0],rot[0]),dot(rot[1],rot[1]),dot(rot[2],rot[2])));
        #endif
        #ifdef USE_INSTANCING_COLOR
          #ifdef USE_COLOR
            if(color.b>.2) base *= instanceColor;
          #else
            base *= instanceColor;
          #endif
        #endif
        vec3 p=(modelMatrix*pos).xyz;
        float wave = sin(p.x*1.35+p.z*.78+time*1.8)+.42*sin(p.z*2.+time*2.5);
        p.x+=wave*wind*max(0.,position.y);
        n=normalize(vec3(vec4(normalMatrix*n,0.)*viewMatrix));
        vColor=mist(light(base,n,p),p);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 vColor; void main(){gl_FragColor=vec4(vColor,1.);}`
  }));
  return materials.get(key);
}
export const sphere = new T.SphereGeometry(1,20,14);
export const puff = new T.SphereGeometry(1,12,9);
export const box = new T.BoxGeometry();
export const pole = new T.CylinderGeometry(1,1,1,10);
export function shape(parent, geometry, tint, x,y,z, sx=1,sy=sx,sz=sx) {
  const m = new T.Mesh(geometry, material(tint));
  m.position.set(x,y,z);
  m.scale.set(sx,sy,sz);
  parent.add(m);
  return m;
}
export const ball = (parent,...args) => shape(parent, sphere, ...args);

// Group repeated shapes into instanced draws, retaining independent colours and poses.
const batches = new Map();
const dummy = new T.Object3D();
export function scatter(geo, color,x,y,z,sx,sy=sx,sz=sx,rz=0,ry=0,rx=0) {
  // Spatial batches let the frustum cull whole patches behind the player.
  if (!batches.has(geo)) batches.set(geo, new Map());
  const cells=batches.get(geo);
  const cell=Math.round(x/10)+128*Math.round(z/10);
  if(!cells.has(cell))cells.set(cell,[]);
  dummy.position.set(x,y,z);
  dummy.rotation.set(rx,ry,rz,'YXZ');
  dummy.scale.set(sx,sy,sz);
  dummy.updateMatrix();
  cells.get(cell).push([dummy.matrix.clone(),rgb(color)]);
}
export function flush(wind=0,parent=scene) {
  for(const [geo,cells] of batches) for(const instances of cells.values()) {
    const m = new T.InstancedMesh(geo,material(0xffffff,geo===puff?.021:wind,!!geo.attributes.color),instances.length);
    instances.forEach(([pose,col],i) => {m.setMatrixAt(i,pose); m.setColorAt(i,col);});
    parent.add(m);
  }
  batches.clear();
}

const bump = (x,z,w) => Math.exp(-(x*x+z*z)/(w*w));
function hillside(x,z) {
  const far = 1-bump(x,z,13);
  return 2.55*bump(x-6,z+28,8) + 1.65*bump(x+13,z+17,8) +
    1.1*bump(x-15,z+12,6) + far*(.86*Math.sin(x*.21+z*.09)*Math.cos(z*.25)+
    .65*Math.sin(z*.28)+.34*Math.cos(x*.41+z*.23)) + .08*Math.sin(.7*x+.35*z);
}
export const millSite = new T.Vector3(5,hillside(5,-27),-27);
export function distanceToMill(x,z) {
  return Math.hypot(x-millSite.x,z-millSite.z);
}
export function ground(x,z) {
  const blend=T.MathUtils.smoothstep(distanceToMill(x,z),2.65,4.8);
  return T.MathUtils.lerp(millSite.y,hillside(x,z),blend);
}
export function path(z) {
  return 2.65*Math.sin(-z*.345-1.84)*(1-Math.exp(-z*z/55)) + 4.2*bump(0,z+33,8) - .76*bump(0,z-2.25,1.4);
}
export const lane = (x,z) => Math.abs(x-path(z))/ (1.18+.12*Math.sin(z*.73)+.27*Math.sin(z*.31)**2);

const map = document.createElement('canvas');
map.width=map.height=2048;
const ctx=map.getContext('2d');
ctx.fillStyle='#fff'; ctx.fillRect(0,0,2048,2048);
ctx.translate(1024,1024);ctx.scale(16,16);
export function shadow(x,z,w,h,opacity=.36, rotation=0) {
  ctx.save();ctx.translate(x,z);ctx.rotate(rotation);ctx.scale(w,h);
  const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
  gradient.addColorStop(0,`rgba(0,0,0,${opacity})`);
  gradient.addColorStop(.65,`rgba(0,0,0,${opacity*.65})`);
  gradient.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();
}

export function terrain() {
  const geo=new T.PlaneGeometry(112,112,350,350).rotateX(-Math.PI/2);
  const pos=geo.attributes.position, data=[];
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),z=pos.getZ(i);
    pos.setY(i,ground(x,z));
    data.push(lane(x,z));
  }
  geo.setAttribute('lane',new T.Float32BufferAttribute(data,1));
  geo.computeVertexNormals();
  const shadows = new T.CanvasTexture(map); shadows.flipY=false;
  scene.add(new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{shadows:{value:shadows}},
    vertexShader:`
      attribute float lane;
      varying vec3 world, n;
      varying float road;
      void main(){
        road=lane;world=position;n=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D shadows;
      varying vec3 world,n;
      varying float road;
      ${lighting}
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
      float noise(vec2 p){
        vec2 a=floor(p), f=smoothstep(0.,1.,fract(p));
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
      }
      void main(){
        vec2 p=world.xz;
        float grain=noise(p*15.)-.5;
        float tone=noise(p*.32)*.65+noise(p*1.4)*.25+grain*.1;
        float edge=road+.1*grain+.13*(noise(p*4.)-.5);
        vec3 grass=mix(vec3(.29,.67,.235),vec3(.76,.91,.325),smoothstep(.04,.93,tone));
        vec3 sand=mix(vec3(1.,.881,.644),vec3(.925,.674,.419),tone*.73+smoothstep(.68,1.2,edge)*.28);
        vec3 col=mix(sand,grass,smoothstep(.94,1.065,edge));
        col=light(col+grain*.028,n,world);
        float occlusion=1.-texture2D(shadows,p/128.+.5).r;
        col*=1.-occlusion*vec3(1.1,.76,.45);
        gl_FragColor=vec4(mist(col,world),1.);
      }`
  })));
}

const clouds=[];
export function sky() {
  const dome=new T.Mesh(new T.SphereGeometry(180,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`varying vec3 v;void main(){
      vec3 d=normalize(v);
      float t=pow(clamp(d.y*1.82,0.,1.),.64);
      vec3 c=mix(vec3(.84,.967,1.),vec3(.21,.674,1.),t);
      c+=vec3(.15,.08,.01)*pow(max(dot(d,normalize(vec3(-.5,.48,-.8))),0.),10.);
      gl_FragColor=vec4(c,1.);
    }`
  }));
  dome.renderOrder=-1;scene.add(dome);
  const cloudMat=new T.ShaderMaterial({
    vertexShader:`varying float v;void main(){v=position.y-.24*position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float v;void main(){gl_FragColor=vec4(mix(vec3(.855,.941,1.),vec3(1.,.998,.964),smoothstep(-1.,.25,v)),1.);}`
  });
  function cloud(x,y,z,s) {
    const g=group(scene,x,y,z);clouds.push(g);
    for(const [u,v,w,h] of [[0,0,4.6,.85],[-2,.6,1.65,1.28],[0,1.15,1.88,1.94],[1.88,.65,1.53,1.26],[3.3,.18,1.2,.79]]) {
      const m=new T.Mesh(sphere,cloudMat);
      m.position.set(u*s,v*s,0); m.scale.set(w*s,h*s,w*s*.7); g.add(m);
    }
    g.rotation.y=Math.atan2(-x,-z);
  }
  cloud(-18,14,-59,1.89);cloud(28,16,-62,2.07);cloud(1,10,-65,1.14);
  cloud(-44,10,-55,1.3);cloud(46,9,-52,1.25);
  for(let i=0;i<16;i++) {
    const a=1+i*.28;
    cloud(65*Math.sin(a),range(10,25),-65*Math.cos(a),range(1,3.4));
  }
  for(let i=0;i<45;i++) {
    const a=i*2.4, r=range(52,76);
    scatter(sphere,pick([0x5cbfaf,0x63ad9c,0x65bddd,0x75c7bc]),r*Math.sin(a),-5,r*Math.cos(a),range(6,16),range(8,16),11);
  }
  for(let i=0;i<29;i++) {
    const a=i*2.4, r=range(44,55);
    scatter(sphere,pick([0x90d64a,0x64be63,0x83c95a]),r*Math.sin(a),-6,r*Math.cos(a),range(12,24),range(7,12),13);
  }
  flush();
}
export function drift(dt) {
  for(const g of clouds) {
    g.rotation.y+=dt*.003;
    g.position.applyAxisAngle(T.Object3D.DEFAULT_UP,dt*.003);
  }
}
