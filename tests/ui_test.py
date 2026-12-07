from pathlib import Path
import threading,functools,http.server
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
# servidor local: em file:// o Chromium às vezes perde o localStorage ao recarregar
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path(__file__).resolve().parent.parent)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/index.html'
from playwright.sync_api import sync_playwright
def sel(g,word,nth=0):
    g.evaluate("""([w,n])=>{const x=document.querySelector('#tx');let i=-1;for(let k=0;k<=n;k++)i=x.value.indexOf(w,i+1);x.focus();x.setSelectionRange(i,i+w.length);document.dispatchEvent(new Event('selectionchange'))}""",[word,nth])
def menu(g):
    if not g.is_visible('#menu .panel'):g.click('#menubtn')
def go(g,n):
    menu(g);g.click(f'#menu nav [data-tab="{n}"]')
def tab(g,n):
    menu(g);g.click(f'#menu nav [data-tab="{n}"]')
    if n=='Relatório' and g.locator('#view [data-act=review]').count():g.locator('#view [data-act=review]').click()
def sec(g,n):g.click(f'[data-sec="{n}"]')
def view(g):return g.inner_text('#view')
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL)
    tab(g,'Relatório');t=view(g);assert 'precisa de 40 e tem 30' in t and 'exige nível 5' in t and 'Pode ser um erro' in t,t
    # laranja: ignorar, persistir, reabrir, corrigido
    n=g.locator('.card.warn').count();g.locator('[data-act=ignore]').first.click();assert g.locator('.card.warn').count()==n-1
    g.reload();tab(g,'Relatório');assert 'Ignorado' in view(g);g.click('[data-act=reopen]');g.locator('[data-act=fixed]').first.click();assert 'Corrigido:' in view(g)
    # marcar pela barra
    tab(g,'Escrever');sel(g,'caverna');g.click('#bar [data-new=add]');g.fill('#val','mapa');g.click('[data-act=mark]')
    assert g.locator('#back [data-t=add]').filter(has_text='caverna').count()==1
    # digitar de verdade: apagar parte mantém, apagar tudo remove
    sel(g,'caverna');g.evaluate("()=>{const x=document.querySelector('#tx');x.setSelectionRange(x.selectionEnd,x.selectionEnd)}")
    for _ in range(4):g.keyboard.press('Backspace')
    assert g.locator('#back [data-t=add]').filter(has_text='cav').count()==1
    g.keyboard.type('sa');assert g.locator('#back [data-t=add]').filter(has_text='cavsa').count()==1
    for _ in range(5):g.keyboard.press('Backspace')
    assert g.locator('#back [data-t=add]').count()==1 and 'removida' in g.inner_text('#note')
    # alinhamento do fundo com o texto
    assert abs(g.eval_on_selector('#back','e=>e.scrollHeight')-g.eval_on_selector('#tx','e=>e.clientHeight'))<=3 or g.eval_on_selector('#tx','e=>e.clientHeight')>=360
    g.click('#bar [data-act=legend]');assert 'Linha laranja' in g.inner_text('#sheet');g.click('#sheet [data-act=cancel]')
    # sinônimo
    tab(g,'Fichas');sec(g,'Sinônimos');g.click('[data-act=adds]');g.fill('#syn0word','correr');g.fill('#syn0alts','fugiu')
    # segundo capítulo herda estado
    tab(g,'Escrever');g.click('[data-act=newcap]');g.fill('#tx','Kael fugiu. Kael lançou bola de fogo.')
    tab(g,'Relatório');t=view(g);assert '"fugiu" aparece' in t and 'Energia: 0/100' in t and 'tocha' in t,t
    tab(g,'Escrever');sel(g,'bola de fogo');g.click('#bar [data-new=attack]');assert 'tem 0' in g.inner_text('#chk'),g.inner_text('#chk');g.click('#sheet [data-act=mark]')
    sel(g,'Kael fugiu. Kael lançou bola de fogo.');g.click('#bar [data-act=flash]');tab(g,'Relatório');assert 'alertas (0)' in view(g).lower(),view(g)
    tab(g,'Escrever');g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/ed.png')
    # backup e restauração
    tab(g,'Backup');g.click('[data-act=export]');bk=g.input_value('#out')
    tab(g,'Backup');g.click('[data-act=blank]');g.click('[data-act=blank]');assert g.input_value('#tx')==''
    tab(g,'Backup');g.fill('#in','{"x":1}');g.click('[data-act=import]');assert 'não é um backup' in g.inner_text('#imsg')
    g.fill('#in',bk);g.click('[data-act=import]');g.click('[data-act=import]');menu(g);assert g.locator('#cap option').count()==2
    # fichas: renomear item e excluir ataque continuam funcionando
    tab(g,'Fichas');sec(g,'Itens');g.fill('#items0name','lâmina');sec(g,'Ataques');g.locator('[data-del=rules]').first.click();tab(g,'Relatório');tab(g,'Escrever')
    menu(g);g.select_option('#cap','0');tab(g,'Relatório');assert 'perdeu lâmina' in view(g),view(g)
    assert g.evaluate('document.documentElement.scrollWidth')<=390
    # dados da versão anterior viram capítulo 1
    g.evaluate("localStorage.clear();localStorage.setItem('canone',JSON.stringify({text:'texto antigo',marks:[],chars:[],rules:[],bans:[]}))");g.reload();assert g.input_value('#tx')=='texto antigo'
    assert not err,err;print('interface ok');b.close()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);tab(g,'Fichas');sec(g,'Sinônimos');g.click('[data-act=adds]');g.fill('#syn0word','correr');g.click('[data-act=sug]')
    assert g.input_value('#syn0alts')=='' and not g.is_checked('#sug [data-syn][value=disparar]')
    g.uncheck('#sug [data-form][value=corro]');g.check('#sug [data-syn][value=disparar]');assert not g.is_checked('#sug [data-form][value=corro]')
    g.uncheck('#sug [data-form][value=disparo]');g.click('[data-act=sugadd]');v=g.input_value('#syn0alts').split(', ')
    assert 'correu' in v and 'disparou' in v and 'corro' not in v and 'disparo' not in v and 'fugir' not in v and 'correr' not in v,v
    assert g.evaluate('document.documentElement.scrollWidth')<=390 and not err,err;print('sugestões na interface ok');b.close()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);g.evaluate("window.n=0;const o=story;story=(...a)=>{n++;return o(...a)};0")
    assert g.locator('#back .er,#back .wr').count()==0
    g.click('#tx');g.keyboard.type(' mais texto');assert g.evaluate('n')==0
    g.click('#bar [data-act=review]');assert g.evaluate('n')==1 and 'precisa de 40' in view(g)
    go(g,'Escrever');assert g.locator('#back .er').count()>0
    g.click('#tx');g.keyboard.type('a');assert g.locator('#back .er,#back .wr').count()==0 and g.evaluate('n')==1
    go(g,'Relatório');assert 'Houve mudanças' in view(g) and g.evaluate('n')==1
    go(g,'Fichas');assert g.locator('#items0name').count()==0 and g.locator('#chars0name').count()==0 and g.locator('.tile').count()==3;g.locator('.tile').first.click();assert g.locator('#chars0name').count()==1
    assert g.locator('[data-qty]').count()==0
    q=g.locator('[data-act=qty]').first;box=q.bounding_box();assert box['x']>250,box;q.click()
    g.click('[data-act=more]');g.click('[data-act=more]');assert g.input_value('#pq')=='3';g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/pop.png');g.click('[data-act=qtyok]')
    assert 'x3' in q.inner_text();g.reload();go(g,'Fichas');g.locator('.tile').first.click();assert 'x3' in q.inner_text()
    q.click();g.click('[data-act=pick][data-n="10"]');g.click('[data-act=qtyno]');assert 'x3' in q.inner_text()
    g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/fichas.png')
    for n in ['Ataques','Itens','Grupos','Sinônimos','Personagens']:
        sec(g,n);assert g.evaluate('document.documentElement.scrollWidth')<=390,n
    assert not err,err;print('salvar, seções e quantidade ok');b.close()
