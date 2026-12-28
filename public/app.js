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
  const r=await fetch('/api/loja?v=2',{cache:'no-store'})
  if(!r.ok)throw Error()
  const body=await r.json()
  catalogo=body.products||body;ready=true
  fav=readList('fav');compare=readList('compare').slice(0,3)
  configure(body.settings||{})
  let saved=cart
  try{saved=JSON.parse(localStorage.getItem('namuli-cart'))||cart}catch{}
  cart={}
  for(const p of catalogo)if(Number.isInteger(saved[p.id])&&saved[p.id]>0&&p.stock!==0)cart[p.id]=Math.min(99,saved[p.id],p.stock??99)
  count()
  groups=['Todos',...new Set(catalogo.map(p=>p.grupo))]
  $('#filters').innerHTML=groups.map((n,i)=>`<button onclick="filterBy(${i})">${esc(n)}</button>`).join('')
  filterBy(0);if(productId)detail(Number(productId))
 }catch{const area=$(productId?'#produto':'#products');area.innerHTML='<p>Catálogo indisponível. <button class="add" onclick="load()">Tentar novamente</button></p>'}
}
const productId=new URLSearchParams(location.search).get('produto')

if(productId){
 document.body.classList.add('single')
 $('#produto').hidden=false
 $('#produto').innerHTML='<p>A carregar o produto…</p>'
 document.querySelectorAll('a[href^="#"]').forEach(a=>a.setAttribute('href','/'+a.getAttribute('href')))
}
function readList(k){
 try{const a=JSON.parse(localStorage.getItem('nt-'+k));if(Array.isArray(a))return a.filter(n=>find(n))}catch{}
 return []
}
let fav=[],compare=[],onlySaved=false,onlyOffers=false,brand='',timeout
function toast(msg){
 $('#toast').textContent=msg;clearTimeout(timeout)
 timeout=setTimeout(()=>$('#toast').textContent='',3000)
}
function toggleList(id,k){
 const list=k==='fav'?fav:compare
 if(list.includes(id))list.splice(list.indexOf(id),1)
 else if(k==='compare'&&list.length>=3)return toast('Podes comparar até três produtos.')
 else list.push(id)
 try{localStorage.setItem('nt-'+k,JSON.stringify(list))}catch{}
 syncActions()
 if(onlySaved&&k==='fav')render()
}
function syncActions(){
 $('#saved').textContent='♡ Favoritos ('+fav.length+')'
 $('#compare').textContent='Comparar ('+compare.length+')'
 $('#saved').setAttribute('aria-pressed',onlySaved)
 $('#offers').setAttribute('aria-pressed',onlyOffers)
 document.querySelectorAll('[data-fav]').forEach(b=>{
  const on=fav.includes(+b.dataset.fav)
  b.setAttribute('aria-pressed',on);b.textContent=on?'♥':'♡'
 })
 document.querySelectorAll('[data-cmp]').forEach(b=>{
  const on=compare.includes(+b.dataset.cmp)
  b.setAttribute('aria-pressed',on);b.textContent=on?'✓ Seleccionado':'＋ Comparar'
 })
}
function toggleSaved(){onlySaved=!onlySaved;render()}
function toggleOffers(){onlyOffers=!onlyOffers;render()}
const stock=p=>p.stock===null?'Disponibilidade a confirmar':p.stock===0?'Esgotado':p.stock<=3?'Em stock · '+p.stock+' un.':'Em stock'
const price=p=>`<div class="price">${p.anterior?'<del>'+money(p.anterior)+'</del> ':''}<strong>${money(p.preco)}</strong></div>`
const favBtn=p=>`<button class="heart" aria-label="Favorito · ${esc(p.nome)}" data-fav="${p.id}" onclick="toggleList(${p.id},'fav')">♡</button>`
const compareBtn=p=>`<button class="cmp" data-cmp="${p.id}" onclick="toggleList(${p.id},'compare')">＋ Comparar</button>`
const addBtn=p=>`<button class="add" onclick="add(${p.id})" ${p.stock===0?'disabled>Esgotado':'>+ Adicionar'}</button>`
const url=p=>'/?produto='+p.id
const ribbon=p=>p.anterior?'<span class="promo">Promoção</span>':p.destaque?'<span class="promo pick">Destaque</span>':''
function card(p){
 return `<article class="card product">${favBtn(p)}${ribbon(p)}
 <a class="details" href="${url(p)}"><img loading="lazy" src="${esc(p.imagem)}" alt=""><small>${esc(p.grupo)}${photos(p).length>1?' · '+photos(p).length+' fotos':''}</small><h3>${esc(p.nome)}</h3></a>
 ${price(p)}<small class="stock ${p.stock>0?'yes':''}">${stock(p)}</small>
 <div class="row">${compareBtn(p)}${addBtn(p)}</div></article>`
}
function render(){
 const q=norm($('#search').value.trim()),sort=$('#sort').value
 const list=catalogo.filter(p=>(!brand||p.ficha?.marca===brand)&&(!onlySaved||fav.includes(p.id))&&(!onlyOffers||p.anterior)&&(group==='Todos'||p.grupo===group)&&norm([p.nome,p.grupo,...Object.values(p.ficha||{})].join(' ')).includes(q))
 list.sort((a,b)=>{
  if(sort==='new')return b.id-a.id
  if(sort==='featured')return Number(!!b.destaque)-Number(!!a.destaque)||Number(!!b.anterior)-Number(!!a.anterior)
  if(a.preco===null||b.preco===null)return Number(a.preco===null)-Number(b.preco===null)
  return (a.preco-b.preco)*(sort==='low'?1:-1)
 })
 $('#products').innerHTML=list.map(card).join('')||'<p>Sem resultados. <button class="add" onclick="reset()">Limpar filtros</button></p>'
 syncActions()
}
function filterBy(i){group=groups[i];Array.from($('#filters').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i));render()}
function reset(){$('#search').value=brand='';onlySaved=onlyOffers=false;$('#sort').value='featured';if($('#brand'))$('#brand').value='';filterBy(0)}
function compareView(){
 const ps=compare.map(find).filter(Boolean)
 if(!ps.length)return openPanel('Comparar produtos','<p>Selecciona «Comparar» nos produtos que queres analisar lado a lado. Podes escolher até três.</p>')
 const row=(label,values)=>'<tr><th scope="row">'+label+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
 const rows=Object.entries(campos).filter(([k])=>ps.some(p=>p.ficha?.[k])).map(([k,name])=>row(name,ps.map(p=>esc(p.ficha?.[k]||'—')))).join('')
 openPanel('Comparar produtos',`<div class="comparison"><table><thead><tr><th>Produto</th>${ps.map(p=>`<th><a href="${url(p)}"><img src="${esc(p.imagem)}" alt="">${esc(p.nome)}</a><button onclick="toggleList(${p.id},'compare');compareView()">Remover</button></th>`).join('')}</tr></thead>
 <tbody>${row('Preço',ps.map(price))}${row('Disponibilidade',ps.map(stock))}${row('Categoria',ps.map(p=>esc(p.grupo)))}${rows}${row('Descrição',ps.map(p=>esc(p.info)))}</tbody></table></div><a class="back" href="/#loja" onclick="dialog.close()">Voltar à loja</a>`)
}
function configure(s){
 const sale=catalogo.find(p=>p.anterior&&p.stock!==0)
 const featured=catalogo.find(p=>p.destaque&&p.stock!==0)
 const lead=sale||featured
 if(lead||s.campanha)$('#campaign').innerHTML=`<div class="campaign"><div><div class="tag">${sale?'Promoção':featured?'Em destaque':'Namuli Tech'}</div><h3>${esc(s.campanha||lead?.nome)}</h3>${lead?`<a href="${url(lead)}">${s.campanha?esc(lead.nome)+' · ':''}${money(lead.preco)} →</a>`:''}</div>${lead?`<img src="${esc(lead.imagem)}" alt="">`:''}</div>`
 const brands=[...new Set(catalogo.map(p=>p.ficha?.marca).filter(Boolean))].sort()
 if(brands.length)$('#brands').innerHTML='<label>Marcas <select id="brand" onchange="brand=this.value;render()"><option value="">Todas</option>'+brands.map(x=>'<option>'+esc(x)+'</option>').join('')+'</select></label>'
 if(s.facebook){$('#fb').href=s.facebook;$('#fb').textContent='Facebook · Namuli Tech ↗'}
 $('#local').innerHTML=[['Morada',s.morada],['Área de atendimento',s.zona||'Quelimane, Moçambique'],['Horário',s.horario]].filter(a=>a[1]).map(([a,b])=>'<p><b>'+a+'</b> · '+esc(b)+'</p>').join('')
 if(s.avaliacoes)$('#reviews').innerHTML='<h3>Avaliações de clientes</h3>'+s.avaliacoes.split('\n').filter(t=>t.trim()).map(t=>'<blockquote>'+esc(t)+'</blockquote>').join('')
}
function detail(id){
 const p=find(id)
 if(!p){$('#produto').innerHTML='<h2>Produto indisponível</h2><a class="btn" href="/#loja">Voltar à loja</a>';return}
 document.title=p.nome+' | Namuli Tech'
 const related=catalogo.filter(t=>t.id!==id&&t.stock!==0).sort((a,b)=>Number(b.grupo===p.grupo)-Number(a.grupo===p.grupo)).slice(0,3)
 const specs=Object.entries(campos).filter(([k])=>p.ficha?.[k]).map(([k,label])=>`<dt>${label}</dt><dd>${esc(p.ficha[k])}</dd>`).join('')
 const share='https://wa.me/?text='+encodeURIComponent(p.nome+' · '+money(p.preco)+' · Namuli Tech\n'+location.origin+url(p))
 $('#produto').innerHTML=`<a class="back" href="/#loja">← Voltar à loja</a>
 <div class="productPage"><div id="gallery"></div><div><div class="tag">${esc(p.grupo)}</div>
 <h1>${esc(p.nome)}</h1>${price(p)}<p class="stock ${p.stock>0?'yes':''}">${stock(p)}</p><p>${esc(p.info)}</p>
 <div class="buy">${addBtn(p)}${favBtn(p)}${compareBtn(p)}</div>
 <div class="buy"><a class="share" href="${share}" target="_blank" rel="noopener">${icon('wa')} Partilhar no WhatsApp</a><button onclick="compareView()">Ver comparação</button></div>
 <h3>Ficha técnica</h3>${specs?'<dl>'+specs+'</dl>':'<p>Consulta a nossa equipa para confirmar o modelo, as especificações e a garantia.</p>'}
 ${link('Olá! Gostaria de saber mais sobre '+p.nome+' '+location.origin+url(p),'Consultar a equipa')}</div></div>
 ${related.length?'<h2>Produtos relacionados</h2><div class="grid">'+related.map(card).join('')+'</div>':''}`
 syncActions()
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
 const enlarge=document.createElement('button')
 enlarge.className='enlarge';enlarge.textContent='⤢ Ampliar fotografia'
 main.onclick=enlarge.onclick=()=>{
  openPanel(esc(p.nome),'<div class="zoom"><img alt="'+esc(main.alt)+'" src="'+esc(main.src)+'"></div><button class="back" id="scalePhoto">Alternar tamanho</button>')
  $('#scalePhoto').onclick=()=>$('.zoom').classList.toggle('large')
 }
 gallery.append(enlarge)
 display(0)
}
function add(id){change(id,(cart[id]||0)+1)}
function change(id,q){if(q)cart[id]=Math.min(q,find(id).stock??99,99);else delete cart[id];count();cartView()}
function cartView(){
 const all=Object.keys(cart).map(Number),keys=all.filter(id=>find(id).preco!==null),other=all.filter(id=>find(id).preco===null)
 if(!all.length)return openPanel('O teu carrinho',ready?'<p>O carrinho está vazio.</p><a class="btn" href="/#loja" onclick="dialog.close()">Visitar loja</a>':'<p>A aguardar o catálogo.</p>')
 const lines=other.map(id=>cart[id]+' × '+find(id).nome).join('\n')
 const quote=link('Olá, Namuli Tech! Gostaria de uma cotação para:\n'+lines,'Pedir cotação no WhatsApp')
 const rows=ids=>ids.map(id=>`<div class="cartrow"><strong>${esc(find(id).nome)}<br><small>${money(find(id).preco)} / un.</small></strong><div><button aria-label="Diminuir" onclick="change(${id},${cart[id]-1})">−</button> ${cart[id]} <button aria-label="Aumentar" onclick="add(${id})" ${cart[id]>=Math.min(99,find(id).stock??99)?'disabled':''}>+</button><button class="remove" onclick="change(${id},0)">Remover</button></div></div>`).join('')
 const total=keys.reduce((a,id)=>a+cart[id]*find(id).preco,0)
 const quotes=other.length?'<h3>Sob consulta</h3>'+rows(other)+'<p>Estes artigos seguem por WhatsApp e ficam fora do total da encomenda.</p>'+quote:''
 openPanel('O teu carrinho',quotes+(keys.length?'<h3>Encomenda online</h3>'+rows(keys)+`<h3>Total · ${money(total)}</h3><form id="checkout"><label>Nome<input name="nome" autocomplete="name" minlength="2" maxlength="80" required></label><label>Telefone<input type="tel" name="telefone" autocomplete="tel" placeholder="+258 87 000 0000" required maxlength="24"></label><label>Nota opcional<input name="nota" maxlength="300"></label><small>Guardamos os dados para tratar da encomenda. Stock e pagamento sujeitos a confirmação. Sem cobrança online.</small><div role="alert"></div><button class="btn">Enviar encomenda</button></form>`:'')+'<button class="back" onclick="dialog.close()">Continuar a escolher</button>')
 if(keys.length)$('#checkout').onsubmit=async e=>{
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
   for(const id of keys)delete cart[id];count();try{sessionStorage.removeItem('nt-order')}catch{}
   openPanel('Pedido recebido',`<h3>${esc(ref)}</h3><p>Total de ${money(total)}. Guarda a referência. Vamos contactar-te para confirmar a disponibilidade e combinar o pagamento.</p>`+link('Olá! Gostaria de acompanhar a encomenda '+ref+'.','Falar sobre o pedido')+(other.length?'<p>Os artigos sob consulta continuam no carrinho.</p>'+quote:''))
  }catch(err){btn.disabled=false;f.querySelector('[role=alert]').textContent=err.message;if(err.status===409){btn.disabled=true;f.querySelector('[role=alert]').innerHTML+=' <button type="button" onclick="location.reload()">Actualizar loja</button>'}}
 }
}
function privacy(){openPanel('Privacidade','<p>Este navegador guarda os favoritos, a comparação, o carrinho e uma referência temporária para evitar pedidos repetidos. Ao encomendar, o nome, telefone, nota e artigos são guardados pela Namuli Tech no Netlify para gerir o pedido.</p><p>Se usares uma ligação para o WhatsApp, os artigos ou a referência seguem no link. A mensagem só é enviada quando confirmares no WhatsApp.</p><p>Para consultar ou pedir a remoção dos teus dados, escreve para namulitechlda@gmail.com.</p>')}
function menu(on){$('#menu').classList.toggle('open',on);$('#menuBtn').setAttribute('aria-expanded',on)}
$('#menuBtn').onclick=()=>menu(!$('#menu').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menuBtn'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
function active(){
 if(productId)return
 let a=[...document.querySelectorAll('nav a')]
 let current=scrollY+innerHeight>=document.documentElement.scrollHeight-3?a.at(-1):a.filter(l=>$(l.hash).getBoundingClientRect().top<155).pop()
 a.forEach(l=>l.classList.toggle('active',l===current))
}
window.addEventListener('scroll',active);active()

$('#search').oninput=render;$('#sort').onchange=render
window.addEventListener('pageshow',e=>{if(e.persisted)load()})
load()
