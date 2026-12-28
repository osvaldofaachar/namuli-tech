import {test} from 'node:test'
import assert from 'node:assert/strict'
import {api} from './lib/api.mjs'
import {randomUUID} from 'node:crypto'
let saved,cookie
const key=randomUUID(),origin='https://namuli.example'
const store={
 async getWithMetadata(){return structuredClone(saved)},
 async setJSON(_,data,opts){
  if(saved?saved.etag!==opts.onlyIfMatch:!opts.onlyIfNew)return {modified:false}
  saved={data,etag:randomUUID()};return {modified:true}
 }
}
async function call(b,code=200,auth=true,source=origin){
 const req=new Request(origin+'/api/loja',{method:b?'POST':'GET',body:JSON.stringify(b),headers:{origin:source,'Content-Type':'application/json',cookie:auth?cookie||'':''}})
 const r=await api(req,store,key)
 const v=await r.json();assert.equal(r.status,code,JSON.stringify(v))
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 return v
}
test('Permissões, origem e sessão',async()=>{
 await call({action:'admin'},401)
 await call({action:'save'},401)
 await call({action:'login',password:'errada'},401)
 await call({action:'login',password:key},403,false,'https://outra.example')
 await call({action:'login',password:key})
 assert.equal((await call({action:'admin'})).products.length,9)
 await call({action:'remove',id:1,versao:1},401,false)
})
test('Catálogo, encomendas simultâneas, reposição e histórico',async()=>{
 const p={action:'save',nome:'Teste',info:'',grupo:'Teste',preco:12345,stock:1}
 await call({...p,stock:-1},400)
 await call(p)
 const edit={...p,id:10,versao:1,preco:10123}
 await call(edit);await call(edit,409)
 const item={id:10,preco:10123,q:1,versao:2}
 const b={action:'order',nome:'Exemplo',telefone:'870000000',items:[item],key:randomUUID()}
 await call({...b,items:[{...item,preco:1}]},409,false)
 await call({...b,items:[{...item,q:2}]},409,false)
 const {ref}=await call(b,200,false)
 assert.equal((await call(b,200,false)).ref,ref)
 const next=await call({...b,key:randomUUID()},200,false)
 const move={action:'status',ref,from:'Pendente',to:'Confirmada'}
 await call(move,401,false)
 await call({action:'remove',id:10,versao:2},409)
 await Promise.all([call(move),call({...move,ref:next.ref},409)])
 assert.equal((await call())[0].stock,0)
 assert(!JSON.stringify(await call()).includes('870000000'))
 const cancel={...move,from:'Confirmada',to:'Cancelada'}
 await call(cancel);await call(cancel,409)
 assert.equal((await call())[0].stock,1)
 await call({...move,ref:next.ref})
 await call({...move,ref:next.ref,from:'Confirmada',to:'Entregue'})
 await call({action:'remove',id:10,versao:5})
 assert.equal((await call()).length,9)
 assert.equal((await call({action:'admin'})).orders[0].total,10123)
 await call({action:'logout'});await call({action:'admin'},401)
})
