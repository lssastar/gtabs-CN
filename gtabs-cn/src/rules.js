export const providers = {
  deepseek: ['DeepSeek 官方', 'https://api.deepseek.com','deepseek-flash'],
  custom: ['第三方 · OpenAI 兼容','',''],
  ollama: ['Ollama · 本机','http://localhost:11434/v1','qwen3:8b'],
  nano: ['Chrome 本地 AI','','gemini-nano']
}
export const defaults = {provider:'deepseek', baseUrl:providers.deepseek[1],model:providers.deepseek[2],
  threshold:30, keep:5, maxGroups:8, snippets:false, excluded:'localhost\n127.0.0.1\nmail.google.com', maxTitleLength:110}
export function config(options) {
  const p={...defaults,...options}
  if(!Object.hasOwn(providers,p.provider)) throw Error('请选择模型服务。')
  if(p.provider==='nano') return {...p,baseUrl:'',model:'gemini-nano',apiKey:''}
  if(p.provider==='deepseek') p.baseUrl=providers.deepseek[1]
  let u
  try {u=new URL(p.baseUrl.trim())} catch {throw Error('请填写完整接口地址，包含 https://。')}
  if(u.protocol!=='https:' && !(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))
    throw Error('远程接口必须使用 HTTPS。本机可使用 HTTP。')
  if(u.username||u.password||u.href.includes('?')||u.href.includes('#')) throw Error('请移除地址中的账号、参数或锚点。')
  p.baseUrl=u.origin+u.pathname.replace(/\/+$/,'').replace(/\/chat\/completions$/,'')
  p.model=p.model.trim()
  if(!p.model)throw Error('请输入模型名称。')
  p.apiKey=p.provider==='ollama'?'':(p.apiKey||'').trim()
  if(!p.apiKey && (p.provider==='deepseek'||p.provider==='custom'&&u.protocol==='https:'))throw Error('请输入此服务的 API Key。')
  return p
}
export function permission(p) {
  if(p.snippets) return {origins:['https://*/*','http://*/*']}
  if(!p.baseUrl) return {origins:[]}
  const u=new URL(p.baseUrl)
  return {origins:[u.protocol+'//'+u.hostname+'/*']}
}
export function domains(s) {
  return s.split(/[\s,，;；]+/).filter(Boolean).map(x=>{
    try {return new URL('https://'+x.replace(/^(https?:\/\/)?(\*\.)?/i,'')).hostname.toLowerCase().replace(/\.$/,'')}
    catch{throw Error('请检查排除域名列表。')}
  })
}
export function selectTabs(tabs,times,p) {
  const block=domains(p.excluded)
  const open=tabs.filter(t=>!t.incognito&&!t.pinned&&t.groupId===-1&&/^https?:\/\//i.test(t.url)&&!t.pendingUrl)
  const eligible=open.filter(t=>{
    const h=new URL(t.url).hostname.toLowerCase().replace(/\.$/,'')
    return !block.some(d=>h===d||h.endsWith('.'+d))
  })
  const byNew=[...eligible].sort((a,b)=>(times['born'+b.id]||0)-(times['born'+a.id]||0)||b.index-a.index)
  const recent=new Set(byNew.slice(0,p.keep).map(t=>t.id))
  return {eligible, recent, candidates:eligible.filter(t=>!recent.has(t.id))}
}
export function publicTab(t,i) {
  return {id:i+1,title:t.title||'',url:new URL(t.url).hostname,contentSignal:t.contentSignal}
}
export function badge(count,threshold) {
  return threshold>0 && count>=threshold ? String(count) : ''
}
