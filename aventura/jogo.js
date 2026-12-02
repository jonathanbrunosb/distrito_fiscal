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
// 3 comprovante da fábrica, 4 crédito estornado no empório, 5 documentos arquivados). Saves antigos usavam "dev" (0–3).
function fresh(){return {stage:0,pack:0,room:'rua',exp:0,docs:0,tr:0,dv:0};}
function restore(){
 try{const s=JSON.parse(localStorage.getItem(key));if(s&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=7&&scenes.includes(s.room)&&[0,12,20].includes(s.pack)&&(s.stage<2?s.pack===0:s.pack>0)){
  const exp=s.stage>=1?4:(Number.isInteger(s.exp)&&s.exp>=0&&s.exp<=3?s.exp:0);
  const docs=exp<3&&Number.isInteger(s.docs)&&s.docs>=0&&s.docs<=3?s.docs:0;
  const tr=Number.isInteger(s.tr)&&((s.tr===4&&s.stage>=3)||((s.tr===1||s.tr===2)&&s.stage===3&&s.room==='loja'))?s.tr:0;
  const dvBruto=Number.isInteger(s.dv)&&s.dv>=0&&s.dv<=5?s.dv:Number.isInteger(s.dev)&&s.dev>=0&&s.dev<=3?[0,1,3,5][s.dev]:0;
  const dv=s.stage>=1?dvBruto:0;
  return {stage:s.stage,pack:s.pack,room:s.room,exp,docs,tr,dv};}}catch{}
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
function say(who,line){$('speaker').textContent=who;$('speech').textContent=nbsp(line);}
function advance(n){game.stage=n;save();draw();}
function enter(room,spawn=50){const largou=game.room==='loja'&&room!=='loja'&&(game.tr===1||game.tr===2);if(largou)game.tr=0;game.room=room;x=spawn;y=88;pending=destination=null;held.clear();save();draw();say(names[scenes.indexOf(room)],({rua:'A fábrica, o empório e o bistrô ficam nesta rua. Pode explorar.',fabrica:'Clara confere os lotes no balcão de expedição. O pallet tem caixas de vários lotes.',loja:'Lia arrumou as polpas na prateleira. Hoje cada embalagem sai com R$ 2 de desconto no caixa.'+(game.stage>=1&&game.dv===0?' Perto do balcão, uma caixa da fábrica chegou avariada.':''),bistro:'Bento aponta para a bancada. A mesa da janela já fez o pedido.'})[room]+(largou?' Antes de sair, você devolveu a outra embalagem à prateleira; a troca pode ser feita depois.':''));}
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
// Devolução entre empresas: o empório (regime regular, emite documento fiscal) devolve à fábrica uma caixa avariada,
// seguindo o art. 57 dos regulamentos do IBS (Resolução CGIBS nº 6/2026) e da CBS (Decreto nº 12.955/2026).
function pegarAvaria(){
 if(game.stage<1||game.dv!==0)return;
 game.dv=1;save();draw();
 say('Lia • empório','Esta caixa do lote M14 chegou da fábrica ontem e as polpas descongelaram no caminho. Antes de devolver, traga a caixa ao caixa: a nota de devolução sai daqui.');
}
function devolverFabrica(){
 if(game.dv===1)return say('Clara • expedição','Sem a nota de devolução eu não recebo a caixa. Como o empório emite nota, quem emite é a Lia.');
 game.dv=3;save();draw();
 say('Clara • expedição','Recebi a caixa e a nota de devolução. Leve este comprovante para a Lia ajustar o lado dela.');
 devolucao();
}
function arquivar(){
 if(game.dv!==4)return;
 game.dv=5;save();draw();
 say('Arquivo de notas','Nota de devolução e comprovante da fábrica arquivados, à disposição da fiscalização.');
 devolucao();
}
const REG='(regulamento do IBS, Resolução CGIBS nº 6/2026, art. 57; o da CBS, Decreto nº 12.955/2026, tem a mesma estrutura)';
function devolucao(){
 if(game.dv===2)return panel('Nota de devolução • M14','Emitente: Empório da Ponte\nDestinatário: Fábrica de polpas\nValor: R$ 80,00 (10 embalagens × R$ 8,00), o valor da operação devolvida\n\nNa devolução, quem emite o documento é o adquirente, se ele emite documento fiscal; se não, o fornecedor (art. 57, § 6º, I). A base é a mesma da venda original (LC 214/2025, art. 12, § 7º).',CGIBS,'DF-14');
 if(game.dv===3||game.dv===4)return panel('Devolução recebida • fábrica','A Clara recebeu a caixa e a nota de devolução de R$ 80,00.\n\nNa apuração da fábrica, que vendeu: o débito daquela venda ainda não tinha sido extinto, então é estornado (art. 57, § 2º, II, a). Se já tivesse sido extinto, o regulamento prevê outros efeitos, conforme a forma de extinção.\n\nPróximo passo: a Lia ajusta a apuração do empório.',CGIBS,'DF-14');
 panel('Devolução ao fornecedor • M14','Nota de devolução emitida pelo empório: R$ 80,00\nEmpório (comprou): crédito apropriado e ainda não usado → estornado\nFábrica (vendeu): débito ainda não extinto → estornado\nDocumentos arquivados à disposição da fiscalização\n\nPara quem comprou, os efeitos seguem esta ordem: estorno do crédito a apropriar; estorno do crédito apropriado ainda não utilizado; se o crédito já foi usado, um débito no mesmo valor '+REG+'. Na troca do balcão, com consumidor, só o fornecedor ajusta (LC 214/2025, art. 47, § 8º).',CGIBS,'DF-14');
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
 if(game.dv===1){game.dv=2;save();draw();say('Lia • caixa','O empório emite nota, então a nota de devolução sai daqui: R$ 80,00, o valor da compra do M14. Leve a caixa e a nota para a Clara.');return devolucao();}
 if(game.dv===2)return say('Lia • caixa','A caixa e a nota de devolução vão para a Clara, na fábrica.');
 if(game.dv===3){game.dv=4;save();draw();return say('Lia • caixa','Com o comprovante da Clara, ajusto a apuração do empório: o crédito da compra do M14 já estava apropriado, mas ainda não tinha sido usado, então ele é estornado. Agora guarde a nota e o comprovante no arquivo.');}
 if(game.dv===4)return say('Lia • caixa','Falta guardar a nota de devolução e o comprovante no arquivo de notas, ali perto da porta.');
 if(game.stage<2)return say('Lia • caixa','Quando escolher a embalagem, traga a polpa até aqui.');
 if(game.stage===3&&game.tr===1){game.tr=2;save();draw();return say('Lia • caixa','Quer trocar a de '+tamanho(game.pack)+' pela de '+tamanho(32-game.pack)+'? Preciso da nota da compra para localizar a venda. Ela está no seu caderno.');}
 if(game.stage===3&&game.tr===2)return say('Lia • caixa','Abra o caderno e me entregue a nota da compra.');
 if(game.stage>=3)return receipt();
 advance(3);if(!calmo())$('cash').animate?.([{opacity:.3},{opacity:1}],550);say('Lia • caixa','Pronto! A etiqueta marcava '+money(game.pack)+'. Dei R$ 2 de desconto nesta venda e registrei na nota. Você pagou '+money(game.pack-2)+'. O bistrô fica à direita.');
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
 $('flag').textContent=names[scenes.indexOf(room)];$('quest').textContent=objetivo();$('cash').textContent=money(balance());player.src=art.player;$('carry').textContent=(game.dv===1?'📦':game.dv===2?'📦📄':game.dv===3?'📄':'')+(game.stage===3&&(game.tr===1||game.tr===2)?'🛍️📦':game.stage===0?(game.exp===1||game.exp===3?'📦':game.docs?'📄':''):['','📋','🛍️','🛍️','','','🍹',''][game.stage]);
 if(room==='rua')doors();
 else{exitDoor();
 if(room==='fabrica'){npc('worker',28,80);spot('worker','Clara • expedição',28,47,()=>game.dv===1||game.dv===2?devolverFabrica():clara());spot('doca','Doca de expedição',40,86,doca,game.stage>0?'🚚📦':'🚚');
  spot('m15','Lote M15',46,60,()=>caixa('M15'),'📦');if(game.stage===0&&game.exp===0)spot('m17','Lote M17',60,72,()=>caixa('M17'),'📦');spot('m19','Lote M19',74,60,()=>caixa('M19'),'📦');
  spot('ficha','Ficha técnica',84,40,()=>documento(1),'📋');spot('tabela','Tabela NCM',88,76,()=>documento(2),'📘');}
 if(room==='loja'){npc('grocer',78,78);spot('small','500 g • R$ 12',23,59,()=>choose(12),'🛍️');spot('large','1 kg • R$ 20',49,71,()=>choose(20),'📦');spot('cash','Lia • caixa',80,48,checkout,'🧾');if(game.stage>=1&&game.dv===0)spot('avaria','Caixa avariada',64,86,pegarAvaria,'📦');if(game.dv===4)spot('arquivo','Arquivo de notas',64,86,arquivar,'🗄️');}
 if(room==='bistro'){npc('chef',52,79);spot('chef','Bento',51,45,()=>say('Bento • cozinha',game.stage>=6?'Leve a jarra à mesa da janela.':'O pedido é um suco feito aqui. Usamos a polpa da Lia, água fresca e o liquidificador na bancada.'));spot('blend',game.stage===4?'Bater • '+drink+'/3':game.stage===5?'Pegar jarra':'Bancada',25,65,blend,game.stage>=5?'🍹':'🥤');spot('mesa','Mesa da janela',79,69,serve,'🛎️');}}
 for(const s of spots){const b=document.createElement('button');b.className='target';b.textContent=s.label;b.style.left=s.at+'%';b.style.top=s.top+'%';b.onclick=e=>{e.stopPropagation();walkTo(s);};$('objects').append(b);if(s.prop){const p=document.createElement('span');p.className='prop';p.textContent=s.prop;p.style.left=s.at+'%';p.style.top=(s.top+11)+'%';$('objects').append(p);}}
 position();
}
function walkTo(s){pending=s;destination={x:s.at,y:84};}
function position(){$('carry').style.left=(x+2.6*face)+'%';$('carry').style.top=(y-5)+'%';player.style.left=x+'%';player.style.top=y+'%';player.style.transform='translate(-50%,-100%) scaleX('+face+')';const w=world.clientWidth,v=field.clientWidth;const camera=w>v?-Math.max(0,Math.min(w-v,x*w/100-v/2)):(v-w)/2;world.style.transform='translateX('+camera+'px)';}
function loop(time){const dt=Math.min((time-last)/1000,.06);last=time;let dx=0,dy=0;
 if(!$('modal').open){if(held.size){pending=destination=null;dx=Number(held.has('right'))-Number(held.has('left'));dy=Number(held.has('down'))-Number(held.has('up'));}
 else if(destination){const a=destination.x-x,b=destination.y-y;const len=Math.hypot(a,b);if(len<=Math.max(.4,dt*37)){x=destination.x;y=destination.y;const s=pending;destination=pending=null;if(s){s.action();if(game.stage===4)draw();}}else{dx=a/len;dy=b/len;}}
 if(dx||dy){const n=Math.max(1,Math.hypot(dx,dy));x=Math.max(5,Math.min(95,x+dx/n*dt*37));y=Math.max(72,Math.min(96,y+dy/n*dt*37));if(Math.abs(dx)>.03)face=dx>0?1:-1;}
 }player.classList.toggle('walk',!!(dx||dy));position();requestAnimationFrame(loop);}
field.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=world.getBoundingClientRect();pending=null;destination={x:Math.max(5,Math.min(95,(e.clientX-r.left)/r.width*100)),y:Math.max(72,Math.min(96,(e.clientY-r.top)/r.height*100))};});
function interact(){if(!spots.length)return;const s=spots.reduce((a,b)=>Math.abs(a.at-x)<Math.abs(b.at-x)?a:b);walkTo(s);}
const keys={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down'};
window.addEventListener('keydown',e=>{if($('modal').open)return;if(keys[e.key]){e.preventDefault();held.add(keys[e.key]);}if(e.key.toLowerCase()==='e'&&!e.repeat)interact();});
window.addEventListener('keyup',e=>held.delete(keys[e.key]));window.addEventListener('blur',()=>held.clear());
for(const dir of ['left','right']){const b=$(dir);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(dir);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>held.delete(dir);}
$('act').onclick=interact;
const estudos={'DF-11':'Estudar o caso DF-11: o lote de maracujá','DF-14':'Estudar o caso DF-14: o insumo e o crédito','DF-12':'Estudar o caso DF-12: o desconto no balcão','DF-13':'Estudar o caso DF-13: o suco da casa'};
const LEI={href:'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214compilado.htm',texto:'Consultar a LC 214/2025 • art. 12 ↗'};
const CGIBS={href:'https://cgibs.gov.br/regulamentos',texto:'Consultar os regulamentos do IBS (CGIBS) ↗'};
const LEI_TROCA={href:LEI.href,texto:'Consultar a LC 214/2025 • arts. 12, 17 e 47 ↗'};
const NCM={href:'https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/classificacao-fiscal-de-mercadorias/download-ncm-nomenclatura-comum-do-mercosul',texto:'Consultar a NCM na Receita Federal ↗'};
function panel(title,text,fonte=null,caso=''){held.clear();destination=pending=null;$('entregar').hidden=true;$('outra').hidden=true;$('title').textContent=title;$('lines').textContent=nbsp(text);const l=$('law');l.hidden=!fonte;if(fonte){l.href=fonte.href;l.textContent=fonte.texto;}const c=$('caso');c.hidden=!caso;if(caso){c.textContent=estudos[caso];c.href='casos.html#/caso/'+caso+(caso==='DF-14'?'/fabrica':'/maracuja');}$('again').hidden=game.stage!==7;if(!$('modal').open)$('modal').showModal();}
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
$('outra').onclick=devolucao;
$('book').onclick=()=>{caderno();if(game.dv>=2)$('outra').hidden=false;};
const caderno=()=>game.stage>=3?receipt():game.stage>=1?etiqueta():panel('Caderno de entregas','Pedido de Bento • lote M17\n\n'+objetivo()+'. A etiqueta conferida e o recibo aparecem aqui.');
$('bag').onclick=()=>panel('Sua mochila',([mochilaExpedicao(),'Guia de retirada do lote M17.', 'Guia M17 e polpa reservada para o caixa.',(game.tr===1?'Polpa de '+tamanho(game.pack)+' paga e a embalagem de '+tamanho(32-game.pack)+' que você quer trocar.':game.tr===2?'Polpa de '+tamanho(game.pack)+' paga e a outra embalagem. A nota da compra está no caderno.':game.tr===4?'Polpa de '+tamanho(game.pack)+', trocada no empório • M17.':'Polpa de maracujá paga • M17.'),'Guia M17. A polpa já está no liquidificador.','Guia M17. A jarra espera na bancada.','Jarra de suco fresco para a mesa da janela.','Comprovante da entrega à mesa da janela.'])[game.stage]+(['','\nCaixa avariada do lote M14: falta a nota de devolução, que a Lia emite.','\nCaixa avariada do M14 e a nota de devolução, para a Clara.','\nComprovante da fábrica, para a Lia ajustar o empório.','\nNota de devolução e comprovante, para o arquivo de notas.',''][game.dv])+'\n\nCarteira: '+money(balance()));
$('entregar').onclick=trocar;
$('close').onclick=()=>$('modal').close();$('again').onclick=()=>{game=fresh();drink=0;$('modal').close();enter('rua');say('Bento • recado','Passe na fábrica e pegue a guia da minha encomenda. Hoje tem suco fresco no bistrô.');};
draw();say('Bento • recado',game.stage===0&&game.exp===0?'Ei, você pode buscar minha encomenda? A Clara está na fábrica da esquerda. Passe lá primeiro.':objetivo()+'.');requestAnimationFrame(loop);
