# Distrito Fiscal

Jogo interativo e gratuito para aprender a reforma tributária do consumo. Você assume um papel numa loja, numa fábrica, num restaurante ou na controladoria, examina um documento, decide e confere a explicação com a fonte pública. Edição de 02/12/2026. Os 19 casos e as artes são fictícios. Não há login, conta, coleta de dados nem serviço pago.

## Jogar

| Onde | Como |
|---|---|
| **Computador ou notebook** | Abra o `index.html` com duplo clique (Chrome, Edge, Firefox ou Safari). Funciona sem internet; só os links das fontes oficiais precisam de rede. |
| **Celular e tablet** | Abra o endereço publicado no GitHub Pages, por exemplo `https://<usuario>.github.io/<repositorio>/`. Para jogar como aplicativo, use "Adicionar à tela inicial" no menu do navegador. |
| **Arquivo enviado por mensagem** | Visualizadores de anexos de aplicativos de mensagens costumam bloquear JavaScript. Salve o arquivo e abra no navegador. |

Mouse, toque e teclado funcionam. No teclado, use Tab para avançar, Enter para abrir e Espaço para marcar. O botão Voltar do navegador retorna à tela anterior. O progresso fica salvo no próprio navegador. Se o navegador bloquear o armazenamento, o jogo continua e avisa que o caderno vale só para a sessão.

**Dois jeitos de começar:**

- **Explorar por setor:** Loja física (6 casos), Fábrica (3), Restaurante (3), Serviços e pequenos negócios (1), Saúde (2), Finanças e energia (4) ou Todo o distrito (19).
- **Seguir o lote M17 (Caminho do maracujá):** DF-11 na fábrica → DF-12 no empório → DF-13 no restaurante. O caso tem o mesmo ID nos dois percursos, então resolver na campanha conta também na trilha do setor.

**Caminhos curtos para revisar:** `index.html#/percurso/maracuja` (lote M17 completo, 3 casos) e `index.html#/caso/DF-18/restaurante` (caso de restaurante independente, cálculo da gorjeta).

## Comandos

Na raiz do projeto. No Windows use `py` no lugar de `python`. Em Linux ou macOS que não tenham `python`, use `python3`. É preciso Python 3.9 ou superior.

```bash
python scripts/validar_conteudo.py         # integridade de casos, fontes, trilhas e campanha
python -m unittest discover -s tests       # regressões de dados, gabaritos e build
python build.py                            # gera index.html autocontido
python -m http.server 8000 --bind 127.0.0.1   # opcional: abra http://127.0.0.1:8000 (Ctrl+C encerra)
```

Testes de navegador e pasta pública (em outro terminal, ou depois de encerrar o servidor):

```bash
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python verificar.py                        # 11 cenários: file://, HTTP em subdiretório, sem rede, larguras, teclado
python scripts/preparar_pages.py           # monta dist/ só com o index.html
```

Para isolar as dependências de teste, crie antes um ambiente: `python -m venv .venv`, e ative com `.venv\Scripts\activate` no Windows ou `source .venv/bin/activate` no Linux/macOS.

## Estrutura

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Jogo pronto e autocontido, gerado por `build.py`. Versionado para abrir direto após o download. |
| `tela.html`, `estilos.css`, `jogo.js` | Estrutura semântica, visual e lógica (navegação, correção, progresso). |
| `casos.json` | 19 casos com IDs estáveis, gabaritos, evidências e metadados editoriais. |
| `fontes.json` | Catálogo de 49 referências. A posição na lista é o ID usado pelos casos. |
| `trilhas.json`, `campanhas.json` | Setores com descrição e ordem; sequência do lote M17 e conclusão. |
| `bairro.webp` | Panorama original do bairro, embutido no build. |
| `scripts/` | `validar_conteudo.py` e `preparar_pages.py`. |
| `tests/`, `verificar.py` | Testes de dados (biblioteca padrão) e de navegador (Playwright). |
| `docs/` | Guia de casos, arte e interface, publicação. |
| `DOSSIE.md` | Pesquisa de origem, versão revisada para o repositório público. |
| `.github/workflows/` | `validar.yml` (PR e push na main) e `pages.yml` (publicação manual). |

## Publicar no GitHub Pages

1. Em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**.
2. Em **Actions → Publicar no GitHub Pages → Run workflow**, mantenha a branch `main` e confirme.
3. O workflow valida, testa o `dist/index.html` e publica. A URL aparece no job **Publicar** e em **Settings → Pages**, no formato `https://<usuario>.github.io/<repositorio>/`.

Detalhes, revisão e reversão em [`docs/PUBLICACAO.md`](docs/PUBLICACAO.md).

## Antes de tornar o projeto público

- **Licença:** ainda não definida. Sem um arquivo `LICENSE`, o código e a arte não têm permissão de reutilização. Veja as opções em `docs/PUBLICACAO.md`.
- **Dossiê:** o `DOSSIE.md` versionado teve a origem de materiais internos omitida. Confirme o registro de revisão no início do arquivo. O original fica em `privado/`, fora do Git.
- **Revisão fiscal:** os gabaritos foram herdados da edição inicial e não têm revisão profissional independente registrada. Cada caso mostra essa situação na tela.

## Escopo

O jogo não emite documentos fiscais, não calcula tributos de empresas reais e não substitui orientação profissional. As contas são didáticas e identificadas no enunciado. A integração com as calculadoras da Receita Federal fica reservada para validação editorial (ver `docs/GUIA_DE_CASOS.md`).
