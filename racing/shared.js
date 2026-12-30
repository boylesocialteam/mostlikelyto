// Player tokens, QR invites and the crown. Taken unchanged from property-wars.html so both games match.
const symbols=['Fox','Panda','Cat','Frog','Owl','Penguin','Lion','Rabbit'],colour=['#a7f8bc','#ffa4a0','#9dcaff','#f3b8ff','#ffdc73','#7cf1eb','#ffc691','#fffbe7']
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const portraits=symbols.map((_,i)=>{
 const ink='#122833',milk='#fff9de',fur=['#fa722b',milk,'#e1abff','#71d968','#a25934',ink,'#ffbf35',milk][i]
 const oval=(x,y,a,b,c)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`
 const shape=(d,f)=>`<path d="${d}" fill="${f}"/>`
 const pair=part=>part+'<g transform="translate(64 0) scale(-1 1)">'+part+'</g>'
 let head=i===6?oval(32,33,27,27,'#c35125'):''
 head+=pair([
 shape('M11 34L9 8Q24 11 29 23',fur)+shape('M14 23L13 14L22 21',ink),
 oval(14,18,10,10,ink),shape('M10 34L11 8L30 20',fur)+shape('M15 23L15 14L24 21','#ac5284'),
 oval(19,23,11,12,fur),shape('M9 30L10 9L30 20',fur),'',
 oval(16,19,9,9,fur)+oval(16,19,5,5,'#9b4821'),
 oval(22,21,8,19,fur)+oval(22,19,4,13,'#ff9f94')
 ][i])
 head+=oval(32,36,23,20,fur)
 head+=pair([
 shape('M9 35Q22 33 33 46V56Q14 54 9 35',milk),
 oval(21,35,8,10,ink),shape('M17 49L3 47M17 44L4 41','none'),
 oval(20,27,8,8,milk),oval(22,34,11,13,milk),
 oval(24,39,12,14,milk),oval(26,44,8,7,milk),oval(17,43,5,3,'#ffbda9')
 ][i])
 const y=i===3?26:34
 head+=pair(oval(21,y,4,5,i===1?milk:ink)+oval(22,y-1,1.5,1.5,i===1?ink:milk))
 head+=i===3?'<path d="M21 41Q32 51 43 41" fill="none" stroke="#173931" stroke-width="3" stroke-linecap="round"/>':shape('M26 40Q32 38 38 40L32 47Z',i===4||i===5?'#ffab21':ink)
 if(i===2)head+=pair('<path d="M17 47l-12 2M17 43L5 41" stroke="#572953" stroke-width="2"/>')
 return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="${colour[i]}" stroke="${ink}" stroke-width="4"/><path d="M6 33A26 26 0 0 1 58 33" fill="none" stroke="#fff" opacity=".58" stroke-width="3"/><path d="M5 34A27 27 0 0 0 59 34" fill="none" stroke="#112531" opacity=".26" stroke-width="4"/>${head}${pair(oval(18,41,3,1.7,'#ff9584'))}${i===2?shape('M26 17L28 24L31 16L34 24L38 17',ink):i===6?shape('M23 16L20 6L28 10L32 3L36 10L44 6L41 16Z','#ffdf63'):i===5?shape('M22 48L32 52L42 48V57L32 53L22 57Z','#ff715e'):''}</svg>`
})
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
