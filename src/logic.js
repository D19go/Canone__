const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function findAll(text,term){const out=[],t=term.trim();if(!t)return out;
 const re=new RegExp('(?<![\\p{L}\\p{N}])'+norm(t).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\p{N}])','gu');
 const n=norm(text.normalize('NFC'));let m;while((m=re.exec(n)))out.push([m.index,m.index+m[0].length]);return out}
const list=s=>(s||'').split(',').map(x=>x.trim()).filter(Boolean);
// marcação só sai quando todo o trecho marcado é apagado
function remap(oldT,newT,marks,caret){const max=Math.min(oldT.length,newT.length),tail=caret==null?max:Math.min(max,newT.length-caret);
 let s=0;while(s<tail&&oldT[oldT.length-1-s]===newT[newT.length-1-s])s++;
 let p=0;while(p<max-s&&oldT[p]===newT[p])p++;
 const end=oldT.length-s,d=newT.length-oldT.length,n=newT.length-s-p,ins=newT.slice(p,p+n),kept=[];
 for(const m of marks){let a=m.s,b=m.e;
  if(b<=p){if(b===p&&end===p&&/^\p{L}+/u.test(ins)&&/\p{L}/u.test(oldT[p-1]||''))b+=ins.match(/^\p{L}+/u)[0].length}
  else if(a>=end){a+=d;b+=d}
  else if(a>=p&&b<=end){ // tudo o que estava marcado foi substituído
   if(!n||/\s/.test(oldT.slice(p,a)+oldT.slice(b,end)))continue;a=p;b=p+n}
  else{a=a<p?a:p;b=b>end?b+d:p+n}
  while(a<b&&/\s/.test(newT[a]))a++;while(b>a&&/\s/.test(newT[b-1]))b--;
  if(b>a)kept.push({...m,s:a,e:b})}
 return{kept,lost:marks.length-kept.length}}
