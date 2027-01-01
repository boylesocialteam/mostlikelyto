// Race logic. The finishing order is fixed before the start and rendering can never alter it.
// V2.3 added race types, distances and fences. V2.4 adds real horse names, varied prices and the numbered simulations in sims.js.
import {runners} from './runners.js';import {script,hash,rng,SIMS} from './sims.js?v=9140';import {ride} from './connections.js?v=9110';import {FLAT,JUMP,FLAT_BY,JUMP_BY} from './horses.js?v=9110';
const {sin,cos,exp,PI,min,max,floor}=Math,T=2*PI;
const cl=x=>min(1,max(0,x));export const smooth=x=>cl(x)**2*(3-2*cl(x));export {SIMS,script};
// sec = winning time. run = metres actually galloped on screen; f = the race's official distance in furlongs, used for every graphic.
export const TYPES={
 sprint:{name:'KINGSWOOD DASH',label:'Flat Sprint',kind:'flat',dist:'5F',f:5,sec:30,run:520,round:false,jumps:[],gap:.85},
 mile:{name:'KINGSWOOD MILE',label:'Flat Mile',kind:'flat',dist:'1M',f:8,sec:45,run:782,round:false,jumps:[],gap:1},
 stayers:{name:"KINGSWOOD STAYERS' CUP",label:'Flat Stayers',kind:'flat',dist:'1M 4F',f:12,sec:60,run:1040,round:true,jumps:[],gap:1.15},
 hurdles:{name:'GAME NIGHT HURDLE',label:'Hurdles',kind:'hurdle',dist:'2M',f:16,sec:75,run:1100,round:true,jumps:[-195,-75,45,155,505,662],gap:1.35},
 chase:{name:'KINGSWOOD CHASE',label:'Steeplechase',kind:'chase',dist:'3M',f:24,sec:90,run:1330,round:true,jumps:[-215,-118,-21,76,172,490,574,658],gap:1.6},
 national:{name:'KINGSWOOD NATIONAL',label:'National',kind:'national',dist:'4M 2F',f:34,sec:120,run:1640,round:true,jumps:[-490,-392,-296,-204,-110,-16,78,172,312,494,592],gap:1.9}
};
export const race={field:[],order:[],results:[],replayAt:0,resultsAt:0,id:'mile',type:TYPES.mile,base:45,start:18,sim:1};
// ---- the racecard: names, prices and form. The same id and race type always give the same card, so phones and the TV agree.
const BOOKS=['5/4 4/1 11/2 7/1 10/1 14/1 20/1 33/1','2/1 3/1 6/1 8/1 10/1 12/1 16/1 25/1','5/2 4/1 9/2 7/1 8/1 12/1 14/1 20/1','3/1 7/2 5/1 6/1 8/1 10/1 12/1 16/1','4/1 9/2 5/1 6/1 7/1 8/1 10/1 12/1','6/4 5/2 6/1 10/1 12/1 16/1 25/1 40/1','EVS 9/2 6/1 8/1 14/1 16/1 25/1 50/1','3/1 4/1 9/2 5/1 7/1 8/1 10/1 12/1','11/4 10/3 5/1 13/2 9/1 11/1 14/1 18/1','7/4 11/4 13/2 9/1 11/1 14/1 20/1 28/1'].map(b=>b.split(' '));
export const price=o=>{if(o==='EVS')return 1;const [a,b]=o.split('/').map(Number);return a/b};
const grounds=['Good','Good to soft','Soft']
const fixtures={
 mixed:['Kingswood Festival','Champions Day','The Gold Cup Meeting'],
 flat:['Summer Stakes','The Mile Festival','Champions Day'],
 jumps:['Winter Festival','National Day','The Jump Festival'],
 quick:['Friday Night Racing','The Speed Series','Sprint Saturday']
}
export function meeting(sid,mode='mixed'){
 const index=hash(sid+'|meeting')%3
 return {name:fixtures[mode][index],going:grounds[hash(sid+'|turf')%3],colour:['#ffc54b','#5ce3da','#ffa39b'][index]}
}
// Abilities persist for each name. Today's race history is fictional and seeded by the card.
export function rating(h,Y,going){
 const long=Math.min(1,(Y.f-5)/24), jumping=Y.kind!=='flat'
 const ability=(1-long)*h.speed+long*h.stamina
 const fit=ability*(jumping ? .65 : 1)+(jumping ? .35*h.jumping : 0)
 const form=[...h.form].reduce((a,x,i)=>a+(i+1)*('12345678'.includes(x)?(9-Number(x))/8:0),0)/15
 return 0.51*fit+0.34*form+0.1*(1-Math.abs(grounds.indexOf(going)-h.surface)/2)+0.05*h.consistency
}
// The quality of the race, 1 (best) to 5. A race id ending /G1 to /G5 sets it, so the phones, the TV and the 3D course all agree.
// from: how many runners come from each list of names. lift: how good their recent form is. class: how good the horses are.
export const GRADES={
 1:{from:[75,14,4,7],lift:.35,class:.45,say:'The best around. Winners and placed horses everywhere.',form:'11213'},
 2:{from:[38,38,10,14],lift:.22,class:.32,say:'High class, with most in good form.',form:'23142'},
 3:{from:[10,46,24,20],lift:.07,class:.2,say:'A fair mix of ups and downs.',form:'42635'},
 4:{from:[0,38,34,28],lift:-.09,class:.08,say:'Everyday runners. A good run is a rarity.',form:'67385'},
 5:{from:[0,26,42,32],lift:-.25,class:0,say:'The also-rans. Good luck finding a winner.',form:'80P97'}
}
export const gradeOf=key=>+(/\/G([1-5])$/.exec(key)?.[1]??0)
// At most one runner in a race may have one of these in its name. Capitals don't matter. Add or remove names between the bars.
const ONCE=/phil|louise|chloe|mick|mary/i
const enter=(used,name)=>{if(!ONCE.test(name)||![...used].some(n=>ONCE.test(n)))used.add(name)}
function dealt(by,grade,r){ // eight names, weighted by the grade
 const used=new Set(),W=GRADES[grade].from
 while(used.size<8){let k=r()*100,i=0;while(i<3&&(k-=W[i])>=0)i++;enter(used,by[i][floor(r()*by[i].length)])}
 return used
}
// The host deals once. Store eight two-digit base-36 roster indices per race.
// The compact draw travels in the race ID to the embedded course and to history.
export function dealMeeting(seed,types,grade,previous=[]){
 const used=new Set(),recent=new Set(previous),random=rng(hash(seed+'|fields'))
 const draws=types.map(id=>{
  const flat=TYPES[id].kind==='flat',pool=flat?FLAT:JUMP,groups=flat?FLAT_BY:JUMP_BY
  const field=[]
  for(let j=0;j<8;j++){
   const special=field.some(n=>ONCE.test(n))
   const eligible=n=>!used.has(n)&&(!special||!ONCE.test(n))
   const lists=groups.map(group=>group.filter(n=>eligible(n)&&!recent.has(n)))
   const weights=GRADES[grade].from.map((w,i)=>lists[i].length?w:0)
   let total=weights.reduce((a,b)=>a+b),pick=random()*total
   let choices=lists[weights.findIndex(w=>(pick-=w)<0)]
   if(!choices) choices=lists.flat()
   if(!choices.length) choices=pool.filter(eligible)
   const name=choices[floor(random()*choices.length)]
   field.push(name);used.add(name)
  }
  return field.map(n=>pool.indexOf(n).toString(36).padStart(2,'0')).join('')
 })
 return {draws,recent:[...used]}
}
export function card(key,id='mile'){
 const grade=gradeOf(key),Q=GRADES[grade]
 const Y=TYPES[id]||TYPES.mile,r=rng(hash(key+'|card|'+id)),pool=Y.kind==='flat'?FLAT:JUMP,draw=/\/D([a-z0-9]{16})\/G/.exec(key),used=draw?new Set(draw[1].match(/../g).map(s=>pool[parseInt(s,36)])):Q?dealt(Y.kind==='flat'?FLAT_BY:JUMP_BY,grade,r):new Set()
 while(used.size<8)enter(used,pool[floor(r()*pool.length)])
 const odds=BOOKS[floor(r()*BOOKS.length)].slice().sort((a,b)=>price(a)-price(b))
 const going=meeting(key.split('/')[0]).going
 const field=[...used].map((name,i)=>{
  const a=rng(hash('ability|'+name)),able=()=>Q?Q.class+.55*a():a(), speed=able(),stamina=able(),jumping=able(),consistency=able(),surface=floor(a()*3)
  const flat=Y.kind==='flat', long=Y.f>=12
  let form=''
  for(let j=0;j<5;j++){
   const distance=r(), base=distance*stamina+(1-distance)*speed
   const run=(flat?base:base*.65+jumping*.35)+(r()-.5)*(.95-.55*consistency)
   if(!Q)form+=!flat&&r()<.15*(1-jumping)?'PFU'[floor(r()*3)]:String(max(1,min(8,1+floor(8*(1-run)))))
   else{ // graded races: finishing places centred on the class of the race. 0 means tenth or worse.
    const place=floor(1+8*(.5-Q.lift-(run-Q.class-.275)*.75+(r()+r()-1)*.42))
    form+=!flat&&r()<.04+.035*grade*(1.15-jumping)?'PFU'[floor(r()*3)]:place>9?'0':String(max(1,place))
   }
  }
  const style=hash('running-style|'+name)%5
  const h={number:i+1,name,style,styleName:['Front runner','Prominent','Midfield','Held up','Late closer'][style],speed,stamina,jumping,consistency,surface,form}
  h.rating=rating(h,Y,going)
  h.note=!flat&&jumping>.78?'Jumps well':long&&stamina>.74?'Stayer':!long&&speed>.74?'Speed':grounds[surface]===going?'Ground suits':consistency>.75?'Consistent':''
  return h
 })
 // Rank against the same eight prices on every device. Only the lock determines the result.
 field.slice().sort((a,b)=>b.rating-a.rating||a.number-b.number).forEach((h,i)=>h.odds=odds[i])
 return ride(field,Y.kind==='flat'?'flat':'jump',rng(hash(key+'|riders')))
}
// seconds from the off to the result card, for whoever is running the clock
export const length=(id,sim)=>TYPES[id].sec+script(id,TYPES[id],sim).gaps.reduce((a,b)=>a+b)+6.45;
export function prepare(key,finish,id='mile',{sim,runners:custom}={}){
 const Y=TYPES[id]||TYPES.mile;race.id=TYPES[id]?id:'mile';race.type=Y;race.base=Y.sec;race.start=800-Y.run;race.speed=(Y.run+12)/Y.sec;race.serial=(race.serial||0)+1;
 const r=rng(hash(key+'|race')),C=card(key,race.id),S=script(race.id,Y,sim??1+hash(key+'|sim')%SIMS);race.sim=S.n;race.script=S;
 race.field=runners.map((h,i)=>({...h,...C[i],...(custom?.[i]||{}),i,score:Math.log(r()+1e-12)*(price(C[i].odds)+1),phase:r()*T,lane:r()}));
 race.results=finish?finish.map(n=>race.field[n-1]):race.field.slice().sort((a,b)=>b.score-a.score);   // chance of winning follows the price
 let sec=Y.sec;race.results.forEach((h,i)=>{sec+=S.gaps[i];h.finish=sec;h.w=S.waves[i];h.d=S.draw[i];let s=0;for(let k=0;k<5;k++)s+=h.w[k]*(k+1)*PI*cos((k+1)*PI);h.exit=s/sec});
 race.replayAt=sec+1.25;race.resultsAt=race.replayAt+5.2;race.plan=null;
}
const defaultRace=race
// Per-horse tendencies are simulated. All offsets vanish before the line.
export function movement(h,t,course){
 const q=min(1,t/h.finish),x=PI*q
 const early=(2-h.style)*1.65*sin(x)*(1+.45*cos(x))
 const drive=h.style===4?1.65*sin(2*x)*sin(x):0
 let shift=(early+drive)*smooth(t/4)
 // One occasional imperfect landing costs momentum, followed by gradual recovery.
 if(course.type.jumps.length && h.lane < .28){
  const jumps=course.type.jumps
  const fence=jumps[floor(h.phase/T*jumps.length)]
  const delta=t-(fence-course.start+12)*h.finish/(course.type.run+12)
  if(delta>0&&delta<5)shift-=(1.3-.5*h.jumping)*smooth(delta/1.35)*(1-smooth((delta-1.35)/3.65))
 }
 return shift*smooth((h.finish-t)/3)
}
export function position(h,t,race=defaultRace){
 const q=min(1,t/h.finish),v=(race.type.run+12)/h.finish;let d=0;for(let k=0;k<5;k++)d+=h.w[k]*sin((k+1)*PI*q);
 if(t>h.finish)return 800+race.speed*(t-h.finish) // same run-out pace preserves the order across the line
 return race.start+v*t-12*(1-exp(-v*t/12))+d*smooth(t/3)+movement(h,t,race)
}
export function locate(t,race=defaultRace){
 // on the round course the field moves across to save ground on the inside rail
 const k=race.type.round?smooth(t/9):0;
 for(const h of race.field)h.x=position(h,t,race)
 // Move into space when clear. Fade back to the lane before drawing alongside.
 for(const h of race.field){
  const lane=h.d-3.5,move=smooth((t-1)/5)
  let gap=12
  for(const other of race.field)if(other!==h&&Math.abs(h.d-other.d)===1)gap=min(gap,Math.abs(h.x-other.x))
  const room=smooth((gap-3)/7)
  h.z=lane*(1.32-.23*k)+1.7*k+move*(.09*sin(.73*t+h.phase)+room*(.42*sin(.32*t+h.phase)-lane*.13))
 }
 race.order=race.field.slice().sort((a,b)=>b.x-a.x)
}
// moment a runner's nose reaches a point on the course
export function arrive(h,x){let a=0,b=h.finish+8;for(let i=0;i<34;i++){const m=(a+b)/2;position(h,m)<x?a=m:b=m}return (a+b)/2}
// official distance left, the way a racecard writes it
export const furlongs=left=>max(0,left)/race.type.run*race.type.f;
export function distance(f){if(f<1){const y=max(0,Math.round(f*22)*10);return y+'Y'}const n=floor(f+.001),m=floor(n/8),r=n%8;return [m?m+'M':'',r?r+'F':''].filter(Boolean).join(' ')}
