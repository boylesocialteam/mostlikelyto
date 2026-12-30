// Racing colours. One definition per runner drives both the 3D jockeys and the flat silks in the broadcast graphics.
import {silkPattern} from './runners.js';
const T=6.28319,{cos,sin,PI}=Math;
// sleeves and cap: pattern + colours ('s' = main colour, 't' = second colour)
export const DESIGN=[
 {sleeve:'armlet',cap:'spots',cb:'t',cp:'s',peak:'s',say:'Red, white chevron, white sleeves, red armlets, white cap, red spots'},
 {sleeve:'armlet',cap:'star',cb:'t',cp:'s',peak:'s',say:'Royal blue, yellow hoop, yellow sleeves, blue armlets, yellow cap, blue star'},
 {sleeve:'armlet',cap:'quartered',cb:'s',cp:'t',peak:'s',say:'Emerald green, white diamond, white sleeves, green armlets, quartered cap'},
 {sleeve:'plain',cap:'hoop',cb:'t',cp:'s',peak:'s',say:'Yellow, dark blue sash and sleeves, dark blue cap, yellow hoop'},
 {sleeve:'hoops',cap:'spots',cb:'t',cp:'s',peak:'s',say:'Purple, white hoops, hooped sleeves, white cap, purple spots'},
 {sleeve:'armlet',cap:'plain',cb:'t',cp:'s',peak:'s',say:'Pink and dark blue check, dark blue sleeves, pink armlets, dark blue cap'},
 {sleeve:'spots',cap:'star',cb:'t',cp:'s',peak:'s',say:'Turquoise, dark blue stripe, dark blue sleeves, turquoise spots, dark blue cap, turquoise star'},
 {sleeve:'armlet',cap:'stripes',cb:'s',cp:'t',peak:'t',say:'Orange, white cross belts, white sleeves, orange armlets, striped cap'}
];
const col=(h,k)=>k==='s'?h.silk:h.trim;
export function star(c,x,y,r,n=5,inner=.40){c.beginPath();for(let k=0;k<n*2;k++){const a=-PI/2+k*PI/n,q=k%2?r*inner:r;c.lineTo(x+cos(a)*q,y+sin(a)*q)}c.closePath();c.fill()}
// sleeve texture for the 3D jacket: x runs round the arm, y from shoulder to cuff
export function paintSleeve(c,h,x,y,w,H){const d=DESIGN[h.i];c.fillStyle=h.trim;c.fillRect(x,y,w,H);c.fillStyle=h.silk;
  if(d.sleeve==='armlet')c.fillRect(x,y+H*.50,w,H*.13);
  if(d.sleeve==='hoops')for(const k of[.10,.34,.58,.80])c.fillRect(x,y+H*k,w,H*.115);
  if(d.sleeve==='spots')for(let r=0;r<6;r++)for(let q=0;q<7;q++){c.beginPath();c.ellipse(x+w*((q+(r%2)*.5)/6.5),y+H*(.09+r*.165),w*.048,H*.050,0,0,T);c.fill()}
  c.fillStyle=h.silk;c.fillRect(x,y+H*.95,w,H*.05)}
// cap texture for the 3D helmet: x runs round the head, y from brim to crown
export function paintCap(c,h,w,H){const d=DESIGN[h.i],b=col(h,d.cb),p=col(h,d.cp);c.fillStyle=b;c.fillRect(0,0,w,H);c.fillStyle=p;
  if(d.cap==='spots')for(let r=0;r<3;r++)for(let q=0;q<[7,6,4][r];q++){c.beginPath();const v=[.20,.50,.76][r];c.ellipse(w*((q+(r%2)*.5+.25)/[7,6,4][r]),H*v,w*.030/Math.cos(v*1.42),H*.085,0,0,T);c.fill()}
  if(d.cap==='quartered')for(const q of[0,2])c.fillRect(w*q/4,0,w/4,H);
  if(d.cap==='hoop')c.fillRect(0,H*.24,w,H*.26);
  if(d.cap==='stripes')for(let q=0;q<4;q++)c.fillRect(w*(q*2+.5)/8,0,w/8,H);
  if(d.cap==='star')for(let q=0;q<4;q++){c.save();c.translate(w*(q+.5)/4,H*.42);c.scale(1.25,1);star(c,0,0,H*.23);c.restore()}}
