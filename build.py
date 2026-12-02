"""Gera um jogo autocontido utilizando somente a biblioteca padrão do Python."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent
def read(name):
    return (root / name).read_text(encoding="utf-8")

data = {key: json.loads(read(key + ".json")) for key in ("casos", "fontes")}
assert len({c["id"] for c in data["casos"]}) == len(data["casos"])
for case in data["casos"]:
    assert 0 <= case["fonte"] < len(data["fontes"])
    answers = case["correta"] if isinstance(case["correta"], list) else [case["correta"]]
    assert answers and (not case["opcoes"] or all(0 <= i < len(case["opcoes"]) for i in answers))
payload = json.dumps(data, ensure_ascii=False).replace("<", r"\u003c")
html = read("tela.html").replace("__DADOS__", payload).replace("__APP__", read("jogo.js"))
art = base64.b64encode((root / "bairro.webp").read_bytes()).decode("ascii")
html = html.replace("__ARTE__", "data:image/webp;base64," + art)
(root / "index.html").write_text(html, encoding="utf-8")
