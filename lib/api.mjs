import {prepare,obsolete,clear} from './fotos.mjs'
import {createHmac,randomUUID,timingSafeEqual,createHash} from 'node:crypto'
import {catalogo} from './seed.mjs'
const fresh=()=>({next:10,orders:[],products:catalogo.map(p=>({...p,imagem:'/assets/'+p.id+'.webp',stock:null,preco:null,versao:1}))})
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store',...headers}})
function check(ok,msg='Dados inválidos.',status=400){if(!ok)throw Object.assign(new Error(msg),{status})}
function str(v,max,min=1){
 check(typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max,'Verifica os campos de texto.')
 return v.trim()
}
const num=(v,max=999999)=>Number.isSafeInteger(v)&&v>=0&&v<=max
const digest=x=>createHash('sha256').update(x).digest()
const same=(a,b)=>timingSafeEqual(digest(a),digest(b))
const sign=(exp,key)=>createHmac('sha256',key).update('namuli:'+exp).digest('hex')
function product(p,old={}){
 const imagens=p.imagens,imagem=imagens[0]||'/assets/icon.svg'
 check(p.preco===null||num(p.preco,99999999999)&&p.preco>0,'Preço inválido.')
 check(p.stock===null||num(p.stock),'Stock inválido.')
 check(p.preco===null||p.stock!==null,'Indica o stock para vender com preço.')
 const anterior=p.anterior===undefined?old.anterior??null:p.anterior
 check(anterior===null||(p.preco!==null&&num(anterior,99999999999)&&anterior>p.preco),'O preço anterior deve ser superior ao preço actual.')
 const ficha={}
 for(const k of ['marca','modelo','processador','ram','armazenamento','ecra','estado','garantia','acessorios','outros'])
  ficha[k]=str(p.ficha?.[k]??old.ficha?.[k]??'',k==='outros'?600:150,0)
 return {anterior,ficha,destaque:(p.destaque??old.destaque)===true,nome:str(p.nome,85),grupo:str(p.grupo,38),info:str(p.info,700,0),imagem,imagens,preco:p.preco,stock:p.stock}
}
function update(s,b){
 const {products,orders}=s
 const byId=id=>products.find(p=>p.id===id)
 if(b.action==='settings'){
  const rev=s.settings?.rev??0
  check(b.rev===rev,'Actualiza o painel antes de guardar.',409)
  const settings={rev:rev+1}
  for(const k of ['zona','morada','horario','facebook','campanha','avaliacoes'])settings[k]=str(b[k]??'',k==='avaliacoes'?2000:200,0)
  check(!settings.facebook||/^https:\/\/(www\.|m\.)?facebook\.com\/[^\s]+$/i.test(settings.facebook),'Usa o endereço completo da página no Facebook.')
  s.settings=settings
  return {ok:true}
 }
 if(b.action==='order'){
  check(typeof b.key==='string'&&/^[a-f0-9-]{36}$/.test(b.key))
  const prev=orders.find(o=>o.key===b.key)
  if(prev)return {ref:prev.ref}
  check(Array.isArray(b.items)&&b.items.length&&b.items.length<=50)
  const ids=new Set()
  const items=b.items.map(i=>{
   const p=byId(i.id)
   check(p&&p.preco!==null&&p.preco===i.preco&&p.versao===i.versao,'O catálogo mudou. Actualiza a loja antes de encomendar.',409)
   check(!ids.has(i.id)&&num(i.q,99)&&i.q>0)
   ids.add(i.id)
   check(i.q<=p.stock,'Stock insuficiente para '+p.nome+'.',409)
   return {id:p.id,nome:p.nome,preco:p.preco,q:i.q}
  })
  const telefone=str(b.telefone,24).replace(/[ ()-]/g,'')
  check(/^(?:\+?258)?[0-9]{9}$/.test(telefone),'Indica um número moçambicano com 9 dígitos.')
  const ref='NT-'+randomUUID().slice(0,8).toUpperCase()
  orders.unshift({ref,key:b.key,nome:str(b.nome,80,2),telefone:'+258'+telefone.slice(-9),nota:str(b.nota||'',300,0),data:new Date().toISOString(),estado:'Pendente',items,total:items.reduce((a,i)=>a+i.preco*i.q,0)})
  return {ref}
 }
 if(b.action==='status'){
  const o=orders.find(x=>x.ref===b.ref)
  check(o&&o.estado===b.from,'A encomenda mudou. Actualiza o painel.',409)
  const transitions={Pendente:['Confirmada','Cancelada'],Confirmada:['Entregue','Cancelada']}
  check(transitions[o.estado]?.includes(b.to),'Transição inválida.',409)
  const delta=b.to==='Confirmada'?-1:o.estado==='Confirmada'&&b.to==='Cancelada'?1:0
  if(delta)for(const i of o.items){
   const p=byId(i.id)
   check(p&&p.stock!==null&&p.stock+delta*i.q>=0,'Stock insuficiente para '+i.nome+'. Actualiza o produto.',409)
   p.stock+=delta*i.q;p.versao++
  }
  o.estado=b.to
  return {ok:true}
 }
 if(b.action==='save'&&!b.id){
  products.unshift({...product(b),id:s.next++,versao:1})
  return {ok:true}
 }
 const p=byId(b.id)
 check(p&&p.versao===b.versao,'O produto mudou. Actualiza o painel e tenta de novo.',409)
 const pending=orders.some(o=>['Pendente','Confirmada'].includes(o.estado)&&o.items.some(i=>i.id===p.id))
 check(!pending||(b.action==='save'&&b.stock!==null),'Há encomendas abertas para este produto. Conclui-as antes de remover o produto ou o controlo de stock.',409)
 if(b.action==='remove')products.splice(products.indexOf(p),1)
 else {check(b.action==='save');Object.assign(p,product(b,p),{versao:p.versao+1})}
 return {ok:true}
}
export async function api(req,store,key,local=false){
 try{
  const read=()=>store.getWithMetadata('loja',{type:'json'})
  if(req.method==='GET'){
   const {products,settings={}}=(await read())?.data??fresh()
   return reply(new URL(req.url).searchParams.get('v')==='2'?{products,settings}:products)
  }
  check(req.method==='POST'&&req.headers.get('origin')===new URL(req.url).origin&&req.headers.get('content-type')?.split(';')[0]==='application/json','Pedido não permitido.',403)
  const raw=await req.text();check(Buffer.byteLength(raw)<=3900000,"As fotografias excedem o limite.",413)
  let b;try{b=JSON.parse(raw)}catch{check(false)}
  check(b&&typeof b.action==='string')
  check(b.action==='save'||raw.length<=16000)
  const cookie=(v,n)=>({'Set-Cookie':'ntsession='+v+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+n+(local?'':'; Secure')})
  if(b.action==='logout')return reply({},200,cookie('',0))
  check(key&&key.length>=16,'Configuração em falta. Define ADMIN_PASSWORD com pelo menos 16 caracteres.',503)
  if(b.action==='login'){
   check(typeof b.password==='string'&&same(b.password,key),'Palavra-passe incorrecta.',401)
   const exp=Date.now()+8*3600000
   return reply({},200,cookie(exp+'.'+sign(exp,key),28800))
  }
  if(b.action!=='order'){
   const [,exp,mac]=req.headers.get('cookie')?.match(/(?:^|; *)ntsession=(\d+)\.([a-f0-9]{64})(?:;|$)/)||[]
   check(exp>Date.now()&&same(mac,sign(exp,key)),'Inicia sessão para continuar.',401)
  }
  if(b.action==='admin')return reply((await read())?.data??fresh())
  let files,attempting=false
  try{
   for(let i=0;i<5;i++){
    const record=await read(), state=record?.data??fresh()
    const old=state.products.find(p=>p.id===b.id)
    if(b.action==='save'&&!files)files=prepare(b,old)
    const remove=['save','remove'].includes(b.action)?obsolete(old,b.action==='save'?b.imagens:[]):[]
    const result=update(state,b)
    // Os ficheiros só são publicados no catálogo depois de todas as gravações.
    if(i===0&&files?.size){
     const writes=await Promise.allSettled([...files].map(([k,v])=>store.set(k,v)))
     check(writes.every(r=>r.status==='fulfilled'),'Falha ao guardar fotografias. Tenta novamente.',503)
    }
    attempting=true
    const {modified}=await store.setJSON('loja',state,record?{onlyIfMatch:record.etag}:{onlyIfNew:true})
    if(modified){
     await clear(store,remove)
     return reply(result)
    }
    attempting=false
   }
   check(false,'Loja ocupada. Tenta novamente.',409)
  }finally{
   // Se o resultado da gravação for incerto, preserva os ficheiros.
   if(!attempting&&files?.size)await clear(store,files.keys())
  }
 }catch(e){return reply({error:e.status?e.message:'Não foi possível concluir a operação. Tenta novamente.'},e.status||500)}
}
