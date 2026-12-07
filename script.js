/* ===== CONFIG: optional own looping video (leave '' to use the generated background) ===== */
const VIDEO_SRC = '';   // e.g. 'crowd.mp4' — crossfades into itself for a seamless loop

const $=s=>document.querySelector(s);
const TOUR=[
 {d:'12 Mar',c:'London',v:'Alexandra Palace',col:'#ff5a1f',n:'KICK'},
 {d:'15 Mar',c:'Berlin',v:'Velodrom',col:'#00f0ff',n:'CLAP'},
 {d:'19 Mar',c:'Paris',v:'Zénith',col:'#ff007f',n:'HATS'},
 {d:'24 Mar',c:'Amsterdam',v:'Ziggo Dome',col:'#ffe600',n:'BASS'},
 {d:'28 Mar',c:'New York',v:'Forest Hills Stadium',col:'#00ff66',n:'STAB'},
 {d:'02 Apr',c:'Los Angeles',v:'LA Coliseum',col:'#b000ff',n:'LASER'}
];

/* ===== AUDIO (all synthesized — no sound files needed) ===== */
let ac,master,nb,nextT=0,step=0,bassI=0,timer=null,bpm=124,beat=0;
const on=TOUR.map(()=>false);
const PAT=['x...x...x...x...','....x.......x...','..x...x...x...x.','x..x..x...x.x...','..x..x...x..x...','......x.......x.'].map(s=>[...s].map(c=>c==='x'));
function init(){
  if(ac){ac.resume();return}
  ac=new (window.AudioContext||window.webkitAudioContext)();
  const comp=ac.createDynamicsCompressor();master=ac.createGain();master.gain.value=.8;
  master.connect(comp);comp.connect(ac.destination);
  nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
}
function noise(t,dur,type,f,vol,q=1){
  const s=ac.createBufferSource();s.buffer=nb;
  const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(fl);fl.connect(g);g.connect(master);s.start(t);s.stop(t+dur+.05);
}
function tone(t,type,f0,f1,dur,vol,lp){
  const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);
  if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  let n=o;if(lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o.connect(f);n=f}
  n.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.05);
}
const VOICES=[
 t=>{tone(t,'sine',150,42,.4,1);beat=1},
 t=>{[0,.012,.024].forEach(x=>noise(t+x,.09,'bandpass',1600,.5,.8));noise(t+.03,.2,'bandpass',2200,.3)},
 t=>noise(t,.05,'highpass',8000,.35),
 t=>{const f=[55,55,65.41,49][bassI++%4];tone(t,'sawtooth',f,f,.3,.55,320)},
 t=>[220,261.63,329.63].forEach(f=>tone(t,'sawtooth',f,f,.24,.12,2200)),
 t=>{tone(t,'sawtooth',2400,300,.2,.12,4000);noise(t,.15,'highpass',5000,.12)}
];
function playStep(s,t){
  TOUR.forEach((_,i)=>{ if(on[i]&&PAT[i][s]){ VOICES[i](t); const dl=Math.max(0,(t-ac.currentTime)*1000); setTimeout(()=>flash(i),dl);} });
  const dl=Math.max(0,(t-ac.currentTime)*1000);
  setTimeout(()=>{stepEls.forEach((e,i)=>e.classList.toggle('on',i===s));if(s%4===0&&!on[0])beat=Math.max(beat,.5)},dl);
}
function sched(){while(nextT<ac.currentTime+.12){playStep(step,nextT);nextT+=60/bpm/4;step=(step+1)%16}}
function startSeq(){ if(timer)return; nextT=ac.currentTime+.05;step=0;timer=setInterval(sched,25); }

/* ===== PADS ===== */
const padsEl=$('#pads'),stepsEl=$('#steps'),padEls=[];
const stepEls=Array.from({length:16},()=>{const s=document.createElement('span');stepsEl.appendChild(s);return s});
TOUR.forEach((p,i)=>{
  const b=document.createElement('button');b.className='pad';b.style.setProperty('--c',p.col);b.setAttribute('aria-pressed','false');
  b.innerHTML=`<span class="tag">${i+1} · ${p.n}</span><span class="date">${p.d}</span><span class="city">${p.c}</span><span class="venue">${p.v}</span>`;
  b.addEventListener('click',()=>toggle(i));
  padsEl.appendChild(b);padEls.push(b);
});
function toggle(i){
  init();on[i]=!on[i];
  padEls[i].setAttribute('aria-pressed',on[i]);
  $('#lay').textContent=on.filter(Boolean).length;
  if(on[i]){VOICES[i](ac.currentTime+.01);flash(i)}
  if(on.some(Boolean))startSeq();
  if(navigator.vibrate)navigator.vibrate(12);
}
function flash(i){padEls[i].classList.add('hit');setTimeout(()=>padEls[i].classList.remove('hit'),90)}
addEventListener('keydown',e=>{const n=+e.key;if(n>=1&&n<=6&&!e.repeat&&!e.metaKey&&!e.ctrlKey)toggle(n-1)});
$('#tempo').addEventListener('input',e=>{bpm=+e.target.value;$('#bpmv').textContent=bpm});

/* ===== JOG WHEELS: spin + scratch ===== */
const wheels=[$('#j0'),$('#j1')].map(el=>({el,a:Math.random()*360,v:200,drag:false,last:0,lt:0,sc:null}));
const TAU=Math.PI*2;
function scratchOn(){init();const s=ac.createBufferSource();s.buffer=nb;s.loop=true;
  const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=2;f.frequency.value=600;
  const g=ac.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(master);s.start();return{s,f,g}}
