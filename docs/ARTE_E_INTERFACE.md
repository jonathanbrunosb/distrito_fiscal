# Arte e interface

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

Personagens e sprites são evolução opcional. Não referencie arquivos que ainda não existam.

| Ativo | Especificação | Fala textual equivalente (obrigatória) |
|---|---|---|
| Personagem por papel (caixa, expedição, gerência, controladoria) | Ilustração no estilo do bairro, fundo transparente, WebP até 80 KB | — |
| Pose: apresentação | Olhar ao jogador, documento na mão | "Chegou um caso para você conferir." |
| Pose: exame de documento | Lupa ou óculos sobre o papel | "Vamos ver o que o documento diz." |
| Pose: dúvida | Mão no queixo | "Algo não fecha. Vale reler a evidência." |
| Pose: conclusão | Carimbo ou polegar | "Decisão registrada, com fonte." |
| Mapa navegável do bairro | Pontos de toque por estabelecimento, com alternativa em lista | — |

Cada expressão precisa da fala textual equivalente no HTML, para leitores de tela e para quem desativa imagens.
