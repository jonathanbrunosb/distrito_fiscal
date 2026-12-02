// Testa a movimentação até os objetos e as consequências do episódio, sem renderizar a cena.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'jogo.js'),'utf8');
function session(saved){
 const nodes={},listeners={};
 class Element{
  constructor(){this.children=[];this.style={};this.clientWidth=720;this.classList={toggle(){}};}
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
 return {use,run,node};
}
for(const price of [12,20]){
 const saved={};let g=session(saved);
 for(const id of ['loja','cash','exit','fabrica','worker','exit','loja','small',price===12?'small':'large','cash'])g.use(id);
 assert.equal(g.run('balance()'),32-price);
 g=session(saved);assert.equal(g.run('game.stage'),3);g.use('cash');assert.equal(g.run('balance()'),32-price);g.node('close').onclick();
 for(const id of ['exit','bistro','mesa','blend','blend','blend','blend','blend','mesa'])g.use(id);
 assert.equal(g.run('game.stage'),7);assert.equal(g.node('modal').open,true);
 g.node('again').onclick();assert.equal(g.run('balance()'),30);assert.equal(g.run('game.stage'),0);
}
console.log('OK: movimento, loja fora de ordem, duas embalagens, pagamento único, retomada, preparo, entrega e novo plantão.');