// sinônimos cadastrados: a palavra e suas variações
function terms(t,syn){const e=(syn||[]).find(x=>norm((x.word||'').trim())===norm((t||'').trim())&&t.trim());return[t,...list(e?.alts)]}
const hits=(text,t,syn)=>terms(t,syn).flatMap(x=>findAll(text,x));
// estilos de história: a conferência é a mesma; mudam os nomes, os graus e os campos
const BASE={energy:'energia',hp:'vida',level:'nível',attack:'ataque',attacks:'ataques',group:'grupo',groups:'grupos',ban:'atacar',acted:'atacou',injury:'ferimento',items:'itens',combat:false,body:true,foe:'monstro',foes:'monstros',ranks:[]};
const mk=(id,cat,name,note,v)=>({id,cat,name,note,v});
const STYLES=[
 mk('geral','Geral','RPG / aventura (padrão)','Combate com energia, vida, nível e inventário. Só este estilo mostra atk, def e spd, como referência de ficha.',{combat:true}),
 mk('shounen','Asiáticos','Shounen','Lutas e evolução: marque quando o personagem sobe de nível ou aprende uma técnica.',{energy:'ki',attack:'técnica',attacks:'técnicas',group:'equipe',groups:'equipes'}),
 mk('seinen','Asiáticos','Seinen','Conflitos com consequência: acompanhe fôlego, ferimentos e facções.',{energy:'fôlego',attack:'habilidade',attacks:'habilidades',group:'facção',groups:'facções'}),
 mk('shoujo','Asiáticos','Shoujo','Relações: atitudes têm exigência de intimidade e gastam coragem.',{energy:'coragem',level:'intimidade',attack:'atitude',attacks:'atitudes',group:'círculo',groups:'círculos',ban:'se aproximar de',acted:'agiu com',injury:'abalo',body:false,combat:false,foe:'antagonista',foes:'antagonistas',ranks:['Desconhecidos','Conhecidos','Amizade','Confiança','Romance']}),
 mk('josei','Asiáticos','Josei','Vida adulta e relações: atitudes gastam disposição e dependem de intimidade.',{energy:'disposição',level:'intimidade',attack:'atitude',attacks:'atitudes',group:'círculo',groups:'círculos',ban:'se envolver com',acted:'agiu com',injury:'abalo',body:false,combat:false,foe:'antagonista',foes:'antagonistas',ranks:['Distância','Convivência','Amizade','Intimidade','Compromisso']}),
 mk('isekai','Asiáticos','Isekai','Outro mundo com sistema: habilidades, mana, inventário e rank.',{energy:'mana',level:'rank',attack:'habilidade',attacks:'habilidades',group:'guilda',groups:'guildas',ranks:['F','E','D','C','B','A','S']}),
 mk('xianxia','Asiáticos','Cultivo (xianxia)','Reinos de cultivo, qi, técnicas e seitas. Ajuste os reinos aos da sua obra.',{energy:'qi',level:'reino',attack:'técnica',attacks:'técnicas',group:'seita',groups:'seitas',ranks:['Refinamento de Qi','Fundação','Núcleo Dourado','Alma Nascente','Transformação Divina']}),
 mk('murim','Asiáticos','Murim (artes marciais)','Mundo marcial: energia interna, artes e clãs.',{energy:'energia interna',level:'domínio',attack:'arte marcial',attacks:'artes marciais',group:'clã',groups:'clãs',ranks:['Terceira classe','Segunda classe','Primeira classe','Ápice','Transcendente']}),
 mk('cacador','Asiáticos','Caçadores e sistema (manhwa)','Portais, rank de caçador, habilidades e mana.',{energy:'mana',level:'rank',attack:'habilidade',attacks:'habilidades',group:'guilda',groups:'guildas',ranks:['E','D','C','B','A','S']}),
 mk('mecha','Asiáticos','Mecha','Pilotos e máquinas: a vida vale como integridade e a energia como carga.',{foe:'inimigo',foes:'inimigos',energy:'carga',hp:'integridade',attack:'sistema de arma',attacks:'armas',group:'esquadrão',groups:'esquadrões',injury:'avaria'}),
 mk('fantasia','Outros','Fantasia','Magias com custo de mana, reinos e inventário.',{energy:'mana',attack:'magia',attacks:'magias',group:'reino',groups:'reinos'}),
 mk('scifi','Outros','Ficção científica','Habilidades e equipamentos com custo de energia.',{attack:'habilidade',attacks:'habilidades',group:'facção',groups:'facções'}),
 mk('terror','Outros','Terror / sobrevivência','Sanidade, recursos escassos e ferimentos que limitam ações.',{energy:'sanidade',attack:'ação',attacks:'ações',group:'grupo'}),
 mk('misterio','Outros','Mistério / investigação','Quem sabe fazer ou revelar o quê, quais pistas tem e quanto foco gasta.',{energy:'foco',level:'acesso',attack:'dedução',attacks:'deduções',group:'lado',groups:'lados',ban:'confrontar',acted:'confrontou com',items:'pistas e itens',body:false,combat:false,foe:'antagonista',foes:'antagonistas'}),
 mk('romance','Outros','Romance / drama','Atitudes com exigência de intimidade, objetos e abalos.',{energy:'disposição',level:'intimidade',attack:'atitude',attacks:'atitudes',group:'círculo',groups:'círculos',ban:'se envolver com',acted:'agiu com',injury:'abalo',body:false,combat:false,foe:'antagonista',foes:'antagonistas',ranks:['Desconhecidos','Conhecidos','Amizade','Confiança','Romance']})];
