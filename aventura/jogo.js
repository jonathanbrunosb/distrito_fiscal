'use strict';
// Endereços da edição de casos (#/caso/..., #/trilha/...) seguem para o Caderno de casos.
if(typeof location!=='undefined'&&/^#\/(caso|trilha|percurso|caderno|setores)\b/.test(location.hash))location.replace('casos.html'+location.hash);
const $ = id => document.getElementById(id);
const nbsp=t=>String(t).replace(/(R\$|§|art\.|arts\.) /g,'$1\u00a0');
const calmo=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const art=JSON.parse($('assets').textContent);
const world=$('world'),field=$('field'),player=$('player');
const scenes=['rua','fabrica','loja','bistro'];
const names=['Rua da Ponte','Fábrica de polpas','Empório da Ponte','Bistrô do Cais'];
const key='distrito-aventura-m17-v1';
// exp: missão da expedição (0 achar a caixa M17, 1 levar à Clara, 2 trazer documentos, 3 levar à doca, 4 despachada).
// docs: documentos em mãos (1 ficha técnica, 2 tabela de nomenclatura). Saves sem esses campos continuam válidos.
// tr: troca no empório (0 nenhuma, 1 outra embalagem na mão, 2 Lia pediu a nota, 4 troca registrada).
// dv: devolução do empório à fábrica (0 caixa no empório, 1 caixa na mão, 2 caixa e nota de devolução,
// 3 comprovante da fábrica, 4 apuração do empório ajustada, 5 documentos arquivados). Saves antigos usavam "dev" (0–3).
// du: mesma sequência para a caixa M16 (crédito já usado), disponível depois de concluir a M14.
// dw: mesma sequência para a caixa M18 (débito extinto por compensação), disponível depois da M16.
// dx: mesma sequência para a caixa M20 (débito extinto por pagamento), disponível depois da M18.
// dy: mesma sequência para a caixa M22 (débito recolhido pelo adquirente), disponível depois da M20.
function fresh(){return {stage:0,pack:0,room:'rua',exp:0,docs:0,tr:0,dv:0,du:0,dw:0,dx:0,dy:0};}
function restore(){
 try{const s=JSON.parse(localStorage.getItem(key));if(s&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=7&&scenes.includes(s.room)&&[0,12,20].includes(s.pack)&&(s.stage<2?s.pack===0:s.pack>0)){
  const exp=s.stage>=1?4:(Number.isInteger(s.exp)&&s.exp>=0&&s.exp<=3?s.exp:0);
  const docs=exp<3&&Number.isInteger(s.docs)&&s.docs>=0&&s.docs<=3?s.docs:0;
  const tr=Number.isInteger(s.tr)&&((s.tr===4&&s.stage>=3)||((s.tr===1||s.tr===2)&&s.stage===3&&s.room==='loja'))?s.tr:0;
  const dvBruto=Number.isInteger(s.dv)&&s.dv>=0&&s.dv<=5?s.dv:Number.isInteger(s.dev)&&s.dev>=0&&s.dev<=3?[0,1,3,5][s.dev]:0;
  const dv=s.stage>=1?dvBruto:0;
  const du=dv===5&&Number.isInteger(s.du)&&s.du>=0&&s.du<=5?s.du:0;
  const dw=du===5&&Number.isInteger(s.dw)&&s.dw>=0&&s.dw<=5?s.dw:0;
  const dx=dw===5&&Number.isInteger(s.dx)&&s.dx>=0&&s.dx<=5?s.dx:0;
  const dy=dx===5&&Number.isInteger(s.dy)&&s.dy>=0&&s.dy<=5?s.dy:0;
  return {stage:s.stage,pack:s.pack,room:s.room,exp,docs,tr,dv,du,dw,dx,dy};}}catch{}
 return fresh();
}
let game=restore(),pending=null,destination=null,spots=[],x=48,y=86,face=1,last=0,held=new Set(),drink=0;
const objetivosExpedicao=['Busque a encomenda na fábrica','Leve a caixa M17 ao balcão da Clara','Traga a ficha técnica e a tabela de nomenclatura','Leve a caixa etiquetada à doca de expedição'];
const nDocs=()=>(game.docs&1)+(game.docs>>1&1);
const tamanho=preco=>preco===12?'500 g':'1 kg';
function objetivo(){if(game.stage===3&&game.tr===1)return 'Leve as duas embalagens ao caixa da Lia';if(game.stage===3&&game.tr===2)return 'Entregue à Lia a nota da compra (está no caderno)';if(game.stage>0)return objectives[game.stage];return objetivosExpedicao[game.exp]+(game.exp===2?' ('+nDocs()+'/2)':'');}
const objectives=['Busque a encomenda na fábrica','Escolha a polpa no empório','Leve sua compra ao caixa','Leve a polpa até o liquidificador do bistrô','Bata o suco no liquidificador','Pegue o suco preparado','Sirva o suco na mesa da janela','Plantão concluído • recibo no caderno'];
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const balance=()=>30-(game.stage>=3?game.pack-2:0);
function save(){try{localStorage.setItem(key,JSON.stringify(game));}catch{}}
function say(who,line){$('speaker').textContent=who;$('speech').textContent=nbsp(line);balao(who,line);}
function advance(n){game.stage=n;save();draw();}
function enter(room,spawn=50){saudados.clear();const largou=game.room==='loja'&&room!=='loja'&&(game.tr===1||game.tr===2);if(largou)game.tr=0;game.room=room;x=spawn;y=88;pending=destination=null;held.clear();save();draw();say(names[scenes.indexOf(room)],({rua:'A fábrica, o empório e o bistrô ficam nesta rua. Pode explorar.',fabrica:'Clara confere os lotes no balcão de expedição. O pallet tem caixas de vários lotes.',loja:'Lia arrumou as polpas na prateleira. Hoje cada embalagem sai com R$ 2 de desconto no caixa.'+(devAtiva()&&game[devAtiva()]===0?' Perto do balcão, uma caixa da fábrica chegou avariada.':''),bistro:'Bento aponta para a bancada. A mesa da janela já fez o pedido.'})[room]+(largou?' Antes de sair, você devolveu a outra embalagem à prateleira; a troca pode ser feita depois.':''));}
function spot(id,label,at,top,action,prop=''){spots.push({id,label,at,top,action,prop});}
function npc(asset,at,top){const img=document.createElement('img');img.className='sprite';img.alt='';img.src=art[asset];img.style.left=at+'%';img.style.top=top+'%';$('objects').append(img);}
function doors(){[['fabrica','Fábrica',19],['loja','Empório',50],['bistro','Bistrô',83]].forEach(([room,label,at])=>spot(room,label,at,65,()=>enter(room,15)));}
function exitDoor(){const at={fabrica:19,loja:50,bistro:83}[game.room];spot('exit','← Rua',10,91,()=>enter('rua',at));}
// Missão da expedição: achar a caixa pelo lote, conferir a etiqueta, reunir as evidências e despachar.
function caixa(lote){
 if(lote!=='M17')return say('Etiqueta da caixa',{M15:'Lote M15 • polpa de goiaba. Destino: Mercado do Cais. Não é o pedido do Bento.',M19:'Lote M19 • polpa de caju. Aguardando a qualidade. Não é o pedido do Bento.'}[lote]);
 if(game.stage>0||game.exp>0)return;
 game.exp=1;save();draw();say('Caixa do lote M17','Achou! A etiqueta só diz “Maracujá do bairro”. Leve a caixa ao balcão da Clara.');
}
function documento(bit){
 const ficha=bit===1;
 if(game.stage>0||game.exp>=3)return say(ficha?'Ficha técnica • qualidade':'Tabela de nomenclatura',ficha?'Composição e processo de cada lote produzido aqui.':'Descrições e notas usadas para classificar as mercadorias.');
 if(game.docs&bit)return say('Na sua mão',ficha?'A ficha técnica do M17 já está com você.':'Você já conferiu a tabela de nomenclatura.');
 game.docs|=bit;save();draw();
 say(ficha?'Ficha técnica • lote M17':'Tabela de nomenclatura',ficha?'Composição: polpa de maracujá, sem adição de açúcar. Processo: despolpa e congelamento. Você leva a ficha para a Clara.':'Você anota as descrições e as notas que correspondem à composição e ao processo da polpa. A Clara vai precisar disso.');
}
function clara(){
 const quem='Clara • expedição';
 if(game.stage>0)return say(quem,'A guia do lote M17 é sua. O produto segue do empório para a cozinha do Bento.');
 if(game.exp===0)return say(quem,'O Bento pediu a polpa do lote M17. Antes da nota, preciso conferir a caixa. Ela está no pallet, entre outros lotes: traga a do M17.');
 if(game.exp===3)return say(quem,'Etiqueta completa. Leve a caixa à doca de expedição, ali na frente.');
 if(game.docs!==3){if(game.exp===1){game.exp=2;save();draw();}
  return say(quem,game.docs===0?'Veja a etiqueta: só “Maracujá do bairro”. Marca não diz o que é o produto. Traga a ficha técnica do quadro na parede e confira a tabela de nomenclatura na mesa.':game.docs===1?'A ficha descreve o produto. Falta conferir a tabela de nomenclatura, na mesa.':'A tabela está conferida. Falta a ficha técnica, no quadro da parede.');}
 game.exp=3;game.docs=0;save();draw();
 say(quem,'Com a ficha técnica e as notas da nomenclatura, conferi a NCM e completei a etiqueta: lote, composição e processo. Leve a caixa à doca de expedição.');
}
function doca(){
 if(game.stage>0)return say('Doca de expedição','O lote M17 já embarcou com a guia.');
 if(game.exp<3)return say('Doca de expedição',game.exp===0?'A doca recebe caixas conferidas e etiquetadas. Nenhuma caixa sua por aqui ainda.':'A caixa só embarca com a etiqueta completa. Fale com a Clara.');
 game.exp=4;advance(1);
 say('Clara • expedição','Caixa na doca! Aqui está a guia do lote M17. Leve ao empório da Lia, bem ao lado. Ela vende dois tamanhos.');
 etiqueta();
}
function mochilaExpedicao(){
 if(game.exp===1)return 'Caixa do lote M17, com a etiqueta incompleta.';
 if(game.exp===3)return 'Caixa M17 com a etiqueta completa, pronta para a doca.';
 const d=[game.docs&1?'ficha técnica do M17':'',game.docs&2?'anotações da tabela de nomenclatura':''].filter(Boolean);
 return ((game.exp===2?'A caixa M17 está no balcão da Clara. ':'Carteira com R$ 30. Bento deixou um pedido na fábrica. ')+(d.length?'Com você: '+d.join(' e ')+'.':'')).trim();
}
// Devolução entre empresas: o empório (regime regular, emite documento fiscal) devolve à fábrica caixas avariadas,
// seguindo o art. 57 dos regulamentos do IBS (Resolução CGIBS nº 6/2026) e da CBS (Decreto nº 12.955/2026).
// M14: débito da fábrica ainda não extinto, logo o crédito do empório ainda estava a apropriar.
// M16: débito extinto no split payment e crédito do empório já apropriado e usado.
// M18: débito extinto por compensação e crédito do empório apropriado e ainda não usado.
// M20: débito extinto por pagamento e crédito do empório apropriado e ainda não usado.
// M22: débito recolhido pelo próprio empório (art. 36) e crédito do empório já apropriado e usado (art. 487, I, b).
const DEVOL={
 dv:{id:'avaria',lote:'M14',qtd:10,valor:80,caso:'DF-14',rotulo:'Caixa avariada',
  pegar:'Esta caixa do lote M14 chegou da fábrica ontem e as polpas descongelaram no caminho. Antes de devolver, traga a caixa ao caixa: a nota de devolução sai daqui.',
  lia:'o débito da fábrica ainda não tinha sido extinto, então o crédito da compra do M14 ainda estava a apropriar, e ele é estornado.',
  fabrica:'Na apuração da fábrica, que vendeu: o débito daquela venda ainda não tinha sido extinto, então é estornado (art. 57, § 2º, II, a). Por isso o crédito do empório ainda estava a apropriar: o crédito só é apropriado quando o débito do fornecedor é extinto (art. 47 do regulamento).',
  resumo:'Empório (comprou): crédito ainda a apropriar → estornado\nFábrica (vendeu): débito ainda não extinto → estornado',
  compara:''},
 du:{id:'avaria16',lote:'M16',qtd:15,valor:120,caso:'DF-04',rotulo:'Caixa M16 avariada',
  pegar:'Mais uma caixa com problema: o lote M16, comprado da fábrica no mês passado, também descongelou. Dessa compra o crédito já foi usado na apuração. A nota de devolução sai daqui do caixa.',
  lia:'o crédito da compra do M16 já tinha sido apropriado e usado, então a devolução gera um débito no mesmo valor na apuração do empório.',
  fabrica:'Na apuração da fábrica, que vendeu: o débito daquela venda já tinha sido extinto no recolhimento na liquidação financeira (split payment). Como o crédito do empório já foi usado, a fábrica recebe uma transferência em dinheiro à medida que o novo débito do empório for extinto, em até 3 dias úteis contados da extinção (art. 57, § 2º, II, c, 1, e § 4º, II).',
  resumo:'Empório (comprou): crédito já apropriado e usado → débito no mesmo valor\nFábrica (vendeu): débito extinto no split payment → recebe transferência quando o débito novo do empório for extinto',
  compara:' Compare com o M14: lá o crédito ainda estava a apropriar.'},
 dw:{id:'avaria18',lote:'M18',qtd:12,valor:96,caso:'DF-15',rotulo:'Caixa M18 avariada',
  pegar:'A terceira caixa com problema: o lote M18 também descongelou. Dessa compra o crédito já foi apropriado, mas ainda não foi usado. A nota de devolução sai daqui do caixa.',
  lia:'o crédito da compra do M18 já tinha sido apropriado, mas ainda não tinha sido usado, então ele é estornado.',
  fabrica:'Na apuração da fábrica, que vendeu: o débito daquela venda foi extinto por compensação com créditos da própria fábrica. Esses créditos são restabelecidos com a data de apropriação e as demais características originais (art. 57, § 2º, II, b, 2, e § 5º). Sem prazo novo: o direito de usar o crédito acaba 5 anos depois do período em que ele foi apropriado (art. 54).',
  resumo:'Empório (comprou): crédito apropriado e ainda não usado → estornado\nFábrica (vendeu): débito extinto por compensação → crédito restabelecido, com a data original',
  compara:' Compare: no M14 o débito não estava extinto; no M16 foi extinto no split payment.'},
 dx:{id:'avaria20',lote:'M20',qtd:8,valor:64,caso:'DF-15',rotulo:'Caixa M20 avariada',
  pegar:'A quarta caixa com problema: o lote M20 também descongelou. Dessa compra o crédito já foi apropriado, mas ainda não foi usado. A nota de devolução sai daqui do caixa.',
  lia:'o crédito da compra do M20 já tinha sido apropriado, mas ainda não tinha sido usado, então ele é estornado.',
  fabrica:'Na apuração da fábrica, que vendeu: o débito daquela venda foi extinto por pagamento da própria fábrica. Por isso a fábrica apropria um crédito (art. 57, § 2º, II, b, 3). É uma apropriação, não um restabelecimento: a data original só é preservada no restabelecimento (§ 5º), e o prazo de 5 anos conta do período seguinte ao da apropriação (art. 54).',
  resumo:'Empório (comprou): crédito apropriado e ainda não usado → estornado\nFábrica (vendeu): débito extinto por pagamento → apropria crédito',
  compara:' Compare com o M18: lá o débito foi compensado e o crédito da fábrica foi restabelecido com a data original.'},
 dy:{id:'avaria22',lote:'M22',qtd:6,valor:48,caso:'DF-04',rotulo:'Caixa M22 avariada',
  pegar:'A última caixa com problema: o lote M22. Essa compra foi paga por um meio que não permitia o split payment, então o próprio empório recolheu o IBS da operação. O crédito dela já foi usado. A nota de devolução sai daqui do caixa.',
  lia:'o crédito da compra do M22 já tinha sido apropriado e usado, então a devolução gera um débito no mesmo valor na apuração do empório.',
  fabrica:'Na apuração da fábrica, que vendeu: o débito daquela venda foi extinto pelo recolhimento do próprio empório, que pagou por um meio sem split payment (regulamento do IBS, art. 26, IV, e art. 36). Por isso a fábrica registra um crédito a apropriar, apropriado à medida que o débito novo do empório for extinto (art. 487, I, b).',
  resumo:'Empório (comprou): crédito já apropriado e usado → débito no mesmo valor\nFábrica (vendeu): débito recolhido pelo empório → crédito a apropriar, à medida que o débito novo do empório for extinto',
  compara:' Compare com o M16: lá houve split payment e a fábrica recebe transferência.'}
};
function devAtiva(){if(game.stage<1)return null;if(game.dv<5)return 'dv';if(game.du<5)return 'du';if(game.dw<5)return 'dw';if(game.dx<5)return 'dx';if(game.dy<5)return 'dy';return null;}
function pegarAvaria(){
 const k=devAtiva();if(!k||game[k]!==0)return;
 game[k]=1;save();draw();say('Lia • empório',DEVOL[k].pegar);
}
function devolverFabrica(){
 const k=devAtiva();
 if(game[k]===1)return say('Clara • expedição','Sem a nota de devolução eu não recebo a caixa. Como o empório emite nota, quem emite é a Lia.');
 game[k]=3;save();draw();
 say('Clara • expedição','Recebi a caixa e a nota de devolução do '+DEVOL[k].lote+'. Leve este comprovante para a Lia ajustar o lado dela.');
 devolucao(k);
}
function arquivar(){
 const k=devAtiva();if(!k||game[k]!==4)return;
 game[k]=5;save();draw();
 say('Arquivo de notas','Nota de devolução e comprovante do '+DEVOL[k].lote+' arquivados, à disposição da fiscalização.');
 devolucao(k);
}
function devolucao(k='dv'){
 const d=DEVOL[k],n=game[k];
 if(n===2)return panel('Nota de devolução • '+d.lote,'Emitente: Empório da Ponte\nDestinatário: Fábrica de polpas\nValor: '+money(d.valor)+' ('+d.qtd+' embalagens × R$ 8,00), o valor da operação devolvida\n\nNa devolução, quem emite o documento é o adquirente, se ele emite documento fiscal; se não, o fornecedor (art. 57, § 6º, I). A base é a mesma da venda original (LC 214/2025, art. 12, § 7º).',CGIBS,d.caso);
 if(n===3||n===4)return panel('Devolução recebida • fábrica','A Clara recebeu a caixa e a nota de devolução de '+money(d.valor)+'.\n\n'+d.fabrica+'\n\nPróximo passo: a Lia ajusta a apuração do empório.',CGIBS,d.caso);
 panel('Devolução ao fornecedor • '+d.lote,'Nota de devolução do empório: '+money(d.valor)+'\n'+d.resumo+'\nDocumentos arquivados para a fiscalização\n\nOrdem para quem comprou: estorno do crédito a apropriar; depois, do apropriado e não utilizado; se o crédito já foi usado, um débito no mesmo valor (IBS: Resolução CGIBS nº 6/2026, art. 57; CBS: Decreto nº 12.955/2026, art. 57). Com consumidor, só o fornecedor ajusta (LC 214/2025, art. 47, § 8º).'+d.compara,CGIBS,d.caso);
}
function choose(price){
 if(game.stage===0)return say('Lia • empório','O pedido do bistrô ficou com Clara na fábrica. Ela separa o número do lote para você.');
 if(game.stage>3)return say('Lia • empório','Sua polpa já foi para o liquidificador do Bento. A nota está no caderno.');
 if(game.stage===3){
  if(game.tr===4)return say('Lia • empório','A troca já está registrada. A nota nova está no caderno.');
  if(price===game.pack)return say('Na sua sacola','Você já tem uma embalagem de '+tamanho(price)+' paga.');
  if(game.tr===0){game.tr=1;save();draw();return say('Na sua mão','Você pega a embalagem de '+tamanho(price)+'. Para trocar, leve as duas ao caixa da Lia.');}
  game.tr=0;save();draw();return say('Na sua mão','Você devolve a embalagem de '+tamanho(price)+' à prateleira e fica com a sua.');
 }
 game.pack=price;advance(2);say('Na sua sacola',price===12?'Uma polpa de 500 g. A etiqueta marca R$ 12. Você pode trocar a embalagem ou ir ao caixa.':'Uma polpa de 1 kg. A etiqueta marca R$ 20. Você pode trocar a embalagem ou ir ao caixa.');
}
function checkout(){
 {const k=devAtiva(),d=k&&DEVOL[k];
 if(k&&game[k]===1){game[k]=2;save();draw();say('Lia • caixa','O empório emite nota, então a nota de devolução sai daqui: '+money(d.valor)+', o valor da compra do '+d.lote+'. Leve a caixa e a nota para a Clara.');return devolucao(k);}
 if(k&&game[k]===2)return say('Lia • caixa','A caixa e a nota de devolução vão para a Clara, na fábrica.');
 if(k&&game[k]===3){game[k]=4;save();draw();return say('Lia • caixa','Com o comprovante da Clara, ajusto a apuração do empório: '+d.lia+' Agora guarde a nota e o comprovante no arquivo.');}
 if(k&&game[k]===4)return say('Lia • caixa','Falta guardar a nota de devolução e o comprovante no arquivo de notas, ali perto da porta.');}
 if(game.stage<2)return say('Lia • caixa','Quando escolher a embalagem, traga a polpa até aqui.');
 if(game.stage===3&&game.tr===1){game.tr=2;save();draw();return say('Lia • caixa','Quer trocar a de '+tamanho(game.pack)+' pela de '+tamanho(32-game.pack)+'? Preciso da nota da compra para localizar a venda. Ela está no seu caderno.');}
 if(game.stage===3&&game.tr===2)return say('Lia • caixa','Abra o caderno e me entregue a nota da compra.');
 if(game.stage>=3)return receipt();
 advance(3);som('moeda');if(!calmo())$('cash').animate?.([{opacity:.3},{opacity:1}],550);say('Lia • caixa','Pronto! A etiqueta marcava '+money(game.pack)+'. Dei R$ 2 de desconto nesta venda e registrei na nota. Você pagou '+money(game.pack-2)+'. O bistrô fica à direita.');
}
function blend(){
 if(game.stage<3)return say('Bento • cozinha','A bancada está pronta. Preciso da polpa comprada no empório.');
 if(game.stage===3){advance(4);return say('Bento • cozinha','Polpa na jarra! Acione o liquidificador para bater com água.');}
 if(game.stage===4){drink++;const prop=$('objects').querySelector?.('.prop');if(!calmo())prop?.animate?.([{rotate:'-8deg'},{rotate:'8deg'},{rotate:'0deg'}],250);if(drink<3)return say('Bento • cozinha',drink===1?'A polpa começou a se soltar. Mais um pulso!':'Quase pronto. Bata mais uma vez para misturar.');advance(5);return say('Bento • cozinha','Suco pronto! Pegue a jarra e leve até a mesa da janela.');}
 if(game.stage===5){advance(6);return say('Na sua mochila','Você está com a jarra. A cliente espera na mesa da janela.');}
 say('Bento • cozinha','A cozinha agradece a entrega!');
}
function serve(){if(game.stage!==6)return say('Rosa • mesa da janela',game.stage===7?'O suco ficou ótimo. Obrigada!':'Um suco de maracujá feito aqui, por favor.');advance(7);say('Rosa • mesa da janela','Que cheiro bom! Você trouxe o lote da fábrica, passou pelo empório e me serviu o suco. Obrigada!');panel('Pedido entregue','Mesa da janela • suco de maracujá\n\nVocê acompanhou o lote M17 até a mesa. No empório, o desconto de R$ 2 foi registrado na compra. No bistrô, a polpa virou uma bebida preparada na casa.\n\nSeu saldo final: '+money(balance())+'. O recibo ficou no caderno.',false,'DF-13');}
function draw(){
 spots=[];$('objects').replaceChildren();const room=game.room;
 world.classList.toggle('inside',room!=='rua');world.style.backgroundImage='url("'+art[room]+'")';
 $('flag').textContent=names[scenes.indexOf(room)];$('quest').textContent=objetivo();$('cash').textContent=money(balance());player.src=art.player;$('carry').textContent=(['','📦','📦📄','📄','',''][devAtiva()?game[devAtiva()]:0])+(game.stage===3&&(game.tr===1||game.tr===2)?'🛍️📦':game.stage===0?(game.exp===1||game.exp===3?'📦':game.docs?'📄':''):['','📋','🛍️','🛍️','','','🍹',''][game.stage]);
 if(room==='rua')doors();
 else{exitDoor();
 if(room==='fabrica'){npc('worker',28,80);spot('worker','Clara • expedição',28,47,()=>{const k=devAtiva();return k&&(game[k]===1||game[k]===2)?devolverFabrica():clara();});spot('doca','Doca de expedição',40,86,doca,game.stage>0?'🚚📦':'🚚');
  spot('m15','Lote M15',46,60,()=>caixa('M15'),'📦');if(game.stage===0&&game.exp===0)spot('m17','Lote M17',60,72,()=>caixa('M17'),'📦');spot('m19','Lote M19',74,60,()=>caixa('M19'),'📦');
  spot('ficha','Ficha técnica',84,40,()=>documento(1),'📋');spot('tabela','Tabela NCM',88,76,()=>documento(2),'📘');}
 if(room==='loja'){npc('grocer',78,78);spot('small','500 g • R$ 12',23,59,()=>choose(12),'🛍️');spot('large','1 kg • R$ 20',49,71,()=>choose(20),'📦');spot('cash','Lia • caixa',80,48,checkout,'🧾');{const k=devAtiva();if(k&&game[k]===0)spot(DEVOL[k].id,DEVOL[k].rotulo,64,86,pegarAvaria,'📦');if(k&&game[k]===4)spot('arquivo','Arquivo de notas',64,86,arquivar,'🗄️');}}
 if(room==='bistro'){npc('chef',52,79);spot('chef','Bento',51,45,()=>say('Bento • cozinha',game.stage>=6?'Leve a jarra à mesa da janela.':'O pedido é um suco feito aqui. Usamos a polpa da Lia, água fresca e o liquidificador na bancada.'));spot('blend',game.stage===4?'Bater • '+drink+'/3':game.stage===5?'Pegar jarra':'Bancada',25,65,blend,game.stage>=5?'🍹':'🥤');spot('mesa','Mesa da janela',79,69,serve,'🛎️');}}
 for(const s of spots){const b=document.createElement('button');b.className='target';b.textContent=s.label;b.style.left=s.at+'%';b.style.top=s.top+'%';b.onclick=e=>{e.stopPropagation();guiando=false;walkTo(s);};$('objects').append(b);if(s.prop){const p=document.createElement('span');p.className='prop';p.textContent=s.prop;p.style.left=s.at+'%';p.style.top=(s.top+11)+'%';$('objects').append(p);}}
 marcarAlvo();atualizarSelos();
 position();
}
function walkTo(s){pending=s;destination={x:s.at,y:84};}
function position(){$('carry').style.left=(x+2.6*face)+'%';$('carry').style.top=(y-5)+'%';player.style.left=x+'%';player.style.top=y+'%';player.style.transform='translate(-50%,-100%) scaleX('+face+')';const w=world.clientWidth,v=field.clientWidth;const camera=w>v?-Math.max(0,Math.min(w-v,x*w/100-v/2)):(v-w)/2;world.style.transform='translateX('+camera+'px)';posicionarGuia(camera,w,v);}
function loop(time){const dt=Math.min((time-last)/1000,.06);last=time;let dx=0,dy=0;
 if(!$('modal').open){if(held.size){pending=destination=null;dx=Number(held.has('right'))-Number(held.has('left'));dy=Number(held.has('down'))-Number(held.has('up'));}
 else if(destination){const a=destination.x-x,b=destination.y-y;const len=Math.hypot(a,b);if(len<=Math.max(.4,dt*37)){x=destination.x;y=destination.y;const s=pending;destination=pending=null;if(s){saudados.add(s.id);s.action();som('acao');if(game.stage===4)draw();aposAcao(s);}}else{dx=a/len;dy=b/len;}}
 if(dx||dy){const n=Math.max(1,Math.hypot(dx,dy));x=Math.max(5,Math.min(95,x+dx/n*dt*37));y=Math.max(72,Math.min(96,y+dy/n*dt*37));if(Math.abs(dx)>.03)face=dx>0?1:-1;}
 saudar();}temporizadores(time);player.classList.toggle('walk',!!(dx||dy));position();requestAnimationFrame(loop);}
field.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;guiando=false;const r=world.getBoundingClientRect();pending=null;destination={x:Math.max(5,Math.min(95,(e.clientX-r.left)/r.width*100)),y:Math.max(72,Math.min(96,(e.clientY-r.top)/r.height*100))};});
function interact(){if(!spots.length)return;const s=spots.reduce((a,b)=>Math.abs(a.at-x)<Math.abs(b.at-x)?a:b);walkTo(s);}
const keys={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down'};
window.addEventListener('keydown',e=>{if($('modal').open)return;if(keys[e.key]){e.preventDefault();guiando=false;held.add(keys[e.key]);}if(e.key.toLowerCase()==='e'&&!e.repeat)interact();});
window.addEventListener('keyup',e=>held.delete(keys[e.key]));window.addEventListener('blur',()=>held.clear());
for(const dir of ['left','right']){const b=$(dir);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);guiando=false;held.add(dir);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>held.delete(dir);}
$('act').onclick=()=>{guiando=false;interact();};
const estudos={'DF-04':'Estudar o caso DF-04: o extrato que não fecha','DF-15':'Estudar o caso DF-15: do débito ao saldo','DF-11':'Estudar o caso DF-11: o lote de maracujá','DF-14':'Estudar o caso DF-14: o insumo e o crédito','DF-12':'Estudar o caso DF-12: o desconto no balcão','DF-13':'Estudar o caso DF-13: o suco da casa'};
const LEI={href:'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214compilado.htm',texto:'Consultar a LC 214/2025 • art. 12 ↗'};
const CGIBS={href:'https://cgibs.gov.br/regulamentos',texto:'Consultar os regulamentos do IBS (CGIBS) ↗'};
const LEI_TROCA={href:LEI.href,texto:'Consultar a LC 214/2025 • arts. 12, 17 e 47 ↗'};
const NCM={href:'https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/classificacao-fiscal-de-mercadorias/download-ncm-nomenclatura-comum-do-mercosul',texto:'Consultar a NCM na Receita Federal ↗'};
function panel(title,text,fonte=null,caso=''){held.clear();destination=pending=null;$('entregar').hidden=true;$('outra').hidden=true;$('outra2').hidden=true;$('outra3').hidden=true;$('outra4').hidden=true;$('outra5').hidden=true;$('title').textContent=title;$('lines').textContent=nbsp(text);{const longo=String(text).length>260;$('lines').classList.toggle('recolhido',longo);const m=$('mais');m.hidden=!longo;m.setAttribute('aria-expanded','false');}const l=$('law');l.hidden=!fonte;if(fonte){l.href=fonte.href;l.textContent=fonte.texto;}const c=$('caso');c.hidden=!caso;if(caso){c.textContent=estudos[caso];c.href='casos.html#/caso/'+caso+'/'+({'DF-14':'fabrica','DF-15':'fabrica','DF-04':'financas-energia'}[caso]||'maracuja');}$('again').hidden=game.stage!==7;if(!$('modal').open)$('modal').showModal();{const l=$('lines');if(l.classList.contains?.('recolhido')&&l.scrollHeight<=l.clientHeight+2){l.classList.remove('recolhido');$('mais').hidden=true;}}}
function trocar(){
 if(game.stage!==3||game.tr!==2)return;
 const antes=game.pack,depois=32-antes;game.pack=depois;game.tr=4;save();draw();
 if(!calmo())$('cash').animate?.([{opacity:.3},{opacity:1}],550);
 say('Lia • caixa','Localizei a venda pela nota. Estornei '+money(antes-2)+' da embalagem de '+tamanho(antes)+' e registrei a nova venda de '+tamanho(depois)+' com o mesmo desconto: '+money(depois-2)+'. '+(depois>antes?'Você pagou a diferença de ':'Devolvi a diferença de ')+money(Math.abs(depois-antes))+'.');
 notaTroca();
}
function notaTroca(){const antes=32-game.pack,depois=game.pack;
 panel('Troca no empório • M17','Devolução: embalagem de '+tamanho(antes)+' (localizada pela nota da compra)\nVenda original: '+money(antes)+' − R$ 2,00 de desconto = '+money(antes-2)+'\nEstorno na carteira: + '+money(antes-2)+'\n\nNova venda: embalagem de '+tamanho(depois)+'\n'+money(depois)+' − R$ 2,00 de desconto = '+money(depois-2)+'\nCarteira agora: '+money(balance())+'\n\nNeste exemplo simplificado, a devolução usa a mesma base de cálculo da venda original, já com o desconto: '+money(antes-2)+', e não os '+money(antes)+' da etiqueta (LC 214/2025, art. 12, § 7º). A alíquota também é a da operação original (art. 17). Como você comprou como consumidor e o empório da Lia está no regime regular, ela pode estornar o débito com base nos débitos da venda devolvida (art. 47, § 8º).',LEI_TROCA,'DF-12');}
