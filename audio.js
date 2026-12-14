import {playPiano} from './piano.js';
import doorOpen from './door-open.mp3?inline';
import doorClose from './door-close.mp3?inline';

let audio,effects,birds,level=.4,indoors=false;
let doorSounds;
const random=(min,max)=>min+Math.random()*(max-min);

export function play() {
  if(audio) {
    if(audio.state==='suspended')audio.resume();
    return;
  }
  audio=new AudioContext();
  effects=audio.createGain();
  effects.gain.value=level;
  effects.connect(audio.destination);
  birds=audio.createGain();
  birds.gain.value=indoors ? .22 : 1;
  birds.connect(effects);
  doorSounds=Promise.all([doorOpen,doorClose].map(async url=>{
    const response=await fetch(url);
    return audio.decodeAudioData(await response.arrayBuffer());
  }));
  playPiano(audio);
  let next=audio.currentTime+.7;
  setInterval(()=>{
    if(audio.state!=='running'||audio.currentTime<next-.25)return;
    const start=Math.max(next,audio.currentTime+.05),pan=random(-.8,.8);
    if(level>0) {
      song(start,pan);
      if(Math.random()<.45)song(start+random(1.1,1.9),-pan,.56);
    }
    next=start+random(4,9);
  },180);
}

export function effectsVolume(value) {
  level=value;
  if(effects)effects.gain.setTargetAtTime(value,audio.currentTime,.045);
}

export function insideMill(inside) {
  if(indoors===inside)return;
  indoors=inside;
  if(birds)birds.gain.setTargetAtTime(inside ? .22 : 1,audio.currentTime,.18);
}

// Each phrase is a series of short whistles: offset, length, start, peak, end (Hz).
const songs=[
  [[0,.15,1820,2480,2130],[.22,.12,2210,2960,2490],[.39,.18,2550,2690,1660]],
  [[0,.19,2520,2990,1800],[.27,.09,1990,2590,2130],[.4,.09,2020,2660,2210],[.53,.14,2140,2850,1810]],
  [[0,.23,1640,2210,2070],[.32,.14,2170,2590,1590],[.64,.17,1860,2440,1920]],
  [[0,.1,2200,3110,2630],[.16,.11,2160,3040,2500],[.39,.22,2620,2740,1540]]
];
function song(start,pan,distance=1) {
  const stereo=audio.createStereoPanner();
  stereo.pan.value=pan;
  stereo.connect(birds);
  const pitch=random(.87,1.1),tempo=random(.88,1.16);
  const phrase=songs[Math.floor(Math.random()*songs.length)];
  for(const [offset,length,low,peak,end] of phrase) {
    const at=start+offset*tempo,duration=length*tempo;
    const voice=audio.createOscillator(),amp=audio.createGain();
    voice.connect(amp).connect(stereo);
    const curve=new Float32Array(48);
    for(let i=0;i<curve.length;i++) {
      const t=i/(curve.length-1);
      const whistle=low*(1-t)+end*t+(peak-(low+end)/2)*Math.sin(Math.PI*t);
      curve[i]=pitch*(whistle+35*Math.sin(36*t));
    }
    voice.frequency.setValueCurveAtTime(curve,at,duration);
    const gain=distance*random(.014,.025);
    amp.gain.setValueAtTime(0,at);
    amp.gain.linearRampToValueAtTime(gain,at+.018);
    amp.gain.linearRampToValueAtTime(gain*.63,at+duration*.56);
    amp.gain.linearRampToValueAtTime(0,at+duration);
    voice.start(at);voice.stop(at+duration);
  }
}

// The latch lands at 0.48 s. Keep the room tone after the swing has stopped.
export async function squeak(opening,duration) {
  if(!audio||!level)return;
  const [open,close]=await doorSounds;
  const source=audio.createBufferSource();
  source.buffer=opening ? open : close;
  source.playbackRate.value=.48/duration;
  source.connect(effects);
  source.start();
}

document.addEventListener('visibilitychange',()=>{
  if(!audio)return;
  if(document.hidden)audio.suspend();else audio.resume();
});
