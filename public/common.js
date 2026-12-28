const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const money=n=>n==null?'Sob consulta':(n/100).toLocaleString('pt-PT',{minimumFractionDigits:2,maximumFractionDigits:2})+' MT'
async function api(body){
 const r=await fetch('/api/loja',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 const data=await r.json().catch(()=>({error:'Serviço indisponível. Verifica a ligação.'}))
 if(!r.ok||data.error)throw Object.assign(new Error(data.error||'Tenta mais tarde.'),{status:r.status})
 return data
}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&!e.target.src.endsWith('/assets/icon.svg'))e.target.src='/assets/icon.svg'},true)
function photos(p){
 return p.imagens?.slice()??(p.imagem&&p.imagem!=='/assets/icon.svg'?[p.imagem]:[])
}

const campos={marca:'Marca',modelo:'Modelo',processador:'Processador',ram:'Memória RAM',armazenamento:'Armazenamento',ecra:'Ecrã',estado:'Estado',garantia:'Garantia',acessorios:'Acessórios incluídos',outros:'Outras características'}
