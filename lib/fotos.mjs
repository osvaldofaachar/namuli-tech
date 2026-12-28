import jpeg from 'jpeg-js'
import {randomUUID} from 'node:crypto'
const prefix='/api/foto/'
const valid=/^[0-9a-f-]{36}\.jpg$/
const key=id=>'fotos/'+id
function requirePhoto(ok,msg='Fotografia inválida. Selecciona outro ficheiro.'){
 if(!ok)throw Object.assign(new Error(msg),{status:400})
}
export const gallery=p=>p?.imagens??(p?.imagem&&p.imagem!=='/assets/icon.svg'?[p.imagem]:[])
function decode(uri){
 requirePhoto(uri.length<=480000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(uri))
 try{
  const image=jpeg.decode(Buffer.from(uri.slice(23),'base64'),{maxResolutionInMP:3,maxMemoryUsageInMB:96,tolerantDecoding:false})
  requirePhoto(image.width>0&&image.height>0&&image.width<=1600&&image.height<=1600)
  const {data,width,height}=image
  return jpeg.encode({data,width,height},90).data
 }catch{requirePhoto(false)}
}
export function prepare(body,old){
 const urls=body.imagens??(body.imagem?[body.imagem]:gallery(old))
 requirePhoto(Array.isArray(urls)&&urls.length<=8,'Usa até 8 fotografias.')
 const files=new Map()
 body.imagens=urls.map(url=>{
  requirePhoto(typeof url==='string')
  if(url.startsWith('data:')){
   const id=randomUUID()+'.jpg'
   files.set(key(id),decode(url))
   return prefix+id
  }
  requirePhoto(url.length<=500)
  if(url.startsWith(prefix)){
   requirePhoto(valid.test(url.slice(prefix.length))&&gallery(old).includes(url))
  }else{
   requirePhoto(/^\/assets\/(?:[1-9]\.webp|icon\.svg)$/.test(url)||(/^https:\/\//.test(url)&&URL.canParse(url)&&!new URL(url).username),'Usa uma imagem HTTPS válida.')
  }
  return url
 })
 return files
}
export function obsolete(old,keep){
 return gallery(old).filter(u=>u.startsWith(prefix)&&valid.test(u.slice(prefix.length))&&!keep.includes(u)).map(u=>key(u.slice(prefix.length)))
}
export async function clear(store,keys){
 await Promise.allSettled(Array.from(keys,k=>store.delete(k)))
}
export async function photo(req,store){
 const id=new URL(req.url).pathname.slice(prefix.length)
 if(req.method!=='GET'||!valid.test(id))return new Response(null,{status:404})
 const data=await store.get(key(id),{type:'arrayBuffer'})
 if(!data)return new Response(null,{status:404})
 return new Response(data,{headers:{'Content-Type':'image/jpeg','Cache-Control':'public,max-age=3600','X-Content-Type-Options':'nosniff'}})
}
