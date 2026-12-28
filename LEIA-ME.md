# Namuli Tech · Loja e painel

## Fotografias de produtos

1. Entra em /admin/ e abre Produtos. Escolhe Novo produto ou Editar.
2. Em Adicionar fotografias, selecciona um ou vários ficheiros. Podes arrastar os ficheiros para a área Fotografias no computador ou usar Tirar fotografia em telemóveis compatíveis. A câmara pode pedir autorização.
3. São permitidas até 8 imagens por produto, incluindo as antigas e as adicionadas por endereço. Cada original pode ter até 25 MB. Usa JPG, PNG ou WebP. HEIC e HEIF dependem do navegador. Se uma foto não abrir, exporta-a em JPG. Ficheiros repetidos na mesma selecção são ignorados.
4. A primeira fotografia é a capa. Usa Usar como capa para mudar ou o botão × para retirar uma fotografia. Para substituir uma capa ilustrativa, remove a anterior e selecciona a nova. Sem imagens, aparece o símbolo da marca.
5. Carrega em Guardar. Espera até o painel confirmar a gravação. Se fechares o formulário antes de guardar, a selecção é descartada. As fotos ficam públicas na loja. Usa apenas imagens de produtos que possas divulgar.
6. Abre a ficha pública do produto e toca nas miniaturas ou desliza sobre a imagem. O navegador pode guardar uma fotografia em cache durante uma hora.

O navegador reduz os ficheiros para JPEG, com lado maior até 1600 px e fundo branco nas transparências. O servidor verifica e volta a codificar as imagens. Conserva os originais em separado. A função netlify/functions/foto.mjs entrega as imagens a partir de Netlify Blobs. Não é preciso configurar outro serviço. Mantém o mesmo projecto Netlify para conservar os dados existentes.

## Experimentar sem publicar

1. Instala Node.js 22.12 ou posterior. Abre o terminal na pasta que contém package.json.
2. Executa `npm ci` e depois `npm start`. Copia a palavra-passe temporária que aparece no terminal.
3. Abre http://127.0.0.1:8877/ e http://127.0.0.1:8877/admin/ no mesmo computador. Usa exactamente este endereço.
4. Para parar, usa Ctrl+C. As alterações locais ficam em .local.json e .fotos-locais/ e não são enviadas para o Netlify. Usa apenas dados de teste. A palavra-passe local muda no arranque salvo se definires ADMIN_PASSWORD no ambiente.

## Publicar no Netlify

A versão anterior era estática. Nesta versão, a função de servidor em netlify/functions/loja.mjs é necessária. Carregar só public ou abrir index.html directamente não activa a loja.

1. Guarda uma cópia do site anterior. Extrai o ZIP. Na pasta do projecto, usa Node.js 22.12 ou superior e corre `npm ci`, `npm test` e `npm run build`.
2. No painel do projecto da Namuli Tech no Netlify, configura a variável ADMIN_PASSWORD nas variáveis de ambiente, disponível às Functions no contexto de produção. Usa uma palavra-passe única e aleatória com pelo menos 16 caracteres. Não a coloques no código nem no netlify.toml. Sem a variável, os pedidos e o acesso administrativo ficam desactivados. Não reutilizes a chave de produção em prévias. Usa um projecto separado para testes com dados fictícios.
3. Com a conta autorizada, executa estes comandos na raiz do projecto.

~~~sh
npx netlify-cli@latest login
npx netlify-cli@latest link
npx netlify-cli@latest status
~~~

Confirma o nome e o identificador do projecto antes de publicar, sobretudo para preservar namulitech.netlify.app. Se ainda não existir, cria um projecto na tua conta e associa-o. Para publicar no projecto confirmado, executa:

~~~sh
npx netlify-cli@latest deploy --prod
~~~

Em alternativa, liga o projecto a um repositório privado com estes ficheiros. O netlify.toml define o comando de compilação, a pasta public e as funções. Não envies node_modules, .env, .local.json, .fotos-locais/ ou .netlify.

4. Abre /api/loja no domínio publicado e confirma que aparece a lista de produtos em JSON. Em /admin/ entra com a palavra-passe configurada. Se alterares a variável, faz nova publicação para aplicar a mudança e invalidar as sessões antigas. A sessão dura oito horas. Usa Sair no fim.
5. Verifica a loja com um pedido de teste, confirma-o e cancela-o para repor o stock. Confere a lista de encomendas depois de actualizar a página. Os dados de teste locais não migram. O armazenamento Netlify Blobs é associado ao projecto. Não apagues o projecto nem o armazenamento ao actualizar o site.

## Operação

- Começas com nove produtos ilustrativos para cotação. Em Produtos, abre Editar ou Novo produto. Exemplo de preço em meticais: 1299,50. Indica a quantidade disponível em unidades. Zero mostra Esgotado. Podes enviar imagens directamente ou usar um endereço HTTPS. Sem imagem usa o símbolo da marca. As imagens de origem estão em /assets/1.webp até /assets/9.webp.
- Deixa o preço vazio para receber pedidos de cotação por WhatsApp. Os artigos sob consulta são separados da encomenda e permanecem no carrinho após o envio dos produtos com preço. Essas conversas não entram automaticamente nas encomendas.
- Para artigos com preço e stock, o cliente envia uma encomenda pelo site e recebe uma referência. O pagamento e a entrega são combinados fora do site. Não há cobrança, facturação, envio de SMS ou correio automático.
- Usa Actualizar para consultar novos pedidos. Pendente não reserva stock. Confirma depois de falar com o cliente. A confirmação desconta as quantidades de uma só vez. Cancelar um pedido confirmado repõe as unidades. Entregue e Cancelada são estados finais. Os preços ficam registados no momento da encomenda. Resolve os pedidos em aberto antes de remover um produto.
- Os produtos ficam guardados no servidor depois da primeira alteração. O ficheiro lib/seed.mjs fornece apenas a lista inicial. A gestão usa um único administrador. O painel mostra dados pessoais. Restringe o acesso e define uma rotina de retenção e cópias de segurança antes de receber pedidos reais.
- A loja foi dimensionada para um catálogo pequeno. Os produtos e o histórico partilham um objecto em Netlify Blobs, com leitura forte e gravações condicionais para evitar alterações concorrentes perdidas. Para grande volume, histórico extenso ou permissões individuais, planeia uma migração para uma base de dados relacional. Não há arquivo automático nem cópia de segurança integrada.
- Se uma alteração falhar por conflito, actualiza a página e verifica os dados antes de repetir. Para pesquisar artigos com poucas unidades, usa o filtro Stock baixo (0 a 3).

## Documentação

- https://docs.netlify.com/build/functions/environment-variables/
- https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/

## Loja 2.0

- Em Produtos → Editar, abre Ficha técnica e garantia. Só os campos preenchidos aparecem na página individual. As marcas geram filtros automaticamente. Os endereços de produto usam /?produto=ID.
- Usa o preço actual como valor de venda. Um preço anterior superior activa a promoção. Limpa esse campo para terminar a promoção. O destaque dá prioridade na ordenação inicial. O banner mostra uma promoção disponível ou um destaque.
- Em Dados da loja podes publicar uma campanha, horário, morada, zona de atendimento, ligação directa do Facebook e avaliações reais autorizadas. Não publiques contactos pessoais de clientes.
- Os visitantes podem guardar favoritos, comparar até três artigos e ampliar imagens. Favoritos e comparações ficam no navegador. Os produtos e fotografias existentes continuam no mesmo armazenamento Netlify Blobs. Não é necessário importar ou reiniciar os dados.
