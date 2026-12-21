import {defaults,selectTabs,badge} from './rules.js'
const session=chrome.storage.session
const local=chrome.storage.local
local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true})
chrome.action.setBadgeBackgroundColor({color:'#146457'})
const pending=new Map()
let lastBirth=0
function refresh(windowId){
  if(windowId<0)return
  clearTimeout(pending.get(windowId))
  pending.set(windowId,setTimeout(async()=>{
    pending.delete(windowId)
    try{
      const [tabs,{settings}]=await Promise.all([chrome.tabs.query({windowId}),local.get('settings')])
      const active=tabs.find(t=>t.active)
      if(!active)return
      const p={...defaults,...settings}
      const text=badge(selectTabs(tabs,{},p).eligible.length,p.threshold)
      await chrome.action.setBadgeText({tabId:active.id,text})
    }catch{/* Window may already be closed. */}
  },180))
}
async function refreshAll(){
  for(const w of await chrome.windows.getAll({windowTypes:['normal']}))refresh(w.id)
}
chrome.tabs.onCreated.addListener(t=>{
  lastBirth=Math.max(Date.now(),lastBirth+1)
  session.set({['born'+t.id]:lastBirth})
  refresh(t.windowId)
})
chrome.tabs.onRemoved.addListener((id,info)=>{
  session.remove('born'+id)
  if(!info.isWindowClosing)refresh(info.windowId)
})
chrome.windows.onRemoved.addListener(id=>session.remove('undo'+id))
chrome.tabs.onUpdated.addListener((id,change,t)=>{
  if(['pinned','groupId','url','status'].some(k=>k in change))refresh(t.windowId)
})
chrome.tabs.onActivated.addListener(({windowId})=>refresh(windowId))
chrome.tabs.onAttached.addListener((id,info)=>refresh(info.newWindowId))
chrome.tabs.onDetached.addListener((id,info)=>refresh(info.oldWindowId))
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.settings)refreshAll()})
chrome.runtime.onInstalled.addListener(refreshAll)
chrome.runtime.onStartup.addListener(refreshAll)
