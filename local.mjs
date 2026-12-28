import {photo} from './lib/fotos.mjs'
// Servidor de desenvolvimento. Só escuta no próprio computador.
import {api} from './lib/api.mjs'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
const key=process.env.ADMIN_PASSWORD||randomBytes(18).toString('base64url')
if(!process.env.ADMIN_PASSWORD)console.log('Palavra-passe local temporária',key)
const filename='.local.json'
const dir='.fotos-locais'
fs.mkdirSync(dir,{recursive:true})
const fileFor=k=>path.join(dir,path.basename(k))
const store={
 async set(k,v){fs.writeFileSync(fileFor(k),v)},
 async get(k){return fs.existsSync(fileFor(k))?fs.readFileSync(fileFor(k)):null},
 async delete(k){fs.rmSync(fileFor(k),{force:true})},
 async getWithMetadata(){return fs.existsSync(filename)?JSON.parse(fs.readFileSync(filename,'utf8')):null},
 async setJSON(_,data,opts){
  const current=fs.existsSync(filename)?JSON.parse(fs.readFileSync(filename,'utf8')):null
  if(current?current.etag!==opts.onlyIfMatch:!opts.onlyIfNew)return {modified:false}
  fs.writeFileSync(filename+'.tmp',JSON.stringify({data,etag:randomBytes(12).toString('hex')}),{mode:0o600})
  fs.renameSync(filename+'.tmp',filename)
  return {modified:true}
 }
}
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.ttf':'font/ttf','.webp':'image/webp'}
const base=path.resolve('public')
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:8877')
  if(url.pathname.startsWith('/api/foto/')){
   const r=await photo(new Request(url,{method:req.method}),store)
   res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return
  }
  if(url.pathname==='/api/loja'){
   let text='';for await(const chunk of req)text+=chunk
   const response=await api(new Request(url,{method:req.method,headers:req.headers,body:text||undefined}),store,key,true)
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());return
  }
  const file=path.join(base,url.pathname+(url.pathname.endsWith('/')?'index.html':''))
  if(!file.startsWith(base+path.sep)||!fs.statSync(file).isFile())throw Error()
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'text/plain'});res.end(fs.readFileSync(file))
 }catch{res.writeHead(404);res.end()}
}).listen(8877,'127.0.0.1',()=>console.log('http://127.0.0.1:8877/admin/'))