from PIL import Image
IMG='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/foto.png';Image.new('RGB',(2400,1600),(200,40,40)).save(IMG)
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    # dados da versão anterior viram a primeira história
    g.goto(URL);g.evaluate("localStorage.clear();localStorage.setItem('canone',JSON.stringify({text:'texto antigo',marks:[],chars:[{id:'k',name:'Ana'}],rules:[],bans:[]}))");g.reload()
    assert g.input_value('#tx')=='texto antigo' and g.inner_text('#now')=='Minha história'
    tab(g,'Fichas');g.locator('.tile',has_text='Ana').click();g.set_input_files('[data-img=char]',IMG);g.wait_for_selector('.up>img')
    src=g.get_attribute('.up>img','src');assert src.startswith('data:image/jpeg') and len(src)<60000
    assert g.evaluate("(()=>{const i=document.querySelector('.up>img');return [i.naturalWidth,i.naturalHeight]})()")==[320,320]
    g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/char.png');g.click('[data-act=charback]');assert g.locator('.tile img').count()==1
    g.click('[data-act=addc]');g.fill('#chars1name','Bruno');g.click('[data-act=charback]');assert g.locator('.tile').count()==3;g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/grid.png')
    # segunda história, independente
    g.click('#lib');g.click('[data-act=newstory]');g.fill('#stitle','Segunda');g.set_input_files('[data-img=story]',IMG);g.wait_for_selector('.up>img')
    g.click('.card [data-act=open]');assert g.input_value('#tx')=='' and g.inner_text('#now')=='Segunda'
    g.fill('#tx','outro texto');tab(g,'Fichas');assert g.locator('.tile').count()==1
    g.click('#lib');assert g.locator('.tile').count()==3 and g.locator('.tile img').count()==1;g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/lib.png')
    g.locator('.tile',has_text='Minha história').click();assert g.input_value('#tx')=='texto antigo'
    g.reload();g.click('#lib');g.locator('.tile',has_text='Segunda').click();assert g.input_value('#tx')=='outro texto'
    tab(g,'Backup');g.click('[data-act=export]');bk=g.input_value('#out')
    g.click('#lib');g.locator('[data-act=editstory]').nth(0).click();g.click('[data-act=delstory]');g.click('[data-act=delstory]');assert g.locator('.tile').count()==2 and g.inner_text('#now')=='Segunda'
    tab(g,'Backup');g.fill('#in',bk);g.click('[data-act=import]');g.click('[data-act=import]');g.click('#lib');assert g.locator('.tile').count()==3
    # backup antigo (uma história) é adicionado, sem apagar as outras; imagem maliciosa é descartada
    tab(g,'Backup');g.fill('#in','{"text":"solto","marks":[],"chars":[{"id":"z","name":"Z","img":"x\\" onerror=\\"alert(1)"}],"rules":[]}');g.click('[data-act=import]');g.click('[data-act=import]')
    assert g.input_value('#tx')=='solto';tab(g,'Fichas');assert g.locator('.tile img').count()==0;g.click('#lib');assert g.locator('.tile').count()==4
    # falha ao salvar é avisada
    tab(g,'Escrever');g.evaluate("Storage.prototype.setItem=()=>{throw new Error('cheio')};0");g.fill('#tx','x');assert g.is_visible('#full')
    assert g.evaluate('document.documentElement.scrollWidth')<=390 and not err,err;print('grade, imagens e histórias ok');b.close()

