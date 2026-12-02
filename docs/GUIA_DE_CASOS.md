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
| Devolução ao fornecedor (opcional) | Lia, que recebeu da fábrica uma caixa do lote M14 avariada | Depois de ter a guia M17, pegar a caixa avariada no empório, levá-la à Clara na fábrica, que localiza a venda pela nota, e entregar o comprovante à Lia | Comprovante e painel "Devolução ao fornecedor • M14" no caderno; a carteira do jogador não muda (o dinheiro é do empório) | DF-14 |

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

Conferido em 02/12/2026 no Planalto:

| Dispositivo | Texto (literal) | Uso no jogo |
|---|---|---|
| LC 214/2025, art. 47, § 12 (incluído pela LC 227/2026) | Quando o adquirente é contribuinte do regime regular, "o regulamento disciplinará os procedimentos e requisitos a serem observados, que poderão consistir em": I "para o adquirente, constituição de débito ou estorno de crédito"; II "para o fornecedor, apropriação de crédito ou estorno de débito" | O painel diz que o regulamento **pode exigir** ajuste dos dois lados e contrasta com o § 8º (consumidor: só o fornecedor ajusta) |
| Decreto nº 12.955/2026 (regulamento da CBS), art. 13, § 6º | "A base de cálculo relativa à devolução ou ao cancelamento será a mesma utilizada na operação original." | Confirma no regulamento a base da devolução (R$ 80,00) já tirada da LC 214, art. 12, § 7º |

**Não conferido literalmente** (a leitura do Decreto nº 12.955/2026 retornou só um resumo da seção "Da devolução e do cancelamento", art. 57): quem emite o documento da devolução, requisitos, prazos e a forma concreta do ajuste de cada lado. O jogo não representa esses pontos. Reconferir o art. 57 do Decreto e a regulamentação do IBS antes de detalhar a cena.

Escolha de personagens: o comprador é o empório (regime regular, já apresentado na troca). O bistrô não foi usado como comprador porque bares e restaurantes têm regime específico (LC 214/2025, art. 273), e a combinação com as regras de devolução não foi conferida.

### Próximas missões (backlog, não implementadas)

| Missão | Atividade no mundo | Material do caderno | Pendência antes de implementar |
|---|---|---|---|
| Detalhar a devolução entre empresas | Mostrar o documento da devolução e o ajuste efetivo de cada lado | DF-14, DF-15 | Conferir literalmente o art. 57 do Decreto nº 12.955/2026 e a regra equivalente do IBS |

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
