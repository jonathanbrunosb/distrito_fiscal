# Guia de casos

Como incluir, alterar e revisar casos sem quebrar gabaritos, fontes nem o progresso dos jogadores.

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
