import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

// Run the real frame loop without a GPU. Capture only the visible runner and walk position.
const app=fs.readFileSync(new URL('../tv/racing/app.js',import.meta.url),'utf8')
function slice(a,b){
  const start=app.indexOf(a),end=app.indexOf(b,start)
  assert.ok(start>=0 && end>start)
  return app.slice(start,end)
}
const code=slice('var mt0=1/60;', 'lt("go").onclick=')+
  slice('function ge(D,N,H){','function _e()')+
  slice('function qM({','function YM()')
function simulate(hz,duration,since=0,stall=false){
  let time=0, runner={i:0}, back=0, repeated=0, worst=0, prev
  const noop=()=>{}
  const env={ji:Math.max,ps:Math.min,et:'intro',Ji:['mile'],Pt:null,ar:{},ai:null,Js:noop,
    zn:(mode,t)=>{env.et=mode;env.ut=t},performance:{now:()=>time},Date:{now:()=>Math.floor(time)},
    en:{},ri:false,cu:null,Eg:'',Sg:0,ut:0,requestAnimationFrame:noop,WM:noop,XM:noop,
    Zc:728,C:noop,Ie:noop,Zn:Math.sin,js:x=>x,Yf:()=>env.ge(runner,env.ut,false)}
  vm.runInNewContext(code,env)
  const start={id:'preview-test',since:-since}
  assert.equal(env.qM(start),true)
  for(let frame=0;frame<=hz*duration;frame++){
    time=frame*1000/hz
    if(stall && time>1000 && time<2300)continue
    if(frame%10===0)env.qM(start)
    env.Rg(time)
    const t=(time+since)/1000, shot=Math.floor(t/5)
    if(prev && prev.shot===shot){
      const dx=runner.x-prev.x
      if(dx<0)back++
      if(dx===0)repeated++
    }
    worst=Math.max(worst,Math.abs(env.ut-t))
    prev={x:runner.x,shot}
  }
  return {back,repeated,worst}
}
for(const hz of [24,30,50,60,90,120])test('90s betting parade at '+hz+' Hz',()=>{
  const result=simulate(hz,90)
  assert.deepEqual(result,{back:0,repeated:0,worst:0})
})
test('joining late and resuming after a rendering stall',()=>{
  assert.deepEqual(simulate(60,10,34125,true),{back:0,repeated:0,worst:0})
})

const transitionCode=code+slice('function Ig({','function qM({')+slice('function VM(i){','var Vf=')
function checkHandover(hz,elapsed,late=false) {
  let time=elapsed, last, backwards=0, calls=0, frames=0, racing=0
  const noop=()=>{},startAt=elapsed+5000
  const env={ji:Math.max,ps:Math.min,lr:Math.floor,et:'intro',Ji:['mile'],Pt:null,ar:{},ai:null,
    Js:noop, Pa:noop, Qc:noop, Zi:{}, Ia:noop, Cg:noop, hs:noop,or:noop,Ea:noop,zf:()=>calls++,
    zn:(mode,t)=>{env.et=mode;env.ut=t},performance:{now:()=>time},Date:{now:()=>Math.floor(time)},
    ae:{type:{name:'Mile'},field:Array.from({length:8},(_,i)=>({i})),resultsAt:60},
    en:{parade:(horse,t)=>{env.ge(horse,t,false);if(last?.i===horse.i && horse.x<=last.x) backwards++
      last={i:horse.i,x:horse.x};frames++}},
    ri:false,cu:null,Eg:'',Sg:0,ut:0,requestAnimationFrame:noop,WM:noop,XM:noop,
    Zc:728,C:noop,Ie:noop,Zn:Math.sin,js:x=>x,Yf:()=>racing++}
  vm.runInNewContext(transitionCode,env)
  const id='meeting/1/G3'
  if(!late){
    env.qM({id,since:0})
    env.en.parade(env.ae.field[Math.floor(elapsed/5000)%8],elapsed/1000,false)
  } else time+=3100
  assert.equal(env.Ig({id,startAt,order:[1,2,3,4,5,6,7,8]}),true)
  const base=time
  for(let frame=1;frame<5*hz;frame++){
    time=base+frame*1000/hz
    if(time>=startAt)break
    env.Rg(time)
  }
  assert.ok(frames>hz)
  assert.equal(calls,1)
  assert.equal(racing,0)
  time=startAt
  env.Rg(time)
  assert.equal(racing,1)
  assert.equal(backwards,0)
}
for (const hz of [24,30,50,60,90,120]) test('forward walk through betting close at '+hz+' Hz',()=>{
  checkHandover(hz,18327)
  checkHandover(hz,34125)
  checkHandover(hz,45000,true)
})
