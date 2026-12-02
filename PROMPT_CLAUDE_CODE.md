# Prompt mestre para Claude Code — Distrito Fiscal

Você está no repositório do **Distrito Fiscal**, um jogo brasileiro gratuito de investigação sobre a reforma tributária do consumo. Execute a implementação localmente. Faça as alterações nos arquivos, rode o jogo, valide e entregue o repositório pronto para revisão e publicação pelo proprietário. Um documento de planejamento isolado não conclui a tarefa.

## 1. Resultado que o jogador deve experimentar

Uma pessoa abre o link no celular, escolhe “Restaurante”, examina uma comanda, marca o que foi preparado na casa, confere a explicação e passa à missão seguinte. Outra pessoa escolhe “Fábrica”, libera o lote de polpa e acompanha a mesma mercadoria até a venda no empório e o preparo do suco. Um estudante pode concluir o primeiro caso sem experiência contábil. Um profissional consegue localizar o fundamento e conferir o raciocínio. A edição inicial é de 02/12/2026. Toda a interface deve estar em português brasileiro.

O sistema precisa funcionar em PC, notebook e celular, com mouse, toque e teclado. Mantenha a operação principal sem login, serviços pagos ou dados pessoais. O navegador executa HTML, CSS e JavaScript. Use Python apenas para compilar, validar e servir localmente. Para desenvolvimento e GitHub Pages, mantenha o projeto estático. O servidor da Receita e um backend Express/Node não são dependências da experiência do jogador.

## 2. Reconhecimento obrigatório do projeto

1. Verifique o diretório atual e o estado do Git. Identifique a pasta que contém build.py, jogo.js, tela.html, casos.json, fontes.json, bairro.webp e verificar.py. Se o kit tiver sido extraído numa subpasta distrito-fiscal/, trate essa pasta como a raiz do projeto ou adapte os caminhos do workflow à organização existente. Preserve alterações locais do proprietário.
2. Leia o README, o dossiê e as implementações antes de editar. Rode o build e registre a linha de base. O projeto fornecido já tem um jogo, arte original, 19 casos, seis trilhas, uma campanha e 49 referências. Reutilize esses ativos e os gabaritos verificados. Se o usuário entregou só o prompt, procure também pelo ZIP multissetorial no workspace. Se os insumos continuarem ausentes, indique exatamente o que falta para reproduzir a edição original. Não invente as 49 referências.
3. Registre o que já funciona e o que será acrescentado. No repositório, implemente primeiro o caminho jogável completo. Mantenha responsabilidades legíveis e evite uma migração de framework. A estrutura abaixo é a entrega-alvo, adaptável a um repositório já organizado.

## 3. Estrutura de arquivos e responsabilidade

~~~text
distrito-fiscal/
├── index.html                         # distribuição autocontida, gerada pelo build
├── tela.html                          # estrutura semântica e pontos de inserção
├── estilos.css                        # extrair o CSS do template, embutir no build
├── jogo.js                            # navegação, renderização, correção e progresso
├── casos.json                         # 19 casos, IDs estáveis e evidências
├── fontes.json                        # catálogo original, posições e IDs preservados
├── trilhas.json                       # nomes, descrição simples e ordem de exibição
├── campanhas.json                     # sequência do lote M17 e vínculos com os casos
├── bairro.webp                        # panorama original incluído no kit
├── build.py                           # valida e compila a página portátil
├── verificar.py                       # testes de navegador da experiência completa
├── requirements-dev.txt               # versão do Playwright testada no projeto
├── scripts/
│   ├── validar_conteudo.py             # integridade de casos, fontes, trilhas e campanhas
│   └── preparar_pages.py              # monta dist/ somente com os arquivos públicos
├── tests/
│   └── test_conteudo.py                # regressões de dados e regras do jogo
├── docs/
│   ├── GUIA_DE_CASOS.md                # incluir casos, evidências, gabaritos e revisão
│   ├── ARTE_E_INTERFACE.md             # telas, estados, ativos disponíveis e futuros
│   └── PUBLICACAO.md                   # execução local, CI, Pages, revisão e reversão
├── .github/workflows/
│   ├── validar.yml                     # validação em pull requests e pushes
│   └── pages.yml                       # build, teste e publicação manual protegida
├── .gitignore                         # dist/, ambientes locais, cache e saídas de testes
├── README.md                          # entrada para jogadores e colaboradores
├── DOSSIE.md                          # pesquisa de origem, revisar antes de tornar pública
└── PROMPT_CLAUDE_CODE.md               # esta especificação
~~~

Apenas os arquivos distribuídos no kit já existem. Crie os novos componentes com conteúdo funcional. Conserve os comandos antigos e use caminhos relativos à raiz identificada, inclusive em Windows. Se extrair o CSS ou mover qualquer recurso, atualize o build no mesmo passo. O index.html gerado precisa abrir diretamente a partir de arquivo local; não carregue JSON por fetch em file://. Embuta os dados e a arte no build e escape conteúdo inserido em elementos script. Use textContent no conteúdo dinâmico.

