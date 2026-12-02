"""Monta dist/ com os arquivos públicos do GitHub Pages.

Uso, na raiz do projeto:
    python scripts/preparar_pages.py

Valida e recompila a partir do código-fonte. O index.html é autocontido
(dados, estilos, código e arte embutidos), por isso é o único arquivo publicado.
Dossiê, prompt, testes e fontes de dados não vão para o site.
"""
from __future__ import annotations

import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
import build  # noqa: E402

DIST = RAIZ / "dist"
PUBLICOS = ("index.html",)


def main() -> int:
    html, dados = build.compilar()
    versionado = (RAIZ / "index.html").read_bytes() if (RAIZ / "index.html").exists() else b""
    if versionado != html.encode("utf-8"):
        print("Aviso: index.html da raiz difere do build atual. Rode python build.py e versione o resultado.",
              file=sys.stderr)
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    digest = build.gravar(html, DIST / "index.html")
    presentes = sorted(p.name for p in DIST.iterdir())
    if presentes != sorted(PUBLICOS):
        raise SystemExit(f"dist/ contém arquivos inesperados: {presentes}")
    print(f"dist/ pronto: {', '.join(presentes)} · {len(html.encode('utf-8')) / 1024:.0f} KB · sha256 {digest[:16]}")
    print("Conteúdo: " + build.validar_conteudo.resumo(dados) + ".")
    return 0


if __name__ == "__main__":
    sys.exit(main())
