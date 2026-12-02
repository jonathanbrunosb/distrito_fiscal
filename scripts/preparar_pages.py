"""Monta dist/ com os arquivos públicos do GitHub Pages.

Uso, na raiz do projeto:
    python scripts/preparar_pages.py

Valida e recompila a partir do código-fonte. As duas páginas são autocontidas
(dados, estilos, código e arte embutidos): index.html (aventura) e casos.html
(caderno de casos). Dossiê, prompts, testes e fontes de dados não vão para o site.
"""
from __future__ import annotations

import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
import build  # noqa: E402

DIST = RAIZ / "dist"
PUBLICOS = build.PAGINAS


def main() -> int:
    saidas, dados = build.paginas()
    for nome, html in saidas.items():
        versionado = (RAIZ / nome).read_bytes() if (RAIZ / nome).exists() else b""
        if versionado != html.encode("utf-8"):
            print(f"Aviso: {nome} da raiz difere do build atual. Rode python build.py e versione o resultado.",
                  file=sys.stderr)
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    for nome, html in saidas.items():
        digest = build.gravar(html, DIST / nome)
        print(f"dist/{nome}: {len(html.encode('utf-8')) / 1024:.0f} KB · sha256 {digest[:16]}")
    presentes = sorted(p.name for p in DIST.iterdir())
    if presentes != sorted(PUBLICOS):
        raise SystemExit(f"dist/ contém arquivos inesperados: {presentes}")
    print("Conteúdo: " + build.validar_conteudo.resumo(dados) + ".")
    return 0


if __name__ == "__main__":
    sys.exit(main())
