// All figures are for races settled in this meeting, including the result on screen.
export function connections(g,cardOf){
 const field=cardOf(g,g.last.n)
 const winner=field[g.last.order[0]-1]
 const rows=['trainer','jockey'].map(key=>({key,name:winner[key],starts:0,wins:0,placed:0}))
 for(const [n,type,...first] of g.history){
  if(n>g.last.n||!first[0])continue
  const runners=n===g.last.n?field:cardOf(g,n)
  for(const row of rows){
   if(!row.name)continue
   for(const h of runners)if(h[row.key]===row.name){
    row.starts++
    if(h.number===first[0])row.wins++
    if(first.slice(0,3).includes(h.number))row.placed++
   }
  }
 }
 return {winner,rows}
}
export function clockData(type,t,x){
 const finished=t>=type.sec||x>=800
 const left=finished?0:Math.max(0,Math.min(1,(800-x)/type.run))
 const tenths=Math.floor(Math.max(0,Math.min(t,type.sec))*10)
 const pad=n=>String(n).padStart(2,'0')
 const time=pad(Math.floor(tenths/600))+':'+pad(Math.floor(tenths/10)%60)+'.'+tenths%10
 const remaining=left*type.f
 const distance=finished?'0F':remaining<1?Math.max(1,Math.ceil(remaining*220))+'Y':(Math.ceil(remaining*10)/10).toFixed(1)+'F'
 const jumps=finished?0:type.jumps.filter(j=>j>x).length
 return {time,distance,jumps,label:type.kind==='flat'?'':type.kind==='hurdle'?'HURDLES':'FENCES',
  phase:finished?'FINISH':type.jumps.length&&!jumps?'RUN-IN':remaining<=1?'FINAL FURLONG':'',progress:1-left}
}
