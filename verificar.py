"""Testes de navegador do Distrito Fiscal (Playwright + Chromium).

Uso, na raiz do projeto, depois de python build.py:
    python -m pip install -r requirements-dev.txt
    python -m playwright install chromium
    python verificar.py                      # testa index.html
    python verificar.py --html dist/index.html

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


def http_subdiretorio(ex: Execucao, html: Path, prefixo: str):
    base = Path(tempfile.mkdtemp(prefix="df-http-"))
    try:
        pasta = base / prefixo.strip("/")
        pasta.mkdir(parents=True)
        shutil.copy(html, pasta / "index.html")
        class Silencioso(SimpleHTTPRequestHandler):
            def log_message(self, *args):
                pass
        manipulador = partial(Silencioso, directory=str(base))
        servidor = ThreadingHTTPServer(("127.0.0.1", 0), manipulador)
        threading.Thread(target=servidor.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{servidor.server_address[1]}/{prefixo.strip('/')}/"
        try:
            ctx, p = ex.contexto(390, toque=True)
            respostas = []
            p.on("response", lambda r: respostas.append((r.status, r.url)))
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
            assert all(u.startswith(url) for _, u in respostas), respostas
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


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--html", default="index.html", help="arquivo HTML a testar (padrão: index.html)")
    parser.add_argument("--prefixo", default="/distrito-fiscal/", help="subdiretório do teste HTTP")
    parser.add_argument("--saida", default="saidas-teste", help="pasta para capturas de tela")
    args = parser.parse_args()
    html = (RAIZ / args.html).resolve() if not Path(args.html).is_absolute() else Path(args.html)
    if not html.exists():
        print(f"{html} não existe. Rode python build.py antes.", file=sys.stderr)
        return 1
    saida = (RAIZ / args.saida)
    saida.mkdir(exist_ok=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None)
        ex = Execucao(browser, html.as_uri(), saida)
        print(f"Testando {html} com Chromium {browser.version}")
        try:
            ex.cenario("regras de correção e formato brasileiro de valores", lambda: regras_puras(ex))
            ex.cenario("história: celular escolhe Restaurante e passa à missão seguinte", lambda: historia_restaurante(ex))
            ex.cenario("história: lote M17 da fábrica ao restaurante, progresso compartilhado", lambda: historia_lote_m17(ex))
            ex.cenario("todos os casos por trilha · 390 px, toque, com erros e correções", lambda: todos_os_casos(ex, 390, True, True))
            ex.cenario("todos os casos por trilha · 1280 px, mouse, de primeira", lambda: todos_os_casos(ex, 1280, False, False))
            ex.cenario("localStorage bloqueado", lambda: armazenamento_bloqueado(ex))
            ex.cenario("dados antigos, desconhecidos e inválidos no localStorage", lambda: dados_antigos_e_invalidos(ex))
            ex.cenario("fluxo jogável sem rede (file://)", lambda: sem_rede(ex))
            ex.cenario(f"HTTP em subdiretório {args.prefixo}, voltar e recarregar", lambda: http_subdiretorio(ex, html, args.prefixo))
            ex.cenario("larguras 320–1280 px (inclui zoom 200%/400%) e alvos de toque", lambda: larguras_e_toque(ex))
            ex.cenario("teclado, foco, rótulos e movimento reduzido", lambda: teclado_e_acessibilidade(ex))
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
