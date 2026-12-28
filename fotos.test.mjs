import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import jpeg from 'jpeg-js'
import {api} from './lib/api.mjs'
import {photo} from './lib/fotos.mjs'
const origin='https://namuli.example',password=randomUUID()
const jpegURL='data:image/jpeg;base64,'+jpeg.encode({data:Buffer.alloc(64,240),width:4,height:4}).data.toString('base64')
test('Autorização, ficheiros, capa, validação, falha parcial e limpeza',async()=>{
 let cookie='',record=null,fail=false
 const files=new Map()
 const store={
  async getWithMetadata(){return structuredClone(record)},
  async setJSON(k,data){record={data,etag:randomUUID()};return {modified:true}},
  async set(k,v){if(fail&&files.size>1)throw Error('falha');files.set(k,v)},
  async get(k){return files.get(k)},
  async delete(k){files.delete(k)}
 }
 async function call(b,status=200){
  const r=await api(new Request(origin+'/api/loja',{method:b?'POST':'GET',headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify(b)}),store,password)
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
  const data=await r.json()
  assert.equal(r.status,status,JSON.stringify(data));return data
 }
 const p={action:'save',nome:'Portátil',grupo:'PC',info:'',preco:null,stock:null,imagens:[jpegURL,jpegURL]}
 await call(p,401)
 await call({action:'login',password})
 await call({...p,imagens:['data:image/jpeg;base64,Zm9v']},400)
 await call({...p,imagens:Array(9).fill(jpegURL)},400)
 await call(p)
 const prod=(await call())[0]
 const [one,two]=prod.imagens
 assert.equal(prod.imagem,one);assert.equal(files.size,2)
 const image=await photo(new Request(origin+one),store)
 assert.equal(image.headers.get('Content-Type'),'image/jpeg')
 assert.equal(jpeg.decode(Buffer.from(await image.arrayBuffer())).width,4)
 await call({...p,id:10,versao:1,imagens:[two]})
 assert.equal((await call())[0].imagem,two)
 assert.equal((await photo(new Request(origin+one),store)).status,404)
 fail=true;await call(p,503);assert.equal(files.size,1)
 await call({action:'remove',id:10,versao:2});assert.equal(files.size,0)
})
