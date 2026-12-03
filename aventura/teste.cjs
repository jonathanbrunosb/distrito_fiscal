// Testa a movimentação até os objetos e as consequências do episódio, sem renderizar a cena.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'jogo.js'),'utf8');
function session(saved){
 const nodes={},listeners={};
 class Element{
  constructor(){this.children=[];this.style={};this.clientWidth=720;this.attrs={};this.dataset={};this.classList={toggle(){},add(){},remove(){}};}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return k in this.attrs?this.attrs[k]:null;}
  append(child){this.children.push(child);}
  replaceChildren(){this.children=[];}
  addEventListener(type,action){listeners[type]=action;}
  showModal(){this.open=true;}
  close(){this.open=false;}
 }
 function node(id){return nodes[id]??=new Element();}
 node('assets').textContent='{}';
 let tick;
 const ctx=vm.createContext({window:{addEventListener(){}},document:{getElementById:node,createElement:()=>new Element()},localStorage:{getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v},requestAnimationFrame:f=>tick=f});
 const run=s=>vm.runInContext(s,ctx);
 vm.runInContext(script,ctx);
 let time=0;
 function use(id){
  assert(run('spots.some(s=>s.id==='+JSON.stringify(id)+')'),id);
  run('walkTo(spots.find(s=>s.id==='+JSON.stringify(id)+'))');
  for(let i=0;i<180;i++)tick(time+=16.7);
 }
 function passo(){run('seguir()');for(let i=0;i<900;i++)tick(time+=16.7);}
 return {use,run,node,passo};
}
// Missão da expedição: caixa pelo lote, etiqueta, evidências fora de ordem, retomada no meio e doca.
{
 const saved={};let g=session(saved);
 for(const id of ['fabrica','doca','worker','m15','m17'])g.use(id);
 assert.equal(g.run('game.exp'),1);assert.equal(g.run('game.stage'),0);
 g.use('ficha');assert.equal(g.run('game.docs'),1);
 g.use('worker');assert.equal(g.run('game.exp'),2);
 g.use('doca');assert.equal(g.run('game.stage'),0);
 g=session(saved);assert.equal(g.run('game.exp'),2);assert.equal(g.run('game.docs'),1);assert.equal(g.run('game.room'),'fabrica');
 g.use('tabela');g.use('worker');assert.equal(g.run('game.exp'),3);
 g.use('doca');assert.equal(g.run('game.stage'),1);assert.equal(g.run('game.exp'),4);assert.equal(g.node('modal').open,true);
 assert.equal(g.run('balance()'),30);
}
// Save da versão anterior, sem os campos da missão, continua válido.
{
 const saved={'distrito-aventura-m17-v1':JSON.stringify({stage:0,pack:0,room:'fabrica'})};const g=session(saved);
 assert.equal(g.run('game.exp'),0);assert.equal(g.run('game.room'),'fabrica');
 const s3={'distrito-aventura-m17-v1':JSON.stringify({stage:3,pack:20,room:'loja'})};const h=session(s3);
 assert.equal(h.run('game.exp'),4);assert.equal(h.run('balance()'),12);
}
// Troca no empório: outra embalagem ao caixa, nota localizada no caderno, estorno e nova venda.
for(const [de,para] of [[12,20],[20,12]]){
 const k='distrito-aventura-m17-v1';
 const saved={[k]:JSON.stringify({stage:3,pack:de,room:'loja',exp:4,docs:0,tr:0})};let g=session(saved);
 assert.equal(g.run('balance()'),32-de);
 g.use(de===12?'large':'small');assert.equal(g.run('game.tr'),1);
 g.use('exit');assert.equal(g.run('game.tr'),0);assert.equal(g.run('game.pack'),de);
 g.use('loja');g.use(de===12?'large':'small');g.use('cash');assert.equal(g.run('game.tr'),2);
 g.use('cash');assert.equal(g.run('game.tr'),2);
 g=session(saved);assert.equal(g.run('game.tr'),2);
 g.node('book').onclick();assert.equal(g.node('entregar').hidden,false);g.node('entregar').onclick();
 assert.equal(g.run('game.tr'),4);assert.equal(g.run('game.pack'),para);assert.equal(g.run('balance()'),32-para);
 g.node('close').onclick();g.use('cash');assert.equal(g.node('modal').open,true);assert.equal(g.run('balance()'),32-para);g.node('close').onclick();
 g.use(de===12?'small':'large');assert.equal(g.run('game.tr'),4);
 for(const id of ['exit','bistro','blend'])g.use(id);assert.equal(g.run('game.stage'),4);assert.equal(g.run('balance()'),32-para);
}
// Devolução entre empresas (art. 57 dos regulamentos): nota emitida pelo empório, fábrica estorna o débito,
// empório estorna o crédito e arquiva os documentos.
{
 const k='distrito-aventura-m17-v1';
 const antes=session({[k]:JSON.stringify({stage:0,pack:0,room:'loja',exp:2,docs:1,tr:0,dv:2})});
 assert.equal(antes.run('game.dv'),0);assert.equal(antes.run("spots.some(s=>s.id==='avaria')"),false);
 // Saves da versão anterior (campo dev 0–3) são migrados.
 for(const [dev,dv] of [[0,0],[1,1],[2,3],[3,5]]){const m=session({[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dev})});assert.equal(m.run('game.dv'),dv);}
 const saved={[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dv:0})};let g=session(saved);
 g.use('avaria');assert.equal(g.run('game.dv'),1);
 g.use('exit');g.use('fabrica');g.use('worker');assert.equal(g.run('game.dv'),1);
 g.use('exit');g.use('loja');g.use('cash');assert.equal(g.run('game.dv'),2);assert.equal(g.node('modal').open,true);g.node('close').onclick();
 g.use('cash');assert.equal(g.run('game.dv'),2);
 g.use('exit');g.use('fabrica');g.use('worker');assert.equal(g.run('game.dv'),3);g.node('close').onclick();
 g=session(saved);assert.equal(g.run('game.dv'),3);assert.equal(g.run('game.room'),'fabrica');
 g.use('exit');g.use('loja');assert.equal(g.run("spots.some(s=>s.id==='arquivo')"),false);
 g.use('cash');assert.equal(g.run('game.dv'),4);assert.equal(g.run("spots.some(s=>s.id==='arquivo')"),true);
 g.use('arquivo');assert.equal(g.run('game.dv'),5);assert.equal(g.node('modal').open,true);g.node('close').onclick();
 assert.equal(g.run('game.stage'),1);assert.equal(g.run('balance()'),30);
 g.node('book').onclick();assert.equal(g.node('outra').hidden,false);g.node('outra').onclick();g.node('close').onclick();
 g.use('small');assert.equal(g.run('game.stage'),2);
}
// Variante M16: crédito já usado vira débito no mesmo valor; fábrica recebe transferência (split payment).
{
 const k='distrito-aventura-m17-v1';
 const semM14=session({[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dv:3,du:2})});
 assert.equal(semM14.run('game.du'),0);assert.equal(semM14.run("spots.some(s=>s.id==='avaria16')"),false);
 const saved={[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dv:5,du:0})};let g=session(saved);
 assert.equal(g.run("spots.some(s=>s.id==='avaria16')"),true);
 g.use('avaria16');assert.equal(g.run('game.du'),1);assert.match(g.node('speech').textContent,/crédito já foi usado/);
 g.use('cash');assert.equal(g.run('game.du'),2);assert.match(g.node('lines').textContent,/R\$\s120,00/);g.node('close').onclick();
 g.use('exit');g.use('fabrica');g.use('worker');assert.equal(g.run('game.du'),3);assert.match(g.node('lines').textContent,/split payment/);g.node('close').onclick();
 g=session(saved);assert.equal(g.run('game.du'),3);
 g.use('exit');g.use('loja');g.use('cash');assert.equal(g.run('game.du'),4);assert.match(g.node('speech').textContent,/débito no mesmo valor/);
 g.use('arquivo');assert.equal(g.run('game.du'),5);assert.match(g.node('lines').textContent,/Compare com o M14/);g.node('close').onclick();
 assert.equal(g.run('devAtiva()'),'dw');assert.equal(g.run('balance()'),30);
 g.node('book').onclick();assert.equal(g.node('outra2').hidden,false);g.node('close').onclick();
}
// Variante M18: débito da fábrica extinto por compensação; crédito restabelecido com a data original (§ 5º).
{
 const k='distrito-aventura-m17-v1';
 const semM16=session({[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dv:5,du:4,dw:3})});
 assert.equal(semM16.run('game.dw'),0);assert.equal(semM16.run("spots.some(s=>s.id==='avaria18')"),false);
 const saved={[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dv:5,du:5,dw:0})};let g=session(saved);
 assert.equal(g.run("spots.some(s=>s.id==='avaria18')"),true);
 g.use('avaria18');assert.equal(g.run('game.dw'),1);assert.match(g.node('speech').textContent,/ainda não foi usado/);
 g.use('cash');assert.equal(g.run('game.dw'),2);assert.match(g.node('lines').textContent,/R\$\s96,00/);g.node('close').onclick();
 g.use('exit');g.use('fabrica');g.use('worker');assert.equal(g.run('game.dw'),3);assert.match(g.node('lines').textContent,/compensação/);assert.match(g.node('lines').textContent,/art\.\s54/);g.node('close').onclick();
 g=session(saved);assert.equal(g.run('game.dw'),3);
 g.use('exit');g.use('loja');g.use('cash');assert.equal(g.run('game.dw'),4);assert.match(g.node('speech').textContent,/ele é estornado/);
 g.use('arquivo');assert.equal(g.run('game.dw'),5);assert.match(g.node('lines').textContent,/data original/);g.node('close').onclick();
 assert.equal(g.run('devAtiva()'),'dx');assert.equal(g.run('balance()'),30);
 g.node('book').onclick();assert.equal(g.node('outra3').hidden,false);g.node('close').onclick();
}
// Variante M20: débito da fábrica extinto por pagamento; fábrica apropria crédito (não restabelece).
{
 const k='distrito-aventura-m17-v1';
 const semM18=session({[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dv:5,du:5,dw:4,dx:3})});
 assert.equal(semM18.run('game.dx'),0);assert.equal(semM18.run("spots.some(s=>s.id==='avaria20')"),false);
 const saved={[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dv:5,du:5,dw:5,dx:0})};let g=session(saved);
 g.use('avaria20');assert.equal(g.run('game.dx'),1);
 g.use('cash');assert.equal(g.run('game.dx'),2);assert.match(g.node('lines').textContent,/R\$\s64,00/);g.node('close').onclick();
 g.use('exit');g.use('fabrica');g.use('worker');assert.equal(g.run('game.dx'),3);assert.match(g.node('lines').textContent,/apropria um crédito/);assert.match(g.node('lines').textContent,/não um restabelecimento/);g.node('close').onclick();
 g=session(saved);assert.equal(g.run('game.dx'),3);
 g.use('exit');g.use('loja');g.use('cash');assert.equal(g.run('game.dx'),4);
 g.use('arquivo');assert.equal(g.run('game.dx'),5);assert.match(g.node('lines').textContent,/Compare com o M18/);g.node('close').onclick();
 assert.equal(g.run('devAtiva()'),'dy');assert.equal(g.run('balance()'),30);
 g.node('book').onclick();assert.equal(g.node('outra4').hidden,false);g.node('close').onclick();
}
// Variante M22: débito recolhido pelo adquirente (art. 36); crédito usado; fábrica registra crédito a apropriar (art. 487, I, b).
{
 const k='distrito-aventura-m17-v1';
 const semM20=session({[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dv:5,du:5,dw:5,dx:4,dy:3})});
 assert.equal(semM20.run('game.dy'),0);assert.equal(semM20.run("spots.some(s=>s.id==='avaria22')"),false);
 const saved={[k]:JSON.stringify({stage:1,pack:0,room:'loja',exp:4,docs:0,tr:0,dv:5,du:5,dw:5,dx:5,dy:0})};let g=session(saved);
 g.use('avaria22');assert.equal(g.run('game.dy'),1);assert.match(g.node('speech').textContent,/não permitia o split payment/);
 g.use('cash');assert.equal(g.run('game.dy'),2);assert.match(g.node('lines').textContent,/R\$\s48,00/);g.node('close').onclick();
 g.use('exit');g.use('fabrica');g.use('worker');assert.equal(g.run('game.dy'),3);assert.match(g.node('lines').textContent,/crédito a apropriar/);assert.match(g.node('lines').textContent,/art\.\s487, I, b/);g.node('close').onclick();
 g=session(saved);assert.equal(g.run('game.dy'),3);
 g.use('exit');g.use('loja');g.use('cash');assert.equal(g.run('game.dy'),4);assert.match(g.node('speech').textContent,/débito no mesmo valor/);
 g.use('arquivo');assert.equal(g.run('game.dy'),5);assert.match(g.node('lines').textContent,/Compare com o M16/);g.node('close').onclick();
 assert.equal(g.run('devAtiva()'),null);assert.equal(g.run('balance()'),30);
 g.node('book').onclick();assert.equal(g.node('outra5').hidden,false);g.node('close').onclick();
}
// Modo guiado: o jogo inteiro só com "Próximo passo" (mais a escolha da embalagem e o fechar dos painéis).
{
 const saved={};const g=session(saved);let toques=0;
 const jogar=(ate,limite)=>{while(!ate()&&toques<limite){if(g.node('modal').open){g.node('close').onclick();toques++;continue;}
  const a=g.run('alvo()');if(a.escolha&&g.run('game.room')==='loja'){g.use('small');toques++;continue;}g.passo();toques++;}};
 jogar(()=>g.run('game.stage')===7,40);
 assert.equal(g.run('game.stage'),7);assert.equal(g.run('balance()'),20);
 assert.ok(toques<=17,'pedido principal com '+toques+' toques');
 const principal=toques;
 jogar(()=>g.run('alvo()').fim===true,200);
 for(const k of ['dv','du','dw','dx','dy'])assert.equal(g.run('game.'+k),5,k);
 assert.equal(g.run('colecao.size'),8);assert.equal(g.run("nivel(colecao.size)"),'Analista');
 assert.ok(toques-principal<=45,'devoluções com '+(toques-principal)+' toques');
 if(g.node('modal').open)g.node('close').onclick();
 g.passo();assert.match(g.node('speech').textContent,/concluiu todas as missões/);
 // A coleção de emblemas sobrevive a um novo plantão.
 g.node('again').onclick();assert.equal(g.run('game.stage'),0);assert.equal(g.run('colecao.size'),8);
}
const expedicao=['m17','worker','ficha','tabela','worker','doca'];
for(const price of [12,20]){
 const saved={};let g=session(saved);
 for(const id of ['loja','cash','exit','fabrica',...expedicao])g.use(id);
 g.node('close').onclick();
 for(const id of ['exit','loja','small',price===12?'small':'large','cash'])g.use(id);
 assert.equal(g.run('balance()'),32-price);
 g=session(saved);assert.equal(g.run('game.stage'),3);g.use('cash');assert.equal(g.run('balance()'),32-price);g.node('close').onclick();
 for(const id of ['exit','bistro','mesa','blend','blend','blend','blend','blend','mesa'])g.use(id);
 assert.equal(g.run('game.stage'),7);assert.equal(g.node('modal').open,true);
 g.node('again').onclick();assert.equal(g.run('balance()'),30);assert.equal(g.run('game.stage'),0);
}
console.log('OK: modo guiado (próximo passo, emblemas), movimento, missão da expedição (lote, etiqueta, evidências, doca), loja fora de ordem, duas embalagens, troca no empório, devolução à fábrica (M14, M16, M18, M20 e M22), pagamento único, retomada, preparo, entrega e novo plantão.');
