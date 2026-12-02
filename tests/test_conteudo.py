"""Regressões de dados e regras do Distrito Fiscal.

Uso, na raiz do projeto:
    python -m unittest discover -s tests

Somente biblioteca padrão. As regras de interface (formato de valores,
seleção múltipla, persistência) são exercitadas no navegador por verificar.py.
"""
import copy
import json
import re
import sys
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "scripts"))
sys.path.insert(0, str(RAIZ))
import validar_conteudo as vc  # noqa: E402

REFERENCIA = json.loads((Path(__file__).parent / "referencia_edicao_20261202.json").read_text(encoding="utf-8"))
TRILHAS_ESPERADAS = {
    "Loja física": {"DF-01", "DF-02", "DF-09", "DF-12", "DF-16", "DF-17"},
    "Fábrica": {"DF-11", "DF-14", "DF-15"},
    "Restaurante": {"DF-13", "DF-18", "DF-19"},
    "Serviços e pequenos negócios": {"DF-06"},
    "Saúde": {"DF-03", "DF-05"},
    "Finanças e energia": {"DF-04", "DF-07", "DF-08", "DF-10"},
}


def conferir_multipla(correta, marcados):
    """Espelho da regra de jogo.js: conjunto exato, ordem irrelevante."""
    return set(marcados) == set(correta) and len(set(marcados)) == len(marcados)


class Base(unittest.TestCase):
    def setUp(self):
        self.dados = vc.carregar(RAIZ)
        self.casos = {c["id"]: c for c in self.dados["casos"]}

    def erros_com(self, mutacao):
        dados = copy.deepcopy(self.dados)
        mutacao(dados)
        return vc.validar(dados)


class ConteudoIntegro(Base):
    def test_conteudo_atual_valido(self):
        self.assertEqual(vc.validar(self.dados), [])

    def test_os_19_casos_da_edicao_existem(self):
        for cid in REFERENCIA["casos"]:
            self.assertIn(cid, self.casos, f"{cid} desapareceu")
        self.assertGreaterEqual(len(self.casos), 19)

    def test_os_49_ids_de_fonte_preservam_posicao_e_url(self):
        fontes = self.dados["fontes"]
        self.assertGreaterEqual(len(fontes), 49)
        for pos, url in REFERENCIA["fontes"].items():
            self.assertEqual(fontes[int(pos)]["id"], int(pos))
            self.assertEqual(fontes[int(pos)]["url"], url, f"fonte {pos} mudou de posição ou de URL")

    def test_gabaritos_trilhas_e_fontes_dos_casos_nao_mudaram(self):
        # Mudança material de gabarito exige conferência no texto oficial e
        # atualização consciente de tests/referencia_edicao_20261202.json.
        for cid, ref in REFERENCIA["casos"].items():
            caso = self.casos[cid]
            self.assertEqual(caso["correta"], ref["correta"], cid)
            self.assertEqual(caso["trilha"], ref["trilha"], cid)
            self.assertEqual(caso["fonte"], ref["fonte"], cid)
            self.assertEqual(len(caso["opcoes"]), ref["n_opcoes"], cid)

    def test_casos_por_trilha(self):
        for trilha, ids in TRILHAS_ESPERADAS.items():
            atuais = {c["id"] for c in self.dados["casos"] if c["trilha"] == trilha}
            self.assertTrue(ids <= atuais, f"{trilha}: faltam {ids - atuais}")
        nomes = [t["nome"] for t in sorted(self.dados["trilhas"], key=lambda t: t["ordem"])]
        self.assertEqual(nomes, list(TRILHAS_ESPERADAS))

    def test_campanha_do_lote_m17(self):
        camp = next(k for k in self.dados["campanhas"] if k["id"] == "maracuja")
        self.assertEqual(camp["lote"], "M17")
        self.assertEqual([e["caso"] for e in camp["etapas"]], ["DF-11", "DF-12", "DF-13"])
        self.assertEqual([e["local"] for e in camp["etapas"]], ["Fábrica", "Empório", "Restaurante"])
        self.assertIsNone(camp["etapas"][-1]["proximo_destino"])
        self.assertEqual(len(camp["conclusao"]["pontos"]), 3)

    def test_tipo_explicito_coincide_com_contrato_legado(self):
        for caso in self.dados["casos"]:
            self.assertEqual(caso["tipo"], vc.tipo_do_caso(caso), caso["id"])

    def test_sem_aprovacao_profissional_sem_revisor(self):
        for caso in self.dados["casos"]:
            ed = caso["editorial"]
            if ed["revisor"] is None:
                self.assertNotRegex(ed["status"].lower(), r"aprovad|revisad|validad", caso["id"])


