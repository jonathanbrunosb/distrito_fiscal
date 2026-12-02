'use strict';
/* Distrito Fiscal · navegação, renderização, correção e progresso.
   Todo conteúdo dinâmico é inserido como texto (textContent / nós de texto). */
(function () {
  const DADOS = JSON.parse(document.getElementById('dados').textContent);
  const VERSAO = DADOS.versao || { edicao: '2026-12-02', conteudo: 'local' };
  const fontes = DADOS.fontes;
  const trilhas = DADOS.trilhas.slice().sort((a, b) => a.ordem - b.ordem);
  const campanhas = DADOS.campanhas;

  /* ---------- Regras puras ---------- */

  // Contrato legado: lista = seleção múltipla; opções vazias = cálculo em reais.
  function tipoDoCaso(caso) {
    if (Array.isArray(caso.correta)) return 'multipla';
    return caso.opcoes && caso.opcoes.length ? 'escolha' : 'valor';
  }
  function normalizarCaso(caso) {
    return Object.freeze(Object.assign({}, caso, { tipo: tipoDoCaso(caso) }));
  }

  // Reais no formato brasileiro: 270 · 270,00 · 1.150,00 · R$ 78,00 · 0.
  const PADRAO_VALOR = /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/;
  function interpretarValor(texto) {
    const limpo = String(texto == null ? '' : texto)
      .replace(/[\s ]+/g, ' ').trim().replace(/^R\$\s?/i, '').trim();
    if (!limpo) return { ok: false, motivo: 'vazio' };
    if (!PADRAO_VALOR.test(limpo)) return { ok: false, motivo: 'formato' };
    const partes = limpo.split(',');
    const centavos = Number(partes[0].replace(/\./g, '')) * 100 + Number(((partes[1] || '') + '00').slice(0, 2));
    if (!Number.isSafeInteger(centavos)) return { ok: false, motivo: 'formato' };
    return { ok: true, centavos };
  }
  function formatarReais(centavos) {
    const inteiro = Math.floor(centavos / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return 'R$\u00a0' + inteiro + ',' + String(centavos % 100).padStart(2, '0');
  }

  /* Confere uma resposta. registrar=false indica entrada que não conta como erro. */
  function conferir(caso, resposta) {
    const tipo = tipoDoCaso(caso);
    if (tipo === 'escolha') {
      if (!Number.isInteger(resposta) || resposta < 0 || resposta >= caso.opcoes.length) {
        return { ok: false, registrar: false, codigo: 'vazia' };
      }
      return { ok: resposta === caso.correta, registrar: true, codigo: resposta === caso.correta ? 'acerto' : 'erro' };
    }
    if (tipo === 'multipla') {
      const marcados = Array.from(new Set(Array.isArray(resposta) ? resposta : []));
      if (!marcados.length) return { ok: false, registrar: false, codigo: 'vazia' };
      const indevidos = marcados.filter(i => !caso.correta.includes(i));
      const faltando = caso.correta.filter(i => !marcados.includes(i));
      if (indevidos.length) return { ok: false, registrar: true, codigo: 'indevida', indevidos, faltando };
      if (faltando.length) return { ok: false, registrar: true, codigo: 'incompleta', faltando };
      return { ok: true, registrar: true, codigo: 'acerto' };
    }
    const lido = interpretarValor(resposta);
    if (!lido.ok) return { ok: false, registrar: false, codigo: lido.motivo };
    const ok = lido.centavos === Math.round(caso.correta * 100);
    return { ok, registrar: true, codigo: ok ? 'acerto' : 'erro', centavos: lido.centavos };
  }

  const casos = DADOS.casos.map(normalizarCaso);
  const porId = new Map(casos.map(c => [c.id, c]));

  /* ---------- Progresso (chave e formato v1 preservados) ---------- */

  const CHAVE = 'distrito-fiscal-20261202-v1';
  const STATUS = ['acerto', 'revisao', 'recuperado'];
  const ROTULO_ESTADO = { acerto: 'Resolvido de primeira', recuperado: 'Resolvido após revisão', revisao: 'Revisar evidência' };
  const ICONE_ESTADO = { acerto: '✓', recuperado: '✓', revisao: '!' };
  const aviso = document.getElementById('aviso');

  function abrirArmazenamento() {
    try {
      const s = window.localStorage;
      const teste = CHAVE + ':teste';
      s.setItem(teste, '1');
      s.removeItem(teste);
      return s;
    } catch (e) { return null; }
  }
  const armazenamento = abrirArmazenamento();
  let preservados = {}; // registros válidos de casos que esta edição não conhece

  function guardarCopiaInvalida(bruto) {
    try {
      if (armazenamento.getItem(CHAVE + ':copia-invalida') === null) armazenamento.setItem(CHAVE + ':copia-invalida', bruto);
    } catch (e) { /* sem efeito na sessão */ }
  }
  function lerEstado() {
    preservados = {};
    if (!armazenamento) return {};
    let bruto = null;
    try { bruto = armazenamento.getItem(CHAVE); } catch (e) { return {}; }
    if (bruto === null) return {};
    let obj;
    try { obj = JSON.parse(bruto); } catch (e) { guardarCopiaInvalida(bruto); return {}; }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { guardarCopiaInvalida(bruto); return {}; }
    const lido = {};
    for (const id of Object.keys(obj)) {
      if (!STATUS.includes(obj[id])) continue;
      if (porId.has(id)) lido[id] = obj[id];
      else if (/^DF-\d{2,}$/.test(id)) preservados[id] = obj[id];
    }
    return lido;
  }
  let estado = lerEstado();
  let avisoArmazenamento = false;
  function avisarArmazenamento() {
    if (avisoArmazenamento) return;
    avisoArmazenamento = true;
    aviso.textContent = 'Este navegador não permite salvar o progresso. Você pode jogar normalmente; o caderno vale só para esta sessão.';
  }
  function salvar() {
    if (!armazenamento) { avisarArmazenamento(); return; }
    try { armazenamento.setItem(CHAVE, JSON.stringify(Object.assign({}, preservados, estado))); }
    catch (e) { avisarArmazenamento(); }
  }
  if (!armazenamento) avisarArmazenamento();
  window.addEventListener('storage', e => { if (e.key === CHAVE) estado = lerEstado(); });

  const resolvido = c => estado[c.id] === 'acerto' || estado[c.id] === 'recuperado';
  /* Cada caso pontua uma única vez; a primeira resolução nunca é sobrescrita. */
  function registrar(id, ok) {
    const atual = estado[id];
    if (atual === 'acerto' || atual === 'recuperado') return { estado: atual, mantido: true };
    estado[id] = ok ? (atual === 'revisao' ? 'recuperado' : 'acerto') : 'revisao';
    salvar();
    return { estado: estado[id], mantido: false };
  }

  /* ---------- Seleções e percursos ---------- */

  const TODO = { id: 'todo', nome: 'Todo o distrito', descricao: 'Todos os casos, de todas as trilhas, na ordem do distrito.' };
  const trilhaPorSlug = slug => (slug === 'todo' ? TODO : trilhas.find(t => t.id === slug));
  const casosDaTrilha = t => (t.id === 'todo' ? casos : casos.filter(c => c.trilha === t.nome));
  const trilhaDoCaso = c => trilhas.find(t => t.nome === c.trilha);
  const campanhaDoCaso = c => campanhas.find(k => k.etapas.some(e => e.caso === c.id));
  const casosDaCampanha = k => k.etapas.map(e => porId.get(e.caso));
  const contar = lista => ({
    total: lista.length,
    resolvidos: lista.filter(resolvido).length,
    primeira: lista.filter(c => estado[c.id] === 'acerto').length,
    revisar: lista.filter(c => estado[c.id] === 'revisao').length,
  });
  function proximoPendente(lista, atualId) {
    const i = lista.findIndex(c => c.id === atualId);
    const ordem = i < 0 ? lista : lista.slice(i + 1).concat(lista.slice(0, i));
    return ordem.find(c => !resolvido(c)) || null;
  }
  function etapaAtual(k) { // primeira etapa pendente, ou null se o percurso terminou
    return k.etapas.find(e => !resolvido(porId.get(e.caso))) || null;
  }
  function contextoDoCaso(caso, ctxId) {
    const k = campanhas.find(x => x.id === ctxId);
    if (k && k.etapas.some(e => e.caso === caso.id)) {
      return { tipo: 'campanha', id: k.id, nome: k.nome, campanha: k, lista: casosDaCampanha(k), hash: '#/percurso/' + k.id };
    }
    const t = trilhaPorSlug(ctxId) || trilhaDoCaso(caso) || TODO;
    const lista = casosDaTrilha(t);
    const valido = lista.some(c => c.id === caso.id) ? t : (trilhaDoCaso(caso) || TODO);
    return { tipo: 'trilha', id: valido.id, nome: valido.nome, lista: casosDaTrilha(valido), hash: '#/trilha/' + valido.id };
  }
  const hashCaso = (c, ctxId) => '#/caso/' + c.id + (ctxId ? '/' + ctxId : '');

  /* ---------- Construção de elementos (sempre como texto) ---------- */

  // "R$" nunca fica separado do número numa quebra de linha.
  const texto = v => String(v).replace(/R\$ /g, 'R$\u00a0');
  function el(tag, attrs) {
    const no = document.createElement(tag);
    if (attrs) {
      for (const k of Object.keys(attrs)) {
        const v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') no.className = v;
        else if (k === 'text') no.textContent = texto(v);
        else if (k.slice(0, 2) === 'on') no.addEventListener(k.slice(2), v);
        else no.setAttribute(k, v === true ? '' : String(v));
      }
    }
    for (let i = 2; i < arguments.length; i++) {
      const filho = arguments[i];
      if (filho === null || filho === undefined || filho === false) continue;
      const lista = Array.isArray(filho) ? filho : [filho];
      lista.forEach(f => f && no.append(typeof f === 'string' ? texto(f) : f));
    }
    return no;
  }
  const link = (texto, href, cls, extra) => el('a', Object.assign({ href, class: cls || null, text: texto }, extra || {}));
  function medidor(feito, total, rotulo) {
    const pct = total ? Math.round((feito / total) * 100) : 0;
    return el('span', { class: 'medidor', role: 'img', 'aria-label': rotulo || (feito + ' de ' + total + ' resolvidos') },
      el('span', { style: 'width:' + pct + '%' }));
  }
  function seloEstado(c) {
    const st = estado[c.id];
    return el('span', { class: 'estado', 'data-estado': st || 'pendente', text: st ? ICONE_ESTADO[st] + ' ' + ROTULO_ESTADO[st] : 'Investigar →' });
  }
  function linkFonte(c) {
    const f = fontes[c.fonte];
    return el('p', { class: 'fonte' }, 'Fonte: ',
      link(f.nome + ' ↗', f.url, null, { target: '_blank', rel: 'noopener noreferrer', 'aria-label': f.nome + ' (abre em nova aba)' }),
      ' · ' + f.grupo + ' · consultada em ' + dataBR(f.consulta));
  }
  const dataBR = iso => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('/') : iso);

  const app = document.getElementById('app');
  function nova(titulo) {
    app.replaceChildren();
    document.title = titulo ? titulo + ' · Distrito Fiscal' : 'Distrito Fiscal · Caderno de casos';
    for (const a of document.querySelectorAll('.topo nav a')) a.removeAttribute('aria-current');
  }
  function marcarNav(rota) {
    const a = document.querySelector('.topo nav a[data-rota="' + rota + '"]');
    if (a) a.setAttribute('aria-current', 'page');
  }
  function focar(no) {
    if (!no) return;
    if (!no.hasAttribute('tabindex')) no.setAttribute('tabindex', '-1');
    try { no.focus({ preventScroll: true }); } catch (e) { no.focus(); }
  }

  /* ---------- Telas ---------- */

  function telaInicio(focoSetores) {
    nova();
    marcarNav('inicio');
    const geral = contar(casos);
    const arte = el('img', { class: 'district', alt: 'Bairro ilustrado com ótica, clínica, mercado e ponte sobre o rio.' });
    arte.src = document.getElementById('arte').textContent.trim();
    const h1 = el('h1', { text: 'Distrito Fiscal' });
    app.append(el('section', { class: 'hero' },
      el('div', null,
        el('small', { class: 'kicker', text: 'Caderno de campo · Recife e Olinda' }), h1,
        el('p', { text: 'Assuma o caixa de uma loja, libere um lote na fábrica ou feche a conta do salão. Cada caso traz um documento, uma decisão e a fonte para conferir.' }),
        el('p', { class: 'sub', text: geral.resolvidos + ' de ' + geral.total + ' casos resolvidos neste aparelho.' }),
        el('p', null, 'Prefere andar pelo bairro? ', link('Jogue a aventura do lote M17', 'index.html'), '.')),
      el('figure', null, arte)));

    const k = campanhas[0];
    const escolhas = el('nav', { class: 'escolhas', 'aria-label': 'Como jogar' },
      el('a', { class: 'escolha', href: '#/setores' },
        el('small', { class: 'kicker', text: 'Opção 1' }), el('strong', { text: 'Explorar por setor' }),
        el('span', { text: 'Escolha loja, fábrica, restaurante ou outro setor e resolva os casos na ordem que quiser.' })));
    if (k) {
      const n = contar(casosDaCampanha(k));
      escolhas.append(el('a', { class: 'escolha lote', href: '#/percurso/' + k.id },
        el('small', { class: 'kicker', text: 'Opção 2' }), el('strong', { text: 'Seguir o lote ' + k.lote }),
        el('span', { text: k.nome + ': ' + k.etapas.length + ' etapas, da fábrica ao restaurante. ' + n.resolvidos + ' de ' + n.total + ' concluídas.' })));
    }
    app.append(escolhas);

    const h2 = el('h2', { id: 'setores', tabindex: '-1', text: 'Escolha um setor' });
    const lista = el('ul', { class: 'trilhas' });
    for (const t of [TODO].concat(trilhas)) {
      const n = contar(casosDaTrilha(t));
      lista.append(el('li', null, el('a', { class: 'trilha' + (t.id === 'todo' ? ' todo' : ''), href: '#/trilha/' + t.id },
        el('strong', { text: t.nome }),
        el('span', { class: 'contagem', text: n.total + (n.total === 1 ? ' caso' : ' casos') + ' · ' + n.resolvidos + (n.resolvidos === 1 ? ' resolvido' : ' resolvidos') }),
        el('span', { class: 'sub', text: t.descricao }),
        medidor(n.resolvidos, n.total, n.resolvidos + ' de ' + n.total + ' resolvidos em ' + t.nome))));
    }
    app.append(el('section', { 'aria-labelledby': 'setores' }, h2, lista));

    const prox = proximoPendente(casos);
    if (geral.resolvidos && prox) {
      app.append(el('p', { class: 'acoes continuar' },
        link('Continuar: ' + prox.id + ' · ' + prox.titulo + ' →', hashCaso(prox), 'botao primario'),
        link('Abrir o caderno', '#/caderno', 'botao')));
    }
    if (focoSetores) { focar(h2); h2.scrollIntoView(); } else { focar(h1); window.scrollTo(0, 0); }
  }

  function telaTrilha(slug, soRevisao) {
    const t = trilhaPorSlug(slug);
    if (!t) return telaNaoEncontrada();
    nova(t.nome);
    const lista = casosDaTrilha(t);
    const n = contar(lista);
    const h1 = el('h1', { text: t.nome });
    app.append(el('section', { class: 'tela' },
      link('← Início', '#/setores', 'voltar'),
      el('small', { class: 'kicker', text: 'Trilha · ' + n.total + (n.total === 1 ? ' caso' : ' casos') }), h1,
      el('p', { class: 'sub', text: t.descricao })));
    const painel = el('div', { class: 'painel-progresso' },
      el('b', { text: n.resolvidos + ' de ' + n.total + ' casos resolvidos · ' + n.primeira + ' de primeira' }),
      el('progress', { value: n.resolvidos, max: n.total, 'aria-label': 'Casos resolvidos nesta trilha' }));
    app.append(painel);
    const acoes = el('p', { class: 'acoes' });
    const prox = proximoPendente(lista);
    if (prox) acoes.append(link((n.resolvidos ? 'Próximo caso pendente: ' : 'Começar: ') + prox.id + ' →', hashCaso(prox, t.id), 'botao primario'));
    const tropecos = lista.filter(c => estado[c.id] === 'revisao' || estado[c.id] === 'recuperado');
    if (tropecos.length || soRevisao) {
      acoes.append(soRevisao ? link('Ver todos os casos da trilha', '#/trilha/' + t.id, 'botao')
        : link('Revisar tropeços (' + tropecos.length + ')', '#/trilha/' + t.id + '/revisar', 'botao'));
    }
    if (acoes.childNodes.length) app.append(acoes);
    if (!prox) {
      app.append(el('p', { class: 'feedback', text: 'Trilha concluída. Você resolveu todos os casos desta seleção. Reabra um caso para conferir o fundamento.' }));
    }
    const doLote = lista.filter(c => campanhaDoCaso(c));
    if (doLote.length && t.id !== 'todo') {
      const k = campanhaDoCaso(doLote[0]);
      app.append(el('p', { class: 'sub' }, doLote.map(c => c.id).join(', ') + (doLote.length > 1 ? ' fazem' : ' faz') + ' parte do ',
        link(k.nome, '#/percurso/' + k.id), '. O progresso vale nos dois percursos.'));
    }
    if (soRevisao) app.append(el('h2', { text: 'Casos para revisar' }));
    const grade = el('ul', { class: 'grade', 'aria-label': 'Casos de ' + t.nome });
    for (const c of soRevisao ? tropecos : lista) {
      grade.append(el('li', null, el('a', { class: 'tile', href: hashCaso(c, t.id), 'data-estado': estado[c.id] || 'pendente', 'data-caso': c.id },
        el('small', { class: 'kicker', text: c.id + ' · ' + c.local }),
        el('strong', { text: c.titulo }),
        el('span', { class: 'papel-curto', text: 'Papel: ' + c.papel }),
        seloEstado(c))));
    }
    app.append(grade);
    focar(h1); window.scrollTo(0, 0);
  }

  function telaPercurso(id) {
    const k = campanhas.find(x => x.id === id);
    if (!k) return telaNaoEncontrada();
    nova(k.nome);
    const lista = casosDaCampanha(k);
    const n = contar(lista);
    const atual = etapaAtual(k);
    const h1 = el('h1', { text: k.nome });
    app.append(el('section', { class: 'tela' },
      link('← Início', '#/', 'voltar'),
      el('small', { class: 'kicker', text: 'Percurso · lote ' + k.lote + ' · ' + n.resolvidos + ' de ' + n.total + ' etapas' }), h1,
      el('p', { text: k.resumo })));
    const painel = el('div', { class: 'lote-painel', 'aria-label': 'Situação do lote ' + k.lote, role: 'group' });
    if (atual) {
      const pos = k.etapas.indexOf(atual) + 1;
      painel.append(
        el('p', null, el('b', { text: 'Papel atual: ' }), atual.papel + ' (' + atual.local + ', etapa ' + pos + ' de ' + k.etapas.length + ')'),
        el('p', null, el('b', { text: 'Missão: ' }), atual.missao),
        el('p', null, el('b', { text: 'Próximo destino do lote ' + k.lote + ': ' }), atual.proximo_destino || 'esta é a última etapa do percurso.'));
    } else {
      painel.append(el('p', null, el('b', { text: 'Lote ' + k.lote + ' entregue. ' }), 'Você concluiu as ' + k.etapas.length + ' etapas. Revisite qualquer uma quando quiser.'));
    }
    app.append(painel);
    if (atual) {
      const pos = k.etapas.indexOf(atual) + 1;
      app.append(el('p', { class: 'acoes' }, link((n.resolvidos ? 'Continuar' : 'Começar') + ': etapa ' + pos + ' · ' + atual.local + ' →', hashCaso(porId.get(atual.caso), k.id), 'botao primario')));
    }
    const rota = el('ol', { class: 'rota', 'aria-label': 'Etapas do lote ' + k.lote });
    k.etapas.forEach((e, i) => {
      const c = porId.get(e.caso);
      rota.append(el('li', { 'data-estado': estado[c.id] || 'pendente', 'aria-current': e === atual ? 'step' : null },
        el('small', { class: 'kicker', text: 'Etapa ' + (i + 1) + ' · ' + e.local + ' · ' + c.id }),
        el('strong', { text: c.titulo }),
        el('p', { text: 'Papel: ' + e.papel + '. ' + e.missao }),
        el('p', null, seloEstado(c)),
        link(resolvido(c) ? 'Revisitar etapa ' + (i + 1) : 'Assumir etapa ' + (i + 1), hashCaso(c, k.id), 'botao')));
    });
    app.append(rota);
    if (!atual) app.append(conclusaoPercurso(k));
    focar(h1); window.scrollTo(0, 0);
  }

  function conclusaoPercurso(k) {
    const dl = el('dl');
    for (const p of k.conclusao.pontos) dl.append(el('dt', { text: p.etapa }), el('dd', { text: p.texto }));
    return el('section', { class: 'conclusao', 'aria-labelledby': 'conclusao-' + k.id },
      el('h2', { id: 'conclusao-' + k.id, text: k.conclusao.titulo }), dl, el('p', { text: k.conclusao.sintese }));
  }

  function telaCaso(id, ctxId) {
    const c = porId.get(id);
    if (!c) return telaNaoEncontrada();
    nova(c.id + ' ' + c.titulo);
    const ctx = contextoDoCaso(c, ctxId);
    const sec = el('article', { class: 'caso' });
    app.append(sec);
    sec.append(link('← Voltar: ' + ctx.nome, ctx.hash, 'voltar'));

    if (ctx.tipo === 'campanha') {
      const k = ctx.campanha;
      const i = k.etapas.findIndex(e => e.caso === c.id);
      const etapa = k.etapas[i];
      const marcas = el('ol', { class: 'marcador-etapas', 'aria-label': 'Etapas do percurso' });
      k.etapas.forEach((e, j) => marcas.append(el('li', { 'aria-current': j === i ? 'step' : null,
        text: (resolvido(porId.get(e.caso)) ? '✓ ' : '') + (j + 1) + '. ' + e.local })));
      sec.append(el('div', { class: 'lote-painel', role: 'group', 'aria-label': 'Situação do lote ' + k.lote },
        el('p', null, el('b', { text: 'Lote ' + k.lote + ' · etapa ' + (i + 1) + ' de ' + k.etapas.length })),
        marcas,
        el('p', null, el('b', { text: 'Papel atual: ' }), etapa.papel + ' (' + etapa.local + ')'),
        el('p', null, el('b', { text: 'Próximo destino: ' }), etapa.proximo_destino || 'última etapa do percurso.')));
    }

    const h1 = el('h1', { text: c.titulo });
    sec.append(
      el('small', { class: 'kicker', text: c.id + ' · ' + c.local + ' · ' + c.trilha }), h1,
      el('p', { class: 'papel', text: 'Seu papel: ' + c.papel }),
      el('section', { class: 'situacao', 'aria-labelledby': 'situacao-' + c.id },
        el('h2', { id: 'situacao-' + c.id, text: 'Situação' }), el('p', { text: c.pergunta })));

    const doc = el('details', { class: 'documento' },
      el('summary', { text: 'Examinar documento · ' + c.documento }),
      el('div', { class: 'doc doc-' + c.documento_modelo },
        el('p', { class: 'doc-cabeca', text: c.documento }),
        el('p', { class: 'doc-texto', text: c.pista }),
        el('p', { class: 'doc-rodape', text: 'Documento fictício, criado para estudo.' })));
    sec.append(doc);
    if (estado[c.id]) {
      sec.append(el('p', { class: 'registro', text: 'Seu registro: ' + ROTULO_ESTADO[estado[c.id]] + '. ' +
        (resolvido(c) ? 'Você pode refazer o caso; o registro da primeira resolução é mantido.' : 'Releia o documento e tente de novo.') }));
    }
    const controles = el('section', { class: 'controles', 'aria-labelledby': 'decisao-' + c.id });
    const retorno = el('div', { class: 'retorno', 'aria-live': 'polite' });
    sec.append(controles, retorno, metadados(c));

    function montarControles() {
      controles.replaceChildren();
      retorno.replaceChildren();
      const titulo = el('h2', { id: 'decisao-' + c.id });
      controles.append(titulo);
      if (c.tipo === 'escolha') {
        titulo.textContent = 'Sua decisão · escolha uma opção';
        const grupo = el('div', { class: 'opcoes', role: 'group', 'aria-labelledby': 'decisao-' + c.id });
        c.opcoes.forEach((o, i) => grupo.append(el('button', { type: 'button', text: o, onclick: () => decidir(i) })));
        controles.append(grupo);
      } else if (c.tipo === 'multipla') {
        titulo.textContent = 'Sua decisão · seleção múltipla';
        const erro = el('p', { class: 'erro-entrada', id: 'erro-' + c.id, role: 'alert' });
        const caixas = [];
        const grupo = el('fieldset', null, el('legend', { text: 'Marque todas as opções aplicáveis e confira o conjunto' }));
        c.opcoes.forEach(o => {
          const caixa = el('input', { type: 'checkbox', onchange: () => { erro.textContent = ''; } });
          caixas.push(caixa);
          grupo.append(el('label', { class: 'check' }, caixa, el('span', { text: o })));
        });
        const form = el('form', { novalidate: true }, grupo, erro, el('button', { type: 'submit', class: 'primario', text: 'Conferir seleção' }));
        form.addEventListener('submit', ev => {
          ev.preventDefault();
          const marcados = caixas.flatMap((x, i) => (x.checked ? [i] : []));
          if (!marcados.length) { erro.textContent = 'Marque ao menos uma opção antes de conferir.'; caixas[0].focus(); return; }
          decidir(marcados);
        });
        controles.append(form);
      } else {
        titulo.textContent = 'Sua decisão · cálculo em reais';
        const idCampo = 'valor-' + c.id;
        const erro = el('p', { class: 'erro-entrada', id: idCampo + '-erro', role: 'alert' });
        const campo = el('input', { id: idCampo, name: 'valor', inputmode: 'decimal', autocomplete: 'off', placeholder: '0,00',
          'aria-describedby': idCampo + '-dica ' + idCampo + '-erro',
          oninput: () => { erro.textContent = ''; campo.removeAttribute('aria-invalid'); } });
        const form = el('form', { novalidate: true },
          el('label', { class: 'rotulo', for: idCampo, text: 'Valor em reais' }),
          el('div', { class: 'campo-moeda' }, el('span', { 'aria-hidden': 'true', text: 'R$' }), campo),
          el('p', { class: 'dica', id: idCampo + '-dica', text: 'Formato brasileiro: vírgula para centavos e ponto opcional no milhar, como 270,00 ou 1.150,00.' }),
          erro,
          el('button', { type: 'submit', class: 'primario', text: 'Conferir valor' }));
        form.addEventListener('submit', ev => {
          ev.preventDefault();
          const r = conferir(c, campo.value);
          if (!r.registrar) {
            erro.textContent = r.codigo === 'vazio' ? 'Digite um valor antes de conferir. Exemplo: 270,00.'
              : 'Não consegui ler esse valor. Use vírgula para centavos, como 1.150,00. Nada foi registrado no caderno.';
            campo.setAttribute('aria-invalid', 'true');
            campo.focus();
            return;
          }
          decidir(campo.value, r);
        });
        controles.append(form);
      }
    }

    function decidir(resposta, jaConferido) {
      const r = jaConferido || conferir(c, resposta);
      if (!r.registrar) return;
      const reg = registrar(c.id, r.ok);
      controles.replaceChildren();
      const h = el('h2', { tabindex: '-1' });
      const card = el('div', { class: 'feedback' + (r.ok ? '' : ' err') }, h);
      const selo = reg.mantido ? 'Registro original mantido: ' + ROTULO_ESTADO[reg.estado] : 'Registrado no caderno: ' + ROTULO_ESTADO[reg.estado];
      if (r.ok) {
        h.textContent = '✓ Caso resolvido';
        card.append(el('p', null, el('span', { class: 'selo', text: selo })),
          el('h3', { text: 'Efeito na operação' }), el('p', { text: c.explicacao }),
          el('p', null, el('b', { text: 'Fundamento: ' }), c.tema), linkFonte(c), acoesDepoisDoAcerto(c, ctx));
      } else {
        h.textContent = '✗ Reabra a investigação';
        const msg = {
          erro: c.tipo === 'valor' ? 'O valor ' + formatarReais(r.centavos) + ' não fecha com o documento.' : 'Essa decisão não se sustenta com o documento.',
          indevida: 'Sua seleção inclui ao menos um item que não pertence ao conjunto.',
          incompleta: 'Seleção incompleta: os itens marcados estão corretos, mas falta ao menos uma evidência.',
        }[r.codigo];
        const tentar = el('button', { type: 'button', class: 'primario', text: 'Tentar novamente', onclick: () => { montarControles(); focar(controles.querySelector('h2')); } });
        card.append(el('p', { class: 'resultado', text: msg }), el('p', null, el('span', { class: 'selo', text: selo })),
          el('h3', { text: 'O que revisar' }), el('p', { text: c.revisar }),
          el('p', { class: 'sub', text: 'Reabra o documento acima: ele continua disponível.' }),
          el('p', { class: 'acoes' }, tentar, link('Voltar: ' + ctx.nome, ctx.hash, 'botao')),
          el('details', null, el('summary', { text: 'Ver a explicação completa (revela a resposta)' }),
            el('p', { text: c.explicacao }), el('p', null, el('b', { text: 'Fundamento: ' }), c.tema), linkFonte(c)));
      }
      retorno.replaceChildren(card);
      focar(h);
    }
    montarControles();
    focar(h1); window.scrollTo(0, 0);
  }

  function acoesDepoisDoAcerto(c, ctx) {
    const acoes = el('p', { class: 'acoes' });
    if (ctx.tipo === 'campanha') {
      const k = ctx.campanha;
      const prox = proximoPendente(ctx.lista, c.id);
      if (prox) {
        const e = k.etapas.find(x => x.caso === prox.id);
        const n = k.etapas.indexOf(e);
        const atual = k.etapas.findIndex(x => x.caso === c.id);
        acoes.append(link((n > atual ? 'Levar o lote ' + k.lote + ' ao próximo destino: ' : 'Etapa pendente do percurso: ') +
          (n + 1) + '. ' + e.local + ' →', hashCaso(prox, k.id), 'botao primario'));
      } else {
        acoes.append(link('Ver o que mudou no percurso →', '#/percurso/' + k.id, 'botao primario'));
      }
    } else {
      const prox = proximoPendente(ctx.lista, c.id);
      if (prox) acoes.append(link('Próxima missão: ' + prox.id + ' · ' + prox.titulo + ' →', hashCaso(prox, ctx.id), 'botao primario'));
      else acoes.append(el('span', { class: 'selo', text: ctx.nome + ': seleção concluída' }));
      const k = campanhaDoCaso(c);
      if (k) {
        const i = k.etapas.findIndex(e => e.caso === c.id);
        const seguinte = k.etapas[i + 1];
        acoes.append(seguinte
          ? link('Seguir o lote ' + k.lote + ' até: ' + seguinte.local, hashCaso(porId.get(seguinte.caso), k.id), 'botao')
          : link('Ver o percurso do lote ' + k.lote, '#/percurso/' + k.id, 'botao'));
      }
    }
    acoes.append(link('Abrir o caderno', '#/caderno', 'botao'));
    return acoes;
  }

  function metadados(c) {
    const rot = el('ul', { class: 'rotulos', 'aria-label': 'Natureza do conteúdo' });
    c.rotulos.forEach(r => rot.append(el('li', { text: r })));
    const ed = c.editorial || {};
    return el('section', { class: 'meta', 'aria-labelledby': 'meta-' + c.id },
      el('h2', { id: 'meta-' + c.id, text: 'Sobre este caso' }), rot,
      el('p', { text: 'Competência da operação: ' + c.competencia + '.' }),
      el('p', { text: 'Edição do conteúdo: ' + dataBR(ed.edicao) + ' · ' + ed.status + ' · fonte consultada em ' + dataBR(ed.consulta_fonte) + '. ' +
        (ed.revisor ? 'Revisão profissional: ' + ed.revisor + '.' : 'Revisão profissional independente: não registrada.') }));
  }

  function telaCaderno() {
    nova('Caderno de campo');
    marcarNav('caderno');
    const g = contar(casos);
    const recuperados = casos.filter(c => estado[c.id] === 'recuperado');
    const pendentesRevisao = casos.filter(c => estado[c.id] === 'revisao');
    const h1 = el('h1', { text: 'Caderno de campo' });
    app.append(el('section', { class: 'tela' }, link('← Início', '#/', 'voltar'), el('small', { class: 'kicker', text: 'Progresso neste aparelho' }), h1));
    app.append(el('ul', { class: 'resumo', 'aria-label': 'Resumo do progresso' },
      el('li', null, el('b', { text: g.resolvidos + '/' + g.total }), 'casos resolvidos'),
      el('li', null, el('b', { text: String(g.primeira) }), 'resolvidos de primeira'),
      el('li', null, el('b', { text: String(recuperados.length) }), 'resolvidos após revisão'),
      el('li', null, el('b', { text: String(pendentesRevisao.length) }), 'para revisar')));
    app.append(el('progress', { value: g.resolvidos, max: g.total, 'aria-label': 'Casos resolvidos no distrito' }));
    const prox = proximoPendente(casos);
    app.append(el('p', { class: 'acoes' }, prox
      ? link('Próximo caso pendente: ' + prox.id + ' · ' + prox.titulo + ' →', hashCaso(prox), 'botao primario')
      : el('span', { class: 'selo', text: 'Distrito concluído: todos os casos resolvidos.' })));

    const lista = el('ul', { class: 'lista-progresso' });
    for (const t of trilhas) {
      const n = contar(casosDaTrilha(t));
      lista.append(el('li', null, link(t.nome, '#/trilha/' + t.id), el('span', { text: n.resolvidos + ' de ' + n.total }),
        medidor(n.resolvidos, n.total, n.resolvidos + ' de ' + n.total + ' resolvidos em ' + t.nome)));
    }
    for (const k of campanhas) {
      const n = contar(casosDaCampanha(k));
      lista.append(el('li', null, link(k.nome + ' (lote ' + k.lote + ')', '#/percurso/' + k.id), el('span', { text: n.resolvidos + ' de ' + n.total + ' etapas' }),
        medidor(n.resolvidos, n.total, n.resolvidos + ' de ' + n.total + ' etapas do ' + k.nome)));
    }
    app.append(el('h2', { text: 'Progresso por trilha' }), lista);

    app.append(el('h2', { text: 'Revisão de erros' }));
    if (!pendentesRevisao.length && !recuperados.length) app.append(el('p', { class: 'sub', text: 'Nenhum tropeço registrado até agora.' }));
    const itens = (arr) => el('ul', { class: 'lista-simples' }, arr.map(c => el('li', null, link(c.id + ' · ' + c.titulo, hashCaso(c)), ' — ' + c.revisar)));
    if (pendentesRevisao.length) app.append(el('h3', { text: 'Revisar evidência' }), itens(pendentesRevisao));
    if (recuperados.length) app.append(el('h3', { text: 'Resolvidos após revisão' }), itens(recuperados));

    app.append(el('h2', { text: 'Este aparelho' }),
      el('p', { class: 'sub', text: armazenamento
        ? 'O progresso fica salvo apenas neste navegador. Não há conta, login ou envio de dados.'
        : 'Este navegador não permite salvar o progresso. O caderno vale só para esta sessão.' }));
    const zona = el('p', { class: 'acoes' });
    const pedir = () => {
      zona.replaceChildren(
        el('span', { text: 'Apagar todo o progresso deste aparelho?' }),
        el('button', { type: 'button', class: 'primario', text: 'Confirmar: apagar', onclick: () => {
          estado = {}; salvar(); telaCaderno(); aviso.textContent = 'Progresso apagado neste aparelho.';
        } }),
        el('button', { type: 'button', text: 'Cancelar', onclick: () => { montar(); zona.querySelector('button').focus(); } }));
      zona.querySelector('button').focus();
    };
    const montar = () => zona.replaceChildren(el('button', { type: 'button', text: 'Apagar progresso deste aparelho', onclick: pedir }));
    montar();
    app.append(zona);
    focar(h1); window.scrollTo(0, 0);
  }

  function telaNaoEncontrada() {
    telaInicio();
    aviso.textContent = 'Endereço não encontrado. Você voltou ao início.';
  }

  /* ---------- Rotas (hash: funciona em file:// e em subdiretórios) ---------- */

  function rotear() {
    const h = location.hash;
    if (h && !h.startsWith('#/')) { if (!app.querySelector('h1')) telaInicio(); return; } // âncora comum: mantém a tela
    if (!avisoArmazenamento) aviso.textContent = '';
    const p = h.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    if (!p.length) return telaInicio();
    switch (p[0]) {
      case 'setores': return telaInicio(true);
      case 'trilha': return telaTrilha(p[1] || 'todo', p[2] === 'revisar');
      case 'percurso': return telaPercurso(p[1] || (campanhas[0] && campanhas[0].id));
      case 'caso': return telaCaso(p[1], p[2]);
      case 'caderno': return telaCaderno();
      default: return telaNaoEncontrada();
    }
  }
  window.addEventListener('hashchange', rotear);
  document.getElementById('pular').addEventListener('click', ev => { ev.preventDefault(); focar(app.querySelector('h1') || app); });

  // Interface mínima para testes automatizados e inspeção editorial.
  window.DistritoFiscal = Object.freeze({ interpretarValor, conferir, tipoDoCaso, chave: CHAVE, versao: VERSAO });
  rotear();
})();
