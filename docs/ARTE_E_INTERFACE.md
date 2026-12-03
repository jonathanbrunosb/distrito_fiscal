# Arte e interface

O site tem duas páginas com identidades próximas: a **aventura** (`index.html`, fundo verde-escuro, cena ilustrada) e o **caderno de casos** (`casos.html`, papel creme). As duas usam verde-petróleo, terracota/ocre e tipografia Georgia nos títulos.

## Aventura: "O primeiro pedido"

### Cenas e personagens

| Ativo | Arquivo | Uso |
|---|---|---|
| Rua da Ponte | `aventura/assets/rua.webp` (1672×941) | Fachadas da Fábrica, Empório e Bistrô; portas clicáveis |
| Fábrica de polpas | `fabrica.webp` (724×724) | Clara, pallet com os lotes M15, M17 e M19, ficha técnica (quadro), tabela de nomenclatura (mesa), doca de expedição |
| Empório da Ponte | `loja.webp` (724×724) | Lia, prateleira com duas embalagens, caixa |
| Bistrô do Cais | `bistro.webp` (724×724) | Bento, liquidificador, mesa da janela |
| Jogador (entregador) | `player.webp` | Controlado por toque, mouse e teclado |
| Clara · expedição | `worker.webp` | Confere a caixa M17, completa a etiqueta e entrega a guia |
| Lia · empório | `grocer.webp` | Vende a polpa e aplica o desconto no caixa |
| Bento · cozinha | `chef.webp` | Recebe a polpa e prepara o suco |
| Rosa · mesa da janela | (sem sprite) | Cliente final; aparece só no diálogo |

Os personagens foram recortados da folha de personagens original. Todas as falas estão em texto no diálogo (`role="status"`), anunciadas por leitores de tela.

### Fluxo e estados (`game.stage`)

| Etapa | Objetivo exibido | O que muda |
|---|---|---|
| 0 · expedição 0 | Busque a encomenda na fábrica | Carteira R$ 30,00; caixas M15, M17 e M19 no pallet |
| 0 · expedição 1 | Leve a caixa M17 ao balcão da Clara | Caixa M17 na mão; etiqueta só diz "Maracujá do bairro" |
| 0 · expedição 2 | Traga a ficha técnica e a tabela de nomenclatura (n/2) | Caixa no balcão; documentos podem ser reunidos em qualquer ordem, até antes de falar com a Clara |
| 0 · expedição 3 | Leve a caixa etiquetada à doca de expedição | Etiqueta completa (lote, composição, processo, NCM conferida) |
| 1 | Escolha a polpa no empório | Caixa embarcada na doca; guia M17 na mochila; painel "Etiqueta do lote M17" |
| 2 | Leve sua compra ao caixa | Embalagem escolhida (R$ 12 ou R$ 20); pode trocar |
| 3 | Leve a polpa até o liquidificador do bistrô | Pagamento único com R$ 2 de desconto na nota; recibo no caderno |
| 3 · troca 1 | Leve as duas embalagens ao caixa da Lia | Outra embalagem na mão (opcional); sair da loja a devolve à prateleira |
| 3 · troca 2 | Entregue à Lia a nota da compra (está no caderno) | A nota aberta no caderno mostra o botão "Entregar esta nota à Lia" |
| 3 · troca 4 | Leve a polpa até o liquidificador do bistrô | Estorno da venda original e nova venda; carteira ajustada pela diferença; troca única |
| 4 | Bata o suco no liquidificador | Polpa na jarra; três pulsos |
| 5 | Pegue o suco preparado | Suco pronto |
| 6 | Sirva o suco na mesa da janela | Jarra na mão |
| 7 | Plantão concluído • recibo no caderno | Entrega; "Novo plantão" reinicia |

