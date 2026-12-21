import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const types={html:'text/html',js:'text/javascript',css:'text/css',mjs:'text/javascript'}
const server=http.createServer(async(req,res)=>{
 try {
 let name=req.url.slice(1)||'panel.html'
 if(!/^[a-z]+\.(js|html|css|mjs)$/.test(name))throw Error()
 let body=await readFile(name==='mock.mjs'?'tests/mock.mjs':'src/'+name,'utf8')
 if(name==='panel.js')body="import './mock.mjs'\n"+body
 res.writeHead(200,{'Content-Type':types[name.split('.').at(-1)]+'; charset=utf-8'})
 res.end(body)
 }catch {res.writeHead(404);res.end()}
})
server.listen(48137,'127.0.0.1',()=>console.log('http://127.0.0.1:48137/'))
setTimeout(()=>server.close(),900000)
