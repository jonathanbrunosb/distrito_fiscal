# Distrito Fiscal

Jogo interativo e gratuito para aprender a reforma tributária do consumo. Edição de 02/12/2026. Operações, pessoas e artes são fictícias. Não há login, conta, coleta de dados nem serviço pago.

O site tem duas partes:

| Página | O que é |
|---|---|
| **Aventura** (`index.html`) | *O primeiro pedido.* Você caminha pela Rua da Ponte e, na fábrica, ajuda a Clara a despachar o lote M17: acha a caixa pelo lote, reúne a ficha técnica e a tabela de nomenclatura para completar a etiqueta e leva a caixa à doca. Com a guia M17, escolhe uma entre duas embalagens de polpa no empório da Lia, paga com desconto no caixa (e, se mudar de ideia, troca o tamanho levando a nota à Lia; também pode ajudar a Lia a devolver à fábrica uma caixa avariada, com nota de devolução, estornos dos dois lados e arquivo, e depois mais quatro caixas, uma para cada forma de extinção do débito da fábrica: split payment, compensação, pagamento e recolhimento pelo próprio empório), bate o suco no liquidificador do Bento e serve a mesa da janela. A informação fiscal aparece na consequência (recibo e entrega) e fica no caderno. |
| **Caderno de casos** (`casos.html`) | Os 19 casos da edição anterior em seis trilhas, com documento, decisão, explicação e fonte pública. Serve para estudar o fundamento depois de jogar. A etiqueta da expedição leva ao caso DF-11, o recibo e a troca ao DF-12, as devoluções à fábrica ao DF-14, DF-04 e DF-15 e a entrega ao DF-13. |

## Jogar

| Onde | Como |
|---|---|
| **Computador ou notebook** | Abra `index.html` com duplo clique (Chrome, Edge, Firefox ou Safari). Funciona sem internet; só os links das fontes oficiais precisam de rede. |
| **Celular e tablet** | Abra o endereço do GitHub Pages: https://jonathanbrunosb.github.io/distrito_fiscal/. Para jogar como aplicativo, use "Adicionar à tela inicial". |
| **Arquivo enviado por mensagem** | Visualizadores de anexos costumam bloquear JavaScript. Salve o arquivo e abra no navegador. |

**Controles da aventura**

- **Próximo passo:** o botão grande leva o personagem até a próxima ação e a executa, atravessando portas sozinho. Um marcador ▼ mostra o destino e uma seta na borda aparece quando ele está fora da tela. O guia só para quando a decisão é sua (escolher a embalagem). Os personagens puxam conversa quando você chega perto, em balões. Cada conceito aprendido vale um emblema (9 no total, com níveis de Aprendiz a Especialista), e a coleção fica salva mesmo depois de um novo plantão. O botão 🔊 liga e desliga os sons.
- **Toque ou mouse:** toque no chão para caminhar; toque num objeto ou pessoa para ir até lá e usar. Os botões ◀ ▶ andam enquanto pressionados.
- **Teclado:** Tab até um objeto e Enter; ou setas/WASD para andar e E para usar o objeto mais próximo. Esc fecha a mochila, o caderno e o recibo.
- Os locais podem ser visitados em qualquer ordem; os personagens indicam o próximo passo. O progresso, a embalagem escolhida e a carteira são retomados ao reabrir. O pagamento acontece uma única vez.

**Caderno de casos:** Tab, Enter e Espaço; o botão Voltar do navegador retorna à tela anterior. Caminhos curtos: `casos.html#/percurso/maracuja` (lote M17) e `casos.html#/caso/DF-18/restaurante`. Endereços antigos como `index.html#/caso/DF-18` seguem automaticamente para o caderno.

O progresso fica salvo no próprio navegador (aventura e caderno em chaves separadas). Se o navegador bloquear o armazenamento, o jogo continua normalmente.

## Comandos

Na raiz do projeto. No Windows use `py` no lugar de `python`; em Linux ou macOS sem `python`, use `python3`. Python 3.9 ou superior.

```bash
python scripts/validar_conteudo.py         # integridade de casos, fontes, trilhas e campanha
python -m unittest discover -s tests       # regressões de dados, gabaritos e das duas páginas
python build.py                            # gera index.html (aventura) e casos.html
node aventura/teste.cjs                    # opcional, requer Node: fluxo da aventura em ambiente simulado
python -m http.server 8000 --bind 127.0.0.1   # opcional: abra http://127.0.0.1:8000 (Ctrl+C encerra)
```

Testes de navegador e pasta pública (em outro terminal, ou depois de encerrar o servidor):

```bash
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python verificar.py                        # 23 cenários: aventura, caderno, HTTP em subdiretório, sem rede, larguras, teclado
python scripts/preparar_pages.py           # monta dist/ com index.html e casos.html
python verificar.py --pasta dist           # testa exatamente o que será publicado
```

Para isolar as dependências de teste: `python -m venv .venv`, depois `.venv\Scripts\activate` (Windows) ou `source .venv/bin/activate` (Linux/macOS).

## Estrutura

| Arquivo | Responsabilidade |
|---|---|
| `index.html`, `casos.html` | Páginas prontas e autocontidas, geradas por `build.py`. Versionadas para abrir direto após o download. |
| `aventura/tela.html`, `aventura/jogo.js` | Palco, controles, movimento, câmera, objetos, carteira, mochila e recibo. |
| `aventura/assets/` | Cenários (rua, fábrica, empório, bistrô) e personagens (jogador, Clara, Lia, Bento). |
| `aventura/teste.cjs`, `aventura/PROMPT_CLAUDE_CODE.md` | Teste simulado em Node e diretriz de construção da aventura. |
| `tela.html`, `estilos.css`, `jogo.js` | Caderno de casos: estrutura, visual e lógica. |
| `casos.json`, `fontes.json`, `trilhas.json`, `campanhas.json` | 19 casos, 49 fontes (a posição é o ID), setores e sequência do lote M17. |
| `bairro.webp` | Panorama do bairro usado no caderno de casos. |
| `scripts/`, `tests/`, `verificar.py` | Validação, montagem do `dist/`, testes de dados e de navegador. |
| `docs/` | Guia de casos e missões, arte e interface, publicação. |
| `DOSSIE.md`, `PROMPT_CLAUDE_CODE.md` | Pesquisa de origem (versão pública revisada) e especificação da edição de casos. |
| `.github/workflows/` | `validar.yml` (PR e push na main) e `pages.yml` (publicação manual). |

## Publicar no GitHub Pages

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Actions → Publicar no GitHub Pages → Run workflow** na branch `main`.
3. O workflow valida, testa o `dist/` e publica. A URL aparece no job **Publicar** e em **Settings → Pages**.

Detalhes, revisão e reversão em [`docs/PUBLICACAO.md`](docs/PUBLICACAO.md).

## Pendências do proprietário

- **Licença:** ainda não definida; sem `LICENSE`, ninguém tem permissão de reutilizar código ou arte. Opções em `docs/PUBLICACAO.md`.
- **Revisão fiscal:** gabaritos herdados da edição inicial, sem revisão profissional independente registrada. Antes de criar novos efeitos tributários na aventura, revisar a regra na redação vigente.
- **Aparelhos físicos:** validar legibilidade, toque e movimento em Safari iOS e Chrome Android.

## Escopo

O jogo não emite documentos fiscais, não calcula tributos de empresas reais e não substitui orientação profissional. Os valores são didáticos e aparecem na própria cena.
