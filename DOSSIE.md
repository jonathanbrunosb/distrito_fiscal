# Distrito Fiscal

> **Revisão antes da abertura do repositório — 02/12/2026.** Esta é a versão pública do dossiê de pesquisa. O repositório no GitHub é público, por isso a versão original não foi versionada. Ela está em `privado/DOSSIE_ORIGINAL.md`, pasta ignorada pelo Git.
>
> | Trecho original | Tratamento na versão pública | Situação |
> |---|---|---|
> | Tabela "O que a busca interna acrescentou": três linhas descreviam conversas, um produto interno, um grupo de saúde e um workshop corporativo | Origem substituída por "material interno de trabalho"; as decisões de produto foram mantidas | Aguarda confirmação do proprietário |
> | Frase sobre arquivos corporativos consultados | Reescrita sem identificar a origem | Aguarda confirmação do proprietário |
> | Seção 3, "Fronteiras": nome de um produto interno | Substituído por descrição genérica | Aguarda confirmação do proprietário |
> | Demais seções, catálogo de fontes e números entre colchetes | Sem alteração; citam apenas fontes públicas | Revisado |
>
> Antes de publicar, o proprietário deve confirmar que nenhum trecho restante identifica cliente, empregador, colega ou documento não público. O site publicado não inclui este arquivo: `scripts/preparar_pages.py` envia apenas `index.html`.

## Edição multissetorial

A versão distribuída contém 19 casos em seis trilhas. Loja física, fábrica e restaurante podem ser explorados isoladamente ou pelo Caminho do maracujá. Nesse percurso, o mesmo lote passa pela classificação do produto, desconto incondicional e preparo no salão. As novas atividades incluem seleção múltipla de evidências e cálculos de base, créditos e repasse. Os dez casos descritos no plano original abaixo permanecem disponíveis.

## Plano e pesquisa da edição inicial
Pesquisa, desenho de produto e roteiro de implementação • Brasil • 2 de dezembro de 2026

**Decisão de produto.** Começar com uma cidade pequena o suficiente para o jogador reconhecer cada estabelecimento. Uma compra no mercado ensina destino. Na ótica, a mesma pessoa é cliente de uma loja e paciente de uma clínica. No hospital, um pedido de compra chega antes da documentação que sustentaria o crédito. O objetivo do jogador é fechar um plantão deixando cada decisão explicável à pessoa que vai conferir os registros.

**Entrega atual.** Dez casos independentes, documentos que abrem ao toque, oito decisões de múltipla escolha, dois exercícios de valor, resposta comentada, consulta à fonte, revisão dos erros e progresso local. O HTML funciona sem instalação no computador. O código é estático e permite hospedagem futura. A edição usa fatos e valores fictícios. Os motores da Receita são referências externas e ainda não foram executados nem incorporados ao jogo.

**Recorte da pesquisa.** Tributação brasileira do consumo, com conexões a compras, faturamento, tesouraria e fechamento. Foram pesquisados Planalto, Receita, Ministério da Fazenda, Congresso, TCU, CGIBS, Simples Nacional, portais de DF-e, SVRS, MDIC e GitHub. A cobertura privilegia o conjunto nacional que determina a resposta dos casos. Atos locais, decisões judiciais, publicações efêmeras e forks exigem pesquisa por jurisdição e data. O catálogo ao final permite repetir e ampliar a busca.

### O que a pesquisa complementar acrescentou

| Material consultado | Decisão para o produto |
|---|---|
| Material interno de trabalho (origem omitida na versão pública) | Usar clínica, hospital e ótica como agentes diferentes. A consolidação gerencial do grupo não define, sozinha, o regime de cada pessoa jurídica. |
| Material interno de trabalho sobre NBS (origem omitida na versão pública) | Transformar a distinção entre mercadoria, prestação de serviço e tratamento tributário numa decisão em duas etapas. |
| Informe Técnico 2025.002 v.1.70, de setembro | Aproveitar a estrutura CST, cClassTrib e crédito presumido. A SVRS já lista a v.1.71. Registrar também a versão da tabela usada, seu período e o ambiente. [13, 15] |
| Material interno de trabalho sobre energia (origem omitida na versão pública) | Pedir evidência entre faturamento, caixa e razão. Reservar a conciliação societária/regulatória avançada à trilha de energia. |
| Resumo histórico do relatório do Senado sobre a PEC 45 | Usar para contar a história da reforma. Validar gabaritos na redação promulgada e compilada. |

Materiais internos consultados não integram o repositório nem a distribuição do jogo. Os números entre colchetes correspondem aos IDs do catálogo público e começam em zero.
<!--page-->
## 1. Como a reforma chega à operação