Progresso em `localStorage`, chave `distrito-aventura-m17-v1`, formato `{stage, pack, room, exp, docs, tr, dv, du, dw, dx, dy}`. `exp` é a etapa da expedição (0–3; 4 = despachada), `docs` marca os documentos (1 ficha, 2 tabela) `tr` a troca no empório (0, 1, 2; 4 = registrada) e `dv` a devolução à fábrica (0 caixa no empório, 1 na mão, 2 com a nota de devolução, 3 comprovante da fábrica, 4 crédito estornado, 5 arquivada; só a partir da guia M17). `du`, `dw`, `dx` e `dy` repetem a sequência para as caixas M16, M18, M20 e M22, cada uma depois da anterior. Saves com o campo antigo `dev` (0–3) são migrados. Saves de versões anteriores, sem esses campos, continuam válidos. Valores inválidos ou incoerentes reiniciam o pedido sem erro.

### Modo guiado

| Recurso | Como funciona |
|---|---|
| Próximo passo | Botão principal. Resolve o próximo alvo do caminho (função `alvo()`), anda até ele e executa a ação. Ao passar por porta ou saída, continua sozinho até a próxima ação de verdade. Para na escolha da embalagem e abre o caderno quando a troca pede a nota. Depois da entrega, conduz as devoluções extras. Andar por conta própria (toque no chão, setas, objeto) cancela o guia. |
| Marcador e seta | ▼ sobre o destino da sala atual (as duas embalagens na escolha). Seta na borda superior quando o destino está fora da vista. |
| Falas automáticas | Clara, Lia, Bento e Rosa falam ao chegar perto, uma vez por visita à sala, com uma dica do momento. |
| Balões | Toda fala aparece também num balão sobre quem fala (ou sobre o jogador), com até duas frases; some em 6 s. A fala completa continua na caixa de diálogo, anunciada por leitores de tela. |
| Emblemas e nível | 9 emblemas: NCM conferida, Desconto na nota, Suco da casa, Troca com nota, Devolução entre empresas, Crédito usado vira débito, Débito compensado, Débito pago, Recolhido pelo comprador. Níveis: Aprendiz (0–2), Assistente fiscal (3–5), Analista (6–8), Especialista (9). Coleção em `localStorage`, chave `distrito-aventura-selos-v1`, que não é apagada pelo novo plantão. |
| Som | Bipes curtos gerados pelo navegador (ação, moeda, emblema). Botão 🔊 com estado salvo em `distrito-aventura-som`. |
| Fundamento recolhido | Painéis cujo texto não cabe mostram o início e o botão "Ver o fundamento completo". |

Animações do marcador e do botão param com `prefers-reduced-motion`.

### Consequência fiscal e estudo

- **Etiqueta do lote M17 (doca):** a NCM se confere com a ficha técnica (composição e processo) e com as descrições e notas da nomenclatura; marca, preço e endereço não classificam. Link para a página da NCM na Receita Federal (fonte 19 do catálogo) e "Estudar o caso DF-11".
- **Devoluções ao fornecedor (M14 a M22):** M22: o empório pagou por um meio sem split payment e recolheu o IBS (art. 36); com o crédito já usado, a devolução gera débito no mesmo valor e a fábrica registra crédito a apropriar (art. 487, I, b). Botão "Ver a devolução do lote M22" no caderno. Em telas com até 900 px de altura os painéis ficam compactos; todos cabem sem rolagem em 375×667, 390×740, 390×844 e 1280×800. M20: débito da fábrica extinto por pagamento; o crédito do empório, apropriado e não usado, é estornado e a fábrica apropria um crédito (art. 57, § 2º, II, b, 3), sem preservar a data original. Botão "Ver a devolução do lote M20" no caderno. M18: débito da fábrica extinto por compensação; o crédito do empório, apropriado e não usado, é estornado e a fábrica tem o crédito restabelecido com a data original (art. 57, § 5º; art. 54). Link para DF-15 e botão "Ver a devolução do lote M18" no caderno. seguem o art. 57 dos regulamentos do IBS e da CBS. M14: nota emitida pelo empório, estorno do débito não extinto na fábrica e do crédito a apropriar no empório. M16: crédito já usado vira débito no mesmo valor e a fábrica recebe transferência em dinheiro (split payment). Painéis com link para os regulamentos do CGIBS e para DF-14 ou DF-04; o caderno dá acesso pelos botões "Ver a devolução do lote M14" e "… M16". 
- **Troca no empório:** devolução localizada pela nota, estorno do valor da venda original (já com desconto), nova venda e diferença; LC 214/2025, arts. 12, § 7º, 17 e 47, § 8º. Link "Estudar o caso DF-12".
- **Recibo do empório:** preço, desconto definitivo na nota, total pago e link para a LC 214/2025 (art. 12). Link "Estudar o caso DF-12" abre `casos.html#/caso/DF-12/maracuja`.
- **Entrega:** a polpa virou bebida preparada na casa. Link "Estudar o caso DF-13".

