import {selectTabs} from './rules.js'
export async function scan(windowId,p){
  const tabs=await chrome.tabs.query({windowId})
  const times=tabs.length?await chrome.storage.session.get(tabs.map(t=>'born'+t.id)):{}
  return {tabs,...selectTabs(tabs,times,p)}
}
export async function apply(windowId,p,groups){
  const {tabs,candidates}=await scan(windowId,p)
  const live=new Map(candidates.map(t=>[t.id,t]))
  const seen=new Set()
  for(const g of groups)for(const t of g.tabs){
    if(!live.has(t.id)||live.get(t.id).url!==t.url||seen.has(t.id))
      throw Error('部分标签已变更或受到保护，请重新生成建议。')
    seen.add(t.id)
  }
  if(!seen.size)throw Error('请至少选择一个标签。')
  const key='undo'+windowId
  const state={order:tabs.map(t=>t.id),groups:[]}
  for(const g of groups){
    if(!g.tabs.length)continue
    const ids=g.tabs.map(t=>t.id)
    try{
      const id=await chrome.tabs.group({tabIds:ids,createProperties:{windowId}})
      state.groups.push({id,ids})
      await chrome.storage.session.set({[key]:state})
      await chrome.tabGroups.update(id,{title:g.name.trim().slice(0,40)||'其他',color:g.color,collapsed:false})
    }catch{
      throw Error(state.groups.length?'仅部分分组完成，请先撤销再重试。':'无法分组，请等待标签停止移动后重试。')
    }
  }
  return seen.size
}
export async function undo(windowId){
  const key='undo'+windowId
  const state=(await chrome.storage.session.get(key))[key]
  if(!state)throw Error('当前窗口没有可撤销的记录。')
  const query=()=>chrome.tabs.query({windowId})
  const tabs=await query()
  const changed=new Map(state.groups.flatMap(g=>g.ids.map(id=>[id,g.id])))
  const safe=tabs.filter(t=>changed.has(t.id)&&!t.pinned&&(t.groupId===changed.get(t.id)||t.groupId===-1)).map(t=>t.id)
  const ungroup=tabs.filter(t=>safe.includes(t.id)&&t.groupId!==-1).map(t=>t.id)
  if(ungroup.length)await chrome.tabs.ungroup(ungroup)
  // Restore only our tabs, inserting before the next surviving original neighbor.
  let next=null
  for(const id of [...state.order].reverse()){
    if(!safe.includes(id)){if(tabs.some(t=>t.id===id))next=id;continue}
    const now=await query()
    const t=now.find(x=>x.id===id)
    if(!t||t.pinned||t.groupId!==-1)continue
    const anchor=now.find(x=>x.id===next)
    const idx=anchor ? anchor.index-Number(t.index<anchor.index) : Math.min(now.length-1,state.order.length-1)
    if(idx!==t.index)await chrome.tabs.move(id,{index:idx})
    next=id
  }
  await chrome.storage.session.remove(key)
  return safe.length
}