| Período | O que ensinar | Decisão de jogo |
|---|---|---|
| 2023–25 | EC 132 modifica a Constituição. LC 214 institui IBS, CBS e IS e disciplina as operações. Portarias RFB 501/2024 e 549/2025 organizam programa e piloto. [0, 2, 34] | Distinguir fundamento legal, piloto e material de orientação. |
| 2026 | Ano inicial com alíquotas de teste de CBS de 0,9% e IBS de 0,1% no cenário geral. Há dispensa de recolhimento vinculada às condições legais e obrigações acessórias, além de hipóteses próprias. Checar arts. 343 a 348 e enquadramento. [0, 20, 25] | Separar destaque, exigibilidade, recolhimento e efeito no caixa. |
| 2027–28 | Entrada da CBS em regime pleno, extinção de PIS/Cofins segundo as regras de transição, continuidade do IBS em patamar transitório. Redução a zero do IPI com ressalvas ligadas à industrialização incentivada na ZFM. Conferir as regras particulares de IS e IPI por data e produto. [0, 2, 21, 39] | Testar uma mesma operação em competências diferentes. |
| 2029–32 | Transição de ICMS/ISS para IBS. As alíquotas dos tributos antigos passam, respectivamente, a 90%, 80%, 70% e 60% das aplicáveis antes da redução transitória. Esses percentuais não são a alíquota nominal de IBS da nota. [2, 21] | Conciliar legados e novo modelo por exercício. |
| 2033 | Implantação integral do novo modelo de consumo para a sociedade. Há calendário próprio, mais longo, para repartição federativa, e saldos legados podem exigir acompanhamento. [2, 21] | Fechar o exercício preservando histórico e trilha de saldos. |

### Três atualizações que mudam o desenho dos casos

**Um prazo com hipótese específica.** Em 1º/12/2026 começa a NF-e modelo 55 para a hipótese de sujeito passivo de IBS/CBS não contribuinte de ICMS prevista no art. 1º, § 4º do Ato Conjunto 4. O cronograma atualizado pelo Ato 7 prevê em 15/12/2026 a primeira entrega dos eventos periódicos D-1101, D-1106, D-2101, D-1198 e D-1199, relativos a novembro. Para D-1121 e D-2102, a primeira entrega indicada é 15/02/2027, relativa a janeiro. Cada pergunta deve identificar evento, contribuinte e competência. [25, 32]

**Um percentual com status legislativo.** Em 10/11 o Senado recebeu recomendação de 11,3% para a alíquota de referência da CBS. O registro consultado documenta a proposta e a competência do Senado. O jogo só poderá usar um valor como definitivo quando o ato aplicável ao período estiver identificado. [41, 42]

**Um tributo com calendário próprio.** A MP 1.399/2026 estabelece regime temporário para o IS em 2027, com início de cobrança previsto para 02/02/2027 e horizonte até 31/12/2027. O material da Fazenda registra proposta de ajuste constitucional do IPI. Para missões sobre bebidas, veículos e fumígenos, rever a tramitação, a anterioridade, o produto, as exceções e a conversão antes de liberar o cálculo. [39, 40]
<!--page-->
## 2. Biblioteca jurídica e operacional

| Camada | Instrumentos e aplicação |
|---|---|
| Constituição | EC 132/2023. Competências, destino, não cumulatividade, imunidades, transição, repartição e fundos. O IBS é de competência compartilhada de estados, DF e municípios. A CBS é federal. O IS é federal e tem hipóteses próprias. [2] |
| Lei de incidência | LC 214/2025 compilada. Investigar operação onerosa e exceções, momento, local (art. 11), base, extinção, recolhimento na liquidação (arts. 31 e seguintes), créditos (arts. 47–48), cashback, cesta básica, saúde, anexos e regimes específicos. [0] |
| Administração e contencioso | LC 227/2026. Estrutura do CGIBS, processo administrativo do IBS, distribuição da arrecadação e alterações à LC 214. Há matéria de ITCMD na mesma lei, útil numa expansão sobre patrimônio. [1] |
| Regulamentos | Decreto 12.955/2026 e Decreto 13.075/2026 para CBS. Resoluções CGIBS 6 e 13/2026 no índice do regulamento do IBS. Portaria Conjunta MF/CGIBS 7/2026 reconhece disposições comuns. Conferir texto e alterações posteriores na aplicação de cada caso. [30, 34, 37, 38] |
| Simples e transição | Ler LC 123/2006 em redação aplicável, LC 214/2025, regras do CGSN, Resolução CGSN 196/2026 e manual de opção regular. Há mudanças operacionais no PGDAS-D e na apuração por competência a partir de 2027. Avaliar também efeito no adquirente. [0, 36, 43, 44, 48] |
| Legado | LC 87/1996 para ICMS, LC 116/2003 para ISS e legislação de PIS/Cofins e IPI nas competências em que continuam aplicáveis. Completar com lei estadual/municipal, ato e cadastro da operação ao criar cenários locais. [2, 21, 33, 45, 46] |
| Implementação | Portarias RFB 501/2024, 549/2025 e Cotec 342/2026. Programa, piloto e publicação oficial das aplicações são marcos diferentes. [10, 34] |

