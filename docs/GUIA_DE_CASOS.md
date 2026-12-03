# Guia de casos e missões

Como incluir missões na aventura e casos no caderno sem quebrar gabaritos, fontes nem o progresso dos jogadores.

## Missões da aventura

A unidade de desenvolvimento é uma **atividade no mundo**, não uma pergunta. Para cada missão, preencha:

| Campo | Exemplo do pedido atual |
|---|---|
| Quem precisa de ajuda | Bento, que encomendou polpa para o suco |
| Objeto que muda de mãos | Caixa do lote M17 → ficha técnica e tabela → guia M17 → embalagem de polpa → jarra de suco |
| O que o jogador faz com ele | Acha a caixa pelo lote, reúne as evidências da etiqueta, despacha na doca, escolhe uma entre duas embalagens, paga, bate o suco, serve |
| O que muda no mundo | Carteira (R$ 30 → R$ 20 ou R$ 12), mochila, objetivo, falas, recibo no caderno |
| Consequência fiscal | NCM conferida com ficha técnica e nomenclatura (DF-11); desconto definitivo registrado na nota reduz a base (DF-12); bebida preparada na casa (DF-13) |
| Caso de estudo | Link do recibo ou da entrega para `casos.html#/caso/<ID>/...` |

Regras da diretriz (`aventura/PROMPT_CLAUDE_CODE.md`):

- Não reconverter o percurso em formulário, grade de questões ou prova. O jogador alcança o objeto para usá-lo.
- O jogador pode voltar à rua, visitar locais fora de ordem e recebe indicações naturais dos personagens.
- Preservar retomada, valores da carteira, pagamento único e controles por toque e teclado.
- Renderizar valores e fontes pela interface. Revisar a regra na redação vigente **antes** de criar um efeito tributário novo.
- Aprovar cada cena jogando-a, com testes de início, interação, saída, retorno e consequência visível (`verificar.py` e `aventura/teste.cjs`).

### Missões implementadas

| Missão | Quem precisa de ajuda | Atividade no mundo | Consequência | Caso |
|---|---|---|---|---|
| Lote na expedição (fábrica) | Clara, que precisa despachar a encomenda do Bento | Achar a caixa M17 entre M15 e M19, levar ao balcão, reunir a ficha técnica (quadro) e a tabela de nomenclatura (mesa) em qualquer ordem, levar a caixa etiquetada à doca | Etiqueta completa, caixa embarcada, guia M17 na mochila; painel com a fonte da NCM | DF-11 |
| O primeiro pedido (empório e bistrô) | Bento e a cliente da mesa da janela | Escolher a embalagem, pagar com desconto, bater o suco, servir | Carteira, recibo, entrega | DF-12, DF-13 |
| Troca no empório (opcional) | O próprio jogador, que mudou de ideia sobre o tamanho | Depois de pagar, pegar a outra embalagem na prateleira, levar as duas ao caixa, localizar a nota da compra no caderno e entregá-la à Lia | Estorno do valor da venda original na carteira, nova venda com o mesmo desconto, diferença paga ou devolvida; painel "Troca no empório" no caderno | DF-12 |
| Devolução ao fornecedor M14 (opcional) | Lia, que recebeu da fábrica uma caixa do lote M14 avariada | Depois de ter a guia M17: pegar a caixa avariada; a Lia emite a nota de devolução (o empório emite documento fiscal); levar caixa e nota à Clara, que estorna o débito ainda não extinto; voltar à Lia, que estorna o crédito ainda a apropriar; guardar nota e comprovante no arquivo de notas | Três painéis (nota de devolução, recebimento na fábrica, resumo) e acesso pelo caderno; a carteira do jogador não muda | DF-14 |
| Devolução com crédito já usado M16 (opcional) | Lia, com outra caixa avariada, comprada no mês anterior | Aparece depois da M14 e repete o percurso físico (nota, Clara, Lia, arquivo) | O crédito já usado vira débito no mesmo valor no empório; a fábrica, cujo débito foi extinto no split payment, recebe transferência em dinheiro quando esse débito novo for extinto; resumo compara com a M14 | DF-04 |
| Devolução com extinção por compensação M18 (opcional) | Lia, com a terceira caixa avariada | Aparece depois da M16 e repete o percurso físico (nota, Clara, Lia, arquivo) | Empório estorna o crédito apropriado e ainda não usado; a fábrica, cujo débito foi extinto por compensação com créditos próprios, tem esses créditos restabelecidos com a data de apropriação original, sem prazo novo; resumo compara com M14 e M16 | DF-15 |
| Devolução com extinção por pagamento M20 (opcional) | Lia, com a quarta caixa avariada | Aparece depois da M18 e repete o percurso físico | Empório estorna o crédito apropriado e ainda não usado; a fábrica, cujo débito foi extinto por pagamento, apropria um crédito (não há restabelecimento nem preservação da data original); resumo compara com a M18 | DF-15 |
| Devolução com recolhimento pelo adquirente M22 (opcional) | Lia, com a última caixa avariada, paga por um meio sem split payment | Aparece depois da M20 e repete o percurso físico | O empório tinha recolhido o IBS da operação (art. 36) e já usou o crédito: a devolução gera débito no mesmo valor; a fábrica registra crédito a apropriar, apropriado à medida que esse débito for extinto (art. 487, I, b); resumo compara com a M16 | DF-04 |

