// The meadow keeps its own fictional accounts, even before the reveal.
const ledger=document.querySelector('#ledger');
const total=ledger.querySelector('strong'),line=ledger.querySelector('small');
const euros=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
const rates={'Schaf':879,'Häschen':299,'Baum':1299};
let cents=0,strokes=0,disclosed=false;
const dollars=[];

function show(message) {
  ledger.hidden=false;
  total.textContent=euros.format(cents/100);
  line.textContent=message;
}
export function recordPet() {
  strokes++;cents+=3;
  if(disclosed)show('Streicheleinheit · +0,03 €');
}
export function reveal() {
  if(disclosed)return;
  disclosed=true;
  document.body.classList.add('disclosed');
  show(strokes ? `Streicheleinheiten · ${strokes} × 0,03 €` : 'Streicheleinheit · 0,03 € pro Kontakt');
}
// The flight uses game time so it pauses with the cut and follows viewport resizes.
export function flyDollars(age) {
  if(age<.5)return;
  if(age>=1.58) {
    for(const sign of dollars)sign.remove();
    dollars.length=0;
    return;
  }
  const rect=total.getBoundingClientRect();
  const destX=rect.left+rect.width*.42,destY=rect.top+rect.height*.5;
  const span=Math.min(innerWidth*.22,innerHeight*.24);
  for(let i=0;i<5;i++) {
    if(!dollars[i]) {
      const sign=document.createElement('span');
      sign.className='dollar';sign.textContent='$';
      sign.setAttribute('aria-hidden','true');
      document.body.append(sign);dollars.push(sign);
    }
    const t=Math.max(0,(age-.5-i*.055)/.86);
    const burst=1-Math.pow(1-Math.min(1,t/.35),3);
    const flight=Math.min(1,Math.max(0,(t-.32)/.68)**1.6);
    const arc=(i-2)*.61;
    const x=innerWidth*.5+span*burst*Math.sin(arc);
    const y=innerHeight*.52-span*burst*Math.cos(arc);
    const left=x+(destX-x)*flight;
    const top=y+(destY-y)*flight-span*.36*Math.sin(Math.PI*flight);
    const scale=burst*(1+.16*Math.sin(Math.PI*burst))*(1-flight**4);
    dollars[i].style.transform=`translate(${left}px,${top}px) translate(-50%,-50%) rotate(${arc*18*(1-flight)}deg) scale(${scale})`;
  }
}
export function recordLoss(kind) {
  cents+=rates[kind];
  show(`${kind} verwertet · +${euros.format(rates[kind]/100)}`);
  ledger.animate([
    {transform:'scale(1)'},
    {transform:'scale(1.15)',background:'#fff0a0',offset:.32},
    {transform:'scale(.97)',offset:.68},
    {transform:'scale(1)'}
  ],{duration:420,easing:'ease-out'});
}

export function closeBooks() {
  cents=0;
  show('Bestand erschöpft');
}