### Atos conjuntos identificados no índice do CGIBS [25]

| Ato | O que o autor de missões deve fazer com ele |
|---|---|
| 1, de 22/12/2025 | Enquadrar o fornecimento de informações em 2026. |
| 2 e 3/2026 | Localizar manual/Swagger da plataforma de split payment e documentação da DeRE. |
| 4/2026, alterado pelo 7/2026 | Vincular cada prazo de DF-e e declaração à operação abrangida. |
| 5/2026 | Conferir regras do Programa Nacional de Conformidade Tributária em 2026. |
| 6 e 8/2026 | Examinar dispensas de inscrição/emissão e a dispensa temporária de inscrição para determinados produtores rurais PF e transportadores autônomos não contribuintes. |

**Atos técnicos conjuntos.** O índice consultado reúne 1–12/2026. Os nº 1, 2, 7, 8 e 10 tratam de documentação fiscal e suas versões; 3 e 6 da DeRE; 4 e 5 da plataforma de split; 9 dos trabalhos conjuntos; 11 e 12 de Duimp e DIR. Conferir órgão signatário, anexo e publicação. O Ato Conjunto 7 e o Ato *Técnico* Conjunto 7 têm objetos diferentes. [25, 26]
<!--page-->
## 3. Do cadastro ao fechamento

| Pergunta do jogador | Evidência a confrontar | Consequência a mostrar |
|---|---|---|
| O que foi fornecido e a quem? | Contrato, pedido, local, data, descrição, regime e finalidade. | Atribuir a operação à competência e jurisdição corretas. O local segue critérios próprios por operação. [0] |
| Que código descreve esse item? | NCM de mercadoria ou NBS para serviços, intangíveis e outras operações abrangidas. Na NFS-e, conferir item da lista, cTribNac, cIndOp e leiaute. [12, 17–19] | A classificação ajuda a localizar a hipótese. A indicação de benefício exige fundamento e requisitos próprios. |
| Que tratamento aparece no documento? | CST IBS/CBS indica situação; cClassTrib detalha enquadramento; classe de crédito presumido tem finalidade específica. Tabelas, notas técnicas e ambientes têm versões. [12–16] | Classificação inconsistente pode gerar rejeição técnica ou documento aceito com tratamento fiscal indevido. |
| Quanto ingressou em caixa? | Identificador do documento e do pagamento, bruto, segregado, líquido, tarifa e estorno. [23, 24, 26] | Explicar a diferença entre venda, recebimento líquido e extinção dos débitos. |
| Posso apropriar o crédito? | Regime regular, documento idôneo, hipóteses de extinção ou dispensa, vedações, finalidade e devoluções. [0] | Alocar o registro em pendência ou crédito apropriável conforme os fatos. Plano de contas didático depende de política e ERP. |
| Como fica o cidadão? | Critérios de elegibilidade, consumo abrangido, data e tributo. Separar cesta com alíquota zero e devolução personalizada. [0, 22] | Demonstrar efeitos diferentes no preço e no orçamento familiar. |

**Atenção à atualização do software fiscal.** O Anexo VIII da NFS-e relaciona item, NBS, cClassTrib e cIndOp. O cronograma da NT 009 mostra que uma tabela pode estar disponível em produção restrita em data diferente da vigência indicada. Grave três campos no banco editorial: publicação, ambiente de implantação e vigência jurídica. Para NF-e/NFC-e, acompanhe NT 2025.002 e os esquemas; para as tabelas de tratamento, acompanhe o *Informe* Técnico 2025.002. [12–15]

**Conteúdos para temporadas distintas.** Combustíveis e tributação monofásica; serviços financeiros e planos de assistência à saúde; imóveis e redutores; cooperativas; hotelaria e alimentação; importações e exportações; operações de plataformas; ZFM/ALC; itens agropecuários, produtor rural, transportador autônomo, créditos presumidos e bens de capital. Mapear por livro, título, artigo e anexo na LC compilada. Começar cada temporada por um fato concreto e um caso limítrofe. [0, 1]

**Fronteiras.** Reservar IRPJ/CSLL e comparação completa Real × Presumido × Simples a uma ferramenta específica de planejamento tributário, fora do escopo do jogo. Para expandir à reforma patrimonial, criar trilha separada sobre ITCMD, IPVA e IPTU. Para contas regulatórias de energia, conferir MCSE, instruções ANEEL e política contábil vigentes antes de fixar lançamentos. O MVP ensina investigação, classificação e conciliação.
<!--page-->
## 4. Código aberto e como usar a calculadora

