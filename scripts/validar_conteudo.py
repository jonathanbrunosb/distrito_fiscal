"""Valida a integridade de casos, fontes, trilhas e campanhas do Distrito Fiscal.

Uso (na raiz do projeto):
    python scripts/validar_conteudo.py

Sai com código 1 se houver erro. Usa somente a biblioteca padrão.
"""
from __future__ import annotations

import datetime as _dt
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

RAIZ = Path(__file__).resolve().parent.parent

# Edição de referência (02/12/2026). O conteúdo pode crescer, mas estes
# registros não podem desaparecer sem decisão editorial explícita.
CASOS_DA_EDICAO = [f"DF-{n:02d}" for n in range(1, 20)]
FONTES_DA_EDICAO = 49
TODO_O_DISTRITO = "Todo o distrito"

CAMPOS_LEGADOS = ("id", "trilha", "local", "titulo", "tema", "pergunta", "documento",
                  "pista", "opcoes", "correta", "explicacao", "fonte")
CAMPOS_TEXTO = ("trilha", "local", "titulo", "tema", "pergunta", "documento", "pista",
                "explicacao", "papel", "revisar", "competencia")
TIPOS = ("escolha", "multipla", "valor")
MODELOS_DOCUMENTO = ("etiqueta", "comprovante", "comanda", "extrato", "memoria", "ficha")
ROTULOS = ("Operação fictícia", "Hipótese de cálculo", "Texto ilustrativo", "Notícia",
           "Estimativa", "Norma vigente", "Regra com efeitos futuros")
PADRAO_ID = re.compile(r"^DF-\d{2,}$")
PADRAO_SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def carregar(raiz: Path = RAIZ) -> dict:
    """Lê os quatro arquivos de dados. Erros de leitura viram exceção."""
    dados = {}
    for nome in ("casos", "fontes", "trilhas", "campanhas"):
        caminho = Path(raiz) / f"{nome}.json"
        dados[nome] = json.loads(caminho.read_text(encoding="utf-8"))
    return dados


def tipo_do_caso(caso: dict) -> str:
    """Normaliza o contrato legado: lista = múltipla; opções vazias = valor."""
    if isinstance(caso.get("correta"), list):
        return "multipla"
    if not caso.get("opcoes"):
        return "valor"
    return "escolha"


def _inteiro(valor) -> bool:
    return isinstance(valor, int) and not isinstance(valor, bool)


def _texto(valor) -> bool:
    return isinstance(valor, str) and valor.strip() != ""


def _data_iso(valor) -> bool:
    try:
        _dt.date.fromisoformat(valor)
        return True
    except (TypeError, ValueError):
        return False


def _url_valida(url) -> bool:
    if not isinstance(url, str) or any(c.isspace() for c in url):
        return False
    partes = urlparse(url)
    return partes.scheme == "https" and "." in partes.netloc


def validar_fontes(fontes) -> list[str]:
    erros = []
    if not isinstance(fontes, list):
        return ["fontes.json: a raiz deve ser uma lista."]
    for pos, fonte in enumerate(fontes):
        rotulo = f"fontes.json[{pos}]"
        if not isinstance(fonte, dict):
            erros.append(f"{rotulo}: registro deve ser objeto.")
            continue
        if fonte.get("id") != pos:
            erros.append(f"{rotulo}: id {fonte.get('id')!r} difere da posição {pos}. "
                         "Os casos apontam para a posição; não reordene sem migrar.")
        for campo in ("nome", "grupo"):
            if not _texto(fonte.get(campo)):
                erros.append(f"{rotulo}: campo '{campo}' vazio ou ausente.")
        if not _url_valida(fonte.get("url")):
            erros.append(f"{rotulo}: URL inválida ({fonte.get('url')!r}). Use https://.")
        if not _data_iso(fonte.get("consulta")):
            erros.append(f"{rotulo}: data de consulta inválida ({fonte.get('consulta')!r}).")
    ids = [f.get("id") for f in fontes if isinstance(f, dict)]
    faltando = [i for i in range(FONTES_DA_EDICAO) if i not in ids]
    if faltando:
        erros.append(f"fontes.json: IDs da edição ausentes: {faltando}.")
    return erros