A missão da expedição não cria regra tributária nova: reproduz o gabarito verificado de DF-11 (ficha técnica + descrições e notas da nomenclatura; marca, preço e endereço não classificam). Os dados da ficha (composição e processo) são fictícios e o jogo não exibe um código NCM.

#### Fundamento da troca: conferência na redação vigente

Conferido em 02/12/2026 no texto compilado da LC 214/2025 no Planalto (fonte 0 do catálogo), arts. 1º a 59:

| Dispositivo | Texto (literal) | Uso no jogo |
|---|---|---|
| Art. 12, § 7º | "A base de cálculo relativa à devolução ou ao cancelamento será a mesma utilizada na operação original." | A devolução usa a base da venda original já com o desconto (R$ 10 ou R$ 18), não o preço da etiqueta |
| Art. 17 | "A alíquota aplicada para fins de devolução ou cancelamento da operação será a mesma cobrada na operação original." | Citado sem valor de alíquota |
| Art. 47, § 8º (redação da LC 227/2026) | Na devolução em que o adquirente não é contribuinte do regime regular, "o fornecedor sujeito ao regime regular poderá apropriar créditos ou estornar débitos", com base nos débitos da operação devolvida | O jogador compra como consumidor; o empório da Lia é declarado no regime regular na própria cena |

Fora do escopo da cena, por não terem sido conferidos: regras do documento fiscal da devolução (arts. 60 em diante e regulamento) e o caso de adquirente no regime regular (art. 47, § 12, que remete ao regulamento). O jogo não afirma tipo de documento nem prazo. Reconferir antes de ampliar a cena.

#### Fundamento da devolução entre empresas

Conferido em 02/12/2026:

