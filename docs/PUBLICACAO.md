# Publicação

## Execução local

| Objetivo | Comando (na raiz; `py` no Windows) |
|---|---|
| Validar conteúdo | `python scripts/validar_conteudo.py` |
| Testes de dados e build | `python -m unittest discover -s tests` |
| Gerar o jogo | `python build.py` |
| Servir por HTTP | `python -m http.server 8000 --bind 127.0.0.1` e abrir `http://127.0.0.1:8000` |
| Teste simulado da aventura (opcional, Node) | `node aventura/teste.cjs` |
| Testes de navegador | `python -m pip install -r requirements-dev.txt`, `python -m playwright install chromium`, `python verificar.py` |
| Pasta pública | `python scripts/preparar_pages.py` (gera `dist/index.html` e `dist/casos.html`) |

Para testar no celular pela rede local, sirva com `--bind 0.0.0.0` e abra `http://<ip-do-computador>:8000` no aparelho, na mesma rede Wi-Fi. Faça isso só em rede confiável e encerre o servidor depois.

`python verificar.py --pasta dist --prefixo /<repositorio>/` testa exatamente as páginas publicadas, servidas sob o mesmo subdiretório do GitHub Pages, incluindo os links entre aventura e caderno.

## Integração contínua

| Workflow | Gatilho | O que faz |
|---|---|---|
| `validar.yml` | Pull request, push na `main`, manual | Checkout limpo → validação → unittest → build → confere se `index.html` e `casos.html` versionados correspondem ao código → teste Node da aventura → `dist/` → Playwright com dependências do sistema → `verificar.py --pasta dist`. Guarda capturas por 7 dias. |
| `pages.yml` | Manual (`workflow_dispatch`), somente na branch padrão | Mesmas verificações, testa `dist/` e publica **apenas `dist/`** (`index.html` e `casos.html`). |

No `pages.yml`, o padrão é nenhuma permissão. O job de build tem só `contents: read`. Apenas o job `publicar` recebe `pages: write` e `id-token: write`, no ambiente `github-pages`. A concorrência `pages` impede dois deploys simultâneos sem cancelar um deploy em andamento.

Se `index.html` ou `casos.html` estiver desatualizado, a validação falha com instrução para rodar `python build.py` e versionar o resultado.

## Primeira publicação

1. Decida a licença (abaixo) e confirme a revisão do `DOSSIE.md`.
2. Faça merge na `main` com a validação verde.
3. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
4. **Actions → Publicar no GitHub Pages → Run workflow → branch `main` → Run workflow.**
5. Ao terminar, a URL aparece no resumo do job **Publicar** (link do ambiente `github-pages`) e em **Settings → Pages**: `https://<usuario>.github.io/<repositorio>/`.
6. Abra a URL num iPhone (Safari) e num Android (Chrome) físicos e jogue um caso completo.

O ambiente `github-pages` é criado pelo GitHub com regra de branch padrão. Em **Settings → Environments → github-pages** você pode exigir aprovação manual antes do deploy.

## Revisão antes de cada publicação

- [ ] Validação verde no último commit da `main`.
- [ ] Gabaritos alterados conferidos no texto oficial (ver `docs/GUIA_DE_CASOS.md`).
- [ ] Nenhum dado real de pessoa, paciente ou empresa; nenhuma marca comercial.
- [ ] Rodapé mostra a edição e a versão do conteúdo esperadas.
- [ ] Teste em aparelho físico após publicar.

## Reversão

- **Rápida:** em **Actions**, abra a última publicação boa e use **Re-run all jobs**. O workflow refaz o build a partir daquele commit.
- **Pelo código:** `git revert <commit>` na `main`, depois rode **Publicar no GitHub Pages**.
- **Tirar do ar:** **Settings → Pages → Unpublish site**, ou desative o workflow.

O progresso dos jogadores fica no navegador de cada um. Reverter o site não apaga esse progresso, e a chave `distrito-fiscal-20261202-v1` continua compatível enquanto os IDs dos casos forem mantidos.

## Licença: decisão pendente do proprietário

Sem arquivo `LICENSE`, o repositório público fica visível, mas ninguém tem permissão legal de reutilizar o código ou a arte. Opções usuais:

| Parte | Opção | Efeito |
|---|---|---|
| Código (`*.py`, `jogo.js`, `tela.html`, `estilos.css`, workflows) | MIT | Reutilização ampla com atribuição. Simples e comum em projetos educativos. |
| | Apache-2.0 | Como a MIT, com cláusula explícita de patentes. |
| Textos dos casos e documentação | CC BY 4.0 | Professores podem adaptar com atribuição. |
| | CC BY-NC 4.0 | Impede uso comercial sem autorização. |
| Ilustração `bairro.webp` | Todos os direitos reservados | Mantém controle sobre a arte. |
| | CC BY-NC-ND 4.0 | Permite compartilhar sem alterar nem vender. |

Antes de licenciar a arte, confirme a origem e os direitos sobre a ilustração. Os repositórios da Receita citados no catálogo exibem licença MIT; o jogo não redistribui esse código.

## Versões das ações

Os workflows usam `actions/checkout@v5`, `actions/setup-python@v6`, `actions/upload-artifact@v4`, `actions/upload-pages-artifact@v4` e `actions/deploy-pages@v4`. Confira na documentação oficial se há versão principal mais nova antes da primeira publicação:
https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
