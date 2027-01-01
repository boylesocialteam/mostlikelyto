// Original course effects. Cached mono transients are positioned on the existing race bus.
export function effect(kind,sr){
 const d=new Float32Array(Math.floor(sr*(kind==='applause'?2.9:.68)))
 let state=931
 const noise=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2147483648-1)
 function hit(at,duration,freq,volume,colour){
  let low=0
  for(let i=0,j=Math.floor(sr*at);i<duration*sr&&j<d.length;i++,j++){
   const t=i/sr
   low+=colour*(noise()-low)
   d[j]+=volume*Math.min(1,t*1500)*Math.exp(-6*t/duration)*(low+.29*Math.sin(6.2831853*freq*t))
  }
 }
 if(kind==='gate'){
  for(let k=0;k<8;k++){
   const t=.022+.038*noise()*.48
   hit(t,.16,625+172*noise(),.37,.93)
   hit(.19+t,.31,175+43*noise(),.5,.26)
   hit(.21+t,.4,1750+300*noise(),.11,.45)
  }
 }else if(kind==='tape'){
  hit(0,.12,1170,.54,.81);hit(.025,.33,103,.56,.28);hit(.18,.12,362,.26,.75)
 }else if(kind==='brush'){
  for(let i=0;i<15;i++)hit(i*.012,.15,230+90*noise(),.14,.71)
  hit(.23,.31,82,.63,.12);hit(.31,.22,125,.46,.18)
 }else if(kind==='applause'){
  for(let i=0;i<760;i++){
   const t=(noise()+1)*1.34
   hit(t,.043+.018*noise(),740+350*noise(),.22*Math.sin(Math.PI*t/2.68),.7)
  }
 }
 const peak=d.reduce((m,x)=>Math.max(m,Math.abs(x)),.001)
 return d.map(x=>x*.86/peak)
}
export function crowdLift(race,t){
 const runIn=Math.max(0,Math.min(1,(t-race.base+12)/12))
 const gap=Math.abs(race.order[0].x-race.order[1].x)
 return runIn*(1+.48*Math.max(0,1-gap/4))
}
const cache=new Map()
let raceId=-1,last=-1,front=-Infinity,applauded=false
export function ambience(ctx,bus,state,race,live){
 if(!ctx||!bus||!state.unlocked)return
 if(raceId!==race.serial){raceId=race.serial;last=-1;front=-Infinity;applauded=false}
 const t=state.time
 function fire(kind,level,pan=0){
  if(document.hidden||state.muted||state.paused||ctx.state!=='running')return
  const key=kind+ctx.sampleRate
  if(!cache.has(key)){
   const samples=effect(kind,ctx.sampleRate),b=ctx.createBuffer(1,samples.length,ctx.sampleRate)
   b.copyToChannel(samples,0);cache.set(key,b)
  }
  const s=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner()
  s.buffer=cache.get(key);g.gain.value=level*(ctx.currentTime<state.speakUntil?.63:1)
  p.pan.value=pan;s.connect(g).connect(p).connect(bus);s.start()
 }
 if(state.state==='results'&&!applauded&&t<1){fire('applause',.26);applauded=true}
 if(!live)return
 if(last<0&&t<.32)fire(race.type.kind==='flat'?'gate':'tape',.53)
 if(last>=0&&t>last&&t-last<.35){
  for(const fence of race.type.jumps){
   const leader=race.order[0]
   if(leader.x>=fence&&front<fence){

    const [x,,scale]=state.project(fence,1,0)
    fire('brush',.18*Math.max(.4,Math.min(1.25,scale/80)),Math.max(-1,Math.min(1,x/800-1)))
   }
  }
  if(last<race.base&&t>=race.base)fire('applause',.16)
 }
 front=race.order[0].x;last=t
}
