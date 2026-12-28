const $=s=>document.querySelector(s), modal=$('dialog')
let data, tab='products',query='',filter='',timer
const states=['Pendente','Confirmada','Entregue','Cancelada']
function notify(msg){
 $('#notice').textContent=msg
 clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',4500)
}
function login(msg=''){
 data=null;modal.close();$('#panel').innerHTML='';$('#out').hidden=true
 $('#main').innerHTML=`<form id="login" class="box"><div class="tag">Namuli Tech</div><h2>Área administrativa</h2><label>Palavra-passe<input name="password" type="password" required autocomplete="current-password"></label><div role="alert">${esc(msg)}</div><button class="btn">Entrar →</button></form>`
 $('#login').onsubmit=async e=>{
  e.preventDefault()
  try{await api({action:'login',password:e.target.password.value});await refresh()}catch(err){login(err.message)}
 }
}
$('#out').onclick=async()=>{try{await api({action:'logout'});login()}catch{notify('Verifica a ligação antes de sair.')}}
async function refresh(){
 try{
  data=await api({action:'admin'})
  $('#out').hidden=false
  draw()
 }catch(err){login(err.status===401?'':err.message)}
}
function switchTo(t){tab=t;query='';filter='';draw()}
function draw(){
 const prod=tab==='products',ps=data.products,os=data.orders
 const metrics=[['Produtos',ps.length],['Unidades em stock',ps.reduce((a,p)=>a+(p.stock??0),0)],['Stock baixo (0–3)',ps.filter(p=>p.stock!==null&&p.stock<=3).length],['Pedidos pendentes',os.filter(o=>o.estado==='Pendente').length]]
 $('#main').innerHTML=`<div class="row"><div><div class="tag">Administração</div><h1>Gestão da loja</h1></div><button class="add" onclick="settingsForm()">Dados da loja</button><button class="add" onclick="refresh()">↻ Actualizar</button></div>
 <div class="metrics">${metrics.map(([n,v])=>`<div>${n}<strong>${v}</strong></div>`).join('')}</div>
 <div class="row tabs"><div><button aria-pressed="${prod}" onclick="switchTo('products')">Produtos</button><button aria-pressed="${!prod}" onclick="switchTo('orders')">Encomendas</button></div>${prod?'<button class="btn" onclick="edit()">+ Novo produto</button>':''}</div>
 <div class="row tools"><input class="field" aria-label="Pesquisar" type="search" value="${esc(query)}" placeholder="${prod?'Nome ou categoria':'Referência, cliente ou telefone'}" oninput="query=this.value;list()">
 <select aria-label="Filtrar" onchange="filter=this.value;list()"><option value="">${prod?'Todo o catálogo':'Todos os estados'}</option>${(prod?['Stock baixo','Esgotado','Sob consulta']:states).map(s=>`<option ${filter===s?'selected':''}>${s}</option>`).join('')}</select></div>
 <div id="list"></div>`
 list()
}
function list(){
 const prod=tab==='products'
 const items=data[tab].filter(p=>{
  const matches=(prod?p.nome+' '+p.grupo:p.ref+' '+p.nome+' '+p.telefone).toLowerCase().includes(query.toLowerCase())
  return matches&&(!filter||(!prod?p.estado===filter:filter==='Stock baixo'?p.stock!==null&&p.stock<=3:filter==='Esgotado'?p.stock===0:p.preco===null))
 })
 $('#list').innerHTML=items.map(p=>prod?`<div class="unit"><img alt="" src="${esc(p.imagem)}"><div><strong>${esc(p.nome)}</strong><small>${esc(p.grupo)}${p.destaque?" · Destaque":""}${p.anterior?" · Promoção":""}</small></div><b>${money(p.preco)}</b><span class="${p.stock!==null&&p.stock<=3?'low':''}">${p.stock===null?'Por confirmar':p.stock+' un.'}</span><button class="add" onclick="edit(${p.id})">Editar</button></div>`:
 `<div class="unit order"><div><strong>${p.ref} · ${esc(p.nome)}</strong><small>${new Date(p.data).toLocaleString('pt-PT',{timeZone:'Africa/Maputo'})}</small></div><b>${money(p.total)}</b><span class="${p.estado==='Pendente'?'low':''}">${p.estado}</span><button class="add" onclick="order('${p.ref}')">Abrir</button></div>`).join('')||'<p class="empty">Sem resultados para mostrar.</p>'
}
function show(title,content){
 $('#panel').innerHTML=`<h2 id="heading">${title}</h2>${content}<div role="alert"></div>`
 modal.showModal();modal.scrollTop=0
}
async function save(payload){
 const form=$('#product')
 if(form){
  form.inert=true
  form.querySelector('.progress').textContent='A guardar…'
  form.querySelector('button[type=submit]').textContent='A guardar…'
 }
 const buttons=modal.querySelectorAll('button')
 buttons.forEach(b=>b.disabled=true)
 try{
  await api(payload);modal.close();await refresh();notify('Alteração guardada.')
 }catch(e){
  if(e.status===401)login(e.message)
  else $('#panel [role=alert]').textContent=e.message
  }finally{
  buttons.forEach(b=>b.disabled=false)
  if(form){
   form.inert=false
   form.querySelector('button[type=submit]').textContent='Guardar'
   form.querySelector('.progress').textContent=''
  }
 }
}
function edit(id){
 const p=data.products.find(x=>x.id===id)||{}
 show(id?'Editar produto':'Novo produto',`<form id="product"><div class="fields">
 <label>Produto<input name="nome" maxlength="85" required value="${esc(p.nome)}"></label>
 <label>Categoria<input name="grupo" maxlength="38" list="groups" required value="${esc(p.grupo)}"></label>
 <datalist id="groups">${[...new Set(data.products.map(x=>x.grupo))].map(x=>'<option>'+esc(x)+'</option>').join('')}</datalist>
 <div class="split"><label>Preço (MT)<input name="preco" placeholder="Sob consulta" inputmode="decimal" value="${p.preco==null?'':(p.preco/100).toFixed(2).replace('.',',')}"></label>
 <label>Stock disponível<input name="stock" placeholder="A confirmar" type="number" min="0" max="999999" step="1" value="${p.stock??''}"></label></div>
 <small>Deixa o preço vazio para cotação. Com preço, indica o stock. Zero indica esgotado.</small>
 <label>Preço anterior (MT) · opcional<input name="anterior" inputmode="decimal" value="${p.anterior==null?'':(p.anterior/100).toFixed(2).replace('.',',')}" placeholder="Para mostrar uma promoção"></label>
 <label class="feature"><input type="checkbox" name="destaque" ${p.destaque?'checked':''}> Destacar na loja</label>
 <details class="specedit"><summary>Ficha técnica e garantia</summary>
 ${Object.entries(campos).map(([k,label])=>`<label>${label}${k==='outros'?`<textarea name="${k}" maxlength="600">${esc(p.ficha?.[k])}</textarea>`:`<input name="${k}" maxlength="150" value="${esc(p.ficha?.[k])}">`}</label>`).join('')}
 </details>
 <label>Descrição<textarea name="info" rows="3" maxlength="700">${esc(p.info)}</textarea></label>
 </div><section class="editor">
 <div class="row"><strong>Fotografias</strong><output></output></div>
 <input type="file" id="files" hidden multiple accept="image/jpeg,image/png,image/webp,image/heif,image/heic">
 <input type="file" id="camera" hidden accept="image/*" capture="environment">
 <button type="button" class="choose"><svg viewBox="0 0 24 24"><path d="M3 15V20H21V15M12 15V3M6 9L12 3L18 9"/></svg>Adicionar fotografias</button>
 <button type="button" class="camera">Tirar fotografia</button>
 <small>JPG, PNG ou WebP · Até 25 MB por foto. Podes seleccionar várias de uma vez.</small>
 <div class="progress" role="status"></div><div class="previews"></div>
 <details><summary>Adicionar por endereço HTTPS</summary><div class="row"><input class="address" aria-label="Endereço da fotografia" maxlength="500" placeholder="https://…"><button class="urladd add" type="button">Adicionar</button></div></details>
 </section><div class="row savebar"><button type="submit" class="btn">Guardar</button>${id?'<button class="danger" type="button" id="remove">Remover produto</button>':''}</div></form>`)
 const getPhotos=photoEditor($('#product'),p)
 if(id)$('#remove').onclick=()=>{if(confirm('Remover '+p.nome+' da loja?'))save({action:'remove',id,versao:p.versao})}
 $('#product').onsubmit=e=>{
  e.preventDefault()
  const b=Object.fromEntries(new FormData(e.target))
  const price=b.preco.trim().replace(',','.')
  if(price&&!/^\d{1,9}(\.\d{1,2})?$/.test(price))return $('#panel [role=alert]').textContent='Preço inválido. Exemplo válido 1299,50.'
  const old=b.anterior.trim().replace(',','.')
  if(old&&!/^\d{1,9}(\.\d{1,2})?$/.test(old))return $('#panel [role=alert]').textContent='Preço anterior inválido.'
  b.anterior=old?Math.round(Number(old)*100):null
  if(b.anterior!==null&&(!price||b.anterior<=Math.round(Number(price)*100)))return $('#panel [role=alert]').textContent='Indica um preço anterior maior do que o actual.'
  b.destaque=b.destaque==='on'
  b.ficha=Object.fromEntries(Object.keys(campos).map(k=>[k,b[k]]))
  const imagens=getPhotos();if(!imagens)return
  save({...b,imagens,action:'save',id,versao:p.versao,stock:b.stock===''?null:Number(b.stock),preco:price?Math.round(Number(price)*100):null})
 }
}
function order(ref){
 const o=data.orders.find(x=>x.ref===ref)
 const next={Pendente:['Confirmada','Cancelada'],Confirmada:['Entregue','Cancelada']}[o.estado]||[]
 show(ref,`<div class="tag">${o.estado}</div><h3>${esc(o.nome)}</h3><a class="back" href="https://wa.me/${o.telefone.slice(1)}?text=Encomenda%20${ref}" target="_blank" rel="noopener">${o.telefone} · WhatsApp ↗</a><p>${esc(o.nota)}</p>
 ${o.items.map(i=>`<div class="cartrow"><span>${i.q} × ${esc(i.nome)}<small>${money(i.preco)} / un.</small></span><b>${money(i.q*i.preco)}</b></div>`).join('')}
 <h3>Total · ${money(o.total)}</h3>
 <p>${o.estado==='Pendente'?'Confirmar retira as unidades do stock. Verifica o pedido com o cliente primeiro.':o.estado==='Confirmada'?'Stock já descontado. Cancelar repõe as unidades.':'Encomenda encerrada.'}</p>
 <div class="row">${next.map(n=>`<button class="${n==='Cancelada'?'danger':'btn'}" onclick="transition('${ref}','${o.estado}','${n}')">${n==='Confirmada'?'Confirmar':n==='Entregue'?'Marcar entregue':'Cancelar pedido'}</button>`).join('')}</div>`)
}
function transition(ref,from,to){if(confirm('Alterar '+ref+' para '+to+'?'))save({action:'status',ref,from,to})}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
refresh()