class ExemplosDeAceite(Base):
    def test_df11_indices_0_e_2_em_qualquer_ordem(self):
        c = self.casos["DF-11"]
        self.assertTrue(conferir_multipla(c["correta"], [0, 2]))
        self.assertTrue(conferir_multipla(c["correta"], [2, 0]))
        self.assertFalse(conferir_multipla(c["correta"], [0, 1, 2]), "terceira opção não pode acertar")
        self.assertFalse(conferir_multipla(c["correta"], [0]))

    def test_df12_desconto_aplicado_uma_vez(self):
        c = self.casos["DF-12"]
        self.assertEqual(c["correta"], 270)
        self.assertNotEqual(c["correta"], 300 - 30 - 30)

    def test_df13_prato_e_suco(self):
        c = self.casos["DF-13"]
        self.assertEqual(sorted(c["correta"]), [0, 2])
        self.assertIn("Refrigerante", c["opcoes"][1])
        self.assertIn("Cerveja", c["opcoes"][3])
        self.assertFalse(conferir_multipla(c["correta"], [0, 1, 2]))
        self.assertFalse(conferir_multipla(c["correta"], [0, 2, 3]))

    def test_df15_e_df19(self):
        self.assertEqual(self.casos["DF-15"]["correta"], 1150)
        self.assertEqual(self.casos["DF-19"]["correta"], 78)

    def test_padrao_de_valor_do_jogo_trata_milhar_brasileiro(self):
        # Mesma expressão usada em jogo.js (verificar.py testa a função real).
        js = (RAIZ / "jogo.js").read_text(encoding="utf-8")
        trecho = re.search(r"const PADRAO_VALOR = /(.+)/;", js).group(1)
        padrao = re.compile(trecho)
        for ok in ("270", "270,00", "1.150,00", "1.150", "0", "0,00", "78,5", "1.234.567,89"):
            self.assertTrue(padrao.match(ok), ok)
        for ruim in ("270.00", "1,150.00", "12,345", "1.15", "abc", "", "-5", "1150.5"):
            self.assertFalse(padrao.match(ruim), ruim)


class ValidadorDetectaRegressoes(Base):
    def assertDetecta(self, mutacao, trecho):
        erros = self.erros_com(mutacao)
        self.assertTrue(any(trecho in e for e in erros), f"esperava '{trecho}' em {erros}")

    def test_id_duplicado(self):
        self.assertDetecta(lambda d: d["casos"][1].update(id="DF-01"), "duplicado")

    def test_caso_removido(self):
        self.assertDetecta(lambda d: d["casos"].pop(12), "casos da edição ausentes")

    def test_fonte_removida_ou_reordenada(self):
        self.assertDetecta(lambda d: d["fontes"].pop(), "IDs da edição ausentes")
        self.assertDetecta(lambda d: d["fontes"].reverse(), "difere da posição")

    def test_tema_e_explicacao_vazios(self):
        self.assertDetecta(lambda d: d["casos"][0].update(tema=" "), "'tema'")
        self.assertDetecta(lambda d: d["casos"][0].update(explicacao=""), "'explicacao'")

    def test_indice_fora_do_intervalo(self):
        self.assertDetecta(lambda d: d["casos"][0].update(correta=3), "fora das opções")
        self.assertDetecta(lambda d: d["casos"][10].update(correta=[0, 4]), "fora das opções")

    def test_gabarito_multiplo_duplicado(self):
        self.assertDetecta(lambda d: d["casos"][10].update(correta=[0, 0]), "duplicado")

    def test_tipo_incoerente(self):
        self.assertDetecta(lambda d: d["casos"][0].update(tipo="valor"), "contradiz")

    def test_valor_booleano_ou_negativo(self):
        self.assertDetecta(lambda d: d["casos"][2].update(correta=-1), "maior ou igual a zero")
        self.assertDetecta(lambda d: d["casos"][2].update(correta=True), "maior ou igual a zero")

    def test_zero_e_resposta_valida_de_calculo(self):
        erros = self.erros_com(lambda d: d["casos"][2].update(correta=0))
        self.assertFalse([e for e in erros if "DF-03" in e], erros)

    def test_url_invalida(self):
        self.assertDetecta(lambda d: d["fontes"][3].update(url="http://exemplo.gov.br"), "URL inválida")
        self.assertDetecta(lambda d: d["fontes"][3].update(url="https://"), "URL inválida")

    def test_referencia_de_fonte_inexistente(self):
        self.assertDetecta(lambda d: d["casos"][0].update(fonte=99), "fora do catálogo")

    def test_trilha_inexistente(self):
        self.assertDetecta(lambda d: d["casos"][0].update(trilha="Agro"), "não existe em trilhas.json")

    def test_campanha_com_caso_inexistente_ou_repetido(self):
        self.assertDetecta(lambda d: d["campanhas"][0]["etapas"][1].update(caso="DF-99"), "não existe")
        self.assertDetecta(lambda d: d["campanhas"][0]["etapas"][1].update(caso="DF-11"), "caso repetido")

    def test_campanha_sem_destino_intermediario(self):
        self.assertDetecta(lambda d: d["campanhas"][0]["etapas"][0].update(proximo_destino=None), "próximo destino")


