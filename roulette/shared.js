// Player tokens, QR invites and the crown. The invites and crown match property-wars.html; the avatars are Roulette's own.
import {symbols,colour,portraits} from './avatars.js'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function pin(p){return `<span class="pin" role="img" aria-label="${symbols[p.token]}" style="--p:${colour[p.token]}">${portraits[p.token]}</span>`}
// Self-contained QR (byte mode, L correction, mask 0). Both versions have two equal blocks.
function matrix(text){
 const src=Array.from(new TextEncoder().encode(text))
 if(src.length>230)return null
 const v=src.length<=134?6:9,n=17+4*v,k=v===6?68:116,r=v===6?18:30
 const bits=[],put=(x,b)=>{for(let i=b-1;i>=0;i--)bits.push((x>>i)&1)}
 put(4,4);put(src.length,8);src.forEach(b=>put(b,8));put(0,4)
 const raw=[]
 for(let i=0;i<bits.length;i+=8)raw.push(bits.slice(i,i+8).reduce((x,y)=>2*x+y,0))
 for(let i=0;raw.length<k*2;i++)raw.push(i%2?17:236)
 const mul=(a,b)=>{let c=0;while(b){if(b&1)c^=a;b>>=1;a=(a<<1)^((a&128)?285:0)}return c}
 let gen=[1],alpha=1
 for(let i=0;i<r;i++){
  const g=Array(gen.length+1).fill(0)
  gen.forEach((x,j)=>{g[j]^=x;g[j+1]^=mul(x,alpha)})
  gen=g;alpha=mul(alpha,2)
 }
 const chunks=[raw.slice(0,k),raw.slice(k)].map(a=>{
  const d=a.concat(Array(r).fill(0))
  for(let j=0;j<k;j++){const t=d[j];gen.forEach((x,l)=>{d[j+l]^=mul(x,t)})}
  return a.concat(d.slice(k))
 })
 bits.length=0
 for(let j=0;j<k+r;j++)for(const c of chunks)put(c[j],8)
 const grid=Array.from({length:n},()=>Array(n).fill(null))
 const set=(x,y,b)=>{if(grid[y]&&x>=0&&x<n)grid[y][x]=Number(b)}
 for(const [x,y] of [[3,3],[n-4,3],[3,n-4]])for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)set(x+a,y+b,![2,4].includes(Math.max(Math.abs(a),Math.abs(b))))
 const centers=v===6?[6,34]:[6,26,46]
 for(const x of centers)for(const y of centers)if(grid[y][x]===null)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)set(x+a,y+b,Math.max(Math.abs(a),Math.abs(b))!==1)
 for(let i=8;i<n-8;i++)if(grid[i][6]===null){set(i,6,i%2===0);set(6,i,i%2===0)}
 for(let i=0;i<15;i++){
  const b=(0x77c4>>i)&1
  set(8,i<6?i:i<8?i+1:n-15+i,b)
  set(i<8?n-1-i:i===8?7:14-i,8,b)
 }
 set(8,n-8,1)
 if(v===9)for(let i=0;i<18;i++){
  const a=n-11+i%3,b=Math.floor(i/3),c=(0x9a99>>i)&1
  set(a,b,c);set(b,a,c)
 }
 let z=0,up=true
 for(let i=n-1;i>0;i-=2){
  if(i===6)i--
  for(let a=0;a<n;a++){
   const y=up?n-1-a:a
   for(const x of [i,i-1])if(grid[y][x]===null)set(x,y,(bits[z++]||0)^((x+y)%2===0))
  }
  up=!up
 }
 return grid
}
function inviteQR(url){
 const m=matrix(url)
 if(!m)return ''
 const n=m.length+8
 const path=m.map((row,y)=>row.map((cell,x)=>cell?'M'+(x+4)+' '+(y+4)+'h1v1h-1Z':'').join('')).join('')
 return '<svg class="qr" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges" role="img" aria-label="Scan to join the game"><rect width="100%" height="100%" fill="white"/><path d="'+path+'" fill="#101010"/></svg>'
}

const crown='<svg viewBox="0 0 80 54" aria-hidden="true"><path fill="#ffdb83" d="M4 9L25 25L40 2L55 25L76 9L66 44H14ZM14 48H66V53H14Z"/><path fill="#976429" d="M35 31L40 23L45 31L40 39Z"/></svg>'
export {symbols,colour,esc,portraits,pin,inviteQR,crown}
