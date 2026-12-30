import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import vm from 'node:vm'
test('Home switches all eight destinations and joins a Racing room by code',()=>{
 const home=readFileSync(new URL('../index.html',import.meta.url),'utf8')
 const node=()=>({setAttribute(){},addEventListener(){},focus(){},showModal(){},querySelector:()=>({})})
 const links=Array.from(home.matchAll(/data-play="([^"]+)" data-tv="([^"]+)"/g),([_,play,tv])=>({...node(),dataset:{play,tv}}))
 const ids={},location={search:''}
 const document={...node(),getElementById:id=>ids[id]??=node(),querySelectorAll:()=>links.map(a=>({querySelector:()=>a}))}
 const ctx=vm.createContext({document,location,URLSearchParams})
 vm.runInContext(home.split('<script>').at(-1).split('</script>')[0],ctx)
 assert.equal(links.length,8)
 for(const tv of [true,false]){
  ctx.choose(tv)
  for(const link of links){
   assert.equal(link.href,tv?link.dataset.tv:link.dataset.play)
   assert.ok(existsSync(new URL('../'+link.href,import.meta.url)))
  }
  assert.equal(links[7].href,tv?'racing-tv.html':'racing.html')
 }
 ids.join.onclick()
 assert.match(ids.content.innerHTML,/value="7">Race Day/)
 document.getElementById('game').value='7'; ids.room.value='abcd';ids.joinForm.onsubmit({preventDefault(){}})
 assert.equal(location.href,'racing.html?room=ABCD')
})
