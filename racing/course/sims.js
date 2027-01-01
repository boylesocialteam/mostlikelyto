// The race simulations. Each race type has SIMS numbered scripts, and the same number always gives the same race.
// A script decides how the race unfolds and how close the finish is. It is written by finishing position, so it can never change who wins.
export const SIMS=1000;
const {sin,cos,abs,min,max,floor,PI,round}=Math;
export function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return h>>>0}
export function rng(a){a>>>=0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const FINISHES=['photo','neck','half','clear','easy','blanket','two clear'];
export const PACES=['made all','held up','duel','runaway','crawl','strong gallop','open','mid-race move'];
const cache=new Map();
export function script(id,type,n){
  n=((round(n)-1)%SIMS+SIMS)%SIMS+1;const key=id+n;if(cache.has(key))return cache.get(key);
  const r=rng(hash(id+'/'+n)),u=(a,b)=>a+(b-a)*r(),jump=type.kind!=='flat',G=type.gap,pick=(L,W)=>{let k=r()*W.reduce((a,b)=>a+b);for(let i=0;i<L.length;i++)if((k-=W[i])<0)return L[i];return L[0]};
  // ---- the finish: seconds between each horse and the one ahead of it
  const finish=pick(FINISHES,jump?[.10,.13,.17,.24,.16,.10,.10]:[.17,.20,.20,.16,.07,.13,.07]);
  const first={photo:[.008,.035],neck:[.04,.075],half:[.08,.16],clear:[.18,.42],easy:[.5,jump?1.25:.8],blanket:[.02,.09],'two clear':[.03,.14]}[finish];
  const gaps=[0,u(...first)];for(let i=2;i<8;i++)gaps.push(finish==='blanket'&&i<6?u(.02,.10):finish==='two clear'&&i===2?u(.45,.85)*G:u(.045,.36)*G*(i>5?1.25:1));
  const cap=jump?5.2:3.1,tot=gaps.reduce((a,b)=>a+b);if(tot>cap)for(let i=1;i<8;i++)gaps[i]*=cap/tot;
  // ---- the race: how far each horse runs ahead of (or behind) an even pace, as a sum of smooth waves
  // k1 > 0 races up with the pace, k2 < 0 comes late, k3 to k5 are moves and lulls along the way
  const pace=pick(PACES,[.10,.16,.12,.09,.10,.12,.18,.13]),S=jump?1.3:1,w=[];
  for(let i=0;i<8;i++)w.push([u(-6,6),u(-3.5,3.5),u(-2.2,2.2),u(-1.6,1.6),u(-1,1)]);
  const set=(i,a,b,c)=>{w[i][0]=a;if(b!==undefined)w[i][1]=b;if(c!==undefined)w[i][2]=c},other=1+floor(r()*2),back=3+floor(r()*5);
  if(pace==='made all')set(0,u(7,11),u(-1,2),u(-1,1));
  if(pace==='held up'){set(0,u(-11,-7),u(-4,-1));set(1+floor(r()*7),u(6,10),u(1,4))}
  if(pace==='duel'){const a=r()<.5?0:back;set(a,u(6,9),u(-1,1.5),u(-1.6,1.6));set(other,w[a][0]+u(-1,1),u(-1,1.5),-w[a][2])}
  if(pace==='runaway'){set(back,u(11,14),u(2.5,5),u(-1,1.5));if(r()<.5)set(0,u(-6,-1),u(-5,-2))}
  if(pace==='crawl')for(const q of w)for(let k=0;k<5;k++)q[k]*=.42;
  if(pace==='strong gallop'){const o=[...w.keys()];for(let i=o.length-1;i>0;i--){const j=floor(r()*(i+1));[o[i],o[j]]=[o[j],o[i]]}o.forEach((i,k)=>{w[i][0]=(3.5-k)*3.1+u(-1,1)})}
  if(pace==='mid-race move')set(back,u(-3,2),u(-1,1),u(-6,-4.5));
  for(const q of w)for(let k=0;k<5;k++)q[k]*=S;
  // the winning distances open up late, as they do in life, instead of growing steadily from the start (sine series of q - q^3)
  const v0=(type.run+12)/type.sec;let behind=0;w.forEach((q,i)=>{behind+=gaps[i];for(let k=1;k<=5;k++)q[k-1]+=behind*v0*.92*12*(k%2?1:-1)/(k*PI)**3});
  // keep every move within what a galloping horse can do: at most limit m/s faster or slower than even pace
  const limit=jump?1.75:2.15;for(const q of w){let v=0;for(let t=0;t<=60;t++){let s=0;for(let k=0;k<5;k++)s+=q[k]*(k+1)*PI*cos((k+1)*PI*t/60);v=max(v,abs(s)/type.sec)}if(v>limit)for(let k=0;k<5;k++)q[k]*=limit/v}
  // ---- where each runner starts across the course
  const draw=[0,1,2,3,4,5,6,7];for(let i=7;i>0;i--){const j=floor(r()*(i+1));[draw[i],draw[j]]=[draw[j],draw[i]]}
  const S0={n,finish,pace,gaps,waves:w,draw,shot:floor(r()*3)};cache.set(key,S0);return S0;
}
