"""Gera as duas páginas autocontidas do Distrito Fiscal.

    index.html   aventura 2D "O primeiro pedido" (aventura/)
    casos.html   caderno com os 19 casos, trilhas e fontes (raiz)

Uso, na raiz do projeto:
    python build.py

Somente biblioteca padrão. O resultado é determinístico: o mesmo código-fonte
produz os mesmos arquivos, byte a byte, em Linux, macOS e Windows.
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

EDICAO = "2026-12-02"
PAGINAS = ("index.html", "casos.html")
ASSETS_AVENTURA = ("rua", "fabrica", "loja", "bistro", "player", "worker", "grocer", "chef")
MARCADORES_CASOS = re.compile(r"__(ESTILOS|DADOS|APP|ARTE|VERSAO)__")
MARCADORES_AVENTURA = re.compile(r"__(ASSETS|GAME|VERSAO)__")


def _ler(caminho: str) -> str:
    # Normaliza fim de linha para que um checkout com CRLF gere o mesmo HTML.
    return (RAIZ / caminho).read_text(encoding="utf-8").replace("\r\n", "\n")


def _json_para_script(obj) -> str:
    """JSON seguro dentro de <script>: nenhum '<', '>' ou '&' literal."""
    texto = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    return (texto.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
            .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"))


def _webp(caminho: Path) -> str:
    bruto = caminho.read_bytes()
    if bruto[:4] != b"RIFF" or bruto[8:12] != b"WEBP":
        raise SystemExit(f"{caminho.relative_to(RAIZ)} não é uma imagem WebP válida.")
    return "data:image/webp;base64," + base64.b64encode(bruto).decode("ascii")


def _checar_codigo(nome: str, codigo: str) -> None:
    if re.search(r"</script|<!--", codigo, re.I):
        raise SystemExit(f"{nome} não pode conter '</script' nem '<!--'.")


def _montar(modelo: str, marcadores: re.Pattern, trocas: dict, nome: str) -> str:
    encontrados = sorted(set(marcadores.findall(modelo)))
    if encontrados != sorted(trocas):
        raise SystemExit(f"{nome} deve conter os marcadores {sorted(trocas)}; achei {encontrados}.")
    # Uma única passada sobre o modelo: o conteúdo inserido nunca é reprocessado.
    return marcadores.sub(lambda m: trocas[m.group(1)], modelo)


def versao_do_conteudo(dados: dict) -> str:
    canonico = json.dumps({k: dados[k] for k in ("casos", "fontes", "trilhas", "campanhas")},
                          ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonico.encode("utf-8")).hexdigest()[:10]


def _dados_validados() -> dict:
    dados = validar_conteudo.carregar(RAIZ)
    erros = validar_conteudo.validar(dados)
    if erros:
        raise SystemExit("Build interrompido. Corrija o conteúdo:\n  - " + "\n  - ".join(erros))
    return dados


def compilar() -> tuple[str, dict]:
    """Caderno de casos: valida o conteúdo e devolve (html, dados)."""
    dados = _dados_validados()
    estilos = _ler("estilos.css")
    app = _ler("jogo.js")
    if re.search(r"</style", estilos, re.I):
        raise SystemExit("estilos.css não pode conter '</style'.")
    _checar_codigo("jogo.js", app)
    versao = {"edicao": EDICAO, "conteudo": versao_do_conteudo(dados)}
    trocas = {
        "ESTILOS": estilos,
        "DADOS": _json_para_script(dict(dados, versao=versao)),
        "APP": app,
        "ARTE": _webp(RAIZ / "bairro.webp"),
        "VERSAO": f"{EDICAO} · {versao['conteudo']}",
    }
    return _montar(_ler("tela.html"), MARCADORES_CASOS, trocas, "tela.html"), dados


def compilar_aventura(dados: dict | None = None) -> str:
    """Aventura: embute cenários, personagens e código em index.html."""
    dados = dados or _dados_validados()
    pasta = RAIZ / "aventura" / "assets"
    encontrados = sorted(p.stem for p in pasta.glob("*.webp"))
    if encontrados != sorted(ASSETS_AVENTURA):
        raise SystemExit(f"aventura/assets deve ter exatamente {sorted(ASSETS_AVENTURA)}; achei {encontrados}.")
    imagens = {nome: _webp(pasta / f"{nome}.webp") for nome in ASSETS_AVENTURA}
    jogo = _ler("aventura/jogo.js")
    _checar_codigo("aventura/jogo.js", jogo)
    trocas = {
        "ASSETS": _json_para_script(imagens),
        "GAME": jogo,
        "VERSAO": f"{EDICAO} · {versao_do_conteudo(dados)}",
    }
    return _montar(_ler("aventura/tela.html"), MARCADORES_AVENTURA, trocas, "aventura/tela.html")


def paginas() -> tuple[dict, dict]:
    """Devolve ({nome_do_arquivo: html}, dados) das páginas publicadas."""
    casos, dados = compilar()
    return {"index.html": compilar_aventura(dados), "casos.html": casos}, dados


def gravar(html: str, destino: Path) -> str:
    destino.parent.mkdir(parents=True, exist_ok=True)
    bruto = html.encode("utf-8")
    destino.write_bytes(bruto)
    return hashlib.sha256(bruto).hexdigest()


def main() -> int:
    saidas, dados = paginas()
    for nome, html in saidas.items():
        digest = gravar(html, RAIZ / nome)
        print(f"{nome} gerado: {len(html.encode('utf-8')) / 1024:.0f} KB · sha256 {digest[:16]}")
    print("Conteúdo: " + validar_conteudo.resumo(dados) + ".")
    return 0


if __name__ == "__main__":
    sys.exit(main())