const VOC_KEYS=['energy','hp','level','attack','attacks','group','groups','injury','foe','foes'];
const clean=t=>String(t).replace(/[<>&"]/g,'').trim();
function voc(D){const st=STYLES.find(x=>x.id===D?.style)||STYLES[0],V={...BASE,...st.v,id:st.id,name:st.name,note:st.note};
 for(const k of VOC_KEYS){const t=clean(D?.voc?.[k]??'');if(t)V[k]=t}
 if(typeof D?.ranks==='string')V.ranks=list(clean(D.ranks));return V}
const levelText=(V,n)=>V.ranks.length&&V.ranks[n-1]?V.ranks[n-1]:`${V.level} ${n}`;
const FN={cura:['hp','vida'],energia:['en','energia'],atk:['atk','ataque'],def:['def','defesa'],spd:['spd','velocidade']};
const qtyOf=v=>Math.min(999,Math.max(1,Math.floor(+v||1)));
const count=(a,v)=>a.filter(x=>norm(x)===norm(v)).length;
function take(a,v,n){for(let i=a.length-1;i>=0&&n>0;i--)if(norm(a[i])===norm(v)){a.splice(i,1);n--}}
const bagText=a=>[...new Set(a)].map(x=>count(a,x)>1?`${x} x${count(a,x)}`:x).join(', ');
function analyze(text,chars,rules,marks,bans=[],catalog=[],syn=[],V=voc()){
 const lv=n=>levelText(V,n),label=k=>k==='hp'?V.hp:k==='en'?V.energy:null,filled=s=>String(s.level??'').trim()!=='';
 const st={},log=[],alerts=[];
 for(const c of chars)st[c.id]={c,level:c.level,known:list(c.attacks),en:+c.energy||0,max:+c.max||0,hp:+c.hp||0,hpmax:+c.hpmax||0,atk:+c.atk||0,def:+c.def||0,spd:+c.spd||0,boosted:[...(c.boosted||[])],items:list(c.items),inj:c.injuries?c.injuries.map(i=>({...i,at:0})):c.injury?[{name:c.injury,block:list(c.block),at:0}]:[],temp:{},hist:[]};
 const ev=marks.map(m=>({pos:m.s,m}));
 for(const c of chars){const s=st[c.id];
  // eventos em ordem de leitura
  s.hist=[]}
 ev.sort((a,b)=>a.pos-b.pos);
 const windows={};for(const c of chars)windows[c.id]=st[c.id].inj.map(i=>({...i,end:Infinity}));
 for(const {m} of ev){const s=st[m.char];if(!s)continue;const nm=s.c.name,q=text.slice(m.s,m.e),v=(m.value||'').trim(),amt=Math.abs(+v||0);
  const warn=msg=>alerts.push({level:'erro',pos:m.s,quote:q,msg,mark:m});
  let d='';
  if(['attack','use'].includes(m.type)&&String(s.c.hp??'').trim()&&s.hp<=0)warn(`${nm} está com ${V.hp} 0 e não deveria agir.`);
  if(m.type==='damage'){const n=Math.max(0,s.hp-amt);if(!String(s.c.hp??'').trim())alerts.push({level:'verificar',pos:m.s,quote:q,msg:`${nm} está sem ${V.hp} na ficha.`,mark:m});d=`${V.hp} ${s.hp} → ${n}`;s.hp=n}
  else if(m.type==='attack'){const r=rules.find(x=>norm(x.term.trim())===norm(v)),tg=st[m.target]?.c;
   const check=(level,msg)=>alerts.push({level,pos:m.s,quote:q,msg,mark:m});d=V.acted==='atacou'?`atacou${tg?' '+tg.name:''} com ${v}`:`${V.acted} ${v}${tg?' em relação a '+tg.name:''}`;
   const own=s.known,held=[...new Set(s.items)].map(n=>catalog.find(x=>norm((x.name||'').trim())===norm(n))).filter(Boolean),grant=!!r&&held.some(it=>(it.attacks||[]).includes(r.id));
   if(!own.length&&!held.some(it=>(it.attacks||[]).length))check('verificar',`${nm} está sem lista de ${V.attacks} na ficha.`)
   else if(!own.some(x=>norm(x)===norm(v))&&!grant){const src=r?catalog.find(it=>(it.attacks||[]).includes(r.id)):null;warn(`"${v}" não está na lista de ${V.attacks} de ${nm}.`+(src?` O item "${src.name}" concede, mas ${nm} não o tem.`:''))}
   if(!r)check('verificar',`"${v}" não está na lista de regras de ${V.attacks}.`);
   else{const min=+r.level||0,cost=+r.cost||0;
    if(min){if(!filled(s))check('verificar',`"${v}" exige ${lv(min)}, mas ${nm} está sem ${V.level} na ficha.`);else if(+s.level<min)warn(`${nm} é ${lv(+s.level)} e "${v}" exige ${lv(min)}.`)}
    if(cost){if(cost>s.en)warn(`${nm} não tem ${V.energy} suficiente: precisa de ${cost} e tem ${s.en}.`);d+=`, ${V.energy} ${s.en} → ${Math.max(0,s.en-cost)}`;s.en=Math.max(0,s.en-cost)}}
   if(tg){const g=norm((s.c.group||'').trim()),h=norm((tg.group||'').trim());
    if(bans.some(b=>g&&h&&norm(b.from.trim())===g&&norm(b.to.trim())===h))warn(`${nm} (${s.c.group}) não pode ${V.ban} ${tg.name} (${tg.group}).`)}}
  else if(m.type==='spend'){if(amt>s.en)warn(`${nm} não tem ${V.energy} suficiente: precisa de ${amt} e tem ${s.en}.`);d=`${V.energy} ${s.en} → ${Math.max(0,s.en-amt)}`;s.en=Math.max(0,s.en-amt)}
  else if(m.type==='gain'){const n=s.max?Math.min(s.max,s.en+amt):s.en+amt;d=`${V.energy} ${s.en} → ${n}`;s.en=n}
  else if(m.type==='level'){if(filled(s)&&amt<+s.level)alerts.push({level:'verificar',pos:m.s,quote:q,msg:`${nm} desce de ${lv(+s.level)} para ${lv(amt)}. Confira se é intencional.`,mark:m});d=`${V.level}: ${filled(s)?lv(+s.level):'sem registro'} → ${lv(amt)}`;s.level=String(amt)}
  else if(m.type==='learn'){if(s.known.some(x=>norm(x)===norm(v)))alerts.push({level:'verificar',pos:m.s,quote:q,msg:`${nm} já tinha "${v}" na lista.`,mark:m});else s.known.push(v);const r=rules.find(x=>norm(x.term.trim())===norm(v)),min=+r?.level||0;if(min&&filled(s)&&+s.level<min)warn(`${nm} é ${lv(+s.level)} e aprender "${v}" exige ${lv(min)}.`);d=`aprendeu ${v}`}
  else if(m.type==='add'){const n=qtyOf(m.qty);for(let i=0;i<n;i++)s.items.push(v);d=`ganhou ${v}${n>1?' x'+n:''}`}
  else if(m.type==='remove'){const n=qtyOf(m.qty),have=count(s.items,v);if(!have)warn(`${nm} perdeu "${v}", mas não tinha esse item.`);else if(have<n)warn(`${nm} perdeu ${n} de "${v}", mas tinha ${have}.`);take(s.items,v,n);d=`perdeu ${v}${n>1?' x'+n:''}`;
   const it=catalog.find(x=>norm((x.name||'').trim())===norm(v)),fx=FN[it?.func];if(it&&it.consume!=='sim'&&fx&&!['hp','en'].includes(fx[0])&&!count(s.items,v)&&s.boosted.includes(norm(v))){s[fx[0]]-=+it.points||0;s.boosted=s.boosted.filter(x=>x!==norm(v));d+=`, perdeu o bônus de ${fx[1]}`}}
  else if(m.type==='use'){const n=qtyOf(m.qty),have=count(s.items,v),it=catalog.find(x=>norm((x.name||'').trim())===norm(v)),min=+it?.level||0;let ok=have>=n;
   if(!have)warn(`${nm} usou "${v}", que não está no inventário.`);else if(!ok)warn(`${nm} usou ${n} de "${v}", mas tinha ${have}.`);d=`usou ${v}${n>1?' x'+n:''}`;
   if(min){if(!filled(s)){alerts.push({level:'verificar',pos:m.s,quote:q,msg:`"${v}" exige ${lv(min)}, mas ${nm} está sem ${V.level} na ficha.`,mark:m})}else if(+s.level<min){warn(`${nm} é ${lv(+s.level)} e o item "${v}" exige ${lv(min)}.`);ok=false}}
   if(ok&&it){const eat=it.consume==='sim';if(eat)take(s.items,v,n);const fx=FN[it.func],pts=(+it.points||0)*(eat?n:1);
    if(fx&&pts){const k=fx[0],name=label(k)||fx[1];
     if(k==='hp'||k==='en'){const top=k==='hp'?s.hpmax:s.max,after=top?Math.max(s[k],Math.min(top,s[k]+pts)):s[k]+pts;d+=`, ${name} ${s[k]} → ${after}`;s[k]=after}
     else if(eat||!s.boosted.includes(norm(v))){d+=`, ${name} ${s[k]} → ${s[k]+pts}`;s[k]+=pts;if(eat)s.temp[k]=(s.temp[k]||0)+pts;else s.boosted.push(norm(v))}}}}
  else if(m.type==='hurt'){const i={name:v,block:list(m.block),at:m.e};s.inj.push(i);windows[m.char].push({...i,end:Infinity});d=`${V.injury}: ${v}`}
  else if(m.type==='heal'){const had=s.inj.some(x=>norm(x.name)===norm(v));if(!had)warn(V.injury==='ferimento'?`Cura de "${v}", mas ${nm} não tinha esse ferimento.`:`"${v}" foi superado, mas ${nm} não tinha isso registrado.`);s.inj=s.inj.filter(x=>norm(x.name)!==norm(v));for(const w of windows[m.char])if(norm(w.name)===norm(v)&&w.end===Infinity)w.end=m.s;d=`curou ${v}`}
  log.push({pos:m.s,name:nm,desc:d,quote:q})}
 for(const c of chars)for(const w of windows[c.id])for(const term of w.block)for(const [a,b] of hits(text,term,syn))
  if(a>=w.at&&a<w.end)alerts.push({level:'verificar',pos:a,quote:snippet(text,a,b),msg:`"${text.slice(a,b)}" aparece enquanto ${c.name} está com ${w.name}. Confira se é ele e se a ação é possível.`});
 for(const r of rules.filter(r=>+r.cost))for(const [a,b] of hits(text,r.term,syn)){const [ps,pe]=para(text,a);
  if(!marks.some(m=>(m.type==='spend'||m.type==='attack')&&m.s<pe&&m.e>ps))alerts.push({level:'verificar',pos:a,quote:snippet(text,a,b),msg:`"${r.term}" custa ${r.cost} de ${V.energy}, mas não há marcação de gasto neste parágrafo.`})}
 for(const {m} of ev){if(m.type!=='spend')continue;const q=text.slice(m.s,m.e);
  for(const r of rules)if(findAll(q,r.term).length&&Math.abs(+m.value)!==+r.cost)alerts.push({level:'erro',pos:m.s,quote:q,msg:`Gasto marcado (${m.value}) difere do custo de "${r.term}" (${r.cost}).`})}
 alerts.sort((a,b)=>a.pos-b.pos);return{state:Object.values(st),log,alerts}}
function para(t,i){const s=t.lastIndexOf('\n',i)+1;let e=t.indexOf('\n',i);return[s,e<0?t.length:e]}
function snippet(t,a,b){const [s,e]=para(t,a);const x=Math.max(s,a-35),y=Math.min(e,b+35);return(x>s?'…':'')+t.slice(x,y)+(y<e?'…':'')}
// liga personagens e marcações às regras por id, para renomear sem quebrar
function migrate(D){chapters(D);D.items=D.items||[];
 for(const c of D.chars){c.kind=c.kind==='monstro'?'monstro':'pessoa';c.attrs=(Array.isArray(c.attrs)?c.attrs:[]).filter(a=>a&&typeof a==='object').map(a=>({name:String(a.name??''),value:String(a.value??'')}))}
 for(const i of D.items)i.attacks=(Array.isArray(i.attacks)?i.attacks:[]).filter(x=>typeof x==='string');
 for(const k of D.chapters)k.desc=typeof k.desc==='string'?k.desc:'';let n=0;const newId=()=>'r'+Date.now().toString(36)+(n++)+Math.random().toString(36).slice(2,5);
 for(const r of D.rules)r.id=r.id||newId();
 const by=name=>D.rules.find(r=>r.term.trim()&&norm(r.term.trim())===norm((name||'').trim()));
 for(const c of D.chars)if(!c.known){c.known=[];const left=[];for(const x of list(c.attacks)){const r=by(x);if(r)c.known.push(r.id);else left.push(x)}c.attacks=left.join(', ')}
 const all=D.chapters.flatMap(c=>c.marks);
 for(const m of all)if((m.type==='attack'||m.type==='learn')&&!m.rule){const r=by(m.value);if(r)m.rule=r.id}
 for(const i of D.items)i.id=i.id||'i'+newId();
 const item=name=>{const t=(name||'').trim();if(!t)return'';let i=D.items.find(x=>norm(x.name.trim())===norm(t));if(!i){i={id:'i'+newId(),name:t,level:''};D.items.push(i)}return i.id};
 for(const c of D.chars)if(!c.has){c.has=list(c.items).map(item);c.items=''}
 for(const m of all)if(['add','remove','use'].includes(m.type)&&m.item===undefined)m.item=item(m.value);
 return D}
function resolve(D,marks=D.marks){const get=id=>D.rules.find(r=>r.id===id),it=id=>(D.items||[]).find(i=>i.id===id)?.name.trim();
 return{chars:D.chars.map(c=>({...c,items:[...(c.has||[]).flatMap(id=>it(id)?Array(qtyOf(c.qty?.[id])).fill(it(id)):[]),...list(c.items)].join(','),attacks:[...(c.known||[]).map(id=>get(id)?.term.trim()).filter(Boolean),...list(c.attacks)].join(',')})),
 marks:marks.map(m=>(m.type==='attack'||m.type==='learn')&&get(m.rule)?{...m,value:get(m.rule).term}:it(m.item)?{...m,value:it(m.item)}:m)}}
// ataques citados no texto e quem foi nomeado por último antes de cada um
function mentions(text,chars,rules,syn){const names=chars.flatMap(c=>[c.name,...list(c.alias)].flatMap(n=>findAll(text,n).map(([s,e])=>({s,e,id:c.id}))));
 return rules.filter(r=>r.term.trim()).flatMap(r=>hits(text,r.term,syn).map(([s,e])=>{const [ps]=para(text,s),before=names.filter(n=>n.e<=s).sort((x,y)=>y.s-x.s)[0];
  return{s,e,rule:r.id,char:before?.id||'',sure:!!before&&before.s>=ps}})).sort((x,y)=>x.s-y.s)}
// confere um ataque no ponto do texto em que acontece
function checkAttack(text,chars,rules,marks,bans,cand,V,catalog=[]){const upto=[...marks.filter(m=>m.s<cand.s),cand];
 return analyze(text,chars,rules,upto,bans,catalog,[],V).alerts.filter(a=>a.mark===cand)}
// os textos ficam em capítulos; D.text e D.marks apontam para o capítulo aberto
const newChapter=title=>({id:'k'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),title,text:'',marks:[],flash:[],done:{},desc:''});
function chapters(D){D.syn=D.syn||[];if(!D.chapters){D.chapters=[{...newChapter('Capítulo 1'),text:D.text||'',marks:D.marks||[]}];delete D.text;delete D.marks}
 D.cur=Math.min(Math.max(D.cur||0,0),D.chapters.length-1);
 for(const k of ['text','marks'])Object.defineProperty(D,k,{configurable:true,enumerable:false,get(){return D.chapters[D.cur][k]},set(v){D.chapters[D.cur][k]=v}});
 return D}
const inside=(fl,pos)=>fl.some(f=>pos>=f.s&&pos<f.e);
function runChapter(D,ch,chars){const R=resolve(D,ch.marks),fl=ch.flash||[];
 const r=analyze(ch.text,chars,D.rules,R.marks.filter(m=>!inside(fl,m.s)),D.bans,D.items,D.syn,voc(D));
 r.alerts=r.alerts.filter(a=>!inside(fl,a.pos));
 for(const a of r.alerts){const [s,e]=para(ch.text,a.pos);a.key=a.msg+'|'+ch.text.slice(s,e)}
 return r}
// estado no fim de um capítulo vira o inicial do próximo
function carry(state){return state.map(s=>{const t=k=>s[k]-(s.temp[k]||0),has=k=>String(s.c[k]??'').trim()!=='';
 return{...s.c,level:s.level,attacks:s.known.join(','),energy:s.en,hp:has('hp')||s.hp?s.hp:'',atk:t('atk'),def:t('def'),spd:t('spd'),items:s.items.join(','),boosted:s.boosted,injury:'',block:'',injuries:s.inj.map(i=>({name:i.name,block:i.block}))}})}
function story(D,idx=D.cur){let chars=resolve(D).chars;for(let i=0;i<idx;i++)chars=carry(runChapter(D,D.chapters[i],chars).state);
 return{chars,r:runChapter(D,D.chapters[idx],chars)}}
// conjugações de verbos regulares (3ª pessoa e as formas de "eu" mais comuns) e alguns irregulares
const IRREG={agredir:'agrido,agride,agridem,agredi,agrediu,agrediram,agredia,agrediam,agredindo,agredido,agredirá',fugir:'fujo,foge,fogem,fugi,fugiu,fugiram,fugia,fugiam,fugindo,fugido,fugirá',subir:'subo,sobe,sobem,subi,subiu,subiram,subia,subiam,subindo,subido,subirá',
 cair:'caio,cai,caem,caí,caiu,caíram,caía,caíam,caindo,caído,cairá',sair:'saio,sai,saem,saí,saiu,saíram,saía,saíam,saindo,saído,sairá',
 erguer:'ergo,ergue,erguem,ergui,ergueu,ergueram,erguia,erguiam,erguendo,erguido,erguerá',investir:'invisto,investe,investem,investi,investiu,investiram,investia,investiam,investindo,investido,investirá'};
const NOAUTO=['ir','sumir','cobrir','descobrir','engolir','polir','tossir','sacudir','progredir','prevenir','conseguir','preferir','divertir','despir','conferir','valer','caber','prover','ser','ter','ver','vir','dar','por','pôr','estar','fazer','dizer','trazer','poder','saber','querer','haver','ler','crer','rir','pedir','medir','ouvir','dormir','seguir','sentir','vestir','mentir','servir','ferir','repetir','perder','odiar','passear','recear'];
function conjugate(verb){const v=(verb||'').trim().toLowerCase();if(IRREG[v])return IRREG[v].split(',');
 if(!/^\p{L}{2,}[aei]r$/u.test(v)||NOAUTO.includes(v)||/(air|uir|ear|iar)$/.test(v))return[];
 const r=v.slice(0,-2),k=v.slice(-2);let soft=r,hard=r;
 if(k==='ar'){if(r.endsWith('c'))soft=r.slice(0,-1)+'qu';else if(r.endsWith('g'))soft=r+'u';else if(r.endsWith('ç'))soft=r.slice(0,-1)+'c'}
 else{if(/gu$/.test(r))hard=r.slice(0,-1);else if(r.endsWith('g'))hard=r.slice(0,-1)+'j';else if(r.endsWith('c'))hard=r.slice(0,-1)+'ç'}
 const f=k==='ar'?[r+'o',r+'a',r+'am',soft+'ei',r+'ou',r+'aram',r+'ava',r+'avam',r+'ando',r+'ado',r+'ará']
  :k==='er'?[hard+'o',r+'e',r+'em',r+'i',r+'eu',r+'eram',r+'ia',r+'iam',r+'endo',r+'ido',r+'erá']
  :[hard+'o',r+'e',r+'em',r+'i',r+'iu',r+'iram',r+'ia',r+'iam',r+'indo',r+'ido',r+'irá'];
 return[...new Set(f)]}
// lista pequena, escrita para ações comuns de histórias; não é um dicionário
const SYN={correr:['disparar','fugir','galopar'],pular:['saltar'],saltar:['pular'],andar:['caminhar','marchar'],caminhar:['andar','marchar'],atacar:['golpear','investir','agredir'],lutar:['combater','batalhar','duelar'],lançar:['arremessar','atirar','disparar'],pegar:['agarrar','apanhar','segurar'],levantar:['erguer'],escalar:['subir','trepar'],voar:['planar','flutuar'],nadar:['mergulhar'],gritar:['berrar','urrar'],falar:['conversar','sussurrar','gritar'],usar:['utilizar','empregar'],carregar:['levar','arrastar'],curar:['sarar','cicatrizar'],olhar:['observar','enxergar','espiar'],fugir:['escapar','correr']};
// aceita o verbo ou uma conjugação dele como ponto de partida
function suggestions(word){const w=norm((word||'').trim()),base=Object.keys(SYN).find(k=>norm(k)===w||conjugate(k).some(x=>norm(x)===w));return{base:base||(word||'').trim().toLowerCase(),syns:SYN[base]||[]}}
// armazenamento em arquivos: um por história e um por imagem
const imgNames=new Map();
function imgName(u){let n=imgNames.get(u);if(n)return n;let a=2166136261,b=5381;for(let i=0;i<u.length;i++){const c=u.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}
 n=`img-${(a>>>0).toString(16)}-${(b>>>0).toString(16)}-${u.length}.img`;imgNames.set(u,n);return n}
// a ordem das chaves é a ordem de gravação: imagens, histórias e por último o índice
function pack(L){const imgs={},stories={},ref=u=>{if(!u)return'';const n=imgName(u);imgs[n]=u;return n};
 for(const x of L.list)stories[`story-${x.id}.json`]=JSON.stringify({id:x.id,title:x.title,desc:x.desc||'',img:ref(x.img),D:{...x.D,chars:x.D.chars.map(c=>({...c,img:ref(c.img)}))}});
 return{...imgs,...stories,'library.json':JSON.stringify({v:1,cur:L.cur,order:L.list.map(x=>x.id)})}}
// store: {list(), read(nome)}. Arquivo com defeito vai para broken e nunca é apagado.
function unpack(store){const names=store.list(),cache=new Map(),broken=[],found=names.filter(n=>/^story-[\w-]+\.json$/.test(n));
 const get=n=>{if(!names.includes(n))return null;try{const t=store.read(n);if(typeof t==='string'){cache.set(n,t);return t}}catch(e){}return null};
 let meta=null;if(names.includes('library.json')){try{meta=JSON.parse(get('library.json'));if(!Array.isArray(meta.order))meta=null}catch(e){meta=null}if(!meta)broken.push('library.json')}
 const order=meta?meta.order.map(i=>`story-${i}.json`):found,list=[];
 const img=n=>{if(!n)return'';const t=get(n);if(t==null){broken.push(n);return''}return t};
 for(const n of order){try{const x=JSON.parse(get(n));if(!Array.isArray(x.D.chars)||!Array.isArray(x.D.rules))throw 0;x.img=img(x.img);for(const c of x.D.chars)c.img=img(c.img);list.push(x)}catch(e){broken.push(n)}}
 for(const n of broken)cache.delete(n);
 return{L:list.length?{cur:meta?meta.cur:0,list}:null,cache,broken}}
// grava só o que mudou; apaga sobras apenas depois que tudo foi gravado
function sync(store,L,cache){const files=pack(L);for(const[n,t]of Object.entries(files)){if(cache.get(n)===t)continue;if(!store.write(n,t))return false;cache.set(n,t)}
 for(const n of[...cache.keys()])if(!(n in files)){store.remove(n);cache.delete(n)}return true}
if(typeof module!=='undefined')module.exports={STYLES,voc,levelText,pack,unpack,sync,bagText,analyze,remap,findAll,migrate,resolve,mentions,checkAttack,story,newChapter,terms,conjugate,suggestions};