def validar_trilhas(trilhas) -> list[str]:
    erros = []
    if not isinstance(trilhas, list) or not trilhas:
        return ["trilhas.json: a raiz deve ser uma lista não vazia."]
    vistos_id, vistos_nome, ordens = set(), set(), set()
    for pos, trilha in enumerate(trilhas):
        rotulo = f"trilhas.json[{pos}]"
        if not isinstance(trilha, dict):
            erros.append(f"{rotulo}: registro deve ser objeto.")
            continue
        tid, nome = trilha.get("id"), trilha.get("nome")
        if not isinstance(tid, str) or not PADRAO_SLUG.match(tid):
            erros.append(f"{rotulo}: id {tid!r} deve ser minúsculo, sem acento, com hífens.")
        if tid == "todo":
            erros.append(f"{rotulo}: id 'todo' é reservado para '{TODO_O_DISTRITO}'.")
        if not _texto(nome) or nome == TODO_O_DISTRITO:
            erros.append(f"{rotulo}: nome inválido ({nome!r}).")
        if not _texto(trilha.get("descricao")):
            erros.append(f"{rotulo}: descrição vazia.")
        if not _inteiro(trilha.get("ordem")):
            erros.append(f"{rotulo}: ordem deve ser inteiro.")
        for valor, vistos, campo in ((tid, vistos_id, "id"), (nome, vistos_nome, "nome"),
                                     (trilha.get("ordem"), ordens, "ordem")):
            if valor in vistos:
                erros.append(f"{rotulo}: {campo} duplicado ({valor!r}).")
            vistos.add(valor)
    return erros