### Acessibilidade e controles

- Todo objeto é um botão com nome visível, alcançável por Tab; Enter leva o personagem até ele e executa a ação.
- Setas/WASD andam; E usa o objeto mais próximo; Esc fecha diálogos (`<dialog>` nativo).
- Toque no chão para caminhar; ◀ ▶ com toque contínuo. Alvos com pelo menos 44 px.
- Câmera acompanha o jogador no celular; objetos fora da tela aparecem ao caminhar na direção deles.
- `prefers-reduced-motion`: sem passo animado, sem pulsos na carteira ou no liquidificador.
- Testado sem rolagem horizontal em 320, 360, 390, 640, 768 e 1280 px.

## Caderno de casos

## Identidade visual

| Elemento | Valor | Uso |
|---|---|---|
| Papel creme | `#f7f3e9` / `#fffdf6` | Fundo e cartões |
| Verde-petróleo | `#143d42` / `#164c49` | Cabeçalho, botões principais, painel do lote |
| Terracota | `#a8431c` (texto) / `#c2542e` (foco) | Rótulos, alerta de revisão, contorno de foco |
| Ocre | `#c48146` | Bordas de destaque (situação, ficha, percurso) |
| Tipografia | Georgia (títulos), Arial (texto), Courier (documentos) | Fontes do sistema, sem download |
| Ilustração | `bairro.webp` | Panorama original do bairro na tela inicial |

Sem brasões, marcas comerciais, logotipos de órgãos públicos ou dados reais de pacientes.

## Telas e rotas

A navegação usa o fragmento da URL (`#/...`). Funciona em `file://`, em subdiretórios do GitHub Pages e com o botão Voltar.

| Rota | Tela | Conteúdo |
|---|---|---|
| `#/` | Início | Panorama, duas escolhas (setor ou lote M17), setores com quantidade de casos e progresso |
| `#/setores` | Início com foco nos setores | Mesmo conteúdo, foco e rolagem na lista de setores |
| `#/trilha/<id>` e `#/trilha/todo` | Trilha | Descrição, progresso, próximo pendente, revisão de tropeços, casos |
| `#/trilha/<id>/revisar` | Revisão | Só os casos com erro registrado |
| `#/percurso/maracuja` | Percurso do lote M17 | Papel atual, missão, próximo destino, etapas, conclusão |
| `#/caso/<ID>[/<contexto>]` | Caso | Papel, situação, documento expansível, decisão, retorno, metadados |
| `#/caderno` | Caderno de campo | Resumo, progresso por trilha e percurso, revisão de erros, apagar progresso |

O contexto do caso (trilha ou percurso) define o botão de voltar e a "próxima missão". Sem contexto, vale a trilha do próprio caso.

## Estados do caso

| Estado salvo | Rótulo | Quando |
|---|---|---|
| (nenhum) | Investigar → | Nunca respondido |
| `acerto` | ✓ Resolvido de primeira | Primeira resposta correta |
| `revisao` | ! Revisar evidência | Resposta errada, ainda sem acerto |
| `recuperado` | ✓ Resolvido após revisão | Acerto depois de um erro |