| Fonte | Texto (literal) | Uso no jogo |
|---|---|---|
| LC 214/2025, art. 47, § 12 (incluído pela LC 227/2026), Planalto | Adquirente do regime regular: "o regulamento disciplinará os procedimentos e requisitos"; I "para o adquirente, constituição de débito ou estorno de crédito"; II "para o fornecedor, apropriação de crédito ou estorno de débito" | Os dois lados ajustam, em contraste com o § 8º |
| Resolução CGIBS nº 6/2026 (regulamento do IBS), art. 57, PDF oficial do CGIBS, lido na íntegra | § 2º: "deverá ser emitido documento fiscal no valor da operação devolvida ou cancelada"; efeitos, na ordem, para o adquirente: "a) estorno do crédito a apropriar; b) estorno do crédito apropriado ainda não utilizado; c) geração de um débito no mesmo valor, na hipótese de crédito já apropriado e utilizado"; para o fornecedor: "a) estorno da parcela não extinta do débito decorrente da operação devolvida ou cancelada" (demais alíneas dependem da modalidade de extinção, art. 26). § 6º, I: na devolução, o documento é emitido "a) pelo adquirente, se for emitente de documento fiscal; b) pelo fornecedor, se o adquirente não for emitente de documento fiscal". § 10: "manter à disposição da fiscalização a documentação que comprove o cancelamento ou a devolução da operação" | M14: Lia emite a nota (R$ 80,00); fábrica estorna o débito não extinto (II, a); empório estorna o crédito a apropriar (I, a); documentos arquivados. M16: crédito já usado gera débito no mesmo valor (I, c); fábrica com débito extinto no split payment recebe transferência em dinheiro à medida que esse débito for extinto (II, c, 1), em até 3 dias úteis da extinção (§ 4º, II) |
| Resolução CGIBS nº 6/2026, art. 47, caput | O contribuinte do regime regular "poderá apropriar créditos do IBS quando ocorrer a extinção, por qualquer das modalidades previstas no art. 26, dos débitos relativos às operações em que seja adquirente" | Coerência das hipóteses: débito da fábrica não extinto ⇒ crédito do empório ainda a apropriar (M14); crédito usado ⇒ débito da fábrica já extinto (M16) |
| Resolução CGIBS nº 6/2026, art. 26, I | Extinção por "compensação com créditos de IBS apropriados pelo contribuinte, de acordo com a ordem cronológica de apropriação" | Modalidade da M18 |
| Resolução CGIBS nº 6/2026, art. 57, § 2º, II, b, 2, e § 5º | "restabelecimento do crédito na forma do § 5º, caso a referida parcela tenha sido extinta pela modalidade de que trata o inciso I do caput do art. 26"; § 5º: "ficam preservadas a data da apropriação e as demais características originais do crédito utilizado para compensação" | M18: crédito da fábrica restabelecido com a data original |
| Resolução CGIBS nº 6/2026, art. 26, II, e art. 57, § 2º, II, b, 3 | Extinção por "pagamento pelo contribuinte"; efeito para o fornecedor: "apropriação de crédito, caso a referida parcela tenha sido extinta pelas modalidades de que tratam os incisos II e V do caput do art. 26" | M20: fábrica apropria crédito. Não foi usada a combinação com crédito já usado (II, c, 3, "registro de crédito a apropriar"), porque o texto dessa alínea não nomeia a modalidade |
| Resolução CGIBS nº 6/2026, art. 36 | O adquirente do regime regular "poderá pagar o IBS incidente sobre a operação, caso o pagamento ao fornecedor seja efetuado mediante a utilização de instrumento de pagamento que não permita a segregação e o recolhimento nos termos dos arts. 29 e 30" | M22: o empório pagou por um meio sem split payment e recolheu o IBS (art. 26, IV) |
| Resolução CGIBS nº 6/2026, art. 487, I | Débito extinto pelo adquirente: "a) a apropriação de crédito, na hipótese de estorno do crédito apropriado ainda não utilizado na apuração do adquirente; b) o registro de crédito a apropriar, cuja apropriação ocorrerá à medida que o débito gerado nos termos da alínea 'c' do inciso I do § 2º seja extinto, na hipótese de o crédito ter sido apropriado e utilizado na apuração do adquirente" | M22: alínea b (crédito já usado) |
| Resolução CGIBS nº 6/2026, art. 54 | "O direito de utilização dos créditos extinguir-se-á após o prazo de 5 (cinco) anos, contado do primeiro dia do período subsequente ao de apuração em que tiver ocorrido a apropriação do crédito." | M18: por que preservar a data importa (sem prazo novo) |
| Resolução CGIBS nº 6/2026, art. 26, III | Extinção do débito por "recolhimento na liquidação financeira da operação (split payment)" | Modalidade da M16, escolhida porque o art. 57, § 2º, II, c, 1 e o § 4º, II a tratam de forma expressa |
| Decreto nº 12.955/2026 (regulamento da CBS), art. 57, Planalto | Conferido dispositivo por dispositivo em 03/12/2026 (ver seção abaixo): mesmo conteúdo do art. 57 do IBS | Citado ao lado do regulamento do IBS nos resumos das devoluções |
| Decreto nº 12.955/2026, art. 13, § 6º | "A base de cálculo relativa à devolução ou ao cancelamento será a mesma utilizada na operação original." | Base de R$ 80,00 |

