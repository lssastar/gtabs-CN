import assert from 'node:assert/strict'
import {test} from 'node:test'
import {store,setup,calls,api,tabs} from './mock.mjs'
import {config,defaults,selectTabs,permission,publicTab,badge} from '../src/rules.js'
import {suggest,parseResponse} from '../src/grouper.js'
import {testConnection} from '../src/llm.js'
import {scan,apply,undo} from '../src/layout.js'
import {enrichTabsWithContentSignals} from '../src/content.js'
import '../src/worker.js'
test('offline at startup / badge only',()=>{
 assert.equal(calls.length,0)
 assert.equal(badge(29,30),'')
 assert.equal(badge(30,30),'30')
 assert.equal(badge(45,0),'')
})
test('DeepSeek test has no tab information',async()=>{
 assert.equal(await testConnection(config(setup)),'OK')
 const c=calls.at(-1)
 assert.equal(c.url,'https://api.deepseek.com/chat/completions')
 assert.equal(c.body.model,'deepseek-flash')
 assert.equal(c.body.thinking.type,'disabled')
 assert.equal(c.opt.headers.Authorization,'Bearer mock-key')
 assert.equal(c.opt.redirect,'error')
 assert.deepEqual(c.body.messages,[{role:'user',content:'Reply with exactly: OK'}])
})
test('custom endpoints, version paths and key isolation',async()=>{
 for(const path of ['/v1/','/v1/chat/completions','/v1/chat/completions/']){
  const cfg=config({...setup,provider:'custom',baseUrl:'https://example.org'+path,model:'x',apiKey:'other'})
  await testConnection(cfg)
  const c=calls.at(-1)
  assert.equal(c.url,'https://example.org/v1/chat/completions')
  assert.equal(c.body.model,'x')
  assert.equal(c.body.thinking,undefined)
  assert.equal(c.opt.headers.Authorization,'Bearer other')
  assert.deepEqual(permission(cfg).origins,['https://example.org/*'])
 }
 for(const baseUrl of ['http://example.net','https://me@example.org','https://host.com/?key=1','file:///d']){
  assert.throws(()=>config({...setup,provider:'custom',baseUrl}))
 }
 assert.throws(()=>config({...setup,apiKey:''}))
 assert.equal(config({...setup,provider:'ollama',baseUrl:'http://localhost:11434/v1'}).apiKey,'')
})
test('exclusions, pinned, recently created, protected, internal',()=>{
 const data=selectTabs([...tabs,{id:122,url:'chrome://settings',groupId:-1},{id:123,url:'https://a.example.org',groupId:-1}],{born4:22,born9:19},{...defaults,keep:2,excluded:'example.org'})
 assert.deepEqual([...data.recent],[4,9])
 assert.deepEqual(data.candidates.map(t=>t.id),[5,6,7,8,10,11,12,13,14,15,16])
})
test('DeepSeek grouping, no path, no unchecked page, preview only',async()=>{
 const {candidates}=await scan(1,setup)
 const {suggestions}=await suggest(candidates.slice(1).map(publicTab),config(setup),{})
 assert.equal(suggestions.length,2)
 const prompt=calls.at(-1).body.messages.at(-1).content
 assert.ok(!prompt.includes('sample3.example')&&!prompt.includes('/page')&&!prompt.includes('private='))
 assert.ok(!tabs.some(t=>t.groupId>40))
})
test('untrusted model output cannot target other tabs or duplicate ids',()=>{
 const out=parseResponse('[{"name":"示例","tabIds":[1,"1",1000]},{"tabIds":[1,2]}]',[{id:1},{id:2}])
 assert.deepEqual(out.flatMap(g=>g.tabs.map(t=>t.id)),[1,2])
 assert.throws(()=>parseResponse('not json',[]))
})
test('stale page blocks all grouping',async()=>{
 const {candidates}=await scan(1,setup)
 await assert.rejects(apply(1,setup,[{tabs:[candidates[1],{...candidates[0],url:'changed'}]}]))
 assert.ok(!tabs.some(t=>t.groupId>40))
})
test('undo restores original order in 40 grouping combinations',async()=>{
 for(let j=1;j<=40;j++){
  const {candidates}=await scan(1,setup)
  const groups=[0,1,2].map(k=>({name:'分组',color:'blue',tabs:candidates.filter((_,i)=>((j >> (i % 6)) & 1) && (i+j)%3===k)}))
  if(!groups.some(g=>g.tabs.length))continue
  await apply(1,setup,groups)
  await undo(1)
  assert.deepEqual(tabs.map(t=>t.id),Array.from({length:16},(_,i)=>i+1))
  assert.equal(tabs[0].groupId,40)
 }
})
test('snippet processing, ID scope and 700 char cap',async()=>{
 api.scripting={executeScript:async({target,args})=>{assert.equal(target.tabId,5);assert.deepEqual(args,[tabs[4].url]);return [{result:'文'.repeat(900)}]}}
 let result=await enrichTabsWithContentSignals([tabs[4]])
 assert.equal(result[0].contentSignal.length,700)
})
test('no silent provider fallback on error',async()=>{
 const old=globalThis.fetch
 globalThis.fetch=async()=>({ok:false,status:401})
 await assert.rejects(testConnection(config(setup)),/401/)
 globalThis.fetch=old
})