A Receita identifica três projetos oficiais na divulgação da Portaria Cotec 342, de 12/11/2026. O simulador no navegador é outra porta de entrada. Os três repositórios consultados exibem licença MIT. Antes de redistribuir uma versão ou dependência, registrar versão e avisos de licença. [3, 4, 6, 10, 11, 35]

| Projeto | Uso recomendado e limite |
|---|---|
| ReceitaFederal/calculadora-rtc-regime-regular [6] | Motor Java com API REST para CBS, IBS e IS no regime geral. Calcula, consulta tabelas e fundamentos e gera/valida grupos XML. Usar como referência operacional para casos com parâmetros completos. |
| ReceitaFederal/calculadora-rtc-simples-nacional [4] | API REST com cálculo IBS/CBS no Simples e retorno de observabilidade por item. Usar no cenário e período suportados; a escolha do melhor regime requer análise econômica separada. |
| ReceitaFederal/calculadora-rtc-gerador-danfse [35] | Serviço HTTP em Go que transforma XML de NFS-e em DANFSe PDF. Serve à criação futura de evidência visual a partir de XML sintético. |
| Simulador web da reforma [11] | Conferência manual de exemplos pelas equipes fiscal e pedagógica. Registrar data, entradas e resultado permitido para reprodução. |
| nfephp-org/sped-nfe [9] | Integração comunitária para documentos e SEFAZ. Fonte de exemplos de estrutura e validação. Excluir transmissão de documento real do laboratório. |
| micdepieri/simulador-reforma-tributaria [7] | Benchmark comunitário de comparação por regime e ano. A validação é uma alegação do mantenedor; reproduzir antes de usar números. |
| thiagocajadev/simula-impostos-mvp [5] | Referência comunitária para sequência de entrada no desktop. O instalador não é necessário para o jogo. |
| lferodrigues/calculadora-contabil [8] | Comparação de experiência de uma aplicação estática. Rever regras e licenças antes de reutilizar qualquer implementação. |

### Integração proposta para a segunda versão

1. Selecionar versão ou commit do repositório oficial e a base de tabelas compatível. Registrar SHA, licença, data de extração e versão do cadastro em um manifesto. A interface pública do jogo deve exibir a edição usada.
2. Executar o motor local em ambiente de desenvolvimento conforme seu README. No regime regular, a base indicada é `http://localhost:8080/api/calculadora`; consultar OpenAPI e exemplos da versão escolhida. Para Simples, a documentação consultada indica porta 8082. [4, 6]
3. Criar um arquivo de entrada sintético por cenário conforme o esquema do endpoint. Cobrir `POST /regime-geral`, `POST /observabilidade/regime-geral` e, para Simples, `POST /calculadora/observabilidade/simples-nacional` relativo à base `/api`. Usar os schemas da versão pinada. [4, 6]
4. Gravar entrada, resposta por item, memória, arredondamento e vínculo legal. Testar data na fronteira de vigência, código expirado, caso reduzido e caso sem redução. Conferir com fiscal independente e reproduzir no simulador quando disponível.
5. Distribuir somente os pares de entrada/saída revisados como cenários estáticos. O celular roda o jogo sem Java e sem conexão ao motor. Um resultado divergente suspende o cenário até revisão; conservar histórico dos pacotes usados.

**Distinção importante.** No protótipo entregue, R$ 40 e R$ 1.000 decorrem de operações aritméticas explicitadas no enunciado. Não há paridade demonstrada com a Receita. Uma simulação macroeconômica de alíquota de referência também tem finalidade diferente do cálculo de uma operação individual. [29]
<!--page-->
## 5. Experiência do jogador e direção de arte

**Público inicial.** Adultos que lidam com notas, compras, faturamento ou finanças, inclusive iniciantes. O primeiro caso deve permitir uma decisão com linguagem comum. A sigla aparece junto do documento em que faz diferença. Para especialistas, a temporada seguinte acrescenta exceções, memórias de cálculo e conciliação.

**Uma sessão de três a cinco minutos, como hipótese de design.** O jogador escolhe um local, recebe a solicitação de um personagem, inspeciona uma evidência e decide. O retorno explica a consequência e abre a fonte. O caderno registra primeira tentativa e recuperação. O jogador pode encerrar o plantão após qualquer caso. Em versão futura, a evidência que faltar abre um pedido ao fornecedor ou ao faturamento e altera a etapa seguinte.