## 4. Conteúdo que precisa permanecer jogável

| Trilha | Casos existentes que devem continuar acessíveis |
|---|---|
| Loja física | DF-01 entrega; DF-02 ótica e consulta; DF-09 cesta; DF-12 desconto no balcão; DF-16 retirada em loja; DF-17 desconto condicionado |
| Fábrica | DF-11 lote de maracujá; DF-14 insumo e crédito; DF-15 apuração de CBS |
| Restaurante | DF-13 comanda e suco; DF-18 gorjeta; DF-19 repasse do aplicativo |
| Serviços e pequenos negócios | DF-06 opção da oficina no Simples |
| Saúde | DF-03 redução de alíquota; DF-05 evidência do crédito |
| Finanças e energia | DF-04 liquidação financeira; DF-07 NF3e e versões; DF-08 obrigação de dezembro; DF-10 fechamento em transição |

Mantenha a opção “Todo o distrito”. No **Caminho do maracujá**, apresente DF-11 → DF-12 → DF-13. Mostre na tela o papel atual e o próximo destino do lote M17. Após a fábrica, o empório confere o preço e o desconto. Depois, o restaurante identifica o tratamento das linhas da comanda. O caso tem o mesmo ID em todos os percursos. Acertá-lo na campanha deve contar também na trilha setorial. Se uma etapa já estiver completa, permita revisitá-la e ofereça a próxima pendente no percurso. Ao concluir as três etapas, mostre o que mudou entre produto industrializado, venda de mercadoria e alimentação preparada.

## 5. Interface, interações e expressão visual

- **Início:** mantenha o panorama do bairro e apresente duas escolhas claras, explorar por setor ou seguir o lote. Use texto introdutório curto. A trilha e sua quantidade de casos precisam ser identificáveis ao toque e ao teclado.
- **Caso:** mostre personagem ou papel profissional, local, situação e documento expansível. A pista deve trazer um fato que ajude a decidir. O jogador pode reabrir o documento sem perder a resposta em andamento.
- **Resposta única:** uma decisão por vez. **Seleção múltipla:** confirme o conjunto ao clicar em “Conferir seleção”. Diferencie seleção incompleta e acerto integral. **Cálculo:** aceite reais no formato brasileiro, inclusive 270,00 e 1.150,00; mantenha zero como resposta válida quando previsto. Entrada ilegível recebe orientação de formato e não registra erro de conteúdo.
- **Consequências:** ao acertar, explique o efeito na operação e cite a fonte. Ao errar, indique o que revisar e permita tentar novamente. Use “Resolvido de primeira”, “Revisar evidência” e “Resolvido após revisão”. Preserve o histórico da primeira resolução ao rejogar.
- **Caderno:** exiba progresso geral e por trilha, revisão de erros e caso seguinte. Dados inválidos ou armazenamento bloqueado não devem impedir a sessão. Preserve a chave distrito-fiscal-20261202-v1 e os estados anteriores, ou implemente migração verificada.
- **Arte e expressões:** mantenha o papel creme, o verde-petróleo, a terracota e a ilustração do bairro. Use documentos com composições distintas: etiqueta de lote, comprovante de balcão, comanda, extrato e memória de cálculo. Se usar personagens, especifique poses de apresentação, exame de documento, dúvida e conclusão. Para cada expressão, inclua fala textual equivalente. Personagens e sprites são evolução opcional; registre ativos futuros no guia e não introduza links para imagens inexistentes. Priorize a informação fiscal em HTML legível. Sem brasões, marcas comerciais ou dados reais de pacientes.
- **Acessibilidade:** rótulos associados aos controles, foco visível e reposicionado após navegação, feedback anunciado por leitor de tela, navegação sem arrastar, áreas de toque confortáveis e significado independente da cor. Respeite preferência por movimento reduzido. Verifique 360, 390, 768 e 1280 px, zoom a 200% e ausência de rolagem horizontal.

## 6. Dados, regras e exemplos verificáveis

O contrato atual de caso contém id, trilha, local, titulo, tema, pergunta, documento, pista, opcoes, correta, explicacao e fonte. Preserve a convenção: opcoes vazias indicam cálculo; correta inteira é o valor em reais ou o índice de uma opção conforme o tipo; lista de índices indica seleção múltipla. Ao adicionar discriminador explícito de tipo, normalize a entrada legada. O valor de fonte é a posição no catálogo atual. Não reordene a lista sem migrar cada referência.

Exemplos de aceite herdados da base:

| Entrada | Resposta esperada | Regressão que deve ser detectada |
|---|---|---|
| DF-11, ficha técnica + nomenclatura aplicável | Índices 0 e 2, em qualquer ordem | Marcar uma terceira opção não pode resultar em acerto |
| DF-12, R$ 300 com R$ 30 de desconto incondicional documentado | R$ 270,00 | O desconto não pode ser aplicado duas vezes |
| DF-13, prato e suco preparados no estabelecimento | Índices 0 e 2 | Refrigerante lacrado revendido ou cerveja não entram no conjunto correto deste caso |
| DF-15, R$ 1.800 de débitos de CBS e R$ 650 de créditos admitidos de CBS | R$ 1.150,00 | Separador brasileiro de milhar não pode virar separador decimal |
| DF-19, R$ 90 e parcela de R$ 12 especificada no enunciado | R$ 78,00 | Não generalizar a exclusão a qualquer diferença no repasse |