// Prepara cada fotografia em série para limitar a memória usada no telemóvel.
async function compress(file){
 if(file.size>25*1024*1024)throw Error('excede 25 MB')
 if(!/^(image\/(jpeg|png|webp|heic|heif)|)$/i.test(file.type))throw Error('formato não suportado')
 const image=new Image(),url=URL.createObjectURL(file)
 try{
  image.src=url
  try{await image.decode()}catch{throw Error('não foi possível abrir. Experimenta JPG ou PNG')}
  const max=Math.max(image.naturalWidth,image.naturalHeight)
  if(!max)throw Error('fotografia inválida')
  const canvas=document.createElement('canvas')
  for(const size of [1600,1280,1024,800,640]){
   const scale=Math.min(1,size/max)
   canvas.width=Math.max(1,Math.round(image.naturalWidth*scale))
   canvas.height=Math.max(1,Math.round(image.naturalHeight*scale))
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(image,0,0,canvas.width,canvas.height)
   for(const quality of [.91,.8]){
    const uri=canvas.toDataURL('image/jpeg',quality)
    if(uri.startsWith('data:image/jpeg;base64,')&&uri.length<=480000)return uri
   }
  }
  throw Error('não foi possível reduzir o tamanho')
 }finally{URL.revokeObjectURL(url)}
}
function photoEditor(form,p){
 const items=photos(p), box=form.querySelector('.editor')
 const grid=box.querySelector('.previews'), status=box.querySelector('.progress')
 const picker=box.querySelector('#files'), camera=box.querySelector('#camera')
 let busy=false
 function renderPhotos(){
  box.querySelector('output').textContent=items.length+' / 8'
  grid.innerHTML=items.map((url,i)=>`<div class="preview"><img alt="Fotografia ${i+1}" src="${esc(url)}"><button type="button" class="erase" aria-label="Remover fotografia ${i+1}" data-remove="${i}">×</button><button type="button" class="cover" data-cover="${i}" ${i?'':'disabled'}>${i?'Usar como capa':'✓ Capa'}</button></div>`).join('')
  box.querySelectorAll('.choose, .camera, .urladd').forEach(el=>el.disabled=items.length>=8)
 }
 grid.onclick=e=>{
  if(busy)return
  const d=e.target.dataset
  if(d.remove!==undefined)items.splice(Number(d.remove),1)
  else if(d.cover!==undefined)items.unshift(...items.splice(Number(d.cover),1))
  else return
  status.textContent='';renderPhotos()
 }
 async function insert(files){
  if(!files.length||busy)return
  const errors=[]
  busy=true
  form.querySelectorAll('button').forEach(b=>b.disabled=true)
  const start=items.length
  try{
   for(const [i,file] of Array.from(files).entries()){
    if(items.length>=8){errors.push('Limite de 8 atingido. Os restantes ficheiros ficaram de fora.');break}
    status.textContent='A preparar '+(i+1)+' de '+files.length+'…'
    try{
     const src=await compress(file)
     if(items.includes(src))errors.push(file.name+' já seleccionado.')
     else items.push(src)
    }catch(e){errors.push(file.name+' — '+e.message)}
   }
  }finally{
   busy=false
   picker.value=camera.value=''
   form.querySelectorAll('button').forEach(b=>b.disabled=false)
   renderPhotos()
   status.textContent=[items.length>start?'Guarda o produto para publicar as fotografias.':'',...errors].join(' ')
  }
 }
 picker.onchange=()=>insert(picker.files)
 camera.onchange=()=>insert(camera.files)
 box.querySelector('.choose').onclick=()=>picker.click()
 box.querySelector('.camera').onclick=()=>camera.click()
 box.ondragover=e=>{e.preventDefault();box.classList.add('over')}
 box.ondragleave=()=>box.classList.remove('over')
 box.ondrop=e=>{e.preventDefault();box.classList.remove('over');if(!form.inert)insert(e.dataTransfer.files)}
 const address=box.querySelector('.address')
 function addUrl(){
  const url=address.value.trim()
  if(!url.startsWith('https://')||!URL.canParse(url)||items.length>=8||items.includes(url)){
   status.textContent='Verifica o endereço HTTPS, as repetições e o limite de 8 imagens.'
   return false
  }
  items.push(url);address.value='';status.textContent='';renderPhotos();return true
 }
 box.querySelector('.urladd').onclick=addUrl
 address.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addUrl()}}
 renderPhotos()
 return ()=>busy||(address.value.trim()&&!addUrl())?null:items.slice()
}

function settingsForm(){
 const s=data.settings||{}
 const labels={zona:'Área de atendimento',morada:'Morada de atendimento',horario:'Horário',facebook:'Endereço HTTPS do Facebook',campanha:'Texto da campanha na loja'}
 show('Dados da loja',`<form id="settings">
 ${Object.entries(labels).map(([k,label])=>`<label>${label}<input name="${k}" maxlength="200" value="${esc(s[k])}"></label>`).join('')}
 <label>Avaliações de clientes<textarea rows="5" name="avaliacoes" maxlength="2000">${esc(s.avaliacoes)}</textarea></label>
 <small>Uma por linha, com assinatura. Publica apenas avaliações reais autorizadas. Os campos vazios ficam ocultos.</small>
 <button class="btn">Guardar dados</button></form>`)
 $('#settings').onsubmit=e=>{e.preventDefault();save({action:'settings',rev:s.rev||0,...Object.fromEntries(new FormData(e.target))})}
}