| Espaço | História e mecânica | O que medir |
|---|---|---|
| Ótica e consultório | Separar armação e consulta pela entidade que fornece cada item. Evoluir para montagem de dois dossiês de evidência. | Distinguiu o serviço do bem numa nova combinação? |
| Clínica e hospital | Aplicar redução a uma alíquota hipotética, conferir elegibilidade e tratar crédito documental. Evoluir para glosa: verificar serviço, auditoria e parcela efetivamente não paga na hipótese do art. 130. | Acerta quando a descrição deixa de mencionar “saúde”? |
| Tesouraria | Reconstituir o líquido pelo bruto e pelo montante segregado. Evoluir para conciliar três documentos e um estorno. | Fechou o saldo sem lançar a diferença diretamente como despesa? |
| Energia | Investigar tabela, leiaute e competência de uma NF3e. Evoluir para rastrear faturamento, razão e relatório regulatório. | Consegue indicar versão e evidência sem recorrer à sigla do sistema? |
| Mercado e família | Local de entrega e cotejo da cesta com o anexo. Evoluir para comparar dois carrinhos e elegibilidade ao cashback. | Diferenciou preço da compra e devolução à família? |

**Duas direções visuais entregues.** A prancha horizontal mostra uma cidade ilustrada e a mesa de investigação. A vertical concentra a ação na ótica, com duas operações e um botão grande. A paleta combina verde-petróleo, papel e terracota. Na construção final, todo número fiscal, texto e campo de decisão deve ser renderizado pela interface, separado da ilustração. As imagens de conceito são propostas de arte.

**Retenção.** Caderno de erros no protótipo. Para o piloto, criar duplas de casos equivalentes com fatos diferentes. Após um erro no destino, por exemplo, reapresentar outro local de entrega em nova sessão. Avaliar retenção por reaplicação em sete dias. Oferecer desafios semanais com edição de regras congelada, sem premiar rapidez para ler norma.

**O que entra.** Pista útil, hipótese, competência, regime, consequência, justificativa, fonte e opção de revisão. **O que fica fora do MVP.** Cadastro obrigatório, ranking público, dados reais de notas ou pacientes, parecer individual, coleta de CPF e cálculos cuja regra não passou por revisão. Evitar uma alíquota nacional inventada, benefício por CNAE apenas e estereótipos de fiscalização ou sonegação.
<!--page-->
## 6. Plano de construção e aceite

Estimativa indicativa para equipe pequena com produto, revisão fiscal e desenvolvimento disponíveis. Uma pessoa pode acumular funções; a aprovação fiscal deve ter revisor identificado.

| Etapa | Dono e janela | Entregável e condição para avançar |
|---|---|---|
| 1. Recorte e inventário | Produto + fiscal, semana 1 | Público e problema por missão; inventário por órgão, assunto, vigência e risco. Cada caso aponta para uma fonte primária. |
| 2. Matriz de regras | Fiscal + contabilidade, semanas 1–2 | Planilha com operação, regime, produto, local, data, ambiente, benefício, exceção e evidência. Aprovar um caso comum e um limítrofe por tema. |
| 3. Roteiro e arte | Design + conteúdo, semana 2 | Testar duas telas em celular e notebook; usuário consegue encontrar documento, responder e entender o efeito sem explicação oral. |
| 4. Fatia jogável | Desenvolvimento, semanas 2–3 | Usar o código entregue como base. Concluir o plantão, errar, corrigir, sair e retomar. Validar teclado, toque, contraste e ausência de rolagem horizontal. |
| 5. Laboratório oficial | Desenvolvimento + fiscal, semanas 3–4 | Fixar release, montar entradas de teste e comparar cada campo com o resultado esperado. Qualquer diferença precisa de explicação e aprovação antes da publicação. |
| 6. Piloto com pessoas | Produto + educação, semana 5 | Recrutar 5 iniciantes e 5 profissionais como amostra exploratória. Registrar onde desistem, que pistas leem e qual erro conseguem explicar. Corrigir ambiguidade antes de ampliar. |
| 7. Publicação | Responsável do projeto, semana 6 | Rever licenças, fontes, acessibilidade, edição e README. Publicar estático em GitHub Pages somente após decisão de lançamento. Testar URL pública em iOS Safari e Android Chrome físicos. |
| 8. Manutenção | Editor fiscal + mantenedor, contínuo | Revisar índices de atos e releases semanalmente; revisão extraordinária em mudança de regra. Manter edição anterior jogável com data e gabarito original. |

### Histórias de usuário para o primeiro backlog

