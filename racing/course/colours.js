import {kit} from './wardrobe.js?v=9130'
const T=Math.PI*2,INK='#151c2e'
export const outfit=h=>kit[h?.name]||['394565.ffffff.sash','ffffff','394565']
export const baseColour=h=>'#'+outfit(h)[0].split('.')[0].replace('#','')
export function numberInk(h){
 const rgb=baseColour(h).slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.22?'#10182c':'#fff'
}
// Each panel is encoded as base.accent.motif. Paint in local coordinates on both canvases.
function panel(c,s,x,y,w,h,wrap=false){
 const [bg,fg,m]=s.split('.')
 c.save();c.translate(x,y);c.scale(w,h);c.beginPath();c.rect(0,0,1,1);c.clip()
 c.fillStyle='#'+bg;c.fillRect(0,0,1,1)
 if(!m){c.restore();return}
 c.fillStyle=c.strokeStyle='#'+fg;c.lineJoin='miter';c.lineCap='butt'
 const box=(...v)=>c.fillRect(...v)
 const line=(width,...v)=>{c.beginPath();for(const p of v)c.lineTo(...p);c.lineWidth=width;c.stroke()}
 function mark(x,y,r,k){
  c.beginPath()
  if(k==='star')for(let i=0;i<10;i++){let a=i*T/10-T/4,d=r*(i%2?.42:1);c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}
  else if(k==='diamond'){c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y)}
  else c.ellipse(x,y,r,r*.85,0,0,T)
  c.closePath();c.fill()
 }
 switch(m){
 case 'diabolo':for(const k of [0,1]){c.beginPath();c.moveTo(0,k);c.lineTo(1,k);c.lineTo(.5,.5);c.fill()}break
 case 'box':c.lineWidth=.085;c.strokeRect(.19,.19,.62,.62);break
 case 'triangle':c.beginPath();c.moveTo(.12,.2);c.lineTo(.88,.2);c.lineTo(.5,.85);c.fill();break
 case 'lorraine':box(.44,.09,.12,.82);box(.21,.27,.58,.11);box(.14,.5,.72,.11);break
 case 'triple':for(let j=0;j<3;j++)mark(.24+j*.26,.47,.145,'diamond');break
 case 'hoops':for(let i=0;i<3;i++)box(0,(1.45+2*i)/7,1,1/7);break
 case 'bands':for(let i=0;i<3;i++)box(0,.33+.21*i,1,.105);break
 case 'armlets':box(0,.34,1,.1);box(0,.55,1,.1);break
 case 'armlet':case 'hoop':box(0,.39,1,.21);break
 case 'stripes':for(let i=0;i<4;i++)box((i+.5)/4,0,.125,1);break
 case 'stripe':box(.38,0,.24,1);break
 case 'check':case 'quartered':{const n=m==='check'?6:2;for(let i=0;i<n;i++)for(let j=0;j<n;j++)if((i+j)%2)box(i/n,j/n,1/n+.001,1/n+.001);break}
 case 'halved':box(.5,0,.5,1);break
 case 'sash':line(.17,[-.1,1.08],[1.1,-.08]);break
 case 'belts':line(.13,[-.1,1.08],[1.1,-.08]);line(.13,[-.1,-.08],[1.1,1.08]);break
 case 'cross':box(.4,0,.2,1);box(0,.4,1,.2);break
 case 'brace':box(.18,0,.12,1);box(.7,0,.12,1);break
 case 'seams':for(let i of [.1,.49,.88])box(i,0,.035,1);break
 case 'epaulets':line(.13,[0,.23],[.33,.04]);line(.13,[.67,.04],[1,.23]);break
 case 'chevron':case 'chevrons':for(let v of m==='chevron'?[.28]:[.01,.34,.67])line(.13,[-.1,v],[.5,v+.3],[1.1,v]);break
 case 'diamond':case 'star':case 'disc':{
 const N=wrap?4:1;for(let i=0;i<N;i++)mark((i+.5)/N,.48,wrap?.125:.34,m);break}
 case 'diamonds':case 'stars':case 'spots':case 'dotted':{
 const N=wrap?8:4
 for(let j=0;j<5;j++)for(let i=0;i<=N;i++)mark((i+(j%2?.5:0))/N,(j+.5)/5,(m==='diamonds'? .55:.34)/N,m==='diamonds'?'diamond':m==='stars'?'star':'disc')
 break}
 case 'band':box(0,.68,1,.18);break
 case 'panel':box(.18,0,.64,1);break
 case 'cuffs':box(0,.8,1,.2);break
 case 'triangles':for(let i=0;i<5;i++){c.beginPath();c.moveTo(i/5,0);c.lineTo((i+1)/5,0);c.lineTo((i+.5)/5,1);c.fill()}break
 }
 c.restore()
}
export function texture(h,jacket,helmet){
 const [body,arm,hat]=outfit(h)
 const c=jacket.getContext('2d')
 c.fillStyle='#'+body.split('.')[0];c.fillRect(0,0,1024,1024)
 panel(c,body,0,0,1024,640)
 panel(c,arm,0,650,1024,374,true)
 panel(helmet.getContext('2d'),hat,0,0,1024,512,true)
}
const body=()=>{const p=new Path2D('M20 15.5 L37.5 8.6 L37.5 2.6 C43.5 1.6 48.2 3.8 49.5 8.8 C50.8 3.8 55.5 1.6 61.5 2.6 L61.5 8.6 L79 15.5 C74.6 21 72.4 28.5 72.4 37 L72.4 86.5 L26.6 86.5 L26.6 37 C26.6 28.5 24.4 21 20 15.5 Z');return p},
  left=()=>new Path2D('M20 15.5 C24.4 21 26.6 28.5 26.6 37 L26.4 43 L18.2 84.2 L3.4 81.2 Z'),right=()=>new Path2D('M79 15.5 C74.6 21 72.4 28.5 72.4 37 L72.6 43 L80.8 84.2 L95.6 81.2 Z'),
  peak=()=>new Path2D('M91.6 31.5 C91.8 40.4 98.4 46.2 106.6 45.8 C115 45.4 120.6 39 120 29.5 Z');
let shapes
export function draw(c,h,x,y,w,{cap=true,halo=false}={}){
 shapes??=[body(),left(),right(),peak()]
 const [b,l,r,p]=shapes,[shirt,sleeve,hat]=outfit(h),scale=w/(cap?124:99)
 c.save();c.translate(x,y);c.scale(scale,scale);c.lineJoin='round'
 const circle=new Path2D();circle.arc(105.6,21.6,15.6,0,T)
 if(halo){c.strokeStyle='#ffffffef';c.lineWidth=5.4;for(const a of cap?[l,r,b,p,circle]:[l,r,b])c.stroke(a)}
 for(const a of [l,r]){
  c.save();c.clip(a);if(a===r)c.transform(-1,0,0,1,99,0)
  c.translate(21.5,17);c.rotate(.178);panel(c,sleeve,-15,-8,27,80);c.restore()
 }
 c.save();c.clip(b);panel(c,shirt,17,0,65,90)
 const g=c.createLinearGradient(22,0,77,0);g.addColorStop(0,'#0003');g.addColorStop(.5,'#fff1');g.addColorStop(1,'#0003');c.fillStyle=g;c.fill(b);c.restore()
 c.strokeStyle=INK;c.lineWidth=2;for(const a of[l,r,b])c.stroke(a)
 if(cap){c.fillStyle='#'+hat.split('.')[0];c.fill(p);c.stroke(p);c.save();c.clip(circle);panel(c,hat,90,6,31.2,31.2);c.restore();c.stroke(circle)}
 c.restore()
}