wheels.forEach(w=>{
  const ang=e=>{const r=w.el.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)};
  w.el.addEventListener('pointerdown',e=>{w.drag=true;w.el.setPointerCapture(e.pointerId);w.last=ang(e);w.lt=performance.now();w.sc=scratchOn()});
  w.el.addEventListener('pointermove',e=>{
    if(!w.drag)return;const a=ang(e),now=performance.now();
    let d=a-w.last;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;
    const dt=Math.max(1,now-w.lt)/1000,deg=d*180/Math.PI;
    w.a+=deg;w.v=w.v*.6+(deg/dt)*.4;w.last=a;w.lt=now;
    const rev=Math.abs(w.v)/360,t=ac.currentTime;
    w.sc.g.gain.setTargetAtTime(Math.min(rev*.25,.6),t,.02);
    w.sc.f.frequency.setTargetAtTime(500+rev*1500,t,.02);
    beat=Math.max(beat,Math.min(rev*.1,.4));
  });
  const end=()=>{if(!w.drag)return;w.drag=false;if(w.sc){w.sc.g.gain.setTargetAtTime(0,ac.currentTime,.03);w.sc.s.stop(ac.currentTime+.2);w.sc=null}};
  w.el.addEventListener('pointerup',end);w.el.addEventListener('pointercancel',end);
});

/* ===== HERO: seamless 8-second loop (lasers + haze move, the crowd stays still) ===== */
const cv=$('#cv'),cx=cv.getContext('2d'),T=8,W0=TAU/T;
let W,H,crowd=[];
function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647}
function resize(){
  const dpr=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
  const r=rng(42);crowd=[];
  for(let row=0;row<4;row++){const sz=H*(.05+row*.018),n=Math.ceil(W/(sz*1.1))+2;
    for(let i=0;i<n;i++)crowd.push({row,x:(i-.5)*sz*1.1+r()*sz*.4,y:H*(.80+row*.06)+r()*sz*.2,s:sz*(.85+r()*.3),arm:r()>.45});}
}
addEventListener('resize',resize);resize();
const LC=TOUR.map(p=>p.col);
function frame(ms){
  const t=(ms/1000)%T;
  cx.globalCompositeOperation='source-over';
  const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#07070c');g.addColorStop(1,'#1a1020');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  cx.globalCompositeOperation='lighter';
  for(let i=0;i<7;i++){
    const ox=W*(i+.5)/7,a=Math.PI/2+.65*Math.sin(W0*(1+i%2)*t+i*1.3),L=H*1.3;
    cx.strokeStyle=LC[i%6];
    cx.globalAlpha=.07+beat*.1;cx.lineWidth=40+beat*30;cx.beginPath();cx.moveTo(ox,-10);cx.lineTo(ox+Math.cos(a)*L,Math.sin(a)*L);cx.stroke();
    cx.globalAlpha=.35+beat*.4;cx.lineWidth=2+beat*2;cx.stroke();
  }
  const hz=cx.createRadialGradient(W/2,H*.85,0,W/2,H*.85,W*.6);hz.addColorStop(0,LC[Math.floor(t/T*6)%6]);hz.addColorStop(1,'transparent');
  cx.globalAlpha=.12+.05*Math.sin(W0*t)+beat*.15;cx.fillStyle=hz;cx.fillRect(0,0,W,H);
  cx.globalCompositeOperation='source-over';cx.globalAlpha=1;
  /* STILL crowd: fixed positions, fixed raised arms, no motion */
  for(const p of crowd){
    const x=p.x,y=p.y,c=28-p.row*7;
    cx.fillStyle=`rgb(${c},${c-4},${c+4})`;cx.strokeStyle=cx.fillStyle;cx.lineCap='round';
    if(p.arm){cx.lineWidth=p.s*.16;cx.beginPath();cx.moveTo(x+p.s*.3,y+p.s*.2);cx.lineTo(x+p.s*.55,y-p.s*.9);cx.stroke()}
    cx.beginPath();cx.arc(x,y-p.s*.55,p.s*.3,0,TAU);cx.fill();
    cx.beginPath();cx.ellipse(x,y+p.s*.5,p.s*.55,p.s*.8,0,0,TAU);cx.fill();
  }
  if(beat>.05){cx.fillStyle=`rgba(255,255,255,${beat*.07})`;cx.fillRect(0,0,W,H)}
}
/* optional real video, two copies crossfading so the loop never jumps */
if(VIDEO_SRC){
  cv.style.display='none';
  const vs=[0,1].map(()=>{const v=document.createElement('video');v.src=VIDEO_SRC;v.muted=true;v.playsInline=true;v.preload='auto';v.className='bgv';$('#hero').prepend(v);return v});
  let a=0;vs[0].style.opacity=1;vs[0].play();const XF=1.2;
  setInterval(()=>{const v=vs[a];if(v.duration&&v.duration-v.currentTime<XF){const b=1-a;vs[b].currentTime=0;vs[b].play();vs[b].style.opacity=1;v.style.opacity=0;a=b;setTimeout(()=>v.pause(),XF*1000)}},100);
}

/* ===== MAIN LOOP ===== */
const tix=$('#tix'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let prev=performance.now();
function loop(now){
  const dt=Math.min((now-prev)/1000,.1);prev=now;
  beat=Math.max(0,beat-dt*4);
  const base=200*bpm/124;
  wheels.forEach(w=>{ if(!w.drag){ w.v+=(base-w.v)*Math.min(dt*2.5,1); w.a+=w.v*dt*(reduce?0:1) } w.el.style.transform=`rotate(${w.a}deg)`; });
  if(!VIDEO_SRC&&!(reduce&&now>1000))frame(now);
  tix.style.transform=`scale(${1+beat*.07})`;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);