def validar_casos(casos, n_fontes: int, nomes_trilha: set) -> list[str]:
    erros = []
    if not isinstance(casos, list) or not casos:
        return ["casos.json: a raiz deve ser uma lista não vazia."]
    vistos = set()
    for pos, caso in enumerate(casos):
        if not isinstance(caso, dict):
            erros.append(f"casos.json[{pos}]: registro deve ser objeto.")
            continue
        cid = caso.get("id")
        rotulo = f"casos.json {cid or pos}"
        if not isinstance(cid, str) or not PADRAO_ID.match(cid):
            erros.append(f"{rotulo}: id deve seguir o padrão DF-00.")
        if cid in vistos:
            erros.append(f"{rotulo}: id duplicado.")
        vistos.add(cid)
        for campo in CAMPOS_LEGADOS:
            if campo not in caso:
                erros.append(f"{rotulo}: campo obrigatório '{campo}' ausente.")
        for campo in CAMPOS_TEXTO:
            if not _texto(caso.get(campo)):
                erros.append(f"{rotulo}: campo '{campo}' vazio ou ausente.")
        if caso.get("trilha") not in nomes_trilha:
            erros.append(f"{rotulo}: trilha {caso.get('trilha')!r} não existe em trilhas.json.")
        if caso.get("documento_modelo") not in MODELOS_DOCUMENTO:
            erros.append(f"{rotulo}: documento_modelo deve ser um de {MODELOS_DOCUMENTO}.")
        rotulos = caso.get("rotulos")
        if not isinstance(rotulos, list) or not rotulos or any(r not in ROTULOS for r in rotulos):
            erros.append(f"{rotulo}: rotulos deve listar valores de {ROTULOS}.")
        editorial = caso.get("editorial")
        if not isinstance(editorial, dict):
            erros.append(f"{rotulo}: bloco 'editorial' ausente.")
        else:
            if not _texto(editorial.get("status")):
                erros.append(f"{rotulo}: editorial.status vazio.")
            for campo in ("edicao", "consulta_fonte"):
                if not _data_iso(editorial.get(campo)):
                    erros.append(f"{rotulo}: editorial.{campo} deve ser data AAAA-MM-DD.")
            revisor = editorial.get("revisor")
            if revisor is not None and not _texto(revisor):
                erros.append(f"{rotulo}: editorial.revisor deve ser nome ou null.")

        fonte = caso.get("fonte")
        if not _inteiro(fonte) or not 0 <= fonte < n_fontes:
            erros.append(f"{rotulo}: fonte {fonte!r} fora do catálogo (0 a {n_fontes - 1}).")

        opcoes = caso.get("opcoes")
        if not isinstance(opcoes, list) or not all(_texto(o) for o in opcoes):
            erros.append(f"{rotulo}: opcoes deve ser lista de textos.")
            continue
        if len(set(opcoes)) != len(opcoes):
            erros.append(f"{rotulo}: opções repetidas.")
        derivado = tipo_do_caso(caso)
        declarado = caso.get("tipo", derivado)
        if declarado not in TIPOS:
            erros.append(f"{rotulo}: tipo {declarado!r} desconhecido.")
        elif declarado != derivado:
            erros.append(f"{rotulo}: tipo '{declarado}' contradiz o gabarito (equivale a '{derivado}').")
        correta = caso.get("correta")
        if derivado == "multipla":
            if not correta or not all(_inteiro(i) for i in correta):
                erros.append(f"{rotulo}: gabarito múltiplo deve ser lista de índices.")
            elif len(set(correta)) != len(correta):
                erros.append(f"{rotulo}: gabarito múltiplo com índice duplicado.")
            elif not all(0 <= i < len(opcoes) for i in correta):
                erros.append(f"{rotulo}: índice do gabarito fora das opções.")
            elif len(correta) >= len(opcoes):
                erros.append(f"{rotulo}: seleção múltipla precisa de ao menos uma opção incorreta.")
        elif derivado == "escolha":
            if len(opcoes) < 2:
                erros.append(f"{rotulo}: resposta única precisa de ao menos duas opções.")
            if not _inteiro(correta) or not 0 <= correta < len(opcoes):
                erros.append(f"{rotulo}: índice correto fora das opções.")
        else:
            if isinstance(correta, bool) or not isinstance(correta, (int, float)) or correta < 0:
                erros.append(f"{rotulo}: valor em reais deve ser número maior ou igual a zero.")
            elif round(correta * 100) != correta * 100:
                erros.append(f"{rotulo}: valor em reais com mais de duas casas decimais.")

    faltando = [cid for cid in CASOS_DA_EDICAO if cid not in vistos]
    if faltando:
        erros.append(f"casos.json: casos da edição ausentes: {faltando}.")
    return erros


