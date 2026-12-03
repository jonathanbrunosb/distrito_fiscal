"""Testes de navegador do Distrito Fiscal (Playwright + Chromium).

Testa as duas páginas: index.html (aventura) e casos.html (caderno de casos).

Uso, na raiz do projeto, depois de python build.py:
    python -m pip install -r requirements-dev.txt
    python -m playwright install chromium
    python verificar.py                      # páginas da raiz
    python verificar.py --pasta dist         # exatamente o que será publicado

A variável CHROMIUM pode apontar para um Chromium já instalado.
Capturas de tela ficam em saidas-teste/ (ignorada pelo Git).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
import tempfile
import threading
import traceback
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

RAIZ = Path(__file__).resolve().parent
CASOS = json.loads((RAIZ / "casos.json").read_text(encoding="utf-8"))
TRILHAS = sorted(json.loads((RAIZ / "trilhas.json").read_text(encoding="utf-8")), key=lambda t: t["ordem"])
CAMPANHAS = json.loads((RAIZ / "campanhas.json").read_text(encoding="utf-8"))
POR_ID = {c["id"]: c for c in CASOS}
CHAVE = "distrito-fiscal-20261202-v1"
TOTAL = len(CASOS)
expect.set_options(timeout=7000)


def tipo(caso):
    if isinstance(caso["correta"], list):
        return "multipla"
    return "escolha" if caso["opcoes"] else "valor"


def reais(valor) -> str:
    centavos = round(valor * 100)
    inteiro = f"{centavos // 100:,}".replace(",", ".")
    return f"{inteiro},{centavos % 100:02d}"


class Execucao:
    def __init__(self, browser, url_arquivo, saida):
        self.browser = browser
        self.url = url_arquivo
        self.saida = saida
        self.aprovados = []

    def contexto(self, largura=1280, toque=False, **extra):
        opcoes = dict(viewport={"width": largura, "height": 900}, has_touch=toque, is_mobile=toque, locale="pt-BR")
        opcoes.update(extra)
        ctx = self.browser.new_context(**opcoes)
        pagina = ctx.new_page()
        pagina.erros = []
        pagina.on("pageerror", lambda e: pagina.erros.append(f"pageerror: {e}"))
        pagina.on("console", lambda m: m.type == "error" and pagina.erros.append(f"console: {m.text}"))
        pagina.toque = toque
        return ctx, pagina

    def cenario(self, nome, funcao):
        try:
            funcao()
        except Exception:
            print(f"FALHOU · {nome}", file=sys.stderr)
            raise
        self.aprovados.append(nome)
        print(f"ok · {nome}")


# ---------- Ações comuns ----------

def clicar(pagina, alvo):
    alvo.tap() if pagina.toque else alvo.click()


def sem_rolagem_horizontal(pagina, onde=""):
    largura = pagina.evaluate("[document.documentElement.scrollWidth, innerWidth]")
    assert largura[0] <= largura[1], f"rolagem horizontal {largura} em {onde or pagina.url}"


def sem_erros(pagina):
    assert not pagina.erros, pagina.erros


def foco_em(pagina, texto):
    try:
        pagina.wait_for_function(
            "t => document.activeElement && document.activeElement.textContent.trim() === t", arg=texto, timeout=5000)
    except Exception:
        ativo = pagina.evaluate("document.activeElement && document.activeElement.textContent.trim()")
        raise AssertionError(f"foco em {ativo!r}, esperado {texto!r}") from None


def abrir_documento(pagina, caso):
    resumo = pagina.locator("details.documento > summary")
    clicar(pagina, resumo)
    expect(pagina.locator("details.documento")).to_have_attribute("open", "")
    expect(pagina.locator(".doc-texto")).to_have_text(caso["pista"])


def responder(pagina, caso, valor=None):
    t = tipo(caso)
    if t == "multipla":
        caixas = pagina.locator(".controles input[type=checkbox]")
        for i in caso["correta"]:
            caixas.nth(i).check()
        clicar(pagina, pagina.get_by_role("button", name="Conferir seleção"))
    elif t == "escolha":
        clicar(pagina, pagina.locator(".opcoes button").nth(caso["correta"]))
    else:
        pagina.locator(".controles input[name=valor]").fill(valor or reais(caso["correta"]))
        clicar(pagina, pagina.get_by_role("button", name="Conferir valor"))


def confirmar_acerto(pagina, caso, selo="Resolvido de primeira"):
    expect(pagina.locator(".retorno h2")).to_have_text("✓ Caso resolvido")
    expect(pagina.locator(".retorno .selo").first).to_contain_text(selo)
    expect(pagina.locator(".retorno")).to_contain_text(caso["explicacao"])
    expect(pagina.locator(".retorno")).to_contain_text(caso["tema"])
    fonte = pagina.locator(".retorno .fonte a")
    assert fonte.get_attribute("href").startswith("https://")
    assert fonte.get_attribute("target") == "_blank"
    assert "noopener" in fonte.get_attribute("rel")
    foco_em(pagina, "✓ Caso resolvido")


def confirmar_erro(pagina, trecho, selo="Revisar evidência"):
    expect(pagina.locator(".retorno h2")).to_have_text("✗ Reabra a investigação")
    expect(pagina.locator(".retorno .resultado")).to_contain_text(trecho)
    expect(pagina.locator(".retorno .selo").first).to_contain_text(selo)
    foco_em(pagina, "✗ Reabra a investigação")


def tentar_de_novo(pagina):
    clicar(pagina, pagina.get_by_role("button", name="Tentar novamente"))
    expect(pagina.locator(".retorno")).to_be_empty()


def estado_salvo(pagina):
    return pagina.evaluate(f"JSON.parse(localStorage.getItem('{CHAVE}') || '{{}}')")


def ir(pagina, url, hash_=""):
    pagina.goto(url + hash_)
    expect(pagina.locator("main h1")).to_be_visible()


# ---------- Cenários ----------

def regras_puras(ex: Execucao):
    ctx, p = ex.contexto()
    ir(p, ex.url)
    casos_valor = {"270,00": 27000, "1.150,00": 115000, "1.150": 115000, "R$ 78,00": 7800, "R$78": 7800,
                   "0": 0, "0,00": 0, "270": 27000, " 1.234.567,89 ": 123456789, "78,5": 7850}
    for texto, centavos in casos_valor.items():
        r = p.evaluate("t => DistritoFiscal.interpretarValor(t)", texto)
        assert r == {"ok": True, "centavos": centavos}, (texto, r)
    for texto, motivo in {"": "vazio", "   ": "vazio", "abc": "formato", "270.00": "formato", "1,150.00": "formato",
                          "12,345": "formato", "-5": "formato", "1.15": "formato"}.items():
        r = p.evaluate("t => DistritoFiscal.interpretarValor(t)", texto)
        assert r == {"ok": False, "motivo": motivo}, (texto, r)
    conferir = lambda cid, resp: p.evaluate("([c, r]) => DistritoFiscal.conferir(c, r)", [POR_ID[cid], resp])
    assert conferir("DF-11", [2, 0])["ok"] is True
    assert conferir("DF-11", [0, 1, 2])["codigo"] == "indevida"
    assert conferir("DF-11", [0])["codigo"] == "incompleta"
    assert conferir("DF-11", [])["registrar"] is False
    assert conferir("DF-13", [0, 2])["ok"] is True
    assert conferir("DF-13", [0, 1, 2])["ok"] is False
    assert conferir("DF-13", [0, 2, 3])["ok"] is False
    assert conferir("DF-12", "270,00")["ok"] is True
    assert conferir("DF-12", "240,00")["ok"] is False
    assert conferir("DF-15", "1.150,00")["ok"] is True
    assert conferir("DF-15", "1,15")["ok"] is False
    assert conferir("DF-19", "78,00")["ok"] is True
    assert conferir("DF-19", "abc")["registrar"] is False
    zero = dict(POR_ID["DF-03"], correta=0)
    assert p.evaluate("c => DistritoFiscal.conferir(c, '0,00')", zero)["ok"] is True
    assert p.evaluate("DistritoFiscal.chave") == CHAVE
    sem_erros(p)
    ctx.close()


def historia_restaurante(ex: Execucao):
    """Celular: escolhe Restaurante, examina a comanda, marca, confere e segue."""
    ctx, p = ex.contexto(390, toque=True)
    ir(p, ex.url)
    clicar(p, p.get_by_role("link", name=re.compile("Explorar por setor")))
    foco_em(p, "Escolha um setor")
    restaurante = p.locator('a.trilha[href="#/trilha/restaurante"]')
    expect(restaurante).to_contain_text("3 casos")
    clicar(p, restaurante)
    expect(p.locator("main h1")).to_have_text("Restaurante")
    foco_em(p, "Restaurante")
    clicar(p, p.get_by_role("link", name=re.compile("Começar: DF-13")))
    caso = POR_ID["DF-13"]
    expect(p.locator("main h1")).to_have_text(caso["titulo"])
    expect(p.locator(".papel")).to_have_text("Seu papel: " + caso["papel"])
    abrir_documento(p, caso)
    expect(p.locator(".doc")).to_have_class(re.compile("doc-comanda"))
    # Fechar e reabrir o documento não apaga as marcações em andamento.
    caixas = p.locator(".controles input[type=checkbox]")
    caixas.nth(0).check()
    caixas.nth(2).check()
    clicar(p, p.locator("details.documento > summary"))
    clicar(p, p.locator("details.documento > summary"))
    assert caixas.nth(0).is_checked() and caixas.nth(2).is_checked()
    clicar(p, p.get_by_role("button", name="Conferir seleção"))
    confirmar_acerto(p, caso)
    sem_rolagem_horizontal(p, "feedback DF-13")
    clicar(p, p.get_by_role("link", name=re.compile("Próxima missão: DF-18")))
    expect(p.locator("main h1")).to_have_text(POR_ID["DF-18"]["titulo"])
    sem_erros(p)
    ctx.close()


def historia_lote_m17(ex: Execucao):
    """Fábrica → empório → restaurante com o mesmo lote; progresso compartilhado."""
    ctx, p = ex.contexto(390, toque=True)
    ir(p, ex.url)
    clicar(p, p.locator('a.trilha[href="#/trilha/fabrica"]'))
    clicar(p, p.locator('a.tile[data-caso="DF-11"]'))
    abrir_documento(p, POR_ID["DF-11"])
    expect(p.locator(".doc")).to_have_class(re.compile("doc-etiqueta"))
    responder(p, POR_ID["DF-11"])
    confirmar_acerto(p, POR_ID["DF-11"])
    clicar(p, p.get_by_role("link", name=re.compile("Seguir o lote M17 até: Empório")))
    painel = p.locator(".lote-painel")
    expect(painel).to_contain_text("etapa 2 de 3")
    expect(painel).to_contain_text("Papel atual: Caixa do empório")
    expect(painel).to_contain_text("Próximo destino: Restaurante")
    responder(p, POR_ID["DF-12"], "270,00")
    confirmar_acerto(p, POR_ID["DF-12"])
    clicar(p, p.get_by_role("link", name=re.compile("ao próximo destino: 3. Restaurante")))
    expect(p.locator(".lote-painel")).to_contain_text("Papel atual: Gerência do restaurante")
    responder(p, POR_ID["DF-13"])
    confirmar_acerto(p, POR_ID["DF-13"])
    clicar(p, p.get_by_role("link", name=re.compile("Ver o que mudou no percurso")))
    conclusao = p.locator(".conclusao")
    expect(conclusao).to_be_visible()
    for ponto in CAMPANHAS[0]["conclusao"]["pontos"]:
        expect(conclusao).to_contain_text(ponto["etapa"])
    expect(p.locator(".lote-painel")).to_contain_text("Lote M17 entregue")
    # Revisitar etapa concluída: errar agora não altera a primeira resolução.
    clicar(p, p.get_by_role("link", name="Revisitar etapa 1"))
    caixas = p.locator(".controles input[type=checkbox]")
    caixas.nth(1).check()
    clicar(p, p.get_by_role("button", name="Conferir seleção"))
    confirmar_erro(p, "não pertence", selo="Registro original mantido: Resolvido de primeira")
    # Mesmo ID nas trilhas setoriais, sem pontuação dupla.
    ir(p, ex.url, "#/trilha/restaurante")
    expect(p.locator('a.tile[data-caso="DF-13"] .estado')).to_have_text("✓ Resolvido de primeira")
    ir(p, ex.url, "#/trilha/loja-fisica")
    expect(p.locator('a.tile[data-caso="DF-12"] .estado')).to_have_text("✓ Resolvido de primeira")
    ir(p, ex.url, "#/caderno")
    expect(p.locator(".resumo")).to_contain_text(f"3/{TOTAL}")
    assert estado_salvo(p) == {"DF-11": "acerto", "DF-12": "acerto", "DF-13": "acerto"}
    sem_erros(p)
    ctx.close()

    # Percurso fora de ordem: etapa já resolvida é pulada ao oferecer a próxima.
    ctx, p = ex.contexto(1280)
    ir(p, ex.url, "#/caso/DF-12/loja-fisica")
    responder(p, POR_ID["DF-12"])
    confirmar_acerto(p, POR_ID["DF-12"])
    clicar(p, p.get_by_role("link", name=re.compile("Seguir o lote M17 até: Restaurante")))
    expect(p.locator(".lote-painel")).to_contain_text("etapa 3 de 3")
    ir(p, ex.url, "#/percurso/maracuja")
    expect(p.locator(".lote-painel")).to_contain_text("Papel atual: Expedição da fábrica")
    expect(p.locator(".lote-painel")).to_contain_text("Próximo destino do lote M17: Empório")
    expect(p.locator(".rota li").nth(1)).to_contain_text("Resolvido de primeira")
    clicar(p, p.get_by_role("link", name=re.compile("Continuar: etapa 1")))
    responder(p, POR_ID["DF-11"])
    confirmar_acerto(p, POR_ID["DF-11"])
    expect(p.get_by_role("link", name=re.compile("ao próximo destino: 3. Restaurante"))).to_be_visible()
    sem_erros(p)
    ctx.close()


def todos_os_casos(ex: Execucao, largura, toque, com_erros):
    """Percorre cada trilha pelos filtros e resolve todos os casos."""
    ctx, p = ex.contexto(largura, toque=toque)
    ir(p, ex.url)
    vistos = []
    for trilha in TRILHAS:
        ir(p, ex.url, "#/setores")
        clicar(p, p.locator(f'a.trilha[href="#/trilha/{trilha["id"]}"]'))
        esperados = [c["id"] for c in CASOS if c["trilha"] == trilha["nome"]]
        expect(p.locator("a.tile")).to_have_count(len(esperados))
        assert [p.locator("a.tile").nth(i).get_attribute("data-caso") for i in range(len(esperados))] == esperados
        for cid in esperados:
            caso = POR_ID[cid]
            clicar(p, p.locator(f'a.tile[data-caso="{cid}"]'))
            expect(p.locator("main h1")).to_have_text(caso["titulo"])
            foco_em(p, caso["titulo"])
            abrir_documento(p, caso)
            sem_rolagem_horizontal(p, cid)
            selo = "Resolvido de primeira"
            if com_erros and cid == "DF-01":
                clicar(p, p.locator(".opcoes button").nth(0))
                confirmar_erro(p, "não se sustenta")
                tentar_de_novo(p)
                selo = "Resolvido após revisão"
            if com_erros and cid == "DF-11":
                caixas = p.locator(".controles input[type=checkbox]")
                clicar(p, p.get_by_role("button", name="Conferir seleção"))
                expect(p.locator(".controles .erro-entrada")).to_have_text("Marque ao menos uma opção antes de conferir.")
                assert cid not in estado_salvo(p), "seleção vazia não pode registrar erro"
                for i in (0, 1, 2):
                    caixas.nth(i).check()
                clicar(p, p.get_by_role("button", name="Conferir seleção"))
                confirmar_erro(p, "não pertence ao conjunto")
                tentar_de_novo(p)
                p.locator(".controles input[type=checkbox]").nth(0).check()
                clicar(p, p.get_by_role("button", name="Conferir seleção"))
                confirmar_erro(p, "Seleção incompleta")
                tentar_de_novo(p)
                selo = "Resolvido após revisão"
            if com_erros and cid == "DF-12":
                campo = p.locator(".controles input[name=valor]")
                for entrada, msg in (("", "Digite um valor"), ("abc", "Não consegui ler"), ("270.00", "Não consegui ler")):
                    campo.fill(entrada)
                    clicar(p, p.get_by_role("button", name="Conferir valor"))
                    expect(p.locator(".controles .erro-entrada")).to_contain_text(msg)
                    assert campo.get_attribute("aria-invalid") == "true"
                    expect(p.locator(".retorno")).to_be_empty()
                    assert cid not in estado_salvo(p), "entrada ilegível não pode registrar erro"
                campo.fill("240,00")
                clicar(p, p.get_by_role("button", name="Conferir valor"))
                confirmar_erro(p, "R$ 240,00 não fecha")
                tentar_de_novo(p)
                selo = "Resolvido após revisão"
            variantes = {"DF-12": "270", "DF-15": "1.150,00", "DF-19": "R$ 78,00", "DF-03": "40,00"}
            responder(p, caso, variantes.get(cid))
            confirmar_acerto(p, caso, selo)
            pendentes = [x for x in esperados if x not in vistos and x != cid]
            if pendentes:
                expect(p.get_by_role("link", name=re.compile("Próxima missão"))).to_be_visible()
            vistos.append(cid)
            clicar(p, p.locator("a.voltar"))
            expect(p.locator("main h1")).to_have_text(trilha["nome"])
        expect(p.locator("main")).to_contain_text("Trilha concluída")
    assert sorted(vistos) == sorted(POR_ID)
    p.reload()
    ir(p, ex.url, "#/caderno")
    recuperados = 3 if com_erros else 0
    expect(p.locator(".resumo")).to_contain_text(f"{TOTAL}/{TOTAL}")
    expect(p.locator(".resumo li").nth(1)).to_contain_text(str(TOTAL - recuperados))
    expect(p.locator(".resumo li").nth(2)).to_contain_text(str(recuperados))
    salvo = estado_salvo(p)
    assert len(salvo) == TOTAL and all(v in ("acerto", "recuperado") for v in salvo.values())
    ir(p, ex.url, "#/trilha/todo")
    expect(p.locator("main")).to_contain_text(f"{TOTAL} de {TOTAL} casos resolvidos · {TOTAL - recuperados} de primeira")
    if com_erros:
        clicar(p, p.get_by_role("link", name="Revisar tropeços (3)"))
        expect(p.locator("a.tile")).to_have_count(3)
        ir(p, ex.url, "#/trilha/loja-fisica/revisar")
        expect(p.locator("a.tile")).to_have_count(2)
        # Apagar o progresso exige confirmação em dois passos.
        ir(p, ex.url, "#/caderno")
        clicar(p, p.get_by_role("button", name="Apagar progresso deste aparelho"))
        clicar(p, p.get_by_role("button", name="Cancelar"))
        expect(p.locator(".resumo")).to_contain_text(f"{TOTAL}/{TOTAL}")
        clicar(p, p.get_by_role("button", name="Apagar progresso deste aparelho"))
        clicar(p, p.get_by_role("button", name="Confirmar: apagar"))
        expect(p.locator(".resumo")).to_contain_text(f"0/{TOTAL}")
    sem_erros(p)
    ctx.close()


def armazenamento_bloqueado(ex: Execucao):
    ctx, p = ex.contexto(390, toque=True)
    p.add_init_script("""Object.defineProperty(window, 'localStorage', {
        configurable: true, get() { throw new DOMException('bloqueado', 'SecurityError'); } });""")
    ir(p, ex.url)
    expect(p.locator("#aviso")).to_contain_text("não permite salvar")
    ir(p, ex.url, "#/caso/DF-01")
    responder(p, POR_ID["DF-01"])
    confirmar_acerto(p, POR_ID["DF-01"])
    clicar(p, p.get_by_role("link", name="Abrir o caderno"))
    expect(p.locator(".resumo")).to_contain_text(f"1/{TOTAL}")
    sem_erros(p)
    ctx.close()


def dados_antigos_e_invalidos(ex: Execucao):
    ctx, p = ex.contexto()
    ir(p, ex.url)
    legado = {"DF-01": "acerto", "DF-05": "revisao", "DF-13": "recuperado", "DF-99": "acerto", "DF-02": "lixo", "x": "acerto"}
    p.evaluate("([k, v]) => localStorage.setItem(k, v)", [CHAVE, json.dumps(legado)])
    p.reload()
    ir(p, ex.url, "#/caderno")
    expect(p.locator(".resumo")).to_contain_text(f"2/{TOTAL}")
    expect(p.locator(".resumo li").nth(3)).to_contain_text("1")
    ir(p, ex.url, "#/caso/DF-05")
    expect(p.locator(".registro")).to_contain_text("Revisar evidência")
    responder(p, POR_ID["DF-05"])
    confirmar_acerto(p, POR_ID["DF-05"], "Resolvido após revisão")
    salvo = estado_salvo(p)
    assert salvo == {"DF-01": "acerto", "DF-05": "recuperado", "DF-13": "recuperado", "DF-99": "acerto"}, salvo

    for bruto in ("{{nao-json", "[1,2]", "null", '"texto"'):
        p.evaluate("k => localStorage.clear()", CHAVE)
        p.evaluate("([k, v]) => localStorage.setItem(k, v)", [CHAVE, bruto])
        p.reload()
        ir(p, ex.url, "#/caderno")
        expect(p.locator(".resumo")).to_contain_text(f"0/{TOTAL}")
    ir(p, ex.url, "#/caso/DF-16")
    responder(p, POR_ID["DF-16"])
    confirmar_acerto(p, POR_ID["DF-16"])
    assert estado_salvo(p) == {"DF-16": "acerto"}
    assert p.evaluate(f"localStorage.getItem('{CHAVE}:copia-invalida')") == '"texto"'
    sem_erros(p)
    ctx.close()


def sem_rede(ex: Execucao):
    ctx, p = ex.contexto(390, toque=True, offline=True)
    pedidos = []
    p.on("request", lambda r: pedidos.append(r.url))
    ir(p, ex.url)
    expect(p.locator("img.district")).to_be_visible()
    assert p.evaluate("document.querySelector('img.district').naturalWidth") > 0, "arte não carregou offline"
    ir(p, ex.url, "#/caso/DF-19")
    responder(p, POR_ID["DF-19"])
    confirmar_acerto(p, POR_ID["DF-19"])
    externos = [u for u in pedidos if not u.startswith(("file:", "data:"))]
    assert not externos, f"requisições externas: {externos}"
    sem_erros(p)
    ctx.close()


def http_subdiretorio(ex: Execucao, publicada: Path, prefixo: str):
    base = Path(tempfile.mkdtemp(prefix="df-http-"))
    try:
        pasta = base / prefixo.strip("/")
        pasta.mkdir(parents=True)
        for nome in ("index.html", "casos.html"):
            shutil.copy(publicada / nome, pasta / nome)
        class Silencioso(SimpleHTTPRequestHandler):
            def log_message(self, *args):
                pass
        manipulador = partial(Silencioso, directory=str(base))
        servidor = ThreadingHTTPServer(("127.0.0.1", 0), manipulador)
        threading.Thread(target=servidor.serve_forever, daemon=True).start()
        raiz = f"http://127.0.0.1:{servidor.server_address[1]}/{prefixo.strip('/')}/"
        url = raiz + "casos.html"
        try:
            ctx, p = ex.contexto(390, toque=True)
            respostas = []
            p.on("response", lambda r: respostas.append((r.status, r.url)))
            # A raiz do site abre a aventura; o link "Casos" leva ao caderno.
            p.goto(raiz)
            expect(p.locator("#quest")).to_have_text("Busque a encomenda na fábrica")
            clicar(p, p.locator("header a#casos"))
            expect(p.locator("main h1")).to_have_text("Distrito Fiscal")
            assert p.url.startswith(url), p.url
            clicar(p, p.locator('header nav a[href="index.html"]'))
            expect(p.locator("#quest")).to_be_visible()
            # Endereço antigo de caso, publicado na primeira edição, segue para o caderno.
            p.goto(raiz + "#/caso/DF-18/restaurante")
            expect(p.locator("main h1")).to_have_text(POR_ID["DF-18"]["titulo"])
            ir(p, url)
            clicar(p, p.locator('a.trilha[href="#/trilha/restaurante"]'))
            clicar(p, p.locator('a.tile[data-caso="DF-19"]'))
            responder(p, POR_ID["DF-19"], "78")
            confirmar_acerto(p, POR_ID["DF-19"])
            p.go_back()
            expect(p.locator("main h1")).to_have_text("Restaurante")
            expect(p.locator('a.tile[data-caso="DF-19"] .estado')).to_have_text("✓ Resolvido de primeira")
            p.reload()
            expect(p.locator('a.tile[data-caso="DF-19"] .estado')).to_have_text("✓ Resolvido de primeira")
            ir(p, url, "#/caso/DF-18/restaurante")
            expect(p.locator("main h1")).to_have_text(POR_ID["DF-18"]["titulo"])
            p.goto(url + "#app")  # âncora comum numa primeira carga mostra o início
            p.reload()
            expect(p.locator("main h1")).to_have_text("Distrito Fiscal")
            ir(p, url, "#/rota-inexistente")
            expect(p.locator("#aviso")).to_contain_text("Endereço não encontrado")
            ruins = [r for r in respostas if r[0] >= 400]
            assert not ruins, ruins
            assert all(u.startswith(raiz) for _, u in respostas), respostas
            sem_erros(p)
            ctx.close()
        finally:
            servidor.shutdown()
            servidor.server_close()
    finally:
        shutil.rmtree(base, ignore_errors=True)


def larguras_e_toque(ex: Execucao):
    # 640 e 320 px equivalem a uma janela de 1280 px com zoom de 200% e 400%.
    telas = ["", "#/setores", "#/trilha/todo", "#/percurso/maracuja", "#/caderno", "#/caso/DF-13/maracuja", "#/caso/DF-15"]
    for largura in (320, 360, 390, 640, 768, 1280):
        toque = largura < 700
        ctx, p = ex.contexto(largura, toque=toque)
        for tela in telas:
            ir(p, ex.url, tela)
            if "caso" in tela:
                clicar(p, p.locator("details.documento > summary"))
            sem_rolagem_horizontal(p, f"{tela or 'início'} @ {largura}px")
            if tela == "#/caso/DF-15":
                p.locator(".controles input[name=valor]").fill("1")
                clicar(p, p.get_by_role("button", name="Conferir valor"))
                sem_rolagem_horizontal(p, f"feedback @ {largura}px")
            if largura in (360, 1280) and tela in ("", "#/caso/DF-13/maracuja"):
                nome = "inicio" if not tela else "caso-DF-13"
                p.screenshot(path=str(ex.saida / f"{largura}px-{nome}.png"), full_page=True)
        if toque:
            ir(p, ex.url, "#/caso/DF-11")
            pequenos = p.evaluate("""() => [...document.querySelectorAll(
                'main button, main a.botao, main a.tile, main a.trilha, main a.escolha, main summary, main label.check, header nav a')]
                .filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent.trim())""")
            assert not pequenos, f"alvos de toque menores que 44 px: {pequenos}"
        sem_erros(p)
        ctx.close()


def teclado_e_acessibilidade(ex: Execucao):
    ctx, p = ex.contexto(1280)
    ir(p, ex.url)
    assert p.evaluate("document.documentElement.lang") == "pt-BR"
    for _ in range(40):
        p.keyboard.press("Tab")
        if p.evaluate("document.activeElement.getAttribute('href')") == "#/trilha/restaurante":
            break
    else:
        raise AssertionError("trilha Restaurante inalcançável pelo teclado")
    contorno = p.evaluate("getComputedStyle(document.activeElement).outlineStyle")
    assert contorno != "none", "foco do teclado sem contorno visível"
    p.keyboard.press("Enter")
    expect(p.locator("main h1")).to_have_text("Restaurante")
    foco_em(p, "Restaurante")
    for _ in range(20):
        p.keyboard.press("Tab")
        if p.evaluate("document.activeElement.dataset.caso") == "DF-13":
            break
    p.keyboard.press("Enter")
    foco_em(p, POR_ID["DF-13"]["titulo"])
    for _ in range(10):
        p.keyboard.press("Tab")
        if p.evaluate("document.activeElement.tagName") == "SUMMARY":
            break
    p.keyboard.press("Enter")
    expect(p.locator("details.documento")).to_have_attribute("open", "")
    marcadas = 0
    for _ in range(12):
        p.keyboard.press("Tab")
        if p.evaluate("document.activeElement.type") == "checkbox":
            texto = p.evaluate("document.activeElement.parentElement.textContent")
            if texto in (POR_ID["DF-13"]["opcoes"][0], POR_ID["DF-13"]["opcoes"][2]):
                p.keyboard.press("Space")
                marcadas += 1
        if p.evaluate("document.activeElement.textContent") == "Conferir seleção":
            break
    assert marcadas == 2
    p.keyboard.press("Enter")
    expect(p.locator(".retorno h2")).to_have_text("✓ Caso resolvido")
    foco_em(p, "✓ Caso resolvido")
    assert p.evaluate("!!document.querySelector('.retorno').closest('[aria-live]')"), "retorno sem aria-live"
    # Rótulos e textos alternativos em todas as telas.
    for tela in ("", "#/caso/DF-15", "#/caso/DF-11", "#/caderno", "#/percurso/maracuja"):
        ir(p, ex.url, tela)
        sem_rotulo = p.evaluate("[...document.querySelectorAll('input')].filter(i => !i.labels || !i.labels.length).length")
        assert sem_rotulo == 0, f"campo sem rótulo em {tela}"
        sem_alt = p.evaluate("[...document.querySelectorAll('img')].filter(i => !i.alt).length")
        assert sem_alt == 0
        sem_nome = p.evaluate("[...document.querySelectorAll('button, a')].filter(e => !e.textContent.trim() && !e.getAttribute('aria-label')).length")
        assert sem_nome == 0, f"controle sem nome em {tela}"
        assert p.locator("main h1").count() == 1
    ctx.close()

    ctx, p = ex.contexto(390, toque=True, reduced_motion="reduce")
    ir(p, ex.url)
    assert p.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    ir(p, ex.url, "#/caso/DF-01")
    clicar(p, p.locator("details.documento > summary"))
    assert p.evaluate("document.getAnimations().length") == 0
    sem_erros(p)
    ctx.close()


# ---------- Aventura (index.html) ----------

CHAVE_AVENTURA = "distrito-aventura-m17-v1"


def av_abrir(pagina, url):
    pagina.goto(url)
    expect(pagina.locator("#quest")).not_to_be_empty()
    expect(pagina.locator("button.target").first).to_be_visible()


def av_estado(pagina):
    return pagina.evaluate("({stage: game.stage, room: game.room, pack: game.pack, saldo: balance(), x})")


def av_usar(pagina, rotulo):
    """Toca no objeto, espera o personagem chegar e a ação acontecer."""
    alvo = pagina.locator("button.target", has_text=rotulo).first
    expect(alvo).to_be_visible()
    # Objeto fora da tela (câmera no celular): caminha na direção dele tocando no chão.
    for _ in range(8):
        campo, caixa = pagina.locator("#field").bounding_box(), alvo.bounding_box()
        centro = caixa["x"] + caixa["width"] / 2
        if campo["x"] + 4 <= centro <= campo["x"] + campo["width"] - 4:
            break
        borda = campo["x"] + (12 if centro < campo["x"] else campo["width"] - 12)
        y = campo["y"] + campo["height"] * 0.92
        pagina.touchscreen.tap(borda, y) if pagina.toque else pagina.mouse.click(borda, y)
        pagina.wait_for_function("destination === null", timeout=8000)
    clicar(pagina, alvo)
    pagina.wait_for_function("destination === null && pending === null", timeout=8000)


def av_fala(pagina, trecho):
    expect(pagina.locator("#speech")).to_contain_text(trecho)


def av_carteira(pagina, reais_):
    expect(pagina.locator("#cash")).to_have_text(re.compile(r"R\$\s" + re.escape(reais_)))


def aventura_pedido(ex: Execucao, largura, toque, preco):
    ctx, p = ex.contexto(largura, toque=toque)
    av_abrir(p, ex.aventura)
    expect(p.locator("#quest")).to_have_text("Busque a encomenda na fábrica")
    av_carteira(p, "30,00")
    av_fala(p, "fábrica")
    # Fora de ordem: empório e bistrô antes da fábrica dão indicações, sem cobrar nada.
    av_usar(p, "Empório")
    expect(p.locator("#flag")).to_have_text("Empório da Ponte")
    av_usar(p, "500 g")
    av_fala(p, "ficou com Clara na fábrica")
    av_usar(p, "Lia")
    av_fala(p, "Quando escolher a embalagem")
    av_usar(p, "Rua")
    av_usar(p, "Bistrô")
    av_usar(p, "Bancada")
    av_fala(p, "Preciso da polpa")
    assert av_estado(p)["stage"] == 0 and av_estado(p)["saldo"] == 30
    av_usar(p, "Rua")
    # Fábrica · missão da expedição: achar a caixa pelo lote, conferir a etiqueta,
    # reunir ficha técnica e tabela de nomenclatura (em qualquer ordem) e despachar na doca.
    av_usar(p, "Fábrica")
    av_usar(p, "Clara")
    av_fala(p, "traga a do M17")
    av_usar(p, "Doca")
    av_fala(p, "Nenhuma caixa sua")
    av_usar(p, "Lote M15")
    av_fala(p, "Não é o pedido do Bento")
    assert av_estado(p)["stage"] == 0
    av_usar(p, "Lote M17")
    expect(p.locator("#quest")).to_have_text("Leve a caixa M17 ao balcão da Clara")
    expect(p.locator("button.target", has_text="Lote M17")).to_have_count(0)
    expect(p.locator("#carry")).to_have_text("📦")
    av_usar(p, "Ficha técnica")
    av_fala(p, "Composição")
    av_usar(p, "Clara")
    av_fala(p, "Falta conferir a tabela de nomenclatura")
    expect(p.locator("#quest")).to_have_text("Traga a ficha técnica e a tabela de nomenclatura (1/2)")
    av_usar(p, "Doca")
    av_fala(p, "etiqueta completa")
    p.reload()  # retomada no meio da missão
    expect(p.locator("#flag")).to_have_text("Fábrica de polpas")
    expect(p.locator("#quest")).to_have_text("Traga a ficha técnica e a tabela de nomenclatura (1/2)")
    av_usar(p, "Tabela NCM")
    expect(p.locator("#quest")).to_have_text("Traga a ficha técnica e a tabela de nomenclatura (2/2)")
    av_usar(p, "Clara")
    av_fala(p, "completei a etiqueta")
    expect(p.locator("#quest")).to_have_text("Leve a caixa etiquetada à doca de expedição")
    av_usar(p, "Doca")
    expect(p.locator("#title")).to_have_text("Etiqueta do lote M17")
    expect(p.locator("#lines")).to_contain_text("ficha técnica")
    assert "receitafederal" in p.locator("#law").get_attribute("href")
    expect(p.locator("#caso")).to_have_attribute("href", "casos.html#/caso/DF-11/maracuja")
    clicar(p, p.locator("#close"))
    expect(p.locator("#quest")).to_have_text("Escolha a polpa no empório")
    av_carteira(p, "30,00")
    clicar(p, p.locator("#book"))  # o caderno guarda a etiqueta conferida
    expect(p.locator("#title")).to_have_text("Etiqueta do lote M17")
    clicar(p, p.locator("#close"))
    av_usar(p, "Rua")
    # Empório: trocar de embalagem antes de pagar é permitido.
    av_usar(p, "Empório")
    outra = "1 kg" if preco == 12 else "500 g"
    av_usar(p, outra)
    av_usar(p, "500 g" if preco == 12 else "1 kg")
    av_fala(p, f"R$ {preco}")
    av_carteira(p, "30,00")
    av_usar(p, "Lia")
    pago = preco - 2
    av_fala(p, "R$ 2 de desconto")
    av_carteira(p, f"{30 - pago},00")
    expect(p.locator("#quest")).to_have_text("Leve a polpa até o liquidificador do bistrô")
    # Pagamento único: voltar ao caixa mostra o recibo e não cobra de novo.
    av_usar(p, "Lia")
    modal = p.locator("#modal")
    expect(modal).to_be_visible()
    expect(p.locator("#title")).to_have_text("Nota do empório • M17")
    expect(p.locator("#lines")).to_contain_text(f"Total pago: R$ {pago},00")
    assert p.locator("#law").get_attribute("href").startswith("https://www.planalto.gov.br/")
    expect(p.locator("#caso")).to_have_attribute("href", "casos.html#/caso/DF-12/maracuja")
    clicar(p, p.locator("#close"))
    expect(modal).to_be_hidden()
    av_carteira(p, f"{30 - pago},00")
    # Retomada: recarregar mantém a etapa, a sala, a embalagem e a carteira.
    p.reload()
    expect(p.locator("#flag")).to_have_text("Empório da Ponte")
    assert av_estado(p) == dict(av_estado(p), stage=3, room="loja", pack=preco, saldo=30 - pago)
    # Bistrô: preparo em três pulsos, jarra, mesa.
    av_usar(p, "Rua")
    av_usar(p, "Bistrô")
    av_usar(p, "Bancada")
    expect(p.locator("#quest")).to_have_text("Bata o suco no liquidificador")
    for _ in range(3):
        av_usar(p, "Bater")
    av_fala(p, "Suco pronto")
    av_usar(p, "Pegar jarra")
    expect(p.locator("#quest")).to_have_text("Sirva o suco na mesa da janela")
    sem_rolagem_horizontal(p, f"aventura @ {largura}px")
    av_usar(p, "Mesa")
    expect(p.locator("#title")).to_have_text("Pedido entregue")
    expect(p.locator("#lines")).to_contain_text(f"Seu saldo final: R$ {30 - pago},00")
    expect(p.locator("#caso")).to_have_attribute("href", "casos.html#/caso/DF-13/maracuja")
    p.screenshot(path=str(ex.saida / f"aventura-{largura}px-entrega.png"))
    assert av_estado(p)["stage"] == 7
    # O link de estudo abre o caso correspondente no caderno.
    clicar(p, p.locator("#caso"))
    expect(p.locator("main h1")).to_have_text(POR_ID["DF-13"]["titulo"])
    expect(p.locator(".lote-painel")).to_contain_text("etapa 3 de 3")
    p.go_back()
    expect(p.locator("#title")).to_be_attached()
    p.wait_for_function("typeof game === 'object' && game.stage === 7")
    # Novo plantão zera o pedido e devolve a carteira de R$ 30.
    p.evaluate("panel('Pedido entregue', 'reaberto')")
    clicar(p, p.locator("#again"))
    expect(p.locator("#quest")).to_have_text("Busque a encomenda na fábrica")
    av_carteira(p, "30,00")
    assert av_estado(p)["room"] == "rua"
    sem_erros(p)
    ctx.close()


def aventura_troca(ex: Execucao):
    """Troca no empório: produto ao balcão, nota localizada no caderno, estorno e nova venda."""
    ctx, p = ex.contexto(390, toque=True)
    av_abrir(p, ex.aventura)
    p.evaluate("([k, v]) => localStorage.setItem(k, v)",
               [CHAVE_AVENTURA, '{"stage":3,"pack":12,"room":"loja","exp":4,"docs":0,"tr":0}'])
    p.reload()
    expect(p.locator("#flag")).to_have_text("Empório da Ponte")
    av_carteira(p, "20,00")
    av_usar(p, "500 g")
    av_fala(p, "Você já tem uma embalagem de 500 g paga")
    # Pegar a outra embalagem e sair da loja: ela volta à prateleira, nada é cobrado.
    av_usar(p, "1 kg")
    expect(p.locator("#quest")).to_have_text("Leve as duas embalagens ao caixa da Lia")
    av_usar(p, "Rua")
    av_fala(p, "devolveu a outra embalagem à prateleira")
    assert p.evaluate("game.tr") == 0
    av_carteira(p, "20,00")
    av_usar(p, "Empório")
    av_usar(p, "1 kg")
    av_usar(p, "Lia")
    av_fala(p, "Preciso da nota da compra")
    expect(p.locator("#quest")).to_have_text("Entregue à Lia a nota da compra (está no caderno)")
    av_carteira(p, "20,00")
    p.reload()  # retomada com a troca em andamento
    expect(p.locator("#quest")).to_have_text("Entregue à Lia a nota da compra (está no caderno)")
    # A nota está no caderno; dali o jogador a entrega.
    clicar(p, p.locator("#book"))
    expect(p.locator("#title")).to_have_text("Nota do empório • M17")
    entregar = p.locator("#entregar")
    expect(entregar).to_be_visible()
    clicar(p, entregar)
    expect(p.locator("#title")).to_have_text("Troca no empório • M17")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("Estorno na carteira: + R$ 10,00")
    expect(linhas).to_contain_text("R$ 20,00 − R$ 2,00 de desconto = R$ 18,00")
    expect(linhas).to_contain_text("art. 12, § 7º")
    expect(linhas).to_contain_text("art. 47, § 8º")
    expect(p.locator("#law")).to_contain_text("arts. 12, 17 e 47")
    expect(entregar).to_be_hidden()
    clicar(p, p.locator("#close"))
    av_carteira(p, "12,00")
    av_fala(p, "Você pagou a diferença de R$ 8,00")
    # Pagamento único e troca única: voltar ao caixa mostra a nota, sem nova cobrança.
    av_usar(p, "Lia")
    expect(p.locator("#title")).to_have_text("Troca no empório • M17")
    clicar(p, p.locator("#close"))
    av_carteira(p, "12,00")
    av_usar(p, "500 g")
    av_fala(p, "A troca já está registrada")
    p.reload()
    av_carteira(p, "12,00")
    assert p.evaluate("[game.pack, game.tr]") == [20, 4]
    # O pedido segue normalmente até a entrega.
    av_usar(p, "Rua")
    av_usar(p, "Bistrô")
    av_usar(p, "Bancada")
    for _ in range(3):
        av_usar(p, "Bater")
    av_usar(p, "Pegar jarra")
    av_usar(p, "Mesa")
    expect(p.locator("#lines")).to_contain_text("Seu saldo final: R$ 12,00")
    sem_rolagem_horizontal(p, "troca")
    sem_erros(p)
    ctx.close()

    # Sentido inverso (1 kg → 500 g): a diferença volta para a carteira.
    ctx, p = ex.contexto(1280)
    av_abrir(p, ex.aventura)
    p.evaluate("([k, v]) => localStorage.setItem(k, v)",
               [CHAVE_AVENTURA, '{"stage":3,"pack":20,"room":"loja","exp":4,"docs":0,"tr":0}'])
    p.reload()
    av_carteira(p, "12,00")
    av_usar(p, "500 g")
    av_usar(p, "Lia")
    clicar(p, p.locator("#book"))
    clicar(p, p.locator("#entregar"))
    expect(p.locator("#lines")).to_contain_text("Estorno na carteira: + R$ 18,00")
    clicar(p, p.locator("#close"))
    av_carteira(p, "20,00")
    av_fala(p, "Devolvi a diferença de R$ 8,00")
    sem_erros(p)
    ctx.close()


def aventura_devolucao(ex: Execucao):
    """Devolução entre empresas pelo art. 57: nota do empório, estorno na fábrica, estorno no empório, arquivo."""
    ctx, p = ex.contexto(390, toque=True)
    av_abrir(p, ex.aventura)
    # Antes de pegar a guia, a caixa avariada não aparece.
    av_usar(p, "Empório")
    expect(p.locator("button.target", has_text="Caixa avariada")).to_have_count(0)
    p.evaluate("([k, v]) => localStorage.setItem(k, v)",
               [CHAVE_AVENTURA, '{"stage":1,"pack":0,"room":"rua","exp":4,"docs":0,"tr":0,"dv":0}'])
    p.reload()
    av_usar(p, "Empório")
    av_fala(p, "uma caixa da fábrica chegou avariada")
    av_usar(p, "Caixa avariada")
    av_fala(p, "a nota de devolução sai daqui")
    expect(p.locator("#carry")).to_contain_text("📦")
    # Fora de ordem: a fábrica não recebe sem a nota de devolução.
    av_usar(p, "Rua")
    av_usar(p, "Fábrica")
    av_usar(p, "Clara")
    av_fala(p, "Sem a nota de devolução eu não recebo")
    assert p.evaluate("game.dv") == 1
    av_usar(p, "Rua")
    av_usar(p, "Empório")
    # 1. O empório, adquirente que emite documento fiscal, emite a nota de devolução.
    av_usar(p, "Lia")
    expect(p.locator("#title")).to_have_text("Nota de devolução • M14")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("Emitente: Empório da Ponte")
    expect(linhas).to_contain_text("Valor: R$ 80,00")
    expect(linhas).to_contain_text("art. 57, § 6º, I")
    expect(p.locator("#law")).to_have_attribute("href", "https://cgibs.gov.br/regulamentos")
    expect(p.locator("#caso")).to_have_attribute("href", "casos.html#/caso/DF-14/fabrica")
    clicar(p, p.locator("#close"))
    expect(p.locator("#carry")).to_contain_text("📄")
    # 2. A fábrica recebe e estorna o débito ainda não extinto.
    av_usar(p, "Rua")
    av_usar(p, "Fábrica")
    av_usar(p, "Clara")
    expect(p.locator("#title")).to_have_text("Devolução recebida • fábrica")
    expect(p.locator("#lines")).to_contain_text("ainda não tinha sido extinto, então é estornado (art. 57, § 2º, II, a)")
    expect(p.locator("#lines")).to_contain_text("o crédito só é apropriado quando o débito do fornecedor é extinto")
    clicar(p, p.locator("#close"))
    p.reload()  # retomada com o comprovante na mão
    expect(p.locator("#flag")).to_have_text("Fábrica de polpas")
    assert p.evaluate("game.dv") == 3
    # 3. O empório estorna o crédito apropriado e ainda não usado; 4. arquiva os documentos.
    av_usar(p, "Rua")
    av_usar(p, "Empório")
    expect(p.locator("button.target", has_text="Arquivo de notas")).to_have_count(0)
    av_usar(p, "Lia")
    av_fala(p, "ainda estava a apropriar, e ele é estornado")
    av_usar(p, "Arquivo de notas")
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M14")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("Empório (comprou): crédito ainda a apropriar → estornado")
    expect(linhas).to_contain_text("Fábrica (vendeu): débito ainda não extinto → estornado")
    expect(linhas).to_contain_text("se o crédito já foi usado, um débito no mesmo valor")
    expect(linhas).to_contain_text("art. 47, § 8º")
    clicar(p, p.locator("#close"))
    assert p.evaluate("[game.dv, game.stage]") == [5, 1]
    expect(p.locator("button.target", has_text="Arquivo de notas")).to_have_count(0)
    av_carteira(p, "30,00")  # o dinheiro é do empório, não do jogador
    # O caderno dá acesso ao resumo e ao caso de estudo.
    clicar(p, p.locator("#book"))
    expect(p.locator("#title")).to_have_text("Etiqueta do lote M17")
    clicar(p, p.locator("#outra"))
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M14")
    clicar(p, p.locator("#caso"))
    expect(p.locator("main h1")).to_have_text(POR_ID["DF-14"]["titulo"])
    p.go_back()
    p.wait_for_function("typeof game === 'object' && game.dv === 5")
    # O pedido principal continua: compra no mesmo empório.
    av_usar(p, "500 g")
    expect(p.locator("#quest")).to_have_text("Leve sua compra ao caixa")
    av_usar(p, "Lia")
    av_carteira(p, "20,00")
    sem_rolagem_horizontal(p, "devolução")
    sem_erros(p)
    ctx.close()

    # Save da versão anterior (campo "dev") é migrado.
    ctx, p = ex.contexto()
    av_abrir(p, ex.aventura)
    p.evaluate("([k, v]) => localStorage.setItem(k, v)",
               [CHAVE_AVENTURA, '{"stage":1,"pack":0,"room":"loja","exp":4,"docs":0,"tr":0,"dev":2}'])
    p.reload()
    assert p.evaluate("game.dv") == 3
    av_usar(p, "Lia")
    av_fala(p, "ajusto a apuração do empório")
    sem_erros(p)
    ctx.close()


def aventura_devolucao_credito_usado(ex: Execucao):
    """Variante M16 (art. 57, § 2º, I, c; II, c, 1; § 4º, II): crédito já usado vira débito no mesmo valor."""
    ctx, p = ex.contexto(390, toque=True)
    av_abrir(p, ex.aventura)
    # Enquanto a M14 não termina, a caixa M16 não aparece.
    p.evaluate("([k, v]) => localStorage.setItem(k, v)",
               [CHAVE_AVENTURA, '{"stage":1,"pack":0,"room":"loja","exp":4,"docs":0,"tr":0,"dv":4,"du":0}'])
    p.reload()
    expect(p.locator("button.target", has_text="Caixa M16 avariada")).to_have_count(0)
    av_usar(p, "Arquivo de notas")
    clicar(p, p.locator("#close"))
    expect(p.locator("button.target", has_text="Caixa M16 avariada")).to_have_count(1)
    av_usar(p, "Caixa M16 avariada")
    av_fala(p, "Dessa compra o crédito já foi usado")
    av_usar(p, "Lia")
    expect(p.locator("#title")).to_have_text("Nota de devolução • M16")
    expect(p.locator("#lines")).to_contain_text("Valor: R$ 120,00 (15 embalagens × R$ 8,00)")
    expect(p.locator("#caso")).to_have_attribute("href", "casos.html#/caso/DF-04/financas-energia")
    clicar(p, p.locator("#close"))
    av_usar(p, "Rua")
    av_usar(p, "Fábrica")
    av_usar(p, "Clara")
    expect(p.locator("#title")).to_have_text("Devolução recebida • fábrica")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("já tinha sido extinto no recolhimento na liquidação financeira (split payment)")
    expect(linhas).to_contain_text("em até 3 dias úteis contados da extinção (art. 57, § 2º, II, c, 1, e § 4º, II)")
    clicar(p, p.locator("#close"))
    p.reload()
    assert p.evaluate("[game.dv, game.du]") == [5, 3]
    av_usar(p, "Rua")
    av_usar(p, "Empório")
    av_usar(p, "Lia")
    av_fala(p, "a devolução gera um débito no mesmo valor na apuração do empório")
    av_usar(p, "Arquivo de notas")
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M16")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("Empório (comprou): crédito já apropriado e usado → débito no mesmo valor")
    expect(linhas).to_contain_text("Compare com o M14")
    clicar(p, p.locator("#close"))
    expect(p.locator("button.target", has_text="Arquivo de notas")).to_have_count(0)
    expect(p.locator("button.target", has_text="Caixa M16 avariada")).to_have_count(0)
    expect(p.locator("button.target", has_text="Caixa M18 avariada")).to_have_count(1)  # próxima variante
    av_carteira(p, "30,00")
    # O caderno dá acesso às duas devoluções.
    clicar(p, p.locator("#book"))
    expect(p.locator("#outra")).to_be_visible()
    clicar(p, p.locator("#outra2"))
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M16")
    clicar(p, p.locator("#close"))
    sem_rolagem_horizontal(p, "devolução M16")
    sem_erros(p)
    ctx.close()


def aventura_devolucao_compensacao(ex: Execucao):
    """Variante M18 (art. 57, § 2º, I, b; II, b, 2; § 5º; art. 54): débito extinto por compensação."""
    ctx, p = ex.contexto(390, toque=True)
    av_abrir(p, ex.aventura)
    p.evaluate("([k, v]) => localStorage.setItem(k, v)",
               [CHAVE_AVENTURA, '{"stage":1,"pack":0,"room":"loja","exp":4,"docs":0,"tr":0,"dv":5,"du":4,"dw":0}'])
    p.reload()
    expect(p.locator("button.target", has_text="Caixa M18 avariada")).to_have_count(0)
    av_usar(p, "Arquivo de notas")
    clicar(p, p.locator("#close"))
    av_usar(p, "Caixa M18 avariada")
    av_fala(p, "o crédito já foi apropriado, mas ainda não foi usado")
    av_usar(p, "Lia")
    expect(p.locator("#title")).to_have_text("Nota de devolução • M18")
    expect(p.locator("#lines")).to_contain_text("Valor: R$ 96,00 (12 embalagens × R$ 8,00)")
    expect(p.locator("#caso")).to_have_attribute("href", "casos.html#/caso/DF-15/fabrica")
    clicar(p, p.locator("#close"))
    av_usar(p, "Rua")
    av_usar(p, "Fábrica")
    av_usar(p, "Clara")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("foi extinto por compensação com créditos da própria fábrica")
    expect(linhas).to_contain_text("(art. 57, § 2º, II, b, 2, e § 5º)")
    expect(linhas).to_contain_text("5 anos depois do período em que ele foi apropriado (art. 54)")
    clicar(p, p.locator("#close"))
    p.reload()
    assert p.evaluate("[game.du, game.dw]") == [5, 3]
    av_usar(p, "Rua")
    av_usar(p, "Empório")
    av_usar(p, "Lia")
    av_fala(p, "ainda não tinha sido usado, então ele é estornado")
    av_usar(p, "Arquivo de notas")
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M18")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("Fábrica (vendeu): débito extinto por compensação → crédito restabelecido, com a data original")
    expect(linhas).to_contain_text("no M16 foi extinto no split payment")
    clicar(p, p.locator("#close"))
    expect(p.locator("button.target", has_text="Caixa M18 avariada")).to_have_count(0)
    expect(p.locator("button.target", has_text="Caixa M20 avariada")).to_have_count(1)  # próxima variante
    expect(p.locator("button.target", has_text="Arquivo de notas")).to_have_count(0)
    av_carteira(p, "30,00")
    clicar(p, p.locator("#book"))
    for botao in ("#outra", "#outra2", "#outra3"):
        expect(p.locator(botao)).to_be_visible()
    clicar(p, p.locator("#outra3"))
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M18")
    clicar(p, p.locator("#close"))
    sem_erros(p)
    ctx.close()


def aventura_devolucao_pagamento(ex: Execucao):
    """Variante M20 (art. 57, § 2º, I, b; II, b, 3): débito extinto por pagamento, fábrica apropria crédito."""
    ctx, p = ex.contexto(390, toque=True)
    av_abrir(p, ex.aventura)
    p.evaluate("([k, v]) => localStorage.setItem(k, v)",
               [CHAVE_AVENTURA, '{"stage":1,"pack":0,"room":"loja","exp":4,"docs":0,"tr":0,"dv":5,"du":5,"dw":5,"dx":0}'])
    p.reload()
    av_usar(p, "Caixa M20 avariada")
    av_fala(p, "o crédito já foi apropriado, mas ainda não foi usado")
    av_usar(p, "Lia")
    expect(p.locator("#title")).to_have_text("Nota de devolução • M20")
    expect(p.locator("#lines")).to_contain_text("Valor: R$ 64,00 (8 embalagens × R$ 8,00)")
    clicar(p, p.locator("#close"))
    av_usar(p, "Rua")
    av_usar(p, "Fábrica")
    av_usar(p, "Clara")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("foi extinto por pagamento da própria fábrica")
    expect(linhas).to_contain_text("a fábrica apropria um crédito (art. 57, § 2º, II, b, 3)")
    expect(linhas).to_contain_text("É uma apropriação, não um restabelecimento")
    clicar(p, p.locator("#close"))
    p.reload()
    assert p.evaluate("[game.dw, game.dx]") == [5, 3]
    av_usar(p, "Rua")
    av_usar(p, "Empório")
    av_usar(p, "Lia")
    av_fala(p, "ainda não tinha sido usado, então ele é estornado")
    av_usar(p, "Arquivo de notas")
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M20")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("Fábrica (vendeu): débito extinto por pagamento → apropria crédito")
    expect(linhas).to_contain_text("Compare com o M18")
    clicar(p, p.locator("#close"))
    expect(p.locator("button.target", has_text="Caixa M20 avariada")).to_have_count(0)
    expect(p.locator("button.target", has_text="Caixa M22 avariada")).to_have_count(1)  # próxima variante
    av_carteira(p, "30,00")
    clicar(p, p.locator("#book"))
    for botao in ("#outra", "#outra2", "#outra3", "#outra4"):
        expect(p.locator(botao)).to_be_visible()
    clicar(p, p.locator("#outra4"))
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M20")
    clicar(p, p.locator("#close"))
    sem_erros(p)
    ctx.close()


def aventura_devolucao_adquirente(ex: Execucao):
    """Variante M22 (art. 26, IV; art. 36; art. 487, I, b): débito recolhido pelo adquirente, crédito já usado."""
    ctx, p = ex.contexto(390, toque=True)
    av_abrir(p, ex.aventura)
    p.evaluate("([k, v]) => localStorage.setItem(k, v)",
               [CHAVE_AVENTURA, '{"stage":1,"pack":0,"room":"loja","exp":4,"docs":0,"tr":0,"dv":5,"du":5,"dw":5,"dx":5,"dy":0}'])
    p.reload()
    av_usar(p, "Caixa M22 avariada")
    av_fala(p, "o próprio empório recolheu o IBS da operação")
    av_usar(p, "Lia")
    expect(p.locator("#title")).to_have_text("Nota de devolução • M22")
    expect(p.locator("#lines")).to_contain_text("Valor: R$ 48,00 (6 embalagens × R$ 8,00)")
    expect(p.locator("#caso")).to_have_attribute("href", "casos.html#/caso/DF-04/financas-energia")
    clicar(p, p.locator("#close"))
    av_usar(p, "Rua")
    av_usar(p, "Fábrica")
    av_usar(p, "Clara")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("pagou por um meio sem split payment (regulamento do IBS, art. 26, IV, e art. 36)")
    expect(linhas).to_contain_text("registra um crédito a apropriar, apropriado à medida que o débito novo do empório for extinto (art. 487, I, b)")
    clicar(p, p.locator("#close"))
    p.reload()
    assert p.evaluate("[game.dx, game.dy]") == [5, 3]
    av_usar(p, "Rua")
    av_usar(p, "Empório")
    av_usar(p, "Lia")
    av_fala(p, "a devolução gera um débito no mesmo valor na apuração do empório")
    av_usar(p, "Arquivo de notas")
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M22")
    linhas = p.locator("#lines")
    expect(linhas).to_contain_text("Fábrica (vendeu): débito recolhido pelo empório → crédito a apropriar")
    expect(linhas).to_contain_text("Compare com o M16")
    clicar(p, p.locator("#close"))
    expect(p.locator("button.target", has_text="avariada")).to_have_count(0)
    av_carteira(p, "30,00")
    clicar(p, p.locator("#book"))
    for botao in ("#outra", "#outra2", "#outra3", "#outra4", "#outra5"):
        expect(p.locator(botao)).to_be_visible()
    clicar(p, p.locator("#outra5"))
    expect(p.locator("#title")).to_have_text("Devolução ao fornecedor • M22")
    clicar(p, p.locator("#close"))
    sem_erros(p)
    ctx.close()


def aventura_modo_guiado(ex: Execucao):
    """Modo guiado: pedido inteiro com "Próximo passo", marcador, seta, falas automáticas, emblemas e som."""
    ctx, p = ex.contexto(390, toque=True)
    av_abrir(p, ex.aventura)
    guia = p.locator("#guia")
    expect(guia).to_have_text("Próximo passo ▶")
    expect(p.locator("#nivel")).to_contain_text("0/9")
    # No celular, a porta da fábrica começa fora da vista: a seta aponta para ela.
    expect(p.locator("#seta")).to_be_visible()
    expect(p.locator("#seta")).to_contain_text("Fábrica")
    expect(p.locator(".marcador")).to_have_count(1)
    # Um toque atravessa a porta sozinho e vai até a caixa M17; no caminho, a Clara puxa conversa.
    clicar(p, guia)
    p.wait_for_function("document.getElementById('speaker').textContent.startsWith('Clara')", timeout=15000)
    p.wait_for_function("destination === null && pending === null && game.exp === 1", timeout=15000)
    expect(p.locator("#balao")).to_be_visible()
    expect(p.locator("#balao")).to_contain_text("Achou!")
    toques = 1
    viu_escolha = viu_painel = False
    while p.evaluate("game.stage") < 7 and toques < 25:
        toques += 1
        if p.evaluate("document.getElementById('modal').open"):
            if not viu_painel:  # etiqueta da doca: fundamento recolhido, emblema e nível
                viu_painel = True
                expect(p.locator("#title")).to_have_text("Etiqueta do lote M17")
                expect(p.locator("#lines")).to_have_class(re.compile("recolhido"))
                mais = p.locator("#mais")
                expect(mais).to_be_visible()
                clicar(p, mais)
                expect(mais).to_have_attribute("aria-expanded", "true")
                expect(p.locator("#lines")).not_to_have_class(re.compile("recolhido"))
                expect(p.locator("#toast")).to_contain_text("NCM conferida")
                expect(p.locator("#nivel")).to_contain_text("1/9")
            clicar(p, p.locator("#close"))
            continue
        if p.evaluate("alvo().escolha && game.room === 'loja'"):
            viu_escolha = True
            expect(p.locator(".marcador")).to_have_count(2)  # as duas embalagens marcadas
            av_usar(p, "500 g")
            continue
        clicar(p, guia)
        p.wait_for_function("destination === null && pending === null", timeout=15000)
    assert viu_escolha and viu_painel
    assert p.evaluate("game.stage") == 7, "pedido não concluído pelo modo guiado"
    assert toques <= 17, f"pedido principal levou {toques} toques"
    av_carteira(p, "20,00")
    expect(p.locator("#nivel")).to_contain_text("3/9 · Assistente fiscal")
    # Mochila lista os emblemas; a coleção sobrevive a um novo plantão.
    clicar(p, p.locator("#close"))
    clicar(p, p.locator("#bag"))
    expect(p.locator("#lines")).to_contain_text("✓ Suco da casa")
    clicar(p, p.locator("#close"))
    p.evaluate("panel('Pedido entregue', 'reaberto')")
    clicar(p, p.locator("#again"))
    expect(p.locator("#nivel")).to_contain_text("3/9")
    # Andar por conta própria cancela o guia.
    clicar(p, guia)
    caixa = p.locator("#field").bounding_box()
    p.touchscreen.tap(caixa["x"] + caixa["width"] * 0.8, caixa["y"] + caixa["height"] * 0.9)
    assert p.evaluate("guiando") is False
    # Som: desliga, lembra depois de recarregar.
    som = p.locator("#som")
    expect(som).to_have_attribute("aria-pressed", "true")
    clicar(p, som)
    expect(som).to_have_attribute("aria-pressed", "false")
    p.reload()
    expect(p.locator("#som")).to_have_attribute("aria-label", "Som desligado")
    sem_rolagem_horizontal(p, "modo guiado")
    sem_erros(p)
    ctx.close()


def aventura_controles(ex: Execucao):
    ctx, p = ex.contexto(1280)
    av_abrir(p, ex.aventura)
    # Tab até a porta da fábrica e Enter.
    for _ in range(20):
        p.keyboard.press("Tab")
        if p.evaluate("document.activeElement.classList.contains('target') && document.activeElement.textContent") == "Fábrica":
            break
    else:
        raise AssertionError("porta da fábrica inalcançável pelo teclado")
    assert p.evaluate("getComputedStyle(document.activeElement).outlineStyle") != "none", "foco sem contorno"
    p.keyboard.press("Enter")
    p.wait_for_function("game.room === 'fabrica' && destination === null")
    # Setas movem; E interage com o objeto mais próximo.
    # Espera por posição, não por tempo: a velocidade por quadro varia entre máquinas.
    p.keyboard.down("ArrowRight")
    p.wait_for_function("x > 20", timeout=5000)
    p.keyboard.up("ArrowRight")
    assert 20 < av_estado(p)["x"] < 34, f"posição inesperada: {av_estado(p)['x']}"
    p.keyboard.press("e")  # perto da Clara (x=28): E conversa com ela
    p.wait_for_function("destination === null && pending === null")
    expect(p.locator("#speaker")).to_have_text("Clara • expedição")
    p.keyboard.down("ArrowRight")
    p.wait_for_function("x > 55")
    p.keyboard.up("ArrowRight")
    assert av_estado(p)["x"] < 67, f"posição inesperada: {av_estado(p)['x']}"
    p.keyboard.press("e")  # perto da caixa M17 (x=60): E pega a caixa
    p.wait_for_function("destination === null && pending === null")
    assert p.evaluate("game.exp") == 1, "E não pegou a caixa do lote M17"
    # Mochila e caderno abrem e fecham com Esc.
    clicar(p, p.locator("#bag"))
    expect(p.locator("#lines")).to_contain_text("Caixa do lote M17")
    p.keyboard.press("Escape")
    expect(p.locator("#modal")).to_be_hidden()
    sem_erros(p)
    ctx.close()

    ctx, p = ex.contexto(390, toque=True)
    av_abrir(p, ex.aventura)
    caixa = p.locator("#field").bounding_box()
    x0 = av_estado(p)["x"]
    p.touchscreen.tap(caixa["x"] + caixa["width"] * 0.9, caixa["y"] + caixa["height"] * 0.9)
    p.wait_for_function("destination === null")
    assert av_estado(p)["x"] > x0 + 3, "toque no chão não moveu o personagem"
    # Botões ◀ ▶ funcionam com toque contínuo.
    x1 = av_estado(p)["x"]
    caixa = p.locator("#left").bounding_box()
    p.mouse.move(caixa["x"] + 10, caixa["y"] + 10)
    p.mouse.down()
    p.wait_for_timeout(500)
    p.mouse.up()
    assert av_estado(p)["x"] < x1 - 3, "botão ◀ não moveu o personagem"
    sem_erros(p)
    ctx.close()


def aventura_armazenamento(ex: Execucao):
    ctx, p = ex.contexto(390, toque=True)
    p.add_init_script("""Object.defineProperty(window, 'localStorage', {
        configurable: true, get() { throw new DOMException('bloqueado', 'SecurityError'); } });""")
    av_abrir(p, ex.aventura)
    av_usar(p, "Fábrica")
    av_usar(p, "Lote M17")
    av_usar(p, "Clara")
    assert p.evaluate("game.exp") == 2
    sem_erros(p)
    ctx.close()

    ctx, p = ex.contexto()
    av_abrir(p, ex.aventura)
    for bruto in ('{{nao-json', '{"stage":9,"pack":0,"room":"rua"}', '{"stage":3,"pack":0,"room":"loja"}',
                  '{"stage":2,"pack":15,"room":"loja"}', '{"stage":1,"pack":0,"room":"cofre"}', '[]'):
        p.evaluate("([k, v]) => localStorage.setItem(k, v)", [CHAVE_AVENTURA, bruto])
        p.reload()
        expect(p.locator("#quest")).to_have_text("Busque a encomenda na fábrica")
        assert av_estado(p)["saldo"] == 30, bruto
    # Save da versão anterior (sem campos da missão) segue válido.
    p.evaluate("([k, v]) => localStorage.setItem(k, v)", [CHAVE_AVENTURA, '{"stage":0,"pack":0,"room":"fabrica"}'])
    p.reload()
    expect(p.locator("#flag")).to_have_text("Fábrica de polpas")
    assert p.evaluate("game.exp") == 0
    p.evaluate("([k, v]) => localStorage.setItem(k, v)", [CHAVE_AVENTURA, '{"stage":3,"pack":20,"room":"bistro"}'])
    p.reload()
    expect(p.locator("#flag")).to_have_text("Bistrô do Cais")
    av_carteira(p, "12,00")
    sem_erros(p)
    ctx.close()


def aventura_telas(ex: Execucao):
    ctx, p = ex.contexto(390, toque=True, offline=True)
    pedidos = []
    p.on("request", lambda r: pedidos.append(r.url))
    av_abrir(p, ex.aventura)
    p.wait_for_function("document.getElementById('player').naturalWidth > 0")
    assert p.evaluate("getComputedStyle(document.getElementById('world')).backgroundImage").startswith('url("data:image/webp')
    av_usar(p, "Fábrica")
    av_usar(p, "Clara")
    externos = [u for u in pedidos if not u.startswith(("file:", "data:"))]
    assert not externos, f"requisições externas: {externos}"
    sem_erros(p)
    ctx.close()

    for largura in (320, 360, 390, 640, 768, 1280):
        toque = largura < 700
        ctx, p = ex.contexto(largura, toque=toque)
        av_abrir(p, ex.aventura)
        sem_rolagem_horizontal(p, f"aventura rua @ {largura}px")
        pequenos = p.evaluate("""() => [...document.querySelectorAll('button, .tools a')]
            .filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim())""")
        assert not pequenos, f"alvos menores que 44 px @ {largura}px: {pequenos}"
        av_usar(p, "Empório")
        sem_rolagem_horizontal(p, f"aventura empório @ {largura}px")
        if largura in (360, 1280):
            p.screenshot(path=str(ex.saida / f"aventura-{largura}px-emporio.png"))
        sem_erros(p)
        ctx.close()

    ctx, p = ex.contexto(390, toque=True, reduced_motion="reduce")
    av_abrir(p, ex.aventura)
    clicar(p, p.locator("button.target", has_text="Empório").first)
    p.wait_for_timeout(200)
    assert p.evaluate("document.getAnimations().length") == 0, "animação ativa com movimento reduzido"
    p.wait_for_function("destination === null && pending === null")
    sem_erros(p)
    ctx.close()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--pasta", default=".", help="pasta com index.html e casos.html (padrão: raiz)")
    parser.add_argument("--prefixo", default="/distrito-fiscal/", help="subdiretório do teste HTTP")
    parser.add_argument("--saida", default="saidas-teste", help="pasta para capturas de tela")
    args = parser.parse_args()
    pasta = Path(args.pasta) if Path(args.pasta).is_absolute() else (RAIZ / args.pasta).resolve()
    for nome in ("index.html", "casos.html"):
        if not (pasta / nome).exists():
            print(f"{pasta / nome} não existe. Rode python build.py antes.", file=sys.stderr)
            return 1
    saida = (RAIZ / args.saida)
    saida.mkdir(exist_ok=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
        ex = Execucao(browser, (pasta / "casos.html").as_uri(), saida)
        ex.aventura = (pasta / "index.html").as_uri()
        print(f"Testando {pasta} com Chromium {browser.version}")
        try:
            print("— Aventura (index.html)")
            ex.cenario("aventura: missão da expedição e pedido completo no celular, embalagem de R$ 12, fora de ordem e retomada", lambda: aventura_pedido(ex, 390, True, 12))
            ex.cenario("aventura: pedido completo no computador, embalagem de R$ 20 e novo plantão", lambda: aventura_pedido(ex, 1280, False, 20))
            ex.cenario("aventura: troca no empório nos dois sentidos, nota no caderno, estorno e retomada", lambda: aventura_troca(ex))
            ex.cenario("aventura: devolução entre empresas pelo art. 57 (nota, estornos, arquivo), retomada e migração", lambda: aventura_devolucao(ex))
            ex.cenario("aventura: devolução M16 com crédito já usado (débito no mesmo valor, split payment)", lambda: aventura_devolucao_credito_usado(ex))
            ex.cenario("aventura: devolução M18 com débito extinto por compensação (crédito restabelecido, data original)", lambda: aventura_devolucao_compensacao(ex))
            ex.cenario("aventura: devolução M20 com débito extinto por pagamento (fábrica apropria crédito)", lambda: aventura_devolucao_pagamento(ex))
            ex.cenario("aventura: devolução M22 com recolhimento pelo adquirente (crédito a apropriar, art. 487)", lambda: aventura_devolucao_adquirente(ex))
            ex.cenario("aventura: modo guiado (próximo passo, marcador, seta, falas, emblemas, som)", lambda: aventura_modo_guiado(ex))
            ex.cenario("aventura: teclado (Tab, Enter, setas, E) e toque no chão", lambda: aventura_controles(ex))
            ex.cenario("aventura: armazenamento bloqueado ou inválido", lambda: aventura_armazenamento(ex))
            ex.cenario("aventura: sem rede, larguras 320–1280 px, alvos de toque e movimento reduzido", lambda: aventura_telas(ex))
            print("— Caderno de casos (casos.html)")
            ex.cenario("regras de correção e formato brasileiro de valores", lambda: regras_puras(ex))
            ex.cenario("história: celular escolhe Restaurante e passa à missão seguinte", lambda: historia_restaurante(ex))
            ex.cenario("história: lote M17 da fábrica ao restaurante, progresso compartilhado", lambda: historia_lote_m17(ex))
            ex.cenario("todos os casos por trilha · 390 px, toque, com erros e correções", lambda: todos_os_casos(ex, 390, True, True))
            ex.cenario("todos os casos por trilha · 1280 px, mouse, de primeira", lambda: todos_os_casos(ex, 1280, False, False))
            ex.cenario("localStorage bloqueado", lambda: armazenamento_bloqueado(ex))
            ex.cenario("dados antigos, desconhecidos e inválidos no localStorage", lambda: dados_antigos_e_invalidos(ex))
            ex.cenario("fluxo jogável sem rede (file://)", lambda: sem_rede(ex))
            ex.cenario("larguras 320–1280 px (inclui zoom 200%/400%) e alvos de toque", lambda: larguras_e_toque(ex))
            ex.cenario("teclado, foco, rótulos e movimento reduzido", lambda: teclado_e_acessibilidade(ex))
            print("— Site publicado")
            ex.cenario(f"HTTP em subdiretório {args.prefixo}: aventura, caderno, links, voltar e recarregar", lambda: http_subdiretorio(ex, pasta, args.prefixo))
        except Exception:
            traceback.print_exc()
            for ctx in browser.contexts:
                for i, pg in enumerate(ctx.pages):
                    try:
                        pg.screenshot(path=str(saida / f"falha-{i}.png"), full_page=True)
                    except Exception:
                        pass
            browser.close()
            print(f"\n{len(ex.aprovados)} cenário(s) aprovados antes da falha. Capturas em {saida}.", file=sys.stderr)
            return 1
        browser.close()
    print(f"\n{len(ex.aprovados)} cenários aprovados. Capturas em {saida}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