# app Android simulado: a ponte de arquivos fica em um dicionário que sobrevive à recarga
FAKE="""(()=>{const K='fake';const all=()=>JSON.parse(sessionStorage.getItem(K)||'{}'),put=f=>sessionStorage.setItem(K,JSON.stringify(f));
window.CanoneFiles={list:()=>JSON.stringify(Object.keys(all())),read:n=>all()[n]??null,write:(n,t)=>{const f=all();f[n]=t;put(f);return true},remove:n=>{const f=all();delete f[n];put(f)},exportBackup:(n,t)=>{window.exported=[n,t];exportDone(true)}}})()"""
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800},accept_downloads=True);err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);g.evaluate("localStorage.clear();localStorage.setItem('canone',JSON.stringify({text:'vindo do navegador',marks:[],chars:[],rules:[],bans:[]}))")
    g.add_init_script(FAKE);g.reload();assert g.input_value('#tx')=='vindo do navegador'
    files=lambda:g.evaluate("JSON.parse(sessionStorage.getItem('fake'))")
    assert 'library.json' in files()
    g.evaluate("localStorage.clear();0");g.fill('#tx','gravado em arquivo');g.wait_for_timeout(700);assert any('gravado em arquivo' in v for v in files().values())
    g.fill('#tx','antes de fechar');g.reload();assert g.input_value('#tx')=='antes de fechar'
    assert g.evaluate("localStorage.getItem('canone-lib')") is None
    go(g,'Backup');g.click('[data-act=exportfile]');name,text=g.evaluate('window.exported');assert name.endswith('.json') and 'antes de fechar' in text and 'salvo' in g.inner_text('#msg')
    g.set_input_files('#infile',{'name':'b.json','mimeType':'application/json','buffer':text.replace('antes de fechar','do arquivo').encode()});g.wait_for_function("document.querySelector('#imsg').textContent.includes('lido')")
    g.click('[data-act=import]');g.click('[data-act=import]');assert g.input_value('#tx')=='do arquivo' and len([n for n in files() if n.startswith('story-')])==1
    assert not err,err;print('arquivos na interface ok');b.close()
    # navegador comum: backup baixado como arquivo
    b=p.chromium.launch();g=b.new_page(accept_downloads=True);g.goto(URL);go(g,'Backup')
    with g.expect_download() as d: g.click('[data-act=exportfile]')
    assert d.value.suggested_filename.startswith('canone-backup-');print('download ok');b.close()