A primeira resolução nunca é sobrescrita. Rejogar mostra "Registro original mantido". O significado não depende de cor: há ícone e texto.

Progresso em `localStorage`, chave `distrito-fiscal-20261202-v1`, formato `{ "DF-01": "acerto", ... }`, o mesmo da edição inicial. Registros de IDs desconhecidos são preservados. Conteúdo ilegível é copiado para `distrito-fiscal-20261202-v1:copia-invalida` antes de ser substituído.

## Retorno ao jogador

| Situação | Mensagem | Registra no caderno? |
|---|---|---|
| Acerto | "✓ Caso resolvido", efeito na operação, fundamento e fonte | Sim |
| Alternativa errada | "Essa decisão não se sustenta com o documento" + o que revisar | Sim (Revisar evidência) |
| Seleção com item indevido | "Sua seleção inclui ao menos um item que não pertence ao conjunto" | Sim |
| Seleção incompleta | "Seleção incompleta: os itens marcados estão corretos, mas falta ao menos uma evidência" | Sim |
| Valor diferente | "O valor R$ X não fecha com o documento" | Sim |
| Nada marcado, campo vazio ou valor ilegível | Orientação de formato junto ao campo | **Não** |

No erro, a explicação completa fica recolhida ("revela a resposta") e o botão "Tentar novamente" refaz só a decisão, sem perder o documento aberto.

## Composições de documento

Cada caso declara `documento_modelo`. Tudo é HTML legível; nenhuma informação fiscal está em imagem.

| Modelo | Composição | Casos |
|---|---|---|
| `etiqueta` | Etiqueta de lote com borda tracejada e furo | DF-11, DF-14 |
| `comprovante` | Comprovante de balcão, monoespaçado, linhas tracejadas | DF-01, DF-12, DF-16, DF-17 |
| `comanda` | Papel pautado com margem | DF-02, DF-13, DF-18 |
| `extrato` | Faixa de cabeçalho e linhas alternadas | DF-04, DF-19 |
| `memoria` | Memória de cálculo em papel quadriculado | DF-03, DF-10, DF-15 |
| `ficha` | Ficha ou ofício com borda lateral | DF-05 a DF-09 |

## Acessibilidade implementada

- Rótulos associados a todos os campos; grupos com `fieldset`/`legend`.
- Foco reposicionado no título após cada navegação e no título do retorno após conferir. Contorno de foco visível nos controles.
- Retorno anunciado por região `aria-live`; erros de formato com `role="alert"` e `aria-invalid`.
- Alvos de toque com pelo menos 44 px; navegação sem arrastar.
- Sem animações; `prefers-reduced-motion` respeitado.
- Testado sem rolagem horizontal em 320, 360, 390, 640, 768 e 1280 px (640 e 320 equivalem a 1280 px com zoom de 200% e 400%).

## Ativos futuros (não existem no repositório)

Não referencie arquivos que ainda não existam. Os quatro personagens da aventura já existem em pose neutra; as variações abaixo são evolução opcional.

| Ativo | Especificação | Fala textual equivalente (obrigatória) |
|---|---|---|
| Rosa (cliente da mesa da janela) | Mesmo estilo e altura dos demais, WebP com transparência, até 30 KB | — |
| Pose: apresentação | Olhar ao jogador, documento na mão | "Chegou um caso para você conferir." |
| Pose: exame de documento | Lupa ou óculos sobre o papel | "Vamos ver o que o documento diz." |
| Pose: dúvida | Mão no queixo | "Algo não fecha. Vale reler a evidência." |
| Pose: conclusão | Carimbo ou polegar | "Decisão registrada, com fonte." |
| Mapa navegável do bairro | Pontos de toque por estabelecimento, com alternativa em lista | — |

Cada expressão precisa da fala textual equivalente no HTML, para leitores de tela e para quem desativa imagens.
