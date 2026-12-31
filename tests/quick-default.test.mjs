import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const file=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
test('Quick is default and an explicit Table setting wins',()=>{
 const expr=file('roulette/phone.js').match(/let view = (.*?), open =/)[1]
 for(const v of [null,'quick','table'])assert.equal(vm.runInNewContext(expr,{load:()=>v}),v||'quick')
})
