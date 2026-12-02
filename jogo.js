'use strict';
const {casos,fontes} = JSON.parse(document.querySelector('#dados').textContent);
const app = document.querySelector('#app');
const storageKey = 'distrito-fiscal-20261202-v1';
function readState() {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey)) || {};
    return Object.fromEntries(casos.filter(c => ['acerto','revisao','recuperado'].includes(raw[c.id])).map(c=>[c.id,raw[c.id]]));
  } catch { return {}; }
}
let state = readState();
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { document.querySelector('#notice').textContent='O navegador permite jogar, mas não salvou o progresso neste dispositivo.'; }
}
function el(tag, text, cls) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(cls) node.className=cls;
  return node;
}
function button(label, action, cls) {
  const node=el('button',label,cls); node.onclick=action; return node;
}
function start() { app.replaceChildren(); app.focus(); window.scrollTo(0,0); }
const labels={acerto:'Resolvido de primeira',recuperado:'Resolvido após revisão',revisao:'Revisar evidência'};
function solved(c) { return ['acerto','recuperado'].includes(state[c.id]); }
const routeIds = ['DF-11','DF-12','DF-13'];
const tracks = ['Loja física','Fábrica','Restaurante','Serviços e pequenos negócios','Saúde','Finanças e energia'];
let track = 'Todo o distrito';
function selection() {
  if(track === 'Caminho do maracujá') return routeIds.map(id=>casos.find(c=>c.id===id));
  return track === 'Todo o distrito' ? casos : casos.filter(c=>c.trilha===track);
}
function home(onlyReview=false) {
  start();
  const list=selection();
  const count=list.filter(solved).length;
  const first=list.filter(c=>state[c.id]==='acerto').length;
  const hero=el('section',undefined,'hero');
  const intro=el('div');
  intro.append(el('small','CADERNO DE CAMPO  /  RECIFE E OLINDA'),el('h1','Distrito Fiscal'),el('p','Assuma o caixa de uma loja, libere um lote na fábrica ou feche a conta do salão. Escolha onde começa seu plantão.'));
  const art=el('img',undefined,'district');
  art.src=document.querySelector('#arte').textContent.trim();
  art.alt='Bairro ilustrado com ótica, clínica, mercado e ponte sobre o rio.';
  hero.append(intro,art); app.append(hero);
  const nav=el('nav',undefined,'trilhas');nav.setAttribute('aria-label','Trilhas do distrito');
  for(const name of ['Todo o distrito',...tracks,'Caminho do maracujá']){
    const btn=button(name,()=>{track=name;home();});
    btn.setAttribute('aria-pressed',String(track===name));nav.append(btn);
  }
  app.append(el('h2','Escolha sua trilha'),nav);
  if(track==='Caminho do maracujá') app.append(el('p','Acompanhe o lote M17 em três papéis: libere a polpa na fábrica, confira a venda no empório e classifique a comanda no restaurante.','paper'));
  const bar=el('div',undefined,'bar');
  bar.append(el('b',count+' de '+list.length+' casos resolvidos · '+first+' de primeira'));
  const progress=el('progress');progress.value=count;progress.max=list.length;progress.setAttribute('aria-label','Casos resolvidos');bar.append(progress);
  const review=list.filter(c=>['revisao','recuperado'].includes(state[c.id]));
  if(review.length)bar.append(button(onlyReview?'Ver todos os casos':'Revisar tropeços ('+review.length+')',()=>home(!onlyReview)));
  app.append(bar);
  if(count===list.length)app.append(el('p','Plantão concluído. Você resolveu os casos desta seleção. Reabra um caso para conferir o fundamento.', 'feedback'));
  const grid=el('div',undefined,'grid');
  for(const c of onlyReview?review:list){
    const tile=button('',()=>openCase(c),'tile');
    tile.append(el('small',c.id+'  /  '+c.local.toUpperCase()),el('strong',c.titulo),el('span',labels[state[c.id]]||'Investigar →','sub'));grid.append(tile);
  }
  app.append(grid);
}
function openCase(c){
  start();
  const panel=el('section',undefined,'case');app.append(panel);
  panel.append(button('← Voltar ao distrito',()=>home()),el('p',c.id+'  /  '+c.local.toUpperCase(),'kicker'),el('h2',c.titulo),el('p',c.pergunta,'paper'));
  const doc=el('details');doc.append(el('summary','Examinar documento · '+c.documento),el('p',c.pista));panel.append(doc);
  const controls=el('div',undefined,'actions');const feedback=el('div');feedback.setAttribute('aria-live','polite');panel.append(controls,feedback);
  function decide(value){
    const ok=Array.isArray(c.correta)
      ? value.length===c.correta.length && c.correta.every(i=>value.includes(i))
      : value===c.correta;
    if(!solved(c)){state[c.id]=ok?(state[c.id]==='revisao'?'recuperado':'acerto'):'revisao';save();}
    controls.replaceChildren();
    const card=el('div',undefined,'feedback'+(ok?'':' err'));card.tabIndex=-1;
    card.append(el('h3',ok?'Caso resolvido':'Reabra a investigação'),el('p',c.explicacao),el('b',c.tema),el('br'));
    const link=el('a','Consultar a fonte pública ↗');link.href=fontes[c.fonte].url;link.target='_blank';link.rel='noopener noreferrer';card.append(link);
    const nav=el('div',undefined,'bar');
    if(!ok)nav.append(button('Tentar novamente',()=>openCase(c),'go'));
    else {const next=selection().find(x=>!solved(x));if(next)nav.append(button('Próximo caso aberto →',()=>openCase(next),'go'));}
    nav.append(button('Ver caderno',()=>home()));card.append(nav);feedback.replaceChildren(card);card.focus();
  }
  if(Array.isArray(c.correta)){
    const form=el('form');
    const group=el('fieldset');group.append(el('legend','Marque todas as opções aplicáveis'));
    const inputs=c.opcoes.map(label=>{
      const row=el('label',undefined,'check');const box=el('input');box.type='checkbox';
      row.append(box,el('span',label));group.append(row);return box;
    });
    const submit=el('button','Conferir seleção','go');submit.type='submit';
    form.append(group,submit);
    form.onsubmit=e=>{e.preventDefault();decide(inputs.flatMap((box,i)=>box.checked?[i]:[]));};
    controls.append(form);
  } else if(c.opcoes.length){c.opcoes.forEach((o,i)=>controls.append(button(o,()=>decide(i))));}
  else {
    const form=el('form');const label=el('label','Valor em reais');label.htmlFor='amount';
    const input=el('input');input.id='amount';input.inputMode='decimal';input.placeholder='Ex.: 1250,50';input.required=true;
    input.oninput=()=>input.setCustomValidity('');
    const submit=el('button','Conferir valor','go');submit.type='submit';form.append(label,input,submit);
    form.onsubmit=e=>{e.preventDefault();let v=input.value.trim().replace(/^R\$\s*/,'');
      if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(v)){input.setCustomValidity('Use o formato brasileiro, como 1.250,50.');input.reportValidity();return;}
      decide(Number(v.replaceAll('.','').replace(',','.')));};controls.append(form);
  }
}
document.querySelector('#home').onclick=()=>home();
home();
