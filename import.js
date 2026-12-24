'use strict'
function csv(input){
 const text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
 const delim=text.split('\n')[0].includes(';')?';':','
 let row=[],cell='',quoted=false,rows=[]
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(c==='"'){
   if(quoted&&text[i+1]==='"'){cell+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&(c===delim||c==='\n')){
   row.push(cell);cell=''
   if(c==='\n'){rows.push(row);row=[]}
  }else cell+=c
 }
 if(quoted)throw Error('Unclosed quotation in CSV.')
 if(cell||row.length)rows.push([...row,cell])
 return rows
}
function prepare(rows,current){
 const header=(rows.shift()||[]).map(v=>String(v).trim().toLowerCase())
 for(const field of ['pack','text','type'])if(!header.includes(field))throw Error('Use type,pack,text as the first row.')
 const categories=new Map(current.map(c=>[c.pack,c.category]))
 const compare=header.includes('category')?key:similar
 const seen=new Set(current.map(compare)),added=[],errors=[]
 let dups=0
 rows.forEach((r,i)=>{
  if(!r.some(v=>String(v).trim()))return
  const read=k=>String(r[header.indexOf(k)]??'').trim()
  const bool=(k,d)=>{
   const v=read(k).toLowerCase()
   if(!v)return d
   if(['true','yes','1'].includes(v))return true
   if(['false','no','0'].includes(v))return false
   throw Error('Use true or false for '+k+'.')
  }
  try{
   const type=read('type').toLowerCase()
   const c={id:fresh(),type:type==='question'?'prompt':type,pack:read('pack'),text:read('text'),enabled:bool('enabled',true),flag:bool('flag',false)}
   c.category=categories.get(c.pack)||read('category')||'My packs'
   validate(c)
   if(seen.has(compare(c))){dups++;return}
   added.push(c);seen.add(compare(c))
  }catch(e){errors.push('Row '+(i+2)+': '+e.message)}
 })
 return {added,dups,errors}
}
// Read ordinary, unencrypted Excel workbooks without loading a CDN.
async function excel(buffer){
 const v=new DataView(buffer),u=i=>v.getUint16(i,true),l=i=>v.getUint32(i,true)
 const decoder=new TextDecoder(),files=new Map()
 let end=buffer.byteLength-22
 while(end>=0&&l(end)!==0x06054b50)end--
 if(end<0)throw Error('Use an unencrypted .xlsx workbook or CSV.')
 let pos=l(end+16)
 for(let i=0;i<u(end+10);i++){
  if(l(pos)!==0x02014b50)throw Error('Invalid workbook directory.')
  const name=decoder.decode(new Uint8Array(buffer,pos+46,u(pos+28)))
  files.set(name,{offset:l(pos+42),size:l(pos+20),method:u(pos+10)})
  pos+=46+u(pos+28)+u(pos+30)+u(pos+32)
 }
 let remaining=18000000
 async function xml(path){
  const entry=files.get(path)
  if(!entry)throw Error('Missing worksheet data. Save as CSV and retry.')
  const {offset:o,size,method}=entry,start=o+30+u(o+26)+u(o+28)
  let stream=new Blob([buffer.slice(start,start+size)]).stream()
  if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
  else if(method!==0)throw Error('Unsupported Excel compression. Use CSV.')
  const reader=stream.getReader(),chunks=[]
  for(;;){
   const {value,done}=await reader.read();if(done)break
   remaining-=value.length
   if(remaining<0){await reader.cancel();throw Error('Workbook is too large. Try CSV.')}
   chunks.push(value)
  }
  const source=await new Blob(chunks).text()
  if(/<!DOCTYPE/i.test(source))throw Error('Unsupported XML.')
  const doc=new DOMParser().parseFromString(source,'application/xml')
  if(doc.querySelector('parsererror'))throw Error('Invalid Excel data.')
  return doc
 }
 const all=(doc,tag)=>Array.from(doc.getElementsByTagNameNS('*',tag))
 const strings=node=>all(node,'t').map(t=>t.textContent).join('')
 const shared=files.has('xl/sharedStrings.xml')?all(await xml('xl/sharedStrings.xml'),'si').map(strings):[]
 const sheet=all(await xml('xl/workbook.xml'),'sheet')[0]
 const rid=Array.from(sheet.attributes).find(a=>a.localName==='id').value
 const target=all(await xml('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>r.getAttribute('Id')===rid).getAttribute('Target')
 const path=new URL(target,'https://example.invalid/xl/').pathname.slice(1)
 return all(await xml(path),'row').map(row=>{
  const out=[]
  for(const c of all(row,'c')){
   let idx=0
   for(const ch of c.getAttribute('r').replace(/[0-9]/g,''))idx=idx*26+ch.charCodeAt(0)-64
   if(idx<1||idx>16384)continue
   const t=c.getAttribute('t'),value=all(c,'v')[0]?.textContent||''
   out[idx-1]=t==='s'?shared[+value]:t==='inlineStr'?strings(c):value
  }
  return out
 })
}
