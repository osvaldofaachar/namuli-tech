const $=s=>document.querySelector(s)
const icons={
bag:'M4 7H20L21 21H3ZM9 9V6A3 3 0 1 1 15 6V9',
arrow:'M3 12H21M14 5L21 12L14 19',menu:'M3 6H21M3 12H21M3 18H21',
wa:'M4 16A9.5 9.5 0 1 1 8 20.6L2 22ZM8 7Q7 10 11 14T17 16L14 14L13 15Q10 13 9 11L10 10Z',
mail:'M2 4H22V20H2ZM2 5L12 13L22 5',search:'M17 17L22 22M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10',
globe:'M2 12A10 10 0 1 0 22 12A10 10 0 1 0 2 12M2 12H22M12 2Q2 12 12 22Q22 12 12 2',
pc:'M2 4H22V17H2ZM12 17V21M7 21H17M2 13H22',
code:'M7 7L2 12L7 17M17 7L22 12L17 17M14 4L10 20',
shield:'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6ZM8 12L11 15L16 9',
print:'M6 9V2H18V9M6 18H2V9H22V18H18M6 14H18V22H6ZM17 11.5H18',
disk:'M3 5A9 3 0 1 0 21 5A9 3 0 1 0 3 5M3 5V19A9 3 0 0 0 21 19V5M3 12A9 3 0 0 0 21 12',
soft:'M2 3H22V21H2ZM2 8H22M6 5.5H6.2M9 5.5H9.2M8 14L11 17L16 12'}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))
const serv=[
['pc','Assistência técnica','Montagem, reparação e manutenção de computadores e portáteis.','Diagnóstico de avarias, limpeza, substituição de peças e melhorias de memória ou armazenamento. Indica o modelo e o problema que observaste.'],
['code','Sites e aplicações','Sites profissionais, sistemas de gestão e aplicações web e móveis.','Desenvolvemos soluções à medida. Descreve o teu negócio, as tarefas que queres simplificar e quem vai utilizar a aplicação.'],
['soft','Sistemas e software','Instalação e configuração de sistemas operativos, drivers e programas.','Configuramos Windows ou Linux e as aplicações de que precisas. Indica o equipamento, o software e as licenças que já tens.'],
['shield','Antivírus e segurança','Remoção de vírus, instalação de antivírus e configuração de protecção.','Verificamos sinais de infecção, removemos software indesejado e configuramos a protecção do equipamento. Nunca envies palavras-passe.'],
['disk','Recuperação de ficheiros','Avaliação de discos, cartões e pens USB com ficheiros perdidos.','A recuperação depende do estado do suporte. Indica o dispositivo e o que aconteceu para avaliarmos as possibilidades.'],
['print','Impressoras e periféricos','Instalação de impressoras, scanners e outros acessórios.','Configuramos ligações USB e Wi-Fi, drivers, impressão e digitalização. Envia o modelo e o sistema operativo que utilizas.']]
const dialog=$('dialog'), panel=$('#panel')
function openPanel(title,body){
 panel.innerHTML='<h2 id="title">'+title+'</h2>'+body
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
function link(message,label){return `<a class="btn whats" target="_blank" rel="noopener" href="https://wa.me/258872263320?text=${encodeURIComponent(message)}">${icon('wa')}${label}</a>`}
$('#services').innerHTML=serv.map(([ic,n,d],i)=>`<button class="card" onclick="service(${i})"><span>${icon(ic)}</span>${icon('arrow')}<h3>${n}</h3><p>${d}</p></button>`).join('')
function service(i){
 const [,n,,d]=serv[i]
 openPanel(n,'<p>'+d+'</p>'+link('Olá, Namuli Tech! Gostaria de pedir uma cotação para '+n+'. ','Pedir cotação'))
}
let catalogo=[],cart={},groups=[],group='Todos',ready=false
const find=id=>catalogo.find(p=>p.id===id)
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function count(){
 $('#count').textContent=Object.values(cart).reduce((a,b)=>a+b,0)
 try{localStorage.setItem('namuli-cart',JSON.stringify(cart))}catch{}
}
async function load(){
 try{
  catalogo=await api();ready=true
  let saved=cart
  try{saved=JSON.parse(localStorage.getItem('namuli-cart'))||cart}catch{}
  cart={}
  for(const p of catalogo)if(Number.isInteger(saved[p.id])&&saved[p.id]>0&&p.stock!==0)cart[p.id]=Math.min(99,saved[p.id],p.stock??99)
  count()
  groups=['Todos',...new Set(catalogo.map(p=>p.grupo))]
  $('#filters').innerHTML=groups.map((n,i)=>`<button onclick="filterBy(${i})">${esc(n)}</button>`).join('')
  filterBy(0)
 }catch{$('#products').innerHTML='<p>Catálogo indisponível. <button class="add" onclick="load()">Tentar novamente</button></p>'}
}
function render(){
 const query=norm($('#search').value.trim())
 const list=catalogo.filter(p=>(group==='Todos'||p.grupo===group)&&norm(p.nome+' '+p.grupo).includes(query))
 $('#products').innerHTML=list.map(p=>`<article class="card"><button class="details" onclick="detail(${p.id})"><img loading="lazy" src="${esc(p.imagem)}" alt="">${photos(p).length>1?'<span class="badge">'+photos(p).length+' fotos</span>':''}<small>${esc(p.grupo)}</small><h3>${esc(p.nome)}</h3></button><div class="row"><strong>${money(p.preco)}</strong><button class="add" onclick="add(${p.id})" ${p.stock===0?'disabled>Esgotado':'>+ Adicionar'}</button></div></article>`).join('')||'<p>Sem resultados. <button class="add" onclick="reset()">Limpar filtros</button></p>'
}
function filterBy(i){group=groups[i];Array.from($('#filters').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i));render()}
function reset(){$('#search').value='';filterBy(0)}
$('#search').oninput=render;load()
function detail(id){
 const p=find(id)
 openPanel(esc(p.nome),`<div id="gallery"></div><strong>${money(p.preco)}</strong><p>${esc(p.info)}</p><button class="btn" onclick="add(${id})" ${p.stock===0?'disabled>Esgotado':'>Adicionar ao carrinho'}</button>`)
 const urls=photos(p)
 if(!urls.length)urls.push('/assets/icon.svg')
 const gallery=$('#gallery')
 gallery.innerHTML='<img class="item" alt=""><div class="thumbs"></div>'
 const main=gallery.querySelector('.item'), thumbs=gallery.querySelector('.thumbs')
 let current=0
 function display(i){
  current=(i+urls.length)%urls.length
  main.src=urls[current];main.alt=p.nome+' · '+(current+1)+' de '+urls.length
  Array.from(thumbs.children).forEach((el,j)=>el.setAttribute('aria-pressed',current===j))
 }
 if(urls.length>1){
  urls.forEach((src,i)=>{
   const btn=document.createElement('button')
   btn.setAttribute('aria-label','Ver fotografia '+(i+1))
   btn.innerHTML='<img src="'+esc(src)+'" alt="">'
   btn.onclick=()=>display(i);thumbs.append(btn)
  })
  let x
  main.ontouchstart=e=>x=e.touches[0].clientX
  main.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>45)display(current+(dx<0?1:-1))}
  gallery.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){display(current+(e.key==='ArrowLeft'?-1:1));thumbs.children[current].focus()}}
 }
 display(0)
}
function add(id){change(id,(cart[id]||0)+1)}
function change(id,q){if(q)cart[id]=Math.min(q,find(id).stock??99,99);else delete cart[id];count();cartView()}
function cartView(){
 const keys=Object.keys(cart).map(Number)
 if(!keys.length)return openPanel('O teu carrinho',ready?'<p>O carrinho está vazio.</p><a class="btn" href="#loja" onclick="dialog.close()">Visitar loja</a>':'<p>A aguardar o catálogo.</p>')
 const lines=keys.map(id=>cart[id]+' × '+find(id).nome).join('\n')
 const quote=keys.some(id=>find(id).preco===null)
 const rows=keys.map(id=>`<div class="cartrow"><strong>${esc(find(id).nome)}<br><small>${money(find(id).preco)} / un.</small></strong><div><button aria-label="Diminuir" onclick="change(${id},${cart[id]-1})">−</button> ${cart[id]} <button aria-label="Aumentar" onclick="add(${id})" ${cart[id]>=Math.min(99,find(id).stock??99)?'disabled':''}>+</button><button class="remove" onclick="change(${id},0)">Remover</button></div></div>`).join('')
 const total=keys.reduce((a,id)=>a+cart[id]*find(id).preco,0)
 openPanel('O teu carrinho',rows+(quote?'<p>Há produtos sem preço. Pede uma cotação para o conjunto ou retira esses artigos para encomendar online.</p>'+link('Olá, Namuli Tech! Gostaria de uma cotação para:\n'+lines,'Pedir cotação no WhatsApp'):`<h3>Total · ${money(total)}</h3><form id="checkout"><label>Nome<input name="nome" autocomplete="name" minlength="2" maxlength="80" required></label><label>Telefone<input type="tel" name="telefone" autocomplete="tel" placeholder="+258 87 000 0000" required maxlength="24"></label><label>Nota opcional<input name="nota" maxlength="300"></label><small>Guardamos os dados para tratar da encomenda. Stock e pagamento sujeitos a confirmação. Sem cobrança online.</small><div role="alert"></div><button class="btn">Enviar encomenda</button></form>`)+'<button class="back" onclick="dialog.close()">Continuar a escolher</button>')
 if(!quote)$('#checkout').onsubmit=async e=>{
  e.preventDefault()
  const f=e.target,btn=f.querySelector('button')
  if(btn.disabled)return
  btn.disabled=true
  try{
   const items=keys.map(id=>({id,q:cart[id],preco:find(id).preco,versao:find(id).versao}))
   const sig=JSON.stringify(items)
   let key=crypto.randomUUID()
   try{const old=JSON.parse(sessionStorage.getItem('nt-order'));if(old?.sig===sig)key=old.key;sessionStorage.setItem('nt-order',JSON.stringify({sig,key}))}catch{}
   const {ref}=await api({action:'order',key,items,...Object.fromEntries(new FormData(f))})
   cart={};count();try{sessionStorage.removeItem('nt-order')}catch{}
   openPanel('Pedido recebido',`<h3>${esc(ref)}</h3><p>Total de ${money(total)}. Guarda a referência. Vamos contactar-te para confirmar a disponibilidade e combinar o pagamento.</p>`+link('Olá! Gostaria de acompanhar a encomenda '+ref+'.','Falar sobre o pedido'))
  }catch(err){btn.disabled=false;f.querySelector('[role=alert]').textContent=err.message;if(err.status===409){btn.disabled=true;f.querySelector('[role=alert]').innerHTML+=' <button type="button" onclick="location.reload()">Actualizar loja</button>'}}
 }
}
function privacy(){openPanel('Privacidade','<p>Este navegador guarda o carrinho e uma referência temporária para evitar pedidos repetidos. Ao encomendar, o nome, telefone, nota e artigos são guardados pela Namuli Tech no Netlify para gerir o pedido.</p><p>Se usares uma ligação para o WhatsApp, os artigos ou a referência seguem no link. A mensagem só é enviada quando confirmares no WhatsApp.</p><p>Para consultar ou pedir a remoção dos teus dados, escreve para namulitechlda@gmail.com.</p>')}
function menu(on){$('#menu').classList.toggle('open',on);$('#menuBtn').setAttribute('aria-expanded',on)}
$('#menuBtn').onclick=()=>menu(!$('#menu').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menuBtn'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
function active(){
 let a=[...document.querySelectorAll('nav a')]
 let current=scrollY+innerHeight>=document.documentElement.scrollHeight-3?a.at(-1):a.filter(l=>$(l.hash).getBoundingClientRect().top<155).pop()
 a.forEach(l=>l.classList.toggle('active',l===current))
}
window.addEventListener('scroll',active);active()
