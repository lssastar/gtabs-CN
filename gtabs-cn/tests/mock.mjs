const store={}
const noop=()=>{}
const ev={addListener:noop}
let gid=80
let tabs=Array.from({length:16},(_,i)=>({id:i+1,index:i,windowId:1,groupId:i<2?40:-1,pinned:i===2,url:'https://sample'+i+'.example/page?private=abc',title:['开发者文档','文献综述：多轮对话评估','浏览器扩展开发指南','面向中文的语义检索','多语言向量模型性能评估','技术文档 · Chrome 标签组 API','Manifest V3 快速入门','本地推理的性能分析','模型选型与成本估算','技术周报','前端组件参考'][i]||'最近打开的网页 '+i}))
const area={
 async get(k){return typeof k==='string'?{[k]:store[k]}:{...store}},
 async set(o){Object.assign(store,structuredClone(o))},async remove(k){delete store[k]},
 setAccessLevel:noop
}
const setup={provider:'deepseek',apiKey:'mock-key',baseUrl:'https://api.deepseek.com',model:'deepseek-flash',keep:5,threshold:30,snippets:false,excluded:'localhost',maxGroups:8}
const api={
 storage:{local:area,session:area,onChanged:ev},
 action:{setBadgeBackgroundColor:noop,setBadgeText:noop},sidePanel:{setPanelBehavior:noop},runtime:{onStartup:ev,onInstalled:ev},
 windows:{getCurrent:async()=>({id:1}),onRemoved:ev},permissions:{contains:async()=>true,request:async()=>true},
 tabs:{onCreated:ev,onRemoved:ev,onUpdated:ev,onAttached:ev,onDetached:ev,onActivated:ev,
 query:async()=>tabs.map((t,index)=>({...t,index})),
 group:async({tabIds})=>{
   const selected=tabIds.map(id=>tabs.find(t=>t.id===id))
   let id=++gid
   selected.forEach(t=>t.groupId=id)
   tabs=tabs.filter(t=>!tabIds.includes(t.id)).concat(selected)
   return id
 },
 ungroup:async(ids)=>tabs.filter(t=>ids.includes(t.id)).forEach(t=>t.groupId=-1),
 move:async(id,{index})=>tabs.splice(index,0,tabs.splice(tabs.findIndex(t=>t.id===id),1)[0])
 },tabGroups:{update:async()=>{}}
}
globalThis.chrome=api
const calls=[]
globalThis.fetch=async(url,opt)=>{
 const body=JSON.parse(opt.body)
 calls.push({url,opt,body})
 const msg=body.messages.at(-1).content
 if(msg.includes('private=abc'))throw Error('privacy')
 const ids=Array.from(msg.matchAll(/- id: (\d+)/g),m=>+m[1])
 const groups=[{name:'语义检索',color:'green',tabIds:ids.filter(n=>[1,2,5,6].includes(n))},{name:'浏览器扩展',color:'blue',tabIds:ids.filter(n=>![1,2,5,6].includes(n))}]
 return {ok:true,json:async()=>({choices:[{message:{content:ids.length?JSON.stringify(groups):'OK'}}]})}
}
export {area,store,setup,calls,api,tabs}