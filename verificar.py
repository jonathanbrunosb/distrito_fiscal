"""Teste de aceitação opcional. Requer Playwright Python e Chromium."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
casos=json.loads((root/'casos.json').read_text())
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,args=['--no-sandbox'])
    for width in (390,1280):
        page=browser.new_page(viewport={"width":width,"height":844},has_touch=width==390)
        errors=[]
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.goto((root/'index.html').as_uri())
        for i,c in enumerate(casos):
            page.locator('.tile').nth(i).click()
            page.locator('summary').click()
            assert page.locator('details').get_attribute('open') is not None
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            if i==0:
                page.locator('.actions button').nth((c['correta']+1)%3).click()
                page.get_by_text('Tentar novamente',exact=True).click()
            if isinstance(c['correta'],list):
                for idx in c['correta']:page.locator('input[type=checkbox]').nth(idx).check()
                page.get_by_text('Conferir seleção',exact=True).click()
            elif c['opcoes']:
                page.locator('.actions button').nth(c['correta']).click()
            else:
                page.locator('input').fill('abc')
                page.locator('form button').click()
                assert not page.locator('input').evaluate('x=>x.checkValidity()')
                page.locator('input').fill(str(c['correta'])+',00')
                page.locator('form button').click()
            assert page.locator('h3').inner_text()=='Caso resolvido'
            assert page.locator('.feedback a').get_attribute('href').startswith('https://')
            page.get_by_text('Ver caderno',exact=True).click()
        page.reload()
        assert f'{len(casos)} de {len(casos)} casos resolvidos · {len(casos)-1} de primeira' in page.locator('main').inner_text()
        page.get_by_text('Revisar tropeços (1)',exact=True).click()
        assert page.locator('.tile').count()==1
        assert not errors, errors
        page.close()
    browser.close()
print("Campanha completa × 2 larguras, erro, revisão, valores, persistência e links: OK.")