with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);g.evaluate("localStorage.clear();0");g.reload()
    g.click('#lib');g.click('[data-act=newstory]');g.select_option('#style','xianxia');assert 'Cultivo' in g.inner_text('#now')
    g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/style.png',full_page=True)
    g.click('.card [data-act=open]');g.fill('#tx','Lin avançou. Lin aprendeu Palma. Lin usou Palma.')
    tab(g,'Fichas');assert 'Técnicas' in g.inner_text('#view');g.click('[data-act=addc]');g.fill('#chars0name','Lin');g.select_option('#chars0level','1');g.fill('#chars0energy','50')
    sec(g,'Ataques');g.click('[data-act=addr]');g.fill('#rules0term','Palma');g.select_option('#rules0level','2');g.fill('#rules0cost','10')
    tab(g,'Escrever')
    def mark(word,kind,val):
        sel(g,word,0);g.click(f'[data-new={kind}]');g.select_option('#val',label=val);g.click('[data-act=mark]')
    mark('avançou','level','Fundação');mark('aprendeu','learn','Palma (fora da ficha inicial)');mark('usou','attack','Palma (fora da ficha inicial)')
    g.locator('#bar [data-act=review]').click();t=g.inner_text('#view');assert 'alertas (0)' in t and 'Reino: Fundação' in t and 'Qi: 40' in t,t
    g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/report.png',full_page=True)
    g.click('#lib');g.locator('[data-act=editstory]').last.click();g.select_option('#style','romance');g.click('.card [data-act=open]');assert g.locator('[data-new=damage]').count()==0
    tab(g,'Fichas');sec(g,'Personagens');g.locator('.tile').first.click();assert g.locator('#chars0hp').count()==0 and g.locator('#chars0atk').count()==0
    g.click('#lib');g.locator('[data-act=editstory]').last.click();g.click('summary');g.fill('#v-energy','ânimo<b>');g.fill('#v-level','laço');assert g.locator('#v-level').is_visible()
    g.click('.card [data-act=open]');assert 'Gasta ânimob' in g.inner_text('#bar')
    assert g.evaluate('document.documentElement.scrollWidth')<=390 and not err,err;print('estilos na interface ok');b.close()

