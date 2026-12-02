'use strict';
// Endereços da edição de casos (#/caso/..., #/trilha/...) seguem para o Caderno de casos.
if(typeof location!=='undefined'&&/^#\/(caso|trilha|percurso|caderno|setores)\b/.test(location.hash))location.replace('casos.html'+location.hash);
const $ = id => document.getElementById(id);
const nbsp=t=>String(t).replace(/R\$ /g,'R$\u00a0');
const calmo=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const art=JSON.parse($('assets').textContent);
const world=$('world'),field=$('field'),player=$('player');
const scenes=['rua','fabrica','loja','bistro'];
const names=['Rua da Ponte','Fábrica de polpas','Empório da Ponte','Bistrô do Cais'];
const key='distrito-aventura-m17-v1';
function fresh(){return {stage:0,pack:0,room:'rua'};}
function restore(){
 try{const s=JSON.parse(localStorage.getItem(key));if(s&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=7&&scenes.includes(s.room)&&[0,12,20].includes(s.pack)&&(s.stage<2?s.pack===0:s.pack>0))return s;}catch{}
 return fresh();
}
let game=restore(),pending=null,destination=null,spots=[],x=48,y=86,face=1,last=0,held=new Set(),drink=0;
const objectives=['Busque a encomenda na fábrica','Escolha a polpa no empório','Leve sua compra ao caixa','Leve a polpa até o liquidificador do bistrô','Bata o suco no liquidificador','Pegue o suco preparado','Sirva o suco na mesa da janela','Plantão concluído • recibo no caderno'];
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const balance=()=>30-(game.stage>=3?game.pack-2:0);
function save(){try{localStorage.setItem(key,JSON.stringify(game));}catch{}}
function say(who,line){$('speaker').textContent=who;$('speech').textContent=nbsp(line);}
function advance(n){game.stage=n;save();draw();}
function enter(room,spawn=50){game.room=room;x=spawn;y=88;pending=destination=null;held.clear();save();draw();say(names[scenes.indexOf(room)],({rua:'A fábrica, o empório e o bistrô ficam nesta rua. Pode explorar.',fabrica:'Clara organiza os pedidos junto ao balcão de expedição.',loja:'Lia arrumou as polpas na prateleira. Hoje cada embalagem sai com R$ 2 de desconto no caixa.',bistro:'Bento aponta para a bancada. A mesa da janela já fez o pedido.'})[room]);}
function spot(id,label,at,top,action,prop=''){spots.push({id,label,at,top,action,prop});}
function npc(asset,at,top){const img=document.createElement('img');img.className='sprite';img.alt='';img.src=art[asset];img.style.left=at+'%';img.style.top=top+'%';$('objects').append(img);}
function doors(){[['fabrica','Fábrica',19],['loja','Empório',50],['bistro','Bistrô',83]].forEach(([room,label,at])=>spot(room,label,at,65,()=>enter(room,15)));}
function exitDoor(){const at={fabrica:19,loja:50,bistro:83}[game.room];spot('exit','← Rua',10,91,()=>enter('rua',at));}
function choose(price){
 if(game.stage===0)return say('Lia • empório','O pedido do bistrô ficou com Clara na fábrica. Ela separa o número do lote para você.');
 if(game.stage>=3)return say('Lia • empório','Sua polpa já passou pelo caixa. O recibo está no caderno.');
 game.pack=price;advance(2);say('Na sua sacola',price===12?'Uma polpa de 500 g. A etiqueta marca R$ 12. Você pode trocar a embalagem ou ir ao caixa.':'Uma polpa de 1 kg. A etiqueta marca R$ 20. Você pode trocar a embalagem ou ir ao caixa.');
}
function checkout(){
 if(game.stage<2)return say('Lia • caixa','Quando escolher a embalagem, traga a polpa até aqui.');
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
 $('flag').textContent=names[scenes.indexOf(room)];$('quest').textContent=objectives[game.stage];$('cash').textContent=money(balance());player.src=art.player;$('carry').textContent=['','📋','🛍️','🛍️','','','🍹',''][game.stage];
 if(room==='rua')doors();
 else{exitDoor();
 if(room==='fabrica'){npc('worker',57,80);spot('worker','Clara • expedição',57,47,()=>{if(game.stage===0){advance(1);say('Clara • expedição','Bento pediu a polpa do lote M17. Leve esta guia ao empório da Lia, bem ao lado. Ela vende dois tamanhos.');}else say('Clara • expedição','A guia do lote M17 é sua. O produto segue do empório para a cozinha do Bento.');});spot('lote','Examinar lote',30,70,()=>say('Etiqueta da caixa','M17 • Polpa de maracujá. Origem: Fábrica da Ponte. Destino: Empório da Ponte.'),'📦');}
 if(room==='loja'){npc('grocer',78,78);spot('small','500 g • R$ 12',23,59,()=>choose(12),'🛍️');spot('large','1 kg • R$ 20',49,71,()=>choose(20),'📦');spot('cash','Lia • caixa',80,48,checkout,'🧾');}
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
const estudos={'DF-12':'Estudar o caso DF-12: o desconto no balcão','DF-13':'Estudar o caso DF-13: o suco da casa'};
function panel(title,text,source=false,caso=''){held.clear();destination=pending=null;$('title').textContent=title;$('lines').textContent=nbsp(text);$('law').hidden=!source;const c=$('caso');c.hidden=!caso;if(caso){c.textContent=estudos[caso];c.href='casos.html#/caso/'+caso+'/maracuja';}$('again').hidden=game.stage!==7;if(!$('modal').open)$('modal').showModal();}
function receipt(){panel('Nota do empório • M17','1 embalagem de polpa: '+money(game.pack)+'\nDesconto definitivo na nota: − R$ 2,00\nTotal pago: '+money(game.pack-2)+'\n\nNeste exemplo simplificado, sem outros ajustes, o desconto registrado na nota, independente de evento futuro, reduz a base da operação para '+money(game.pack-2)+'.',true,'DF-12');}
$('law').href='https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214compilado.htm';
$('book').onclick=()=>game.stage>=3?receipt():panel('Caderno de entregas','Pedido de Bento • lote M17\n\n'+objectives[game.stage]+'. O recibo aparece aqui depois da compra.');
$('bag').onclick=()=>panel('Sua mochila',(['Carteira com R$ 30. Bento deixou um pedido na fábrica.','Guia de retirada do lote M17.', 'Guia M17 e polpa reservada para o caixa.','Polpa de maracujá paga • M17.','Guia M17. A polpa já está no liquidificador.','Guia M17. A jarra espera na bancada.','Jarra de suco fresco para a mesa da janela.','Comprovante da entrega à mesa da janela.'])[game.stage]+'\n\nCarteira: '+money(balance()));
$('close').onclick=()=>$('modal').close();$('again').onclick=()=>{game=fresh();drink=0;$('modal').close();enter('rua');say('Bento • recado','Passe na fábrica e pegue a guia da minha encomenda. Hoje tem suco fresco no bistrô.');};
draw();say('Bento • recado',game.stage===0?'Ei, você pode buscar minha encomenda? A Clara está na fábrica da esquerda. Passe lá primeiro.':objectives[game.stage]+'.');requestAnimationFrame(loop);