| Prioridade | Como usuário, quero… | Critério observável |
|---|---|---|
| P0 | decidir sobre uma venda sem entender todas as siglas | A primeira decisão usa lugar, documento e fato; a resposta apresenta o artigo. Implementado. |
| P0 | aprender quando erro | Toda missão retorna explicação e permite refazer; o caderno identifica recuperação. Implementado. |
| P0 | concluir um cálculo no celular | Campo aceita vírgula decimal brasileira, milhar com ponto e teclado decimal. Implementado. |
| P1 | comparar evidências conflitantes | Uma nota, um extrato e um lançamento têm identificador comum; informação insuficiente abre um ramo de diligência. |
| P1 | refazer o cálculo com a versão oficial | Mesma entrada e versão reproduzem a saída aprovada; resultado e fonte aparecem no relatório de teste. |
| P1 | demonstrar o que aprendi | Pós-teste usa outra operação de dificuldade equivalente; exibe evolução por competência. |
| P2 | participar de um plantão em equipe | Grupo recebe situações diferentes e entrega conciliação comum; conteúdo permanece utilizável individualmente. |

**Métricas propostas.** Ativação = pessoas que concluem o primeiro caso / pessoas que iniciam. Conclusão = plantões completos / plantões iniciados. Transferência = acertos de primeira em questões inéditas / tentativas inéditas. D7 = participantes do piloto que voltam no sétimo dia / convidados que começaram. Medir ganho pré/pós em pontos percentuais, com questões equivalentes. Hipóteses iniciais para o piloto: 80% concluem o primeiro caso sem ajuda e ganho médio de 20 p.p. no teste de transferência. São metas de produto, sem resultados coletados.

**Controle de mudança.** Editar regra, registrar justificativa e revisor, mapear missões afetadas, atualizar dados, reconstruir o HTML, rodar testes e emitir nova edição. Questões com conflito entre lei, manual e calculadora ficam em revisão. Para continuidade do projeto, abrir uma issue por divergência com fato, período, versões, resultado esperado, obtido e link oficial.
<!--page-->
## 7. Radar de oportunidades

| Sinal para acompanhar | Onde olhar | História que pode nascer dali |
|---|---|---|
| Nova resolução com alíquota de referência | Senado, TCU e DOU [41, 42] | O orçamento da clínica usou uma estimativa. O jogador identifica se o documento já permite alterar o cadastro. |
| Conversão, alteração ou perda de eficácia de MP do IS | Congresso, Planalto, DOU e Fazenda [39, 40] | O estoque tem bebidas com operações em duas datas; a equipe precisa escolher a versão da regra. |
| Atualização de tabelas e esquemas | SVRS, portal NF-e, NFS-e e CGIBS [12–16, 26] | Uma nota passa em homologação e falha em produção. Descobrir versão, ambiente e data. |
| Manual do split e testes com provedores | RFB + CGIBS [23, 24] | O banco credita o líquido, há estorno parcial, e o caixa não casa com o faturamento. |
| Evolução de DeRE para regimes específicos | CGIBS e cronograma nacional [26, 31, 32] | Separar eventos de tabela e eventos mensais, descobrir contribuinte, período e prazo. |
| Nova versão dos motores | Organização ReceitaFederal; releases, tags, commits e issues de cada projeto [3, 4, 6, 35] | Comparar duas respostas para a mesma entrada e localizar a tabela ou regra que mudou. |
| Mudança de atos estaduais ou municipais | SEFAZ do estado e portal municipal da cidade escolhida [33] | Verificar adesão, emissor, cadastro e cronograma local da operação. |
| Dúvidas frequentes no fechamento | Entrevistas com comprador, faturista, tesoureiro e contador | Converter um erro recorrente em caso fictício e testar se a explicação resolve a dúvida em outra operação. |

**Processo de busca reproduzível.** Pesquisar número e ano + “alteração”, “retificação”, “texto compilado” e “produção de efeitos”. Pesquisar pelo nome do documento e versão nos portais nacionais; no GitHub cruzar proprietário, finalidade, releases, README, LICENSE e exemplos. Conferir projetos de lei e MPs no Congresso. Para notícia, webinar, issue ou estudo, seguir o link até o ato ou documentação que sustenta a afirmação. Para atualização diária exaustiva seria necessário varrer também cada diário local e seu histórico.

**Próxima experiência para desenvolvimento.** Converter os casos Ótica, Clínica e Tesouraria em um único episódio encadeado. A compra de uma armação gera um cartão de mercadoria; a consulta gera o cartão de serviço; cada documento chega ao fechamento pelo fluxo correspondente. Um enquadramento errado cria uma pendência visível que o jogador precisa corrigir antes de comparar o extrato. Isso permite testar uma decisão contábil com consequência persistente na narrativa.

## Catálogo de fontes

IDs estáveis usados pelo simulador e por este dossiê. O JSON no pacote preserva os endereços completos para manutenção. As páginas de índices são fontes vivas. Os repositórios comunitários foram avaliados por escopo público, sem auditoria de código ou de paridade fiscal.