function receipt(){if(game.tr===4)return notaTroca();const entregar=game.stage===3&&game.tr===2;panel('Nota do empório • M17','1 embalagem de polpa: '+money(game.pack)+'\nDesconto definitivo na nota: − R$ 2,00\nTotal pago: '+money(game.pack-2)+'\n\nNeste exemplo simplificado, sem outros ajustes, o desconto registrado na nota, independente de evento futuro, reduz a base da operação para '+money(game.pack-2)+'.',LEI,'DF-12');$('entregar').hidden=!entregar;}
function etiqueta(){panel('Etiqueta do lote M17','Caixa M17 • polpa de maracujá congelada\n\nA etiqueta dizia só “Maracujá do bairro”. Para conferir a NCM antes da nota, a Clara usou a ficha técnica, com composição e processo, e as descrições e notas da nomenclatura. Marca, preço ou endereço do comprador não classificam a mercadoria.\n\nA caixa embarcou na doca e a guia M17 está na sua mochila.',NCM,'DF-11');}
// ---------- Modo guiado: próximo passo, marcador, balões, falas automáticas, emblemas e som ----------
let guiando=false,balaoAte=0,toastAte=0;const saudados=new Set();
// Próximo alvo do caminho principal (e, depois da entrega, das missões extras de devolução).
function alvo(){
 const g=game;
 if(g.stage===0){if(g.exp===0)return {room:'fabrica',id:'m17'};if(g.exp===1)return {room:'fabrica',id:'worker'};
  if(g.exp===2)return {room:'fabrica',id:!(g.docs&1)?'ficha':!(g.docs&2)?'tabela':'worker'};return {room:'fabrica',id:'doca'};}
 if(g.stage===1)return {room:'loja',id:'small',escolha:true};
 if(g.stage===2||(g.stage===3&&g.tr===1))return {room:'loja',id:'cash'};
 if(g.stage===3&&g.tr===2)return {room:'loja',caderno:true};
 if(g.stage>=3&&g.stage<=5)return {room:'bistro',id:'blend'};
 if(g.stage===6)return {room:'bistro',id:'mesa'};
 const k=devAtiva();
 if(k){const n=g[k];return n===0?{room:'loja',id:DEVOL[k].id,extra:true}:n===2?{room:'fabrica',id:'worker',extra:true}:n===4?{room:'loja',id:'arquivo',extra:true}:{room:'loja',id:'cash',extra:true};}
 return {fim:true};
}
// Spot da sala atual que leva ao alvo: o próprio objeto, a porta certa na rua ou a saída.
function rota(a){if(!a||!a.room||a.caderno&&game.room===a.room)return null;const id=a.room===game.room?a.id:game.room==='rua'?a.room:'exit';return spots.find(s=>s.id===id)||null;}
function seguir(){
 if($('modal').open)return;$('guia').classList.remove('pulsar');
 const a=alvo();
 if(a.fim){guiando=false;return say('Distrito Fiscal','Você concluiu todas as missões! Abra a Mochila para ver seus emblemas ou comece um novo plantão.');}
 if(a.caderno&&game.room===a.room){guiando=false;return $('book').onclick();}
 const s=rota(a);if(!s)return;
 if(a.escolha&&s.id===a.id){guiando=false;return say('Lia • empório','Escolha uma das embalagens na prateleira: 500 g por R$ 12 ou 1 kg por R$ 20.');}
 guiando=true;walkTo(s);
}
// Ao atravessar uma porta guiado, continua sozinho até a próxima ação de verdade.
function aposAcao(s){if(!guiando)return;if(s.id==='exit'||scenes.includes(s.id))seguir();else guiando=false;}
function marcarAlvo(){
 const a=alvo();const ids=a.escolha&&game.room===a.room?['small','large']:[(rota(a)||{}).id];
 for(const s of spots)if(ids.includes(s.id)){const m=document.createElement('span');m.className='marcador';m.textContent='▼';m.setAttribute('aria-hidden','true');m.style.left=s.at+'%';m.style.top=(s.top-11)+'%';$('objects').append(m);}
}
function posicionarGuia(camera,w,v){
 const seta=$('seta'),s=rota(alvo());
 if(!s||!w||!v){seta.hidden=true;}else{const sx=camera+s.at*w/100;const fora=sx<24?'esq':sx>v-24?'dir':'';seta.hidden=!fora;if(fora){seta.className=fora;seta.textContent=fora==='esq'?'◀ '+s.label:s.label+' ▶';}}
 const b=$('balao');if(!b.hidden&&w&&v){const half=Math.min((b.offsetWidth||260)/2,v/2-6);const px=Math.max(half+6,Math.min(v-half-6,camera+balaoAt*w/100));b.style.left=((px-camera)/w*100)+'%';}
}
// Balão de fala sobre quem está falando (ou sobre o jogador).
const falantes={Clara:'worker',Lia:'cash',Bento:'chef',Rosa:'mesa'};let balaoAt=50;
function balao(who,line){
 const b=$('balao');const sp=spots.find(s=>s.id===falantes[String(who).split(' ')[0]]);
 const frases=String(line).match(/[^.!?]+[.!?]+/g)||[String(line)];let frase=frases[0].trim();if(frase.length<40&&frases[1])frase=(frase+' '+frases[1].trim());
 b.replaceChildren?.();const nome=document.createElement('b');nome.textContent=who;b.append?.(nome,nbsp(frase.length>120?frase.slice(0,117)+'…':frase));
 balaoAt=sp?sp.at:x;b.style.top=(sp?Math.max(8,sp.top-12):Math.max(8,y-34))+'%';b.hidden=false;balaoAte=last+6000;
}
// Personagens puxam conversa quando você chega perto (uma vez por visita à sala).
function fala(id){
 const g=game;
 if(id==='worker'){if(devAtiva()&&(g[devAtiva()]===1||g[devAtiva()]===2))return ['Clara • expedição','Trouxe a caixa avariada? Preciso da nota de devolução que a Lia emite.'];
  return ['Clara • expedição',g.stage>0?'Bom trabalho com o lote M17!':['Oi! Preciso da caixa do lote M17. Está no pallet, com os outros lotes.','Traz a caixa aqui no balcão!','Faltam a ficha técnica e a tabela de nomenclatura.','Agora é só levar a caixa à doca.'][g.exp]];}
 if(id==='cash')return ['Lia • caixa',g.stage===0?'Oi! O pedido do Bento começa na fábrica, com a Clara.':g.stage===1?'Oi! Escolha uma das embalagens na prateleira.':g.stage===2?'Pode trazer aqui no caixa!':'Volte sempre! A nota fica no seu caderno.'];
 if(id==='chef')return ['Bento • cozinha',g.stage<3?'Estou esperando a polpa do empório!':g.stage===3?'Trouxe a polpa? A bancada é ali!':g.stage===4?'Bate mais um pouco!':g.stage===5?'Pega a jarra na bancada!':g.stage===6?'A mesa da janela está esperando o suco.':'Obrigado pela ajuda hoje!'];
 if(id==='mesa')return ['Rosa • mesa da janela',g.stage===6?'É o meu suco? Pode trazer!':g.stage===7?'Estava ótimo!':'Estou esperando um suco de maracujá.'];
 return null;
}
function saudar(){
 for(const s of spots){if(!falantes||saudados.has(s.id)||!['worker','cash','chef','mesa'].includes(s.id))continue;
  if(Math.abs(s.at-x)<9){saudados.add(s.id);const f=fala(s.id);if(f)say(f[0],f[1]);}}
}
function temporizadores(time){if(balaoAte&&time>balaoAte){$('balao').hidden=true;balaoAte=0;}if(toastAte&&time>toastAte){$('toast').hidden=true;toastAte=0;}}
// Emblemas: um por conceito; a coleção fica salva mesmo depois de um novo plantão.
const SELOS=[['NCM conferida',()=>game.stage>=1],['Desconto na nota',()=>game.stage>=3],['Suco da casa',()=>game.stage>=7],['Troca com nota',()=>game.tr===4],['Devolução entre empresas',()=>game.dv===5],['Crédito usado vira débito',()=>game.du===5],['Débito compensado',()=>game.dw===5],['Débito pago',()=>game.dx===5],['Recolhido pelo comprador',()=>game.dy===5]];
const chaveSelos='distrito-aventura-selos-v1';
const colecao=new Set((()=>{try{const v=JSON.parse(localStorage.getItem(chaveSelos));return Array.isArray(v)?v.filter(n=>SELOS.some(s=>s[0]===n)):[];}catch{return [];}})());
const nivel=n=>n>=9?'Especialista':n>=6?'Analista':n>=3?'Assistente fiscal':'Aprendiz';
function atualizarSelos(){
 const novos=SELOS.filter(([n,ok])=>ok()&&!colecao.has(n)).map(([n])=>n);
 for(const n of novos)colecao.add(n);
 if(novos.length){try{localStorage.setItem(chaveSelos,JSON.stringify([...colecao]));}catch{}const t=$('toast');t.textContent='🏅 '+novos.join(' · ')+' · '+nivel(colecao.size);t.hidden=false;toastAte=last+3500;som('selo');}
 $('nivel').textContent='🏅 '+colecao.size+'/'+SELOS.length+' · '+nivel(colecao.size);
}
function textoSelos(){return 'Emblemas ('+colecao.size+'/'+SELOS.length+', nível '+nivel(colecao.size)+'):\n'+SELOS.map(([n])=>(colecao.has(n)?'✓ ':'○ ')+n).join('\n');}
// Som curto gerado no próprio navegador; desligável e lembrado neste aparelho.
let audio=null,somLigado=(()=>{try{return localStorage.getItem('distrito-aventura-som')!=='0';}catch{return true;}})();
function som(tipo){if(!somLigado)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio=audio||new AC();const notas={acao:[660],moeda:[880,1320],selo:[523,659,784,1047]}[tipo]||[660];notas.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.09;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.18);});}catch{}}
function pintarSom(){const b=$('som');b.textContent=somLigado?'🔊':'🔇';b.setAttribute('aria-pressed',String(somLigado));b.setAttribute('aria-label',somLigado?'Som ligado':'Som desligado');}
$('som').onclick=()=>{somLigado=!somLigado;try{localStorage.setItem('distrito-aventura-som',somLigado?'1':'0');}catch{}pintarSom();};pintarSom();
$('guia').onclick=seguir;
$('mais').onclick=()=>{const l=$('lines'),m=$('mais');const abrir=m.getAttribute('aria-expanded')!=='true';l.classList.toggle('recolhido',!abrir);m.setAttribute('aria-expanded',String(abrir));m.textContent=abrir?'Mostrar menos':'Ver o fundamento completo';};
$('outra').onclick=()=>devolucao('dv');
$('outra2').onclick=()=>devolucao('du');$('outra3').onclick=()=>devolucao('dw');$('outra4').onclick=()=>devolucao('dx');$('outra5').onclick=()=>devolucao('dy');
$('book').onclick=()=>{caderno();if(game.dv>=2)$('outra').hidden=false;if(game.du>=2)$('outra2').hidden=false;if(game.dw>=2)$('outra3').hidden=false;if(game.dx>=2)$('outra4').hidden=false;if(game.dy>=2)$('outra5').hidden=false;};
const caderno=()=>game.stage>=3?receipt():game.stage>=1?etiqueta():panel('Caderno de entregas','Pedido de Bento • lote M17\n\n'+objetivo()+'. A etiqueta conferida e o recibo aparecem aqui.');
$('bag').onclick=()=>panel('Sua mochila',([mochilaExpedicao(),'Guia de retirada do lote M17.', 'Guia M17 e polpa reservada para o caixa.',(game.tr===1?'Polpa de '+tamanho(game.pack)+' paga e a embalagem de '+tamanho(32-game.pack)+' que você quer trocar.':game.tr===2?'Polpa de '+tamanho(game.pack)+' paga e a outra embalagem. A nota da compra está no caderno.':game.tr===4?'Polpa de '+tamanho(game.pack)+', trocada no empório • M17.':'Polpa de maracujá paga • M17.'),'Guia M17. A polpa já está no liquidificador.','Guia M17. A jarra espera na bancada.','Jarra de suco fresco para a mesa da janela.','Comprovante da entrega à mesa da janela.'])[game.stage]+(()=>{const k=devAtiva();if(!k)return '';const l=DEVOL[k].lote;return ['','\nCaixa avariada do lote '+l+': falta a nota de devolução, que a Lia emite.','\nCaixa avariada do '+l+' e a nota de devolução, para a Clara.','\nComprovante da fábrica ('+l+'), para a Lia ajustar o empório.','\nNota de devolução e comprovante do '+l+', para o arquivo de notas.',''][game[k]];})()+'\n\nCarteira: '+money(balance())+'\n\n'+textoSelos());
$('entregar').onclick=trocar;
$('close').onclick=()=>$('modal').close();$('again').onclick=()=>{game=fresh();drink=0;$('modal').close();enter('rua');say('Bento • recado','Passe na fábrica e pegue a guia da minha encomenda. Hoje tem suco fresco no bistrô.');};
draw();say('Bento • recado',game.stage===0&&game.exp===0?'Ei, você pode buscar minha encomenda? A Clara está na fábrica da esquerda. Passe lá primeiro.':objetivo()+'.');requestAnimationFrame(loop);
