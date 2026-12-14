import {clock,tau} from './garden.js';

const layer=document.createElement('canvas');
layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
document.querySelector('#world').after(layer);
const ctx=layer.getContext('2d'),drops=[];
const random=(min,max)=>min+Math.random()*(max-min);

// Paint the wet edge, thin film and irregular outline once per impact.
function stain(angle,large) {
  const image=document.createElement('canvas');
  image.width=image.height=large?192:48;
  const c=image.getContext('2d');
  c.translate(image.width/2,image.height/2);
  c.scale(image.width/4,image.height/4);
  const phase=random(0,tau),stretch=random(1,1.32);
  const spikes=large?Array.from({length:5},()=>({a:random(0,tau),length:random(.12,.6)})):[];
  c.save();c.rotate(angle);c.beginPath();
  for(let j=0;j<144;j++) {
    const a=tau*j/144;
    let r=.87+.095*Math.sin(3*a+phase)+.053*Math.cos(5*a-phase)+.024*Math.sin(11*a+phase);
    for(const spike of spikes)r+=spike.length*Math.exp(-180*(1-Math.cos(a-spike.a)));
    c.lineTo(stretch*r*Math.cos(a),r*Math.sin(a)*(.89+.18*Math.cos(a)));
  }
  c.closePath();c.restore();
  const film=c.createRadialGradient(-.12,.19,.04,0,0,1.06);
  film.addColorStop(0,'#470008');film.addColorStop(.56,'#770309f9');
  film.addColorStop(.83,'#ac0710df');film.addColorStop(1,'#ac060ca8');
  c.fillStyle=film;c.fill();c.strokeStyle='#470207a6';c.lineWidth=.035;c.stroke();
  if(large) {
    c.clip();
    const glint=c.createRadialGradient(-.33,-.43,.01,-.33,-.43,.4);
    glint.addColorStop(0,'#ffe4cc70');glint.addColorStop(.36,'#ef98952b');glint.addColorStop(1,'#ed8f8000');
    c.fillStyle=glint;c.fillRect(-1,-1,2,2);
    c.beginPath();c.ellipse(-.32,-.47,.14,.032,-.46,0,tau);
    c.fillStyle='#ffe9d783';c.fill();
    c.beginPath();c.arc(0,0,.6,.9,1.9);c.strokeStyle='#ec343368';c.stroke();
  }
  return image;
}

export function splash() {
  layer.width=innerWidth;layer.height=innerHeight;
  for(let i=0;i<125;i++) {
    const a=random(0,tau),dist=random(.12,.75);
    const r=i<12 ? random(.012,.043) : .001+Math.random()**3*.012;
    drops.push({a,r,x:.5+dist*Math.cos(a),y:.54+dist*Math.sin(a),start:clock.value+random(0,.27),
      delay:random(.15,1.3),flow:random(.28,1.45),image:stain(a,r>.01)});
  }
}

function rivulet(length,bend) {
  const trail=ctx.createLinearGradient(0,0,0,length);
  trail.addColorStop(0,'#96001355');trail.addColorStop(.65,'#a2041290');trail.addColorStop(1,'#61000af5');
  ctx.fillStyle=trail;ctx.beginPath();ctx.moveTo(-.29,0);
  ctx.bezierCurveTo(-.04,length*.47,bend-.23,length*.75,bend-.32,length);
  ctx.bezierCurveTo(bend-.22,length+.53,bend+.38,length+.37,bend+.29,length);
  ctx.bezierCurveTo(bend+.18,length*.65,.16,length*.35,.35,0);
  ctx.fill();
  ctx.beginPath();ctx.ellipse(bend-.13,length-.03,.03,.11,.18,0,tau);
  ctx.fillStyle='#ffdacc7a';ctx.fill();
}

export function drawDrops() {
  if(!drops.length)return;
  const {width:w,height:h}=layer;
  ctx.clearRect(0,0,w,h);
  for(let i=drops.length-1;i>=0;i--) {
    const {a,r,x,y,start,delay,flow,image}=drops[i],u=clock.value-start;
    if(u<0)continue;
    if(u>5){drops.splice(i,1);continue;}
    const land=1-(1-Math.min(1,u/.17))**3;
    const fade=Math.max(0,(u-1.6)/3.4);
    const radius=r*Math.min(w,h)*(.2+.8*land);
    ctx.save();ctx.globalAlpha=.94*(1-fade*fade*(3-2*fade));
    ctx.translate(w*(.5+(x-.5)*land),h*(.54+(y-.54)*land));
    ctx.scale(radius,radius);
    if(land<1){ctx.rotate(a);ctx.scale(3-2*land,.64+.36*land);ctx.rotate(-a);}
    if(r>.01 && u>delay) {
      const length=Math.min(6,Math.pow(u-delay,1.45)*flow*r*25);
      if(length>.48)rivulet(length,.33*Math.sin(a)*length**.45);
    }
    ctx.drawImage(image,-2,-2,4,4);
    ctx.restore();
  }
}
