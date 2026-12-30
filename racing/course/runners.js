// Runner list carried over from V1.6. Coats are now distinct, realistic colours painted into textures.
export const runners=[
 ['Copper Crown','#ed394a','#fff','3/1','21312','Chestnut'],['Night Ferry','#2464dc','#ffdd5e','5/1','34122','Black'],
 ['Meadow Mist','#098661','#fff','8/1','63014','Grey'],['Last Orders','#fcce39','#171c32','9/2','22411','Dark bay'],
 ['River Arrow','#8c45c5','#fff','7/1','23153','Liver chestnut'],['Velvet Rope','#e43b8c','#18233d','12/1','50412','Dapple grey'],
 ['King of Cov','#12aec4','#102c53','4/1','11232','Bay'],['After Hours','#f47c2f','#fff','10/1','14052','Brown']
].map(([name,silk,trim,odds,form,coat],i)=>({name,silk,trim,odds,form,coat,i}));
// Physical traits persist across meetings: girth, stride length, neck carriage, foot lift (V1.6 values).
export const builds=[[1.00,7.23,.011],[1.05,7.48,-.022],[.969,7.17,.036],[1.01,7.36,-.016],[.966,7.03,.023],[1.04,7.31,-.031],[.987,7.42,.026],[1.015,7.11,.004]];
export const HAIR=['#4a2a17','#0c0b0c','#8f8a84','#120e0d','#33190f','#55555a','#110d0c','#14100e'];
// Silk pattern painter shared by the 3D jackets and the broadcast graphics. (cx,cy) centre, s = half width.
export function silkPattern(c,i,a,b,x,y,w,h){
  c.fillStyle=a;c.fillRect(x,y,w,h);c.fillStyle=c.strokeStyle=b;c.lineCap='butt';c.lineJoin='miter';const X=u=>x+w*u,Y=v=>y+h*v,ln=(lw,...p)=>{c.beginPath();p.forEach(q=>c.lineTo(X(q[0]),Y(q[1])));c.lineWidth=lw*w;c.stroke()};
  if(i===0)ln(.12,[-.1,.12],[.5,.62],[1.1,.12]);
  if(i===1)c.fillRect(x,Y(.36),w,h*.24);
  if(i===2){c.beginPath();[[.5,.12],[.80,.48],[.5,.84],[.20,.48]].forEach(p=>c.lineTo(X(p[0]),Y(p[1])));c.fill()}
  if(i===3)ln(.17,[.02,1.0],[.98,0]);
  if(i===4)for(const v of[.10,.40,.70])c.fillRect(x,Y(v),w,h*.14);
  if(i===5)for(let r=0;r<6;r++)for(let q=0;q<7;q++)if((r+q)%2===0)c.fillRect(X(q/7),Y(r/6),w/7+1,h/6+1);
  if(i===6)c.fillRect(X(.40),y,w*.20,h);
  if(i===7){ln(.13,[0,.02],[1,.98]);ln(.13,[1,.02],[0,.98])}
}