with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);g.evaluate("localStorage.clear();0");g.reload()
    tab(g,'Fichas');g.locator('.tile').first.click();assert g.locator('#chars0atk').count()==1
    assert '${' not in g.inner_text('#view') and g.locator('#chars0level').count()==1
    g.fill('#chars0desc','Um aventureiro.');g.click('[data-act=addattr]');g.fill('[data-attr=name]','Força');g.fill('[data-attr=value]','12')
    g.click('[data-act=charback]');sec(g,'Monstros');assert g.locator('.tile').count()==1
    g.click('[data-act=addc]');assert 'Novo monstro' in g.input_value('#chars2name') and g.locator('#chars2name').count()==1
    g.fill('#chars2name','Goblin');g.click('[data-act=charback]');assert g.locator('.tile').count()==2;sec(g,'Personagens');assert g.locator('.tile:has-text("Goblin")').count()==0
    # atributos e descrição persistem; atk só no RPG
    g.reload();tab(g,'Fichas');g.locator('.tile').first.click();assert g.input_value('#chars0desc')=='Um aventureiro.' and g.input_value('[data-attr=value]')=='12'
    # item concede ataque
    sec(g,'Itens');g.click('[data-act=addi]');g.fill('#items0name','Cajado');g.fill('#items0desc','Antigo.');g.locator('[data-igrant]').first.check();g.reload()
    tab(g,'Fichas');sec(g,'Itens');assert g.locator('[data-igrant]').first.is_checked() and g.input_value('#items0desc')=='Antigo.'
    sec(g,'Ataques');g.fill('#rules0desc','Fogo.');assert g.input_value('#rules0desc')=='Fogo.'
    g.locator('[data-del=rules]').first.click();sec(g,'Itens');assert g.locator('[data-igrant][data-i="0"]').count()==1 and not g.locator('[data-igrant]').first.is_checked()
    # descrições da história e do capítulo
    g.click('#lib');g.locator('[data-act=editstory]').first.click();g.fill('#sdesc','Sobre a história.');g.click('.card [data-act=open]');menu(g);g.click('#menu summary');g.fill('#cdesc','Sobre o capítulo.');g.reload()
    g.click('#lib');g.locator('[data-act=editstory]').first.click();assert g.input_value('#sdesc')=='Sobre a história.';g.click('.card [data-act=open]');menu(g);g.click('#menu summary');assert g.input_value('#cdesc')=='Sobre o capítulo.';g.click('#menu .panel [data-act=menuclose]')
    g.click('#lib');g.locator('[data-act=editstory]').first.click();g.select_option('#style','fantasia');g.click('.card [data-act=open]');tab(g,'Fichas');g.locator('.tile').first.click();assert g.locator('#chars0atk').count()==0 and g.locator('[data-attr=name]').count()==1
    g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/attrs.png',full_page=True)
    assert g.evaluate('document.documentElement.scrollWidth')<=390 and not err,err;print('monstros, atributos e descrições ok');b.close()
