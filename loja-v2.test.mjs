import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {api} from './lib/api.mjs'
test('2.0 preserva fotos e dados antigos, valida promoções e separa configurações',async()=>{
 const origin='https://namuli.example',key=randomUUID()
 const original={id:1,nome:'Portátil',info:'',grupo:'PC',preco:4000,stock:3,versao:2,imagem:'/assets/1.webp',imagens:['/assets/1.webp','/api/foto/'+randomUUID()+'.jpg']}
 const state={next:2,products:[original],orders:[{ref:'NT-EXEMPLO'}]}
 let record={data:state,etag:'1'},cookie=''
 const store={async getWithMetadata(){return structuredClone(record)},async setJSON(_,data){record={data,etag:randomUUID()};return {modified:true}}}
 async function call(body,status=200,route=''){
  const res=await api(new Request(origin+'/api/loja'+route,{headers:{origin,cookie,'Content-Type':'application/json'},method:body?'POST':'GET',body:JSON.stringify(body)}),store,key)
  assert.equal(res.status,status)
  cookie=res.headers.get('set-cookie')?.split(';')[0]||cookie
  return res.json()
 }
 await call({action:'settings',rev:0},401)
 await call({action:'login',password:key})
 await call({...original,action:'save',anterior:3000},400)
 await call({...original,action:'save',anterior:5000,destaque:true,ficha:{marca:'Teste'}})
 await call({action:'settings',rev:0,horario:'Teste'})
 await call({action:'settings',rev:0},409)
 const pub=await call(undefined,200,'?v=2')
 assert.equal(pub.orders,undefined)
 assert.equal(pub.settings.horario,'Teste')
 assert.equal(pub.products[0].ficha.marca,'Teste')
 assert.deepEqual(pub.products[0].imagens,original.imagens)
 assert.deepEqual(await call(),pub.products)
 assert.deepEqual(record.data.orders,state.orders)
})