Hipóteses fictícias declaradas na cena: o empório emite documento fiscal; M14 com débito da fábrica não extinto e crédito do empório ainda a apropriar; M16 com débito extinto no split payment e crédito já apropriado e usado; M18 com débito extinto por compensação e crédito apropriado e ainda não usado; M20 com débito extinto por pagamento e crédito apropriado e ainda não usado; M22 com débito recolhido pelo próprio empório e crédito já apropriado e usado. Os arts. 36 e 487 foram lidos só no regulamento do IBS; os painéis da M22 citam apenas esse regulamento para eles. Não há valores de tributo, porque o jogo não fixa alíquota.

**Correção registrada (02/12/2026):** a primeira versão publicada da M14 combinava "crédito do empório apropriado e não usado" com "débito da fábrica não extinto". Pelo art. 47 do regulamento, o crédito só é apropriado depois da extinção do débito do fornecedor; a cena passou a usar o par coerente do art. 57, § 2º (I, a com II, a).

Nota: as polpas "descongelaram" e a caixa é devolvida ao fornecedor (desfazimento da operação, art. 57). O art. 48 do regulamento trata de bem que perece ou se deteriora com o adquirente, sem devolução; a cena não usa essa hipótese.

Pendência: conferir a regra da CBS equivalente ao art. 487 da Resolução CGIBS nº 6/2026. O art. 57 do decreto da CBS também remete a um "art. 487", mas o texto do Planalto só ficou legível até o art. 337. Até lá, a M22 cita apenas o regulamento do IBS para os arts. 26, 36 e 487.

#### Conferência do art. 57 do Decreto nº 12.955/2026 (CBS) (03/12/2026)

Método: o acesso direto ao Planalto é bloqueado neste ambiente, e a ferramenta de leitura limita citações longas. Por isso o art. 57 da CBS foi comparado, dispositivo por dispositivo (44 trechos, do caput ao § 10), com o art. 57 do IBS já lido na íntegra. A comparação foi feita contra o texto literal da página (https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d12955.htm), sem resumos; os acentos vieram corrompidos na leitura e foram restaurados pelo contexto.

| Resultado | Dispositivos |
|---|---|
| Idênticos | 23 de 44 |
| Só forma de remissão ("art. 26, caput, inciso III" em vez de "inciso III do caput do art. 26"; idem art. 38) | § 2º, II, b, 1 a 4, e c, 1, 2 e 4; § 3º, II, a a d; § 8º, I; § 9º |
| Só pontuação ou conjunção (vírgula; "-" em vez de ":"; "e" ou "ou" ao fim do inciso; "§ 2º e § 3º") | caput; § 1º, I e II; § 2º, I, c; § 6º, caput e I, a |
| Diferenças próprias de cada tributo | § 4º: transferências em dinheiro "pela RFB" (CBS) em vez de "pelo CGIBS" (IBS), prazo "três dias úteis"; § 8º, II: "destaque da CBS" em vez de "do IBS" |
| Dispositivos a mais na CBS | Nenhum. Sem nota de alteração no art. 57 |

Também conferidos no decreto da CBS, por texto literal: art. 26 (incisos I a V com as mesmas modalidades de extinção, inclusive "IV - recolhimento pelo adquirente, nos termos do art. 36"), art. 36 (o adquirente do regime regular "poderá pagar a CBS") e art. 38 (restituição em pagamento indevido ou a maior).

Impacto no jogo: nenhum texto muda. Os painéis não dizem quem faz a transferência em dinheiro; os resumos já citam o art. 57 dos dois regulamentos; a M22 cita apenas o regulamento do IBS para o art. 487.

#### Conferência da Resolução CGIBS nº 13/2026 (03/12/2026)

