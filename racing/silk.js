import {draw,baseColour,numberInk} from './course/colours.js?v=9140'
const made=new Map()
export function silk(h,cap=true){
 const key=h.name+'|'+cap
 if(!made.has(key)){
  const c=document.createElement('canvas')
  c.width=cap?248:198;c.height=180
  draw(c.getContext('2d'),h,0,0,c.width,{cap,halo:true})
  if(made.size>=96)made.clear()
  made.set(key,c.toDataURL())
 }
 return `<img class="silk" src="${made.get(key)}" alt="">`
}
export const cloth=h=>`<span class="cloth" style="--s:${baseColour(h)};color:${numberInk(h)}">${h.number}</span>`
