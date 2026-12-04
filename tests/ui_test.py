from pathlib import Path
import threading,functools,http.server
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
# servidor local: em file:// o Chromium às vezes perde o localStorage ao recarregar
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path(__file__).resolve().parent.parent)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/index.html'
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[]
    g.on('pageerror',lambda e:err.append(str(e)))
    pass
    g.goto(URL)
    g.click('[data-tab="Relatório"]');t=g.inner_text('#view');assert 'precisa de 40 e tem 30' in t and 'exige nível 5' in t and 'correr' in t,t
    g.click('[data-tab=Marcar]');g.click('#read >> text="Depois"');g.click('#read >> text="tentou"')
    g.click('[data-type=gain]');g.fill('#val','20');g.click('[data-act=mark]')
    g.click('[data-tab="Relatório"]');assert 'Energia: 20/100' in g.inner_text('#view')
    g.click('[data-tab=Escrever]');g.fill('#tx','Prólogo.\n'+g.input_value('#tx'));g.click('[data-act=savetext]')
    g.click('[data-tab="Relatório"]');assert 'Energia: 20/100' in g.inner_text('#view')
    g.click('[data-tab=Fichas]');g.click('[data-act=addc]');g.click('[data-act=addb]');g.click('[data-act=addr]')
    g.click('[data-tab=Marcar]');g.click('#read >> text="entrou"');g.click('[data-type=attack]');g.select_option('#val',label='bola de fogo');g.select_option('#tgt','c2');g.click('[data-act=mark]')
    g.click('[data-tab="Relatório"]');assert 'atacou Lobo' in g.inner_text('#view');g.click('[data-tab=Fichas]')
    assert g.evaluate('document.documentElement.scrollWidth')<=390
    g.click('[data-tab=Marcar]');g.click('#read >> text="Depois"');None
    assert not err,err;print('interface ok');b.close()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);g.evaluate('localStorage.clear()');g.reload()
    g.click('#read >> text="entrou"');g.click('[data-type=attack]')
    o=lambda:g.eval_on_selector_all('#val option','e=>e.map(x=>x.textContent)')
    assert o()[1:]==['bola de fogo','mordida (não conhece)'],o();g.select_option('#who','c2');assert o()[1:]==['mordida','bola de fogo (não conhece)'],o()
    g.select_option('#val',label='bola de fogo (não conhece)');g.click('[data-act=mark]')
    g.click('[data-tab=Fichas]');g.fill('#rules0term','chama');assert 'chama' in g.inner_text('#view > div:nth-of-type(1)')
    g.click('[data-tab="Relatório"]');t=g.inner_text('#view');assert '"chama" não está na lista de ataques de Lobo' in t,t
    g.click('[data-tab=Fichas]');g.locator('#view > div:nth-of-type(2) .chk',has_text='chama').click()
    g.click('[data-tab="Relatório"]');assert 'não está na lista de ataques de Lobo' not in g.inner_text('#view')
    g.click('[data-tab=Fichas]');None;assert not err,err
    print('associação na interface ok');b.close()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);g.evaluate('localStorage.clear()');g.reload()
    t=g.inner_text('#view');assert 'Kael: bola de fogo em Lobo' in t and 'exige nível 5' in t and 'precisa de 40 e tem 30' in t,t
    # remove a segunda marcação e usa a sugestão
    g.locator('#read [data-mark="3"]').first.click();g.click('[data-act=unmark]')
    g.click('[data-quick]')
    assert g.eval_on_selector('#who','e=>e.value')=='c1' and g.eval_on_selector('#val','e=>e.selectedOptions[0].textContent')=='bola de fogo'
    c=g.inner_text('#chk');assert 'precisa de 40 e tem 30' in c and 'nível 3' in c,c
    g.select_option('#who','c2');c=g.inner_text('#chk');assert 'não está na lista de ataques de Lobo' in c,c
    g.select_option('#who','c1');None;g.click('[data-act=mark]');assert 'Ataques citados sem marcação' not in g.inner_text('#view')
    # tocar numa palavra do ataque expande para o nome inteiro
    g.locator('#read [data-mark="3"]').first.click();g.click('[data-act=unmark]');g.click('#read >> text="fogo." >> nth=1')
    assert g.locator('#read .sel').count()>=3 and 'Ataque' in g.inner_text('#sheet .sw.on')
    assert not err,err;assert g.evaluate('document.documentElement.scrollWidth')<=390;print('marcação na interface ok');b.close()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);g.evaluate('localStorage.clear()');g.reload()
    g.click('[data-tab=Fichas]');n=lambda:g.locator('[data-del=items]').count();assert n()==3,n()
    g.click('[data-act=addi]');g.fill('#items3name','mapa');g.fill('#items3level','9');g.locator('#view > div:nth-of-type(1) .chk',has_text='mapa').click()
    g.click('[data-tab=Marcar]');g.click('#read >> text="entrou"');g.click('[data-type=use]');g.fill('#val','mapa');g.click('[data-act=mark]')
    g.click('[data-tab="Relatório"]');t=g.inner_text('#view');assert 'item "mapa" exige nível 9' in t and 'não está no inventário' not in t,t
    g.click('[data-tab=Marcar]');g.click('#read >> text="saída."');g.click('[data-type=add]');g.fill('#val','poção');g.click('[data-act=mark]')
    g.click('[data-tab=Fichas]');assert n()==5
    g.locator('[data-del=items]').nth(4).click();g.reload();g.click('[data-tab=Fichas]');assert n()==4,n()
    g.click('[data-tab="Relatório"]');assert 'ganhou poção' in g.inner_text('#view')
    g.click('[data-tab=Marcar]');g.click('#read >> text="corda" >> nth=0') if g.locator('#read >> text="corda"').count() else None
    assert not err,err;assert g.evaluate('document.documentElement.scrollWidth')<=390;print('itens na interface ok');b.close()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);g.evaluate('localStorage.clear()');g.reload();g.click('[data-tab=Fichas]')
    g.click('[data-act=addi]');g.fill('#items3name','poção');g.select_option('#s3func','cura');g.fill('#items3points','15');g.select_option('#s3consume','sim')
    g.locator('#view > div:nth-of-type(1) .chk',has_text='poção').click();g.locator('#view > div:nth-of-type(1) [data-qty]').last.fill('3')
    g.click('[data-tab=Marcar]');g.click('#read >> text="saída."');g.click('[data-type=use]');g.fill('#val','poção');g.fill('#qt','2');g.click('[data-act=mark]')
    g.click('[data-tab="Relatório"]');t=g.inner_text('#view');assert 'usou poção x2, vida 80 → 100' in t and 'poção x' not in t.split('Estado no fim')[1].split('Mudanças')[0],t
    g.click('[data-tab=Marcar]');g.click('#read >> text="entrou"');g.click('[data-type=damage]');g.fill('#val','10');g.click('[data-act=mark]')
    assert not err,err;assert g.evaluate('document.documentElement.scrollWidth')<=390;print('funções de item na interface ok');b.close()
