// A quiet, slowly varying 6/8 arrangement. Samples: Salamander Grand Piano,
// Alexander Holm, CC BY 3.0 (see public/piano/credits.txt).
const names=['A2','C3','Ds3','Fs3','A3','C4','Ds4','Fs4','A4','C5','Ds5','Fs5','A5'];
const bars=[
  [48,55,64,67, 76,79,81], [47,55,62,67, 79,74,71],
  [45,52,60,64, 72,76,79], [43,50,59,64, 76,74,0],
  [41,48,57,64, 72,69,67], [40,48,55,60, 67,72,76],
  [45,53,60,65, 74,76,72], [43,50,60,62, 71,69,67],
  [48,55,62,64, 67,72,74], [47,55,62,67, 79,76,74],
  [45,52,59,64, 76,72,71], [43,52,60,67, 72,67,64],
  [41,48,55,60, 69,72,79], [45,52,60,64, 76,72,69],
  [43,50,57,62, 74,71,67], [43,50,59,65, 69,67,0]
];
let audio,master,samples,next=0,bar=0,level=.4;

export function volume(value) {
  level=value;
  if(master)master.gain.setTargetAtTime(value*.49,audio.currentTime,.13);
}
function note(pitch,when,gain,length) {
  if(!pitch)return;
  const sample=Math.max(0,Math.round((pitch-45)/3));
  const source=audio.createBufferSource(),amp=audio.createGain();
  source.buffer=samples[sample];
  source.playbackRate.value=2**((pitch-45-3*sample)/12);
  source.connect(amp).connect(master);
  amp.gain.setValueAtTime(gain*(.88+Math.random()*.2),when);
  amp.gain.setTargetAtTime(.0001,when+length,.62);
  source.start(when);source.stop(when+length+3.5);
}
function schedule() {
  if(audio.state!=='running')return;
  const beat=.465+.017*Math.sin(bar*1.25);
  if(next>audio.currentTime+.5)return;
  next=Math.max(next,audio.currentTime+.07);
  const [bass,fifth,third,top,a,b,c]=bars[bar%bars.length];
  const motif=bar%3===1?[bass,fifth,top,third,fifth,third]:[bass,fifth,third,top,third,fifth];
  motif.forEach((p,i)=>note(p,next+beat*i+Math.random()*.023,i===0?.53:.29,i===0?2.7:1.45));
  note(a,next+.035,.66,2);
  if(bar%4!==3)note(b,next+beat*(bar%2?1.5:2),.49,1.7);
  if(bar%5!==1)note(c,next+beat*4,.52,1.4);
  next+=6*beat;bar++;
}
export async function play() {
  if(audio){if(audio.state==='suspended')audio.resume();return;}
  audio=new AudioContext();
  master=audio.createGain();master.gain.value=.49*level;
  const filter=audio.createBiquadFilter();filter.frequency.value=2200;
  master.connect(filter).connect(audio.destination);
  const reverb=audio.createConvolver(),wet=audio.createGain();
  const impulse=audio.createBuffer(2,2.95*audio.sampleRate,audio.sampleRate);
  for(let i=0;i<2;i++) {
    const data=impulse.getChannelData(i);
    for(let j=0;j<data.length;j++)data[j]=(Math.random()*2-1)*(1-j/data.length)**3.6;
  }
  wet.gain.value=.28;reverb.buffer=impulse;
  filter.connect(reverb).connect(wet).connect(audio.destination);
  samples=await Promise.all(names.map(async name=>{
    const res=await fetch(window.pianoSamples?.[name] ?? `${import.meta.env.BASE_URL}piano/${name}.mp3`);
    return audio.decodeAudioData(await res.arrayBuffer());
  }));
  schedule();setInterval(schedule,180);
}
document.addEventListener('visibilitychange',()=>{
  if(!audio)return;
  if(document.hidden)audio.suspend();else audio.resume();
});