Implemente validações de IDs únicos, tema e explicação preenchidos, tipos, índices dentro do intervalo, ausência de duplicatas no gabarito múltiplo, URLs válidas, referências existentes, trilhas válidas e sequência da campanha. Os testes desta edição devem detectar a perda de qualquer um dos 19 IDs e 49 IDs de fontes, permitindo crescimento futuro. Nunca pontue duas vezes o mesmo caso.

## 7. Governança fiscal e expansão

Use o catálogo existente. Cada novo caso precisa de fato, período aplicável, regime quando relevante, fonte primária, dispositivo, data de consulta, autor ou revisor quando identificado e status editorial. Texto ilustrativo, hipótese de cálculo, notícia, estimativa, norma vigente e regra com efeitos futuros exigem rótulos distintos. Preserve o vínculo entre versão do conteúdo e competência da operação. Não atribua aprovação profissional sem revisão efetiva.

Confirme no texto oficial qualquer mudança material no gabarito. Para uma ampliação futura, priorize casos que tragam decisões novas: devolução em loja, exportação industrial, divergência de repasse no delivery e prestação de serviço por oficina. Uma missão inédita só entra no jogo quando tiver resposta reproduzível e fonte adequada. Mantenha as sugestões em backlog enquanto isso.

Reserve integração dos motores da Receita para validação editorial, com versão e entrada/saída sintéticas identificadas. As referências oficiais já estão em fontes.json: ReceitaFederal/calculadora-rtc-regime-regular, ReceitaFederal/calculadora-rtc-simples-nacional e ReceitaFederal/calculadora-rtc-gerador-danfse. Preserve o MVP offline. Não declare paridade com a Receita sem executar e comparar o caso na versão indicada.

## 8. Comandos e testes de aceitação

Ofereça estes comandos na raiz e torne-os funcionais. Documente o uso de py no Windows ou python3 no ambiente que exigir.

~~~bash
python scripts/validar_conteudo.py
python -m unittest discover -s tests
python build.py
python -m http.server 8000 --bind 127.0.0.1
~~~

O último comando é interativo. Abra http://127.0.0.1:8000 para jogar. Em outro terminal, ou após encerrá-lo, valide os testes de navegador e prepare a pasta pública:

~~~bash
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python verificar.py
python scripts/preparar_pages.py
~~~

Faça o teste de navegador verificar acerto, erro, correção, recarga, filtros, todos os casos, seleção extra indevida, entradas vazias ou malformadas, retorno ao caderno, progresso compartilhado e conclusão da campanha. Teste o HTML por file:// e por HTTP sob um subdiretório como /distrito-fiscal/. Simule indisponibilidade de localStorage e dados antigos. Teste um ambiente sem rede para o fluxo jogável; a abertura das fontes públicas requer rede. Em CI Linux, instale as dependências de sistema exigidas pelo Playwright. Se um navegador não estiver disponível no ambiente local, registre quais verificações rodaram e qual teste ainda precisa ser executado. Teste simulado e teste visual em aparelho físico são evidências diferentes.

## 9. GitHub e publicação

Crie dois workflows funcionais com sintaxe atual das ações oficiais. A validação precisa rodar em PR e push na branch principal e executar o build a partir de checkout limpo. A publicação deve ser acionada por workflow_dispatch na branch principal, testar o mesmo código que será distribuído e publicar apenas dist/. Use upload-pages-artifact e deploy-pages, ambiente github-pages e permissões de publicação somente no job que as utiliza. Configure concorrência para evitar deploys simultâneos. O artefato público deve conter index.html autocontido e os arquivos públicos realmente utilizados. Respeite o caminho /<nome-do-repositorio>/.

No README, descreva como configurar Settings → Pages → Source → GitHub Actions, disparar o workflow e localizar a URL retornada. Registre a revisão de informações internas no dossiê e a escolha de licença do código e das artes antes da abertura do repositório. Este pedido autoriza preparar os arquivos localmente. O proprietário fará a subida ao GitHub; não faça push ou deploy externo nessa execução.

Documentação oficial para conferir o fluxo de publicação:
https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

## 10. Definição de pronto

Entregue a árvore real produzida, um resumo curto das alterações, comandos exatos para jogar e reconstruir, resultados dos testes realmente executados e pendências verificáveis. Para a revisão pelo proprietário, indique o caminho mais curto para experimentar o lote M17 e um caso de restaurante independente. O trabalho termina quando o arquivo gerado abre, a pessoa consegue concluir uma missão, o caderno registra o resultado e o pacote de distribuição pode ser reproduzido a partir do código-fonte.