class Build(unittest.TestCase):
    def test_build_embute_tudo_e_escapa_script(self):
        import build
        html, _ = build.compilar()
        self.assertNotRegex(html, r"__(ESTILOS|DADOS|APP|ARTE|VERSAO)__")
        self.assertIn("data:image/webp;base64,", html)
        self.assertNotIn("fetch(", html)
        dados = re.search(r'<script type="application/json" id="dados">(.*?)</script>', html, re.S).group(1)
        self.assertNotIn("<", dados)
        self.assertEqual(len(json.loads(dados)["casos"]), len(vc.carregar(RAIZ)["casos"]))
        self.assertEqual(html.count("</script>"), 3)

    def test_build_deterministico(self):
        import build
        self.assertEqual(build.compilar()[0], build.compilar()[0])

    def test_paginas_versionadas_estao_atualizadas(self):
        import build
        saidas, _ = build.paginas()
        self.assertEqual(sorted(saidas), sorted(build.PAGINAS))
        for nome, html in saidas.items():
            atual = (RAIZ / nome).read_bytes()
            self.assertEqual(atual, html.encode("utf-8"), f"{nome} está desatualizado: rode python build.py")

    def test_aventura_embute_cenarios_personagens_e_links(self):
        import build
        html = build.compilar_aventura()
        self.assertNotRegex(html, r"__(ASSETS|GAME|VERSAO)__")
        self.assertEqual(html.count("data:image/webp;base64,"), len(build.ASSETS_AVENTURA))
        self.assertEqual(html.count("</script>"), 2)
        self.assertNotIn("fetch(", html)
        self.assertIn('href="casos.html"', html)
        assets = re.search(r'<script id="assets" type="application/json">(.*?)</script>', html, re.S).group(1)
        self.assertNotIn("<", assets)
        self.assertEqual(sorted(json.loads(assets)), sorted(build.ASSETS_AVENTURA))

    def test_aventura_mantem_fluxo_e_valores_do_pedido(self):
        js = (RAIZ / "aventura" / "jogo.js").read_text(encoding="utf-8")
        # Carteira de R$ 30, duas embalagens (R$ 12 e R$ 20), desconto de R$ 2 no caixa.
        self.assertIn("const balance=()=>30-(game.stage>=3?game.pack-2:0);", js)
        self.assertIn("choose(12)", js)
        self.assertIn("choose(20)", js)
        self.assertIn("'distrito-aventura-m17-v1'", js)
        for cena in ("rua", "fabrica", "loja", "bistro"):
            self.assertIn(f"'{cena}'", js)
        # Links de estudo apontam para casos existentes.
        for cid in re.findall(r"'(DF-\d{2})':'Estudar", js):
            self.assertTrue((RAIZ / "casos.json").read_text(encoding="utf-8").count(f'"{cid}"'), cid)

if __name__ == "__main__":
    unittest.main()