// ---- flat racecard silk, drawn in a 124 x 90 box: jacket, hanging sleeves, cap
const INK='#17151a',body=()=>{const p=new Path2D('M20 15.5 L37.5 8.6 L37.5 2.6 C43.5 1.6 48.2 3.8 49.5 8.8 C50.8 3.8 55.5 1.6 61.5 2.6 L61.5 8.6 L79 15.5 C74.6 21 72.4 28.5 72.4 37 L72.4 86.5 L26.6 86.5 L26.6 37 C26.6 28.5 24.4 21 20 15.5 Z');return p},
  left=()=>new Path2D('M20 15.5 C24.4 21 26.6 28.5 26.6 37 L26.4 43 L18.2 84.2 L3.4 81.2 Z'),right=()=>new Path2D('M79 15.5 C74.6 21 72.4 28.5 72.4 37 L72.6 43 L80.8 84.2 L95.6 81.2 Z'),
  peak=()=>new Path2D('M91.6 31.5 C91.8 40.4 98.4 46.2 106.6 45.8 C115 45.4 120.6 39 120 29.5 Z');
let P=null;
function sleeve(c,h,path,mx){const d=DESIGN[h.i];c.save();c.clip(path);c.fillStyle=h.trim;c.fillRect(0,0,124,90);c.fillStyle=h.silk;
  // work along the arm: origin at the shoulder, y down the sleeve
  if(mx>0)c.transform(-1,0,0,1,99,0);c.translate(21.5,17);c.rotate(.178);
  if(d.sleeve==='armlet')c.fillRect(-16,30,32,10.5);if(d.sleeve==='hoops')for(const y of[6,22,38,54])c.fillRect(-16,y,34,8.4);
  if(d.sleeve==='spots')for(let r=0;r<7;r++){c.beginPath();c.arc((r%2?4.4:-3.2)+1.2,8+r*9.2,3.1,0,T);c.fill()}c.restore()}
export function drawSilk(c,h,x,y,w,{cap=true,halo=false}={}){
  P??={b:body(),l:left(),r:right(),k:peak()};const d=DESIGN[h.i],s=w/(cap?124:99);c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
  if(halo){c.strokeStyle='rgba(255,255,255,.92)';c.lineWidth=5.4;for(const p of[P.l,P.r,P.b])c.stroke(p);if(cap){c.stroke(P.k);c.beginPath();c.arc(105.6,21.6,15.6,0,T);c.stroke()}}
  sleeve(c,h,P.l,0);sleeve(c,h,P.r,1);
  c.save();c.clip(P.b);c.fillStyle=h.silk;c.fillRect(0,0,124,90);if(h.i===5){c.fillStyle=h.trim;for(let r=0;r<10;r++)for(let q=0;q<7;q++)if((r+q)%2===0)c.fillRect(17.4+q*9.2,-4+r*9.2,9.25,9.25)}else silkPattern(c,h.i,h.silk,h.trim,26.6,14,45.8,72.5);
  c.restore();
  const g=c.createLinearGradient(20,0,79,0);g.addColorStop(0,'rgba(0,0,0,.13)');g.addColorStop(.22,'rgba(255,255,255,.07)');g.addColorStop(.7,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.15)');c.fillStyle=g;c.fill(P.b);
  c.strokeStyle=INK;c.lineWidth=2.1;for(const p of[P.l,P.r,P.b])c.stroke(p);
  if(cap){const X=105.6,Y=21.6,R=15.6,b=col(h,d.cb),p=col(h,d.cp);c.fillStyle=col(h,d.peak);c.fill(P.k);c.stroke(P.k);
    c.save();c.beginPath();c.arc(X,Y,R,0,T);c.clip();c.fillStyle=b;c.fillRect(X-R,Y-R,2*R,2*R);c.fillStyle=p;
    if(d.cap==='spots')for(const [u,v] of[[-.42,-.40],[.40,-.46],[-.52,.34],[.38,.42],[0,-.02]]){c.beginPath();c.arc(X+u*R,Y+v*R,R*.205,0,T);c.fill()}
    if(d.cap==='quartered'){c.fillRect(X,Y-R,R,R);c.fillRect(X-R,Y,R,R)}if(d.cap==='hoop')c.fillRect(X-R,Y-R*.30,2*R,R*.60);if(d.cap==='stripes')for(const u of[-.78,-.16,.46])c.fillRect(X+u*R,Y-R,R*.32,2*R);if(d.cap==='star')star(c,X,Y+R*.05,R*.66);
    c.restore();c.beginPath();c.arc(X,Y,R,0,T);c.stroke()}
  c.restore()}
