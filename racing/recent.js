// Only the host uses local history, before publishing the next meeting.
export function previousField(){
 try{const a=JSON.parse(localStorage.getItem('rdPreviousField'));if(Array.isArray(a))return a.slice(0,80)}catch{}
 return []
}
export function rememberField(g){
 try{if(g.recent?.length)localStorage.setItem('rdPreviousField',JSON.stringify(g.recent))}catch{}
}