- **[00]** [LC 214/2025 • texto compilado](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214compilado.htm) · Legislação primária
- **[01]** [LC 227/2026 • CGIBS, processo e distribuição](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp227.htm) · Legislação primária
- **[02]** [Emenda Constitucional nº 132](https://planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm) · Legislação primária
- **[03]** [Receita Federal do Brasil](https://github.com/ReceitaFederal/) · GitHub oficial
- **[04]** [ReceitaFederal/calculadora-rtc-simples-nacional](https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional) · GitHub oficial
- **[05]** [thiagocajadev/simula-impostos-mvp](https://github.com/thiagocajadev/simula-impostos-mvp) · GitHub comunitário
- **[06]** [ReceitaFederal/calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) · GitHub oficial
- **[07]** [micdepieri/simulador-reforma-tributaria](https://github.com/micdepieri/simulador-reforma-tributaria) · GitHub comunitário
- **[08]** [lferodrigues/calculadora-contabil](https://github.com/lferodrigues/calculadora-contabil) · GitHub comunitário
- **[09]** [nfephp-org/sped-nfe](https://github.com/nfephp-org/sped-nfe) · GitHub comunitário
- **[10]** [Receita Federal publica primeiro código-fonte aberto no GitHub e amplia transparência da Reforma Tributária](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/novembro/receita-federal-publica-primeiro-codigo-fonte-aberto-no-github-e-amplia-transparencia-da-reforma-tributaria) · Receita Federal
- **[11]** [Calculadora de tributos • simulador web oficial](https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/calculadora) · Receita Federal
- **[12]** [RTC](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/rtc/rtc) · Documentos fiscais
- **[13]** [Portal da Nota Fiscal Eletrônica - SVRS](https://dfe-portal.svrs.rs.gov.br/Nfe/Documentos) · Documentos fiscais
- **[14]** [Cronograma das Releases da Nota Técnica 009](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/atualizacoes-e-implantacoes/cronograma-das-releases-da-nota-tecnica-009) · Documentos fiscais
- **[15]** [Portal dos Documentos Fiscais Eletrônicos - SVRS](https://dfe-portal.svrs.rs.gov.br/Dfe/Documentos) · Documentos fiscais
- **[16]** [Portal da Nota Fiscal da Energia Elétrica Eletrônica - SVRS](https://dfe-portal.svrs.rs.gov.br/NF3e/Documentos) · Documentos fiscais
- **[17]** [NBS - Nomenclatura Brasileira de Serviços](https://www.gov.br/mdic/pt-br/assuntos/sdic/comercio-e-servicos/nbs-nomenclatura-brasileira-de-servicos/nbs-capa/) · Classificação
- **[18]** [Painel de Códigos NBS](https://www.gov.br/mdic/pt-br/assuntos/sdic/comercio-e-servicos/nbs-nomenclatura-brasileira-de-servicos/painel-de-codigos-nbs/painel-de-codigos-nbs/) · Classificação
- **[19]** [Download NCM - Nomenclatura Comum do MERCOSUL](https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/classificacao-fiscal-de-mercadorias/download-ncm-nomenclatura-comum-do-mercosul) · Classificação
- **[20]** [Entenda a Reforma Tributária do Consumo](https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/entenda/entenda-a-reforma-tributaria-do-consumo/) · Transição
- **[21]** [Como será a transição para o novo modelo de tributação?](https://www.gov.br/fazenda/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria/perguntas-e-respostas/como-sera-a-transicao-para) · Transição
- **[22]** [Reforma Tributária: entenda as regras que passam a valer a partir de 2027](https://www.gov.br/secom/pt-br/acompanhe-a-secom/noticias/2026/11/reforma-tributaria-entenda-as-regras-que-passam-a-valer-a-partir-de-2027-3) · Cidadania
- **[23]** [Receita Federal • testes da plataforma de split payment](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/setembro/comunicado-5/) · Pagamentos
- **[24]** [Receita Federal e Comitê Gestor do IBS publicam documentação técnica da Plataforma Pública do Split Payment](https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/junho/receita-federal-e-comite-gestor-do-ibs-publicam-documentacao-tecnica-da-plataforma-publica-do-split-payment) · Pagamentos
- **[25]** [Atos Conjuntos - CGIBS - Comitê Gestor do IBS](https://cgibs.gov.br/atos-conjuntos) · Atos conjuntos
- **[26]** [Atos Técnicos Conjuntos - CGIBS - Comitê Gestor do IBS](https://www.cgibs.gov.br/atos-tecnicos-conjuntos) · Atos conjuntos
- **[27]** [CGIBS aprova ajustes ao Regulamento do Imposto Sobre Bens e Serviços e prorroga a DeRE em Reunião Ordinária - CGIBS - Comitê Gestor do IBS](https://www.cgibs.gov.br/cgibs-aprova-ajustes-ao-regulamento-do-ibs-e-prorroga-a-dere-em-reuniao-em-joinville) · CGIBS
- **[28]** [Resoluções - CGIBS - Comitê Gestor do IBS](https://cgibs.gov.br/resolucoes) · CGIBS
- **[29]** [Fazenda divulga estudo com simulação de impacto na alíquota de referência da CBS e do IBS](https://www.gov.br/fazenda/pt-br/assuntos/noticias/2024/agosto/fazenda-divulga-estudo-com-simulacao-de-impacto-na-aliquota-de-referencia-da-cbs-e-do-ibs) · Estudo
- **[30]** [Regulamentos - CGIBS - Comitê Gestor do IBS](https://cgibs.gov.br/regulamentos) · IBS e DeRE
- **[31]** [DeRE: CGIBS e Receita Federal publicam versão 1.3.0 da documentação técnica e disponibilizam Manual do Usuário - CGIBS - Comitê Gestor do IBS](https://cgibs.gov.br/dere-cgibs-e-receita-federal-publicam-versao-1-3-0-da-documentacao-tecnica-e-disponibilizam-manual-do-usuario) · IBS e DeRE
- **[32]** [Cronograma dos documentos fiscais eletrônicos](https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/orientacoes-da-reforma-tributaria/cronograma) · Cronograma
- **[33]** [IBS - Imposto sobre Bens e Serviços](https://www.sefaz.pe.gov.br/Legislacao/Tributaria/Consolidada-Por-Assunto/Paginas/IBS.aspx) · Legislação estadual
- **[34]** [Principais Marcos Regulatórios](https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/legislacao/principais-marcos-regulatorios) · Normas e acompanhamento
- **[35]** [ReceitaFederal/calculadora-rtc-gerador-danfse · GitHub](https://github.com/ReceitaFederal/calculadora-rtc-gerador-danfse) · GitHub oficial
- **[36]** [Simples Nacional • Resolução CGSN 196](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/novembro/comite-gestor-do-simples-nacional-publica-novas-regras-para-o-simples-nacional-e-para-a-transicao-da-reforma-tributaria/) · Normas e acompanhamento
- **[37]** [Decreto 12.955/2026 • Regulamento da CBS](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d12955.htm) · Normas e acompanhamento
- **[38]** [Decreto 13.075/2026 • alteração do regulamento](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d13075.htm) · Normas e acompanhamento
- **[39]** [MP 1.399/2026 • desenho temporário do IS para 2027](https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/novembro/governo-federal-define-aliquotas-do-imposto-seletivo-para-2027-por-meio-de-medida-provisoria/) · Normas e acompanhamento
- **[40]** [MP 1.399 • tramitação no Congresso](https://www.congressonacional.leg.br/materias/pesquisa/-/materia/176208/pdf) · Normas e acompanhamento
- **[41]** [Senado recebe acórdão do TCU que propõe alíquota de 11,3% para a CBS](https://www12.senado.leg.br/noticias/materias/2026/11/10/senado-recebe-acordao-do-tcu-que-propoe-aliquota-de-11-3-para-a-cbs) · Normas e acompanhamento
- **[42]** [Presidente do TCU entrega ao Senado acórdão sobre alíquota de referência da CBS – Notícias | Portal TCU](https://portal.tcu.gov.br/imprensa/noticias/presidente-do-tcu-entrega-ao-senado-acordao-sobre-aliquota-de-referencia-da-cbs) · Normas e acompanhamento
- **[43]** [Simples Nacional 2027: Entenda os novos prazos e faça sua escolha com consciência e tranquilidade](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/setembro/simples-nacional-2027-entenda-os-novos-prazos-e-faca-sua-escolha-com-consciencia-e-tranquilidade) · Normas e acompanhamento
- **[44]** [LC 123/2006 • Simples Nacional](https://planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm) · Legislação e normas complementares
- **[45]** [LC 87/1996 • ICMS](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp87.htm) · Legislação e normas complementares
- **[46]** [LC 116/2003 • ISS](https://planalto.gov.br/ccivil_03/leis/lcp/lcp116.htm) · Legislação e normas complementares
- **[47]** [ANEEL • Manual de Contabilidade do Setor Elétrico](https://www.gov.br/aneel/pt-br/centrais-de-conteudos/manuais-modelos-e-instrucoes/geracao/informacoes-economico-financeiras) · Legislação e normas complementares
- **[48]** [LC 238/2026 • alteração na LC 123; conferir limites do MEI por período](https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp238.htm) · Legislação e normas complementares
