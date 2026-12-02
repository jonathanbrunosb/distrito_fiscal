"""Gera index.html autocontido (dados, estilos, código e arte embutidos).

Uso, na raiz do projeto:
    python build.py

Somente biblioteca padrão. O resultado é determinístico: o mesmo código-fonte
produz o mesmo arquivo, byte a byte, em Linux, macOS e Windows.
"""
from __future__ import annotations

import base64
import hashlib
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ / "scripts"))
import validar_conteudo  # noqa: E402

PLACEHOLDERS = re.compile(r"__(ESTILOS|DADOS|APP|ARTE|VERSAO)__")
EDICAO = "2026-12-02"


def _ler(nome: str) -> str:
    # Normaliza fim de linha para que um checkout com CRLF gere o mesmo HTML.
    return (RAIZ / nome).read_text(encoding="utf-8").replace("\r\n", "\n")


def _json_para_script(obj) -> str:
    """JSON seguro dentro de <script>: nenhum '<', '>' ou '&' literal."""
    texto = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    return (texto.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
            .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"))


def versao_do_conteudo(dados: dict) -> str:
    canonico = json.dumps({k: dados[k] for k in ("casos", "fontes", "trilhas", "campanhas")},
                          ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonico.encode("utf-8")).hexdigest()[:10]


def compilar() -> tuple[str, dict]:
    """Valida o conteúdo e devolve (html, dados). Levanta SystemExit se inválido."""
    dados = validar_conteudo.carregar(RAIZ)
    erros = validar_conteudo.validar(dados)
    if erros:
        raise SystemExit("Build interrompido. Corrija o conteúdo:\n  - " + "\n  - ".join(erros))

    estilos = _ler("estilos.css")
    app = _ler("jogo.js")
    if re.search(r"</style", estilos, re.I):
        raise SystemExit("estilos.css não pode conter '</style'.")
    if re.search(r"</script|<!--", app, re.I):
        raise SystemExit("jogo.js não pode conter '</script' nem '<!--'.")

    versao = {"edicao": EDICAO, "conteudo": versao_do_conteudo(dados)}
    carga = dict(dados, versao=versao)
    arte = "data:image/webp;base64," + base64.b64encode((RAIZ / "bairro.webp").read_bytes()).decode("ascii")
    trocas = {
        "ESTILOS": estilos,
        "DADOS": _json_para_script(carga),
        "APP": app,
        "ARTE": arte,
        "VERSAO": f"{EDICAO} · {versao['conteudo']}",
    }
    modelo = _ler("tela.html")
    encontrados = sorted(set(PLACEHOLDERS.findall(modelo)))
    if encontrados != sorted(trocas):
        raise SystemExit(f"tela.html deve conter cada marcador uma vez: {sorted(trocas)}; achei {encontrados}.")
    # Uma única passada sobre o modelo: o conteúdo inserido nunca é reprocessado.
    html = PLACEHOLDERS.sub(lambda m: trocas[m.group(1)], modelo)
    return html, dados


def gravar(html: str, destino: Path) -> str:
    destino.parent.mkdir(parents=True, exist_ok=True)
    bruto = html.encode("utf-8")
    destino.write_bytes(bruto)
    return hashlib.sha256(bruto).hexdigest()


def main() -> int:
    html, dados = compilar()
    destino = RAIZ / "index.html"
    digest = gravar(html, destino)
    print(f"index.html gerado: {len(html.encode('utf-8')) / 1024:.0f} KB · sha256 {digest[:16]}")
    print("Conteúdo: " + validar_conteudo.resumo(dados) + ".")
    return 0


if __name__ == "__main__":
    sys.exit(main())
