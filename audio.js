import {playPiano,endPiano} from './piano.js';
import idleSound from './saw-idle.mp3?inline';
import cutSound from './saw-cut.mp3?inline';
import doorOpen from './door-open.mp3?inline';
import doorClose from './door-close.mp3?inline';

let audio,effects,birds,level=.4,indoors=false;
let doorSounds,motorSounds,idle,idleGain,rev,nextBird=0;
let running=false,hasCut=false;
function birdLevel() {
  return (indoors ? .22 : 1)*(hasCut ? 1.4 : 1);
}
async function decode(url) {
  const response=await fetch(url);
  return audio.decodeAudioData(await response.arrayBuffer());
}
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
  birds.gain.value=birdLevel();
  birds.connect(effects);
  doorSounds=Promise.all([doorOpen,doorClose].map(decode));
  motorSounds=Promise.all([idleSound,cutSound].map(decode));
  playPiano(audio);
  nextBird=audio.currentTime+.7;
  setInterval(()=>{
    if(running||audio.state!=='running'||audio.currentTime<nextBird-.25)return;
    const start=Math.max(nextBird,audio.currentTime+.05),pan=random(-.8,.8);
    if(level>0) {
      song(start,pan);
      if(Math.random()<.45)song(start+random(1.1,1.9),-pan,.56);
    }
    nextBird=start+random(4,9);
  },180);
}

export function effectsVolume(value) {
  level=value;
  if(effects)effects.gain.setTargetAtTime(value,audio.currentTime,.045);
}

export function insideMill(inside) {
  if(indoors===inside)return;
  indoors=inside;
  if(birds&&!running)birds.gain.setTargetAtTime(birdLevel(),audio.currentTime,.18);
}

export async function engine(on) {
  running=on;
  const now=audio.currentTime;
  birds.gain.setTargetAtTime(on ? 0 : birdLevel(),now,.02);
  if(!on) {
    nextBird=now+.51;
    if(idle) {
      idleGain.gain.cancelScheduledValues(now);
      idleGain.gain.linearRampToValueAtTime(0,now+.31);
      idle.playbackRate.exponentialRampToValueAtTime(.25,now+.31);
      idle.stop(now+.32);idle=null;
    }
    if(rev){rev.stop();rev=null;}
    return;
  }
  endPiano();
  const [loop]=await motorSounds;
  if(!running||idle)return;
  idle=audio.createBufferSource();idle.buffer=loop;idle.loop=true;
  idleGain=audio.createGain();idleGain.gain.value=.79;
  idle.connect(idleGain).connect(effects);idle.start();
}

export async function cuttingSound() {
  hasCut=true;
  const [,sound]=await motorSounds;
  if(!running)return;
  rev=audio.createBufferSource();rev.buffer=sound;
  rev.playbackRate.value=random(.96,1.04);
  const now=audio.currentTime;
  idleGain.gain.setTargetAtTime(.12,now,.04);
  idleGain.gain.setTargetAtTime(.79,now+1.32,.1);
  rev.connect(effects);rev.start();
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
