import {config,defaults,domains,permission,providers,publicTab} from './rules.js'
import {scan,apply,undo} from './layout.js'
import {COLORS} from './types.js'
import {testConnection} from './llm.js'
import {enrichTabsWithContentSignals} from './content.js'
import {suggest} from './grouper.js'

const $=id=>document.getElementById(id)
const el=(tag,cls,text)=>{
  const n=document.createElement(tag)
  n.className=cls||''
  if(text)n.textContent=text
  return n
}
const storage=chrome.storage.local
const names=['灰色','蓝色','红色','黄色','绿色','粉色','紫色','青色','橙色']
const shades=['#8c969c','#4684dc','#c84949','#e5b528','#27815a','#e26eac','#8657c8','#26a8bc','#e98d3e']
let p,windowId,scope=[],groups=[],busy=false,timer,serial=0
const saved=async()=>({...defaults,...(await storage.get('settings')).settings})
const fields=['keep','threshold','maxGroups']
function note(text='',bad=false){
  const n=$('status')
  n.textContent=text
  n.className=bad?'error':''
  n.hidden=!text
  clearTimeout(timer)
  if(!bad&&text)timer=setTimeout(()=>{n.hidden=true},6500)
}
async function act(fn){
  if(busy)return
  busy=true
  const locked=[...document.querySelectorAll('button,input,textarea,select')].filter(n=>!n.disabled)
  locked.forEach(n=>n.disabled=true)
  note()
  try{await fn()}catch(e){
    note(e instanceof SyntaxError?'接口响应不是有效 JSON，请核对地址。':e.message||'操作未完成，请重试。',true)
  }finally{
    busy=false
    locked.forEach(n=>n.disabled=false)
    $('undo').hidden=!(await chrome.storage.session.get('undo'+windowId))['undo'+windowId]
  }
}
function endpoint(){
  const base=$('base').value.trim().replace(/\/+$/,'').replace(/\/chat\/completions$/,'')
  $('endpoint').textContent=base?'请求地址 '+base+'/chat/completions':'使用 OpenAI Chat Completions 格式，地址须包含服务商要求的路径，如 /v1。'
}
function preset(id,old){
  const [,base,model]=providers[id]
  $('provider').value=id
  $('remote').hidden=id==='nano'
  $('local').hidden=id!=='nano'
  $('base').value=old?.baseUrl??base
  $('base').readOnly=id==='deepseek'
  $('model').value=old?.model??model
  $('key').value=old?.apiKey||''
  $('keyRow').hidden=id==='ollama'
  $('models').replaceChildren(...(id==='deepseek'?['deepseek-flash','deepseek-v4-pro']:[]).map(v=>new Option(v,v)))
  endpoint()
}
function openSettings(on){
  $('config').hidden=!on
  $('home').hidden=on
  if(!on)$('key').value=''
  $('settings').textContent=on?'返回整理':'模型与设置'
  if(on){
    preset(p.provider,p)
    fields.forEach(k=>$(k).value=p[k])
    $('snippets').checked=p.snippets
    $('excluded').value=p.excluded
  }
  window.scrollTo(0,0)
}
function draft(){
  const cfg=config({provider:$('provider').value,baseUrl:$('base').value,model:$('model').value,apiKey:$('key').value,
    snippets:$('snippets').checked,excluded:$('excluded').value.trim(),
    ...Object.fromEntries(fields.map(k=>[k,Number($(k).value)]))})
  domains(cfg.excluded)
  return cfg
}
async function authorize(cfg){
  const req=permission(cfg)
  if(req.origins.length&&!await chrome.permissions.request(req))throw Error('未获得所需的网站权限，设置保持不变。')
}
function item(t,parent){
  const row=el('label','item')
  const box=el('input')
  box.type='checkbox'
  box.checked=true
  const host=new URL(t.url).hostname
  const label=el('span','',t.title||host)
  label.title=(t.title||'')+' · '+host
  label.append(el('small','',host))
  row.append(box,label)
  parent.append(row)
  return {t,box}
}
function countSelected(){
  const n=scope.filter(i=>i.box.checked).length
  $('ready').textContent=n
  $('generate').textContent=n?'生成分组建议 · '+n+' 页':'生成分组建议'
}
async function refresh(){
  const s=++serial
  const next=await saved()
  const data=await scan(windowId,next)
  if(s!==serial)return
  p=next
  $('groups').replaceChildren()
  $("changed").hidden=true
  groups=[]
  $('preview').hidden=true
  $('start').hidden=false
  $('count').textContent=data.tabs.length
  $('recent').textContent=data.recent.size
  $('other').textContent=data.tabs.length-data.eligible.length
  $('candidates').replaceChildren()
  scope=data.candidates.map(t=>item(t,$('candidates')))
  $('scope').hidden=!scope.length
  $('scope').open=false
  countSelected()
  $('info').textContent=providers[p.provider][0]+' · '+(p.model||'未设置')+' · '+(p.snippets?'含网页片段':'仅标题与域名')
  $('hint').textContent=scope.length<2?'至少需要 2 个待整理网页。可在设置中减少保留页数。':
   '只处理所选未分组网页，跳过固定页和排除域名。先预览，再确认。'+
   (p.baseUrl?' 数据将发往 '+new URL(p.baseUrl).host+'。':' 数据由 Chrome 在本机处理。')
  $('undo').hidden=!(await chrome.storage.session.get('undo'+windowId))['undo'+windowId]
}
function render(groupsIn,parts){
  $('groups').replaceChildren()
  groups=groupsIn.map(g=>{
    const card=el('div','group'),head=el('div','groupHead')
    const all=el('input'),name=el('input'),color=el('select')
    all.type='checkbox'
    all.checked=true
    all.title='选择整组'
    name.value=g.name
    name.maxLength=40
    name.setAttribute('aria-label','分组名称')
    color.setAttribute('aria-label','标签组颜色')
    COLORS.forEach((v,i)=>color.add(new Option(names[i],v)))
    color.value=g.color
    color.onchange=()=>card.style.setProperty('--color',shades[COLORS.indexOf(color.value)])
    color.onchange()
    head.append(all,name,color)
    card.append(head)
    const items=g.tabs.map(t=>item(t,card))
    all.onchange=()=>items.forEach(i=>i.box.checked=all.checked)
    for(const i of items)i.box.onchange=()=>{
      all.checked=items.every(j=>j.box.checked)
      all.indeterminate=!all.checked&&items.some(j=>j.box.checked)
    }
    $('groups').append(card)
    return {name,color,items}
  })
  $('summary').textContent=groups.length+' 个建议组，可改名、换色或取消勾选。'+(p.snippets?'已提取 '+parts+' 页的片段。':'')
  $('start').hidden=true
  $('preview').hidden=false
  window.scrollTo(0,0)
}
async function generate(){
  const cfg=config(p)
  const current=await saved()
  if(['apiKey','provider','baseUrl','model','snippets','keep','excluded'].some(k=>current[k]!==p[k]))throw Error('设置已经更改，请刷新。')
  const chosen=scope.filter(i=>i.box.checked).map(i=>i.t)
  if(chosen.length<2)throw Error('请至少选择两个网页。')
  const req=permission(cfg)
  if(req.origins.length&&!await chrome.permissions.contains(req))throw Error('请在模型与设置中重新保存并授权。')
  const fresh=await scan(windowId,cfg)
  if(!chosen.every(t=>fresh.candidates.some(x=>x.id===t.id&&x.url===t.url)))throw Error('标签已变更，请刷新后再整理。')
  const btn=$('generate')
  btn.textContent='正在分析，请保持侧栏打开…'
  try{
    const data=p.snippets?await enrichTabsWithContentSignals(chosen):chosen
    const {suggestions}=await suggest(data.map(publicTab),cfg,{})
    render(suggestions.map(g=>({...g,tabs:g.tabs.map(t=>chosen[t.id-1])})),data.filter(t=>t.contentSignal).length)
  }finally{countSelected()}
}
async function init(){
  windowId=(await chrome.windows.getCurrent()).id
  for(const [id,[label]] of Object.entries(providers))$('provider').add(new Option(label,id))
  $('provider').onchange=()=>preset($('provider').value)
  $('base').oninput=()=>{$('key').value='';endpoint()}
  $('settings').onclick=()=>act(async()=>{
    if($('config').hidden){p=await saved();openSettings(true)}
    else{openSettings(false);await refresh()}
  })
  $('form').onsubmit=e=>{
    e.preventDefault()
    act(async()=>{
      const cfg=draft()
      await authorize(cfg)
      await storage.set({settings:cfg})
      $('key').value=''
      openSettings(false)
      await refresh()
      note('设置已保存。')
    })
  }
  $('test').onclick=()=>act(async()=>{
    const cfg=draft()
    await authorize({...cfg,snippets:false})
    note('正在测试连接…')
    await testConnection(cfg)
    note('连接成功。请保存设置后使用。')
  })
  $('resetKey').onclick=()=>act(async()=>{
    const old=await saved()
    old.apiKey=''
    await storage.set({settings:old})
    p=old
    $('key').value=''
    note('已清除本机保存的 API Key。')
  })
  $('candidates').onchange=countSelected
  $('refresh').onclick=$('cancel').onclick=()=>act(refresh)
  $('generate').onclick=()=>act(generate)
  $('apply').onclick=()=>act(async()=>{
    const pending=groups.map(g=>({name:g.name.value,color:g.color.value,tabs:g.items.filter(i=>i.box.checked).map(i=>i.t)}))
    const n=await apply(windowId,await saved(),pending)
    await refresh()
    window.scrollTo(0,0)
    note('已整理 '+n+' 个标签页。')
  })
  $('undo').onclick=()=>act(async()=>{
    const n=await undo(windowId)
    await refresh()
    note('已撤销，处理了 '+n+' 个仍在本窗口的标签页。')
  })
  const changed=id=>{if(windowId===id)$('changed').hidden=false}
  chrome.tabs.onCreated.addListener(t=>changed(t.windowId))
  chrome.tabs.onRemoved.addListener((_,info)=>changed(info.windowId))
  chrome.tabs.onUpdated.addListener((_,change,t)=>{if('url'in change||'groupId'in change||'pinned'in change)changed(t.windowId)})
  chrome.tabs.onAttached.addListener((_,info)=>changed(info.newWindowId))
  chrome.tabs.onDetached.addListener((_,info)=>changed(info.oldWindowId))
  await refresh()
  if(!(await storage.get('settings')).settings)openSettings(true)
}
init().catch(e=>note(e.message,true))