def validar_campanhas(campanhas, ids_casos: set, slugs_trilha: set) -> list[str]:
    erros = []
    if not isinstance(campanhas, list):
        return ["campanhas.json: a raiz deve ser uma lista."]
    vistos = set()
    for pos, camp in enumerate(campanhas):
        rotulo = f"campanhas.json[{pos}]"
        if not isinstance(camp, dict):
            erros.append(f"{rotulo}: registro deve ser objeto.")
            continue
        cid = camp.get("id")
        if not isinstance(cid, str) or not PADRAO_SLUG.match(cid):
            erros.append(f"{rotulo}: id inválido ({cid!r}).")
        if cid in vistos or cid in slugs_trilha or cid == "todo":
            erros.append(f"{rotulo}: id {cid!r} repetido ou em conflito com uma trilha.")
        vistos.add(cid)
        for campo in ("nome", "lote", "resumo"):
            if not _texto(camp.get(campo)):
                erros.append(f"{rotulo}: campo '{campo}' vazio.")
        etapas = camp.get("etapas")
        if not isinstance(etapas, list) or len(etapas) < 2:
            erros.append(f"{rotulo}: a campanha precisa de ao menos duas etapas.")
            continue
        sequencia = []
        for n, etapa in enumerate(etapas):
            erot = f"{rotulo}.etapas[{n}]"
            if not isinstance(etapa, dict):
                erros.append(f"{erot}: etapa deve ser objeto.")
                continue
            sequencia.append(etapa.get("caso"))
            if etapa.get("caso") not in ids_casos:
                erros.append(f"{erot}: caso {etapa.get('caso')!r} não existe.")
            for campo in ("local", "papel", "missao"):
                if not _texto(etapa.get(campo)):
                    erros.append(f"{erot}: campo '{campo}' vazio.")
            ultimo = n == len(etapas) - 1
            destino = etapa.get("proximo_destino")
            if ultimo and destino is not None:
                erros.append(f"{erot}: a última etapa não tem próximo destino (use null).")
            if not ultimo and not _texto(destino):
                erros.append(f"{erot}: informe o próximo destino do lote.")
        if len(set(sequencia)) != len(sequencia):
            erros.append(f"{rotulo}: caso repetido na sequência.")
        conclusao = camp.get("conclusao")
        if not isinstance(conclusao, dict) or not _texto(conclusao.get("titulo")) \
                or not _texto(conclusao.get("sintese")) or not conclusao.get("pontos"):
            erros.append(f"{rotulo}: conclusão incompleta (titulo, pontos e sintese).")
        else:
            for ponto in conclusao["pontos"]:
                if not isinstance(ponto, dict) or not _texto(ponto.get("etapa")) or not _texto(ponto.get("texto")):
                    erros.append(f"{rotulo}: ponto da conclusão sem etapa ou texto.")
    return erros


def validar(dados: dict) -> list[str]:
    """Retorna a lista de erros; lista vazia significa conteúdo íntegro."""
    erros = validar_fontes(dados["fontes"])
    erros += validar_trilhas(dados["trilhas"])
    trilhas = [t for t in dados["trilhas"] if isinstance(t, dict)] if isinstance(dados["trilhas"], list) else []
    nomes = {t.get("nome") for t in trilhas}
    slugs = {t.get("id") for t in trilhas}
    n_fontes = len(dados["fontes"]) if isinstance(dados["fontes"], list) else 0
    erros += validar_casos(dados["casos"], n_fontes, nomes)
    casos = dados["casos"] if isinstance(dados["casos"], list) else []
    ids = {c.get("id") for c in casos if isinstance(c, dict)}
    usadas = {c.get("trilha") for c in casos if isinstance(c, dict)}
    for nome in sorted(n for n in nomes if n not in usadas):
        erros.append(f"trilhas.json: trilha '{nome}' não tem casos.")
    erros += validar_campanhas(dados["campanhas"], ids, slugs)
    return erros


def resumo(dados: dict) -> str:
    tipos = {}
    for caso in dados["casos"]:
        tipos[tipo_do_caso(caso)] = tipos.get(tipo_do_caso(caso), 0) + 1
    return (f"{len(dados['casos'])} casos ({tipos.get('escolha', 0)} de resposta única, "
            f"{tipos.get('multipla', 0)} de seleção múltipla, {tipos.get('valor', 0)} de cálculo), "
            f"{len(dados['trilhas'])} trilhas, {len(dados['campanhas'])} campanha(s), "
            f"{len(dados['fontes'])} fontes")


def main() -> int:
    try:
        dados = carregar()
    except (OSError, json.JSONDecodeError) as exc:
        print(f"ERRO ao ler os dados: {exc}", file=sys.stderr)
        return 1
    erros = validar(dados)
    if erros:
        print(f"Conteúdo com {len(erros)} problema(s):", file=sys.stderr)
        for erro in erros:
            print(f"  - {erro}", file=sys.stderr)
        return 1
    print("Conteúdo íntegro: " + resumo(dados) + ".")
    return 0


if __name__ == "__main__":
    sys.exit(main())
