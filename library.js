'use strict'
const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const norm=t=>t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const key=c=>JSON.stringify([c.pack,c.type,c.text.trim().replace(/\s+/g,' ').toLowerCase()])
const similar=c=>JSON.stringify([c.pack,c.type,norm(c.text)||c.text])
const fresh=()=> 'u'+crypto.getRandomValues(new Uint32Array(4)).join('_')
const base=JSON.stringify(window.PUNCH_CARDS)
function signature(str){let n=7;for(let i=0;i<str.length;i++)n=Math.imul(n,31)+str.charCodeAt(i)|0;return str.length+'-'+n}
const stamp=signature(base)
const storageKey='library4:'+location.pathname
let cards=JSON.parse(base),stats={},page=0,editing=null,exported='',memory=false
function tell(t){$('message').textContent=t}
try{
 stats=JSON.parse(localStorage.getItem('punchStats')||'{}')
 const d=JSON.parse(localStorage.getItem(storageKey)||'null')
 if(d&&JSON.stringify(d.cards)!==base){
  if(d.base===stamp||confirm('A different deck was deployed. Restore your older local draft? Cancel to load the deployed deck.')){
   cards=d.cards;exported=d.exported
  }else localStorage.removeItem(storageKey)
 }
}catch{memory=true}
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify({base:stamp,cards,exported}));memory=false}catch{memory=true}
 draw()
}
function cardStatus(c){
 const st=stats[c.id]||{played:0,won:0}
 return {...st,low:st.played>=5&&!st.won}
}
function draw(){
 const packs=[...new Set(cards.map(c=>c.pack))].sort()
 const keep=$('pack').value
 $('names').innerHTML=packs.map(p=>`<option value="${esc(p)}"></option>`).join('')
 $('pack').innerHTML='<option value="">All packs</option>'+packs.map(p=>`<option>${esc(p)}</option>`).join('')
 $('pack').value=packs.includes(keep)?keep:''
 $('csv').textContent=keep&&packs.includes(keep)?'Save pack CSV':'Save all CSV'
 const n=cards.filter(c=>c.type==='prompt').length
 $('summary').textContent=n+' prompts · '+(cards.length-n)+' answers · '+packs.length+' packs · '+cards.filter(c=>c.enabled).length+' enabled'
 const json=JSON.stringify(cards)
 $('state').textContent=memory?'Memory only. Export before closing this tab.':json===base?'Matches the deployed deck':signature(json)===exported?'Export requested. Replace cards.js and redeploy to go live.':'Local draft · Changes waiting to be exported'
 const counts=new Map()
 for(const c of cards)counts.set(similar(c),(counts.get(similar(c))||0)+1)
 const term=$('search').value.toLowerCase().trim(),f=$('filter').value
 const result=cards.map((c,i)=>({c,i,st:cardStatus(c),dup:counts.get(similar(c))>1})).filter(({c,st,dup})=>
 (!$('type').value||c.type===$('type').value)&&(!$('pack').value||c.pack===$('pack').value)&&
 (c.text+' '+c.pack+' '+(c.category||'')).toLowerCase().includes(term)&&(!f||({Enabled:c.enabled,Disabled:!c.enabled,Review:c.flag||st.low,Duplicates:dup})[f]))
 const pages=Math.max(1,Math.ceil(result.length/24))
 page=Math.min(page,pages-1)
 $('count').textContent=result.length+' matches · Page '+(page+1)+' of '+pages
 $('list').innerHTML=result.slice(page*24,page*24+24).map(({c,i,st,dup})=>
 `<article class="${c.type==='prompt'?'q':''} ${c.enabled?'':'off'}"><small>${esc(c.pack)} · ${c.type==='prompt'?'Pick '+(c.text.split('___').length-1):'Answer'} ${c.enabled?'':'· Disabled'} ${dup?'· Duplicate':''} ${st.low?'· Low wins':''}</small>
 <b>${esc(c.text)}</b>${st.played?'<span>'+st.won+' wins from '+st.played+' plays</span>':''}
 <div class="row" data-index="${i}"><button data-act="edit">Edit</button><button data-act="flag">${c.flag?'Unflag':'Flag'}</button><button data-act="enabled">${c.enabled?'Disable':'Enable'}</button></div></article>`).join('')||'<p>No cards match these filters.</p>'
 $('pages').innerHTML=`<button id="prev" ${page?'':'disabled'}>← Previous</button><button id="next" ${page+1<pages?'':'disabled'}>Next →</button>`
 for(const id of ['prev','next'])$(id).onclick=()=>{page+=id==='next'?1:-1;draw();$('count').scrollIntoView()}
}
for(const id of ['search','filter','type','pack'])$(id).oninput=()=>{page=0;draw()}
function edit(i){
 editing=i
 const c=cards[i]||{type:$('type').value||'prompt',pack:$('pack').value||'',text:'',enabled:true,flag:false}
 $('kind').value=c.type;$('group').value=c.pack;$('text').value=c.text
 $('enabled').checked=c.enabled;$('flag').checked=c.flag
 $('title').textContent=cards[i]?'Edit card':'Add card';$('delete').hidden=!cards[i];$('error').textContent=''
 $('kind').onchange();$('modal').showModal()
}
$('kind').onchange=()=>{$('blank').hidden=$('kind').value!=='prompt'}
$('blank').onclick=()=>{const t=$('text');t.setRangeText('___',t.selectionStart,t.selectionEnd,'end');t.focus()}
$('add').onclick=()=>edit(-1)
$('cancel').onclick=()=>$('modal').close()
$('delete').onclick=()=>{if(confirm('Delete this card from your draft?')){cards.splice(editing,1);save();$('modal').close()}}
$('list').onclick=e=>{
 const a=e.target.dataset.act;if(!a)return
 const i=+e.target.parentElement.dataset.index
 if(a==='edit')return edit(i)
 cards[i][a]=!cards[i][a];save()
}
function validate(c){
 if(!['prompt','answer'].includes(c.type))throw Error('Use prompt or answer.')
 if(!c.pack||c.pack.length>120||!c.text.trim()||c.text.length>1500)throw Error('Enter a pack (1–120 characters) and text (1–1500).')
 const blanks=c.text.match(/_{2,}/g)||[]
 if(c.type==='prompt'?(blanks.length<1||blanks.length>3||blanks.some(b=>b!=='___')):blanks.length)throw Error('Use one to three ___ blanks in prompts and none in answers.')
}
$('edit').onsubmit=e=>{
 e.preventDefault()
 const old=cards[editing]
 const c={type:$('kind').value,pack:$('group').value.trim(),text:$('text').value.trim(),enabled:$('enabled').checked,flag:$('flag').checked}
 try{
  validate(c)
  if(cards.some((x,i)=>i!==editing&&key(x)===key(c)))throw Error('Duplicate card. Search for the existing wording.')
  c.category=cards.find(x=>x.pack===c.pack)?.category||'My packs'
  c.id=old&&key(old)===key(c)?old.id:fresh()
  if(old)cards[editing]=c;else{cards.unshift(c);page=0}
  save();$('modal').close();tell('Card saved locally.')
 }catch(err){$('error').textContent=err.message}
}
function download(name,body,type){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([body],{type}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('publish').onclick=()=>{
 const live=cards.filter(c=>c.enabled)
 if(!live.some(c=>c.type==='prompt')||live.filter(c=>c.type==='answer').length<48)return tell('Keep at least one prompt and 48 answers enabled for eight players.')
 download('cards.js','window.PUNCH_CARDS = [\n'+cards.map(c=>JSON.stringify(c)).join(',\n')+'\n];\n','text/javascript')
 exported=signature(JSON.stringify(cards));save();tell('Use the downloaded cards.js in your website folder.')
}
$('csv').onclick=()=>{
 const header=['type','pack','text','enabled','flag','category']
 const quote=v=>'"'+String(v).replace(/^(?=[=+@\-\t\r])/,"'").replaceAll('"','""')+'"'
 const pack=$('pack').value
 const rows=pack?cards.filter(c=>c.pack===pack):cards
 download(pack?pack.replace(/[^a-z0-9]+/gi,'-')+'.csv':'Punchline.csv','\uFEFF'+[header.join(','),...rows.map(c=>header.map(k=>quote(c[k])).join(','))].join('\r\n'),'text/csv')
}
$('reset').onclick=()=>{if(confirm('Discard all local deck edits?')){cards=JSON.parse(base);exported='';save();tell('Deployed cards restored.')}}
$('importBtn').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
  if(file.size>5000000)throw Error('Maximum import size is 5 MB.')
  const rows=/\.xlsx$/i.test(file.name)?await excel(await file.arrayBuffer()):csv(await file.text())
  const {added,dups,errors}=prepare(rows,cards)
  const msg=added.length+' new · '+dups+' duplicates · '+errors.length+' invalid. '+errors.slice(0,4).join(' ')
  if(!added.length)return tell(msg)
  if(confirm(msg+' Add valid cards to your draft?')){cards=added.concat(cards);page=0;save();tell(msg)}
 }catch(err){tell(err.message)}
}
draw()