# layout de escrita: cabeçalho, campo na altura da tela, linhas, contador, centralização e ordem dos capítulos
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':390,'height':800});err=[];g.on('pageerror',lambda e:err.append(str(e)))
    g.goto(URL);g.evaluate("localStorage.clear();0");g.reload()
    l,m=g.locator('#lib').bounding_box(),g.locator('#menubtn').bounding_box();assert l['x']<m['x'] and l['y']<60 and m['y']<60,(l,m)
    assert g.locator('#view [data-act=blank]').count()==0 and g.locator('#view [data-act=review]').count()==0 and g.locator('#view #cap').count()==0
    ed=g.locator('#ed').bounding_box();bar=g.locator('#bar').bounding_box();assert ed['height']>350 and 0<=bar['y']-(ed['y']+ed['height'])<20,(ed,bar)
    assert g.locator('#bar [data-act=review]').count()==1 and g.locator('#bar [data-act=newcap]').count()==1
    go(g,'Backup');g.click('[data-act=blank]');g.click('[data-act=blank]')
    txt='\n'.join(f'linha {i}' for i in range(1,81));g.click('#tx');g.fill('#tx',txt)
    assert g.locator('#back .ln').count()==80 and g.inner_text('#cnt')==f'{len(txt):,}'.replace(',','.')+' car.',g.inner_text('#cnt')
    tops=g.evaluate("[...document.querySelectorAll('#back .ln')].slice(0,3).map(x=>x.offsetTop)");assert tops[1]-tops[0]==34 and tops[2]-tops[1]==34,tops
    off=g.evaluate("(()=>{const t=document.querySelector('#tx'),m=document.querySelector('#mir');m.style.width=t.clientWidth+'px';m.textContent=t.value.slice(0,t.selectionEnd);const k=document.createElement('span');k.textContent='\\u200b';m.appendChild(k);return k.offsetTop-t.scrollTop+17-t.clientHeight/2})()")
    assert abs(off)<20 and g.evaluate("document.querySelector('#tx').scrollTop")>0,off
    assert abs(g.evaluate("new DOMMatrix(getComputedStyle(document.querySelector('#back')).transform).f+document.querySelector('#tx').scrollTop"))<1
    g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/write.png')
    # números por linha da tela: um parágrafo longo ocupa várias linhas e cada uma é numerada
    g.fill('#tx','curto\n'+'palavra '*60+'\nfim');g.wait_for_timeout(100)
    n=g.evaluate("+document.querySelector('#gut').dataset.n");vis=g.evaluate("Math.round((document.querySelector('#back').offsetHeight-20)/34)");assert n==vis and n>=5,(n,vis)
    assert g.inner_text('#gut').split('\n')==[str(i) for i in range(1,n+1)] and g.locator('#back .ln').count()==3
    g.set_viewport_size({'width':700,'height':800});g.wait_for_timeout(200);n2=g.evaluate("+document.querySelector('#gut').dataset.n");assert n2<n,(n,n2)
    g.set_viewport_size({'width':390,'height':800});g.wait_for_timeout(200)
    g.fill('#tx','um');g.click('#bar [data-act=newcap]');g.fill('#tx','dois');g.click('#bar [data-act=newcap]');g.fill('#tx','tres')
    menu(g);titles=lambda:g.locator('#menu .co').all_inner_texts();t0=titles();assert len(t0)==3,t0
    assert g.locator('[data-act=movecap][data-i="0"][data-dir="-1"]').is_disabled() and g.locator('[data-act=movecap][data-i="2"][data-dir="1"]').is_disabled()
    g.screenshot(path='/tmp/claude-0/-home-claude/73839cb1-1f0b-59da-9ef1-0a85791cde76/scratchpad/menu2.png')
    g.click('[data-act=movecap][data-i="2"][data-dir="-1"]');t1=titles();assert [x.split('. ',1)[1] for x in t1]==[t0[0].split('. ',1)[1],t0[2].split('. ',1)[1],t0[1].split('. ',1)[1]],(t0,t1)
    assert g.input_value('#cap')=='1' and g.inner_text('#menu .co.cur')==t1[1]
    g.click('#menu .panel [data-act=menuclose]');assert g.input_value('#tx')=='tres'
    go(g,'Relatório');assert 'ainda não foi revisado' in view(g)
    g.reload();menu(g);assert titles()==t1 and g.input_value('#cap')=='1'
    g.click('#menu .panel [data-act=menuclose]');assert g.input_value('#tx')=='tres'
    assert g.evaluate('document.documentElement.scrollWidth')<=390 and not err,err;print('layout de escrita e ordem dos capítulos ok');b.close()