Fonte: PDF oficial publicado no site do CGIBS em 22/07/2026 (https://cgibs.gov.br/upload/arquivos/202607/22121010-resolucao-cgibs-n-13-de-22-de-julho-de-2026.pdf), lido na íntegra. Em 03/12/2026, a página de regulamentos do CGIBS (fonte 30) lista apenas as Resoluções nº 6 e nº 13 e a Portaria Conjunta MF/CGIBS nº 7; não há alteração posterior.

| Ponto | Resultado |
|---|---|
| O que a Resolução nº 13 altera | Somente o art. 617 do regulamento (vigência e produção de efeitos). Acrescenta o inciso IV: efeitos a partir de 1º/01/2027 "em relação às pessoas físicas a que se refere o caput do art. 105, bem como às pessoas físicas referidas nas alíneas 'b', 'c' e 'd' do inciso VI do § 3º do mesmo art. 105, e em relação às alíneas 'a', 'b' e 'c' do inciso VI do art. 115"; o inciso I passa a ressalvar esse inciso IV. Os incisos II e III mantêm o conteúdo. |
| Artigos usados no jogo | Arts. 26, 36, 47, 48, 54 e 57 (Livro I, Título I, Capítulo II) e art. 487 (Livro II, Título V): nenhum foi alterado e nenhum está nas exceções do art. 617, antes ou depois da Resolução nº 13. Produzem efeitos desde a publicação do regulamento (30/04/2026). |
| Cenas afetadas | Nenhuma. O inciso IV trata de pessoas físicas; as devoluções do jogo são entre empresas (empório e fábrica). A troca no balcão envolve consumidor pessoa física, mas usa a LC 214/2025, art. 47, § 8º, e não depende dos dispositivos adiados. |
| Documento fiscal | O art. 112 (emissão de documento fiscal eletrônico) está entre as exceções do inciso I do art. 617 e remete a ato conjunto da RFB e do CGIBS para as datas de obrigatoriedade. O jogo não cita o art. 112 nem fixa data de obrigatoriedade; as notas de devolução seguem o art. 57, § 2º e § 6º. |

Conclusão: nenhuma alteração de conteúdo no jogo.

Escolha de personagens: o comprador é o empório (regime regular, já apresentado na troca). O bistrô não foi usado como comprador porque bares e restaurantes têm regime específico (LC 214/2025, art. 273), e a combinação com as regras de devolução não foi conferida.

### Próximas missões (backlog, não implementadas)

| Missão | Atividade no mundo | Material do caderno | Pendência antes de implementar |
|---|---|---|---|
| Conferências pendentes | Nenhuma missão nova; revisar as existentes | — | Conferir a regra da CBS equivalente ao art. 487; revisão profissional das cenas. Concluídas em 03/12/2026: Resolução CGIBS nº 13/2026 (sem impacto) e art. 57 do decreto da CBS (mesmo conteúdo do IBS) |

## Contrato de um caso (`casos.json`)

| Campo | Obrigatório | Regra |
|---|---|---|
| `id` | sim | `DF-00`, único e **estável para sempre**. O progresso salvo usa o ID. Nunca reaproveite um ID removido. |
| `trilha` | sim | Nome exatamente igual a um `nome` de `trilhas.json`. |
| `local`, `titulo`, `pergunta` | sim | Situação em linguagem simples. A pergunta precisa ser respondível com o documento. |
| `documento`, `pista` | sim | Título do documento e o fato que ajuda a decidir. |
| `documento_modelo` | sim | `etiqueta`, `comprovante`, `comanda`, `extrato`, `memoria` ou `ficha` (composição visual). |
| `opcoes` | sim | Lista de textos. **Vazia = cálculo em reais.** |
| `correta` | sim | Inteiro = índice da opção (base zero) ou valor em reais, conforme o tipo. **Lista de índices = seleção múltipla.** |
| `tipo` | sim | `escolha`, `multipla` ou `valor`. Precisa coincidir com a convenção acima; o validador recusa contradição. |
| `tema` | sim | Dispositivo ou fundamento curto, exibido como "Fundamento". |
| `explicacao` | sim | Efeito na operação, exibido após o acerto. |
| `revisar` | sim | O que reler após um erro, sem entregar a resposta. Não acrescente afirmação jurídica nova aqui. |
| `fonte` | sim | Posição em `fontes.json`. |
| `papel` | sim | Papel profissional do jogador ("Caixa do empório"). |
| `rotulos` | sim | Natureza do conteúdo: `Operação fictícia`, `Hipótese de cálculo`, `Texto ilustrativo`, `Notícia`, `Estimativa`, `Norma vigente`, `Regra com efeitos futuros`. |
| `competencia` | sim | Período da operação. Se o enunciado não fixar, diga isso. |
| `editorial` | sim | `edicao`, `status`, `consulta_fonte` (AAAA-MM-DD) e `revisor` (nome ou `null`). |

Cálculos aceitam zero como resposta válida. O jogador digita no formato brasileiro (`270,00`, `1.150,00`, `R$ 78`). Entrada ilegível recebe orientação e não conta como erro.

## Fontes (`fontes.json`)

- O `id` de cada fonte é igual à sua posição. **Só acrescente no fim.** Reordenar ou remover quebra a referência dos casos; o validador e os testes acusam.
- URL `https://`, `grupo` e data de consulta (`consulta`) obrigatórios.
- Prefira fonte primária: lei compilada, ato oficial, documentação técnica. Notícia e estudo exigem o rótulo correspondente no caso e devem apontar ao ato que sustenta a afirmação.

## Passo a passo para um caso novo

1. **Fato e decisão.** Descreva uma operação fictícia com uma única decisão reproduzível. Sem dados reais de pessoas, pacientes, empresas ou marcas.
2. **Fundamento.** Localize o dispositivo no texto oficial. Registre período aplicável, regime (regular, Simples, específico) e data de consulta.
3. **Resposta reproduzível.** Duas pessoas, lendo o mesmo enunciado e a mesma fonte, devem chegar ao mesmo gabarito. Se depender de interpretação aberta, o caso não entra.
4. **Rótulos.** Marque `Hipótese de cálculo` quando os valores forem inventados e `Regra com efeitos futuros` quando a norma só produzir efeitos depois da competência do caso.
5. **Situação editorial.** `status` descreve o que foi feito, por exemplo "Rascunho editorial". Preencha `revisor` **somente** quando houver revisão profissional efetiva. O teste `test_sem_aprovacao_profissional_sem_revisor` recusa termos como "aprovado" sem revisor.
6. **Validar.** `python scripts/validar_conteudo.py`, `python -m unittest discover -s tests`, `python build.py`, `python verificar.py`.
7. **Incluir em campanha (opcional).** Acrescente a etapa em `campanhas.json` com `papel`, `missao` e `proximo_destino` (`null` na última etapa).

## Alterar um gabarito existente

`tests/referencia_edicao_20261202.json` congela trilha, gabarito, fonte e número de opções dos 19 casos da edição. Uma mudança material faz o teste falhar de propósito. Para seguir:

1. Confirme a mudança no texto oficial vigente para a competência do caso.
2. Atualize `explicacao`, `tema`, `fonte` e `editorial` juntos.
3. Atualize o instantâneo de referência no mesmo commit e explique a razão na mensagem.
4. Considere criar uma nova edição em vez de alterar a anterior, para manter o vínculo entre versão do conteúdo e competência da operação.

A versão do conteúdo (hash dos dados) aparece no rodapé do jogo.

## Backlog de casos (não publicados)

Entram no jogo só quando tiverem resposta reproduzível e fonte adequada.

| Ideia | Trilha | Decisão nova | Pendência antes de escrever |
|---|---|---|---|
| Devolução em loja | Loja física | Tratamento da devolução e documento que a comprova | Localizar dispositivo e regra de documento fiscal aplicável ao período |
| Exportação industrial | Fábrica | Comprovação da saída para o exterior | Confirmar requisitos de comprovação e o período de vigência |
| Divergência no repasse do delivery | Restaurante | Diferença no extrato sem relação com entrega ou intermediação | Definir hipótese fechada; DF-19 já ensina que a exclusão não se generaliza |
| Serviço prestado pela oficina | Serviços | Classificação NBS e local da prestação | Escolher serviço com critério de local inequívoco |

## Calculadoras oficiais da Receita Federal

Os repositórios `ReceitaFederal/calculadora-rtc-regime-regular`, `ReceitaFederal/calculadora-rtc-simples-nacional` e `ReceitaFederal/calculadora-rtc-gerador-danfse` estão no catálogo (fontes 6, 4 e 35). Uso previsto: **validação editorial fora do jogo**.

1. Registre versão ou commit, licença e data de extração.
2. Monte entrada sintética identificada como tal, rode o motor e guarde entrada e saída junto do caso.
3. Compare com o gabarito. Só declare paridade com a Receita depois de executar e comparar o caso na versão indicada.

O jogo continua offline e não chama esses serviços.
