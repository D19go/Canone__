const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function findAll(text,term){const out=[],t=term.trim();if(!t)return out;
 const re=new RegExp('(?<![\\p{L}\\p{N}])'+norm(t).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\p{N}])','gu');
 const n=norm(text.normalize('NFC'));let m;while((m=re.exec(n)))out.push([m.index,m.index+m[0].length]);return out}
const list=s=>(s||'').split(',').map(x=>x.trim()).filter(Boolean);
function remap(oldT,newT,marks){let p=0;while(p<oldT.length&&p<newT.length&&oldT[p]===newT[p])p++;
 let s=0;while(s<oldT.length-p&&s<newT.length-p&&oldT[oldT.length-1-s]===newT[newT.length-1-s])s++;
 const end=oldT.length-s,d=newT.length-oldT.length,kept=[];
 for(const m of marks){if(m.e<=p)kept.push(m);else if(m.s>=end)kept.push({...m,s:m.s+d,e:m.e+d})}
 return{kept,lost:marks.length-kept.length}}
const FN={cura:['hp','vida'],energia:['en','energia'],atk:['atk','ataque'],def:['def','defesa'],spd:['spd','velocidade']};
const qtyOf=v=>Math.min(999,Math.max(1,Math.floor(+v||1)));
const count=(a,v)=>a.filter(x=>norm(x)===norm(v)).length;
function take(a,v,n){for(let i=a.length-1;i>=0&&n>0;i--)if(norm(a[i])===norm(v)){a.splice(i,1);n--}}
const bagText=a=>[...new Set(a)].map(x=>count(a,x)>1?`${x} x${count(a,x)}`:x).join(', ');
function analyze(text,chars,rules,marks,bans=[],catalog=[]){
 const st={},log=[],alerts=[];
 for(const c of chars)st[c.id]={c,en:+c.energy||0,max:+c.max||0,hp:+c.hp||0,hpmax:+c.hpmax||0,atk:+c.atk||0,def:+c.def||0,spd:+c.spd||0,boosted:[],items:list(c.items),inj:c.injury?[{name:c.injury,block:list(c.block),at:0}]:[],hist:[]};
 const ev=marks.map(m=>({pos:m.s,m}));
 for(const c of chars){const s=st[c.id];
  // eventos em ordem de leitura
  s.hist=[]}
 ev.sort((a,b)=>a.pos-b.pos);
 const windows={};for(const c of chars)windows[c.id]=st[c.id].inj.map(i=>({...i,end:Infinity}));
 for(const {m} of ev){const s=st[m.char];if(!s)continue;const nm=s.c.name,q=text.slice(m.s,m.e),v=(m.value||'').trim(),amt=Math.abs(+v||0);
  const warn=msg=>alerts.push({level:'erro',pos:m.s,quote:q,msg,mark:m});
  let d='';
  if(['attack','use'].includes(m.type)&&String(s.c.hp??'').trim()&&s.hp<=0)warn(`${nm} está com vida 0 e não deveria agir.`);
  if(m.type==='damage'){const n=Math.max(0,s.hp-amt);if(!String(s.c.hp??'').trim())alerts.push({level:'verificar',pos:m.s,quote:q,msg:`${nm} está sem vida na ficha.`,mark:m});d=`vida ${s.hp} → ${n}`;s.hp=n}
  else if(m.type==='attack'){const r=rules.find(x=>norm(x.term.trim())===norm(v)),tg=st[m.target]?.c;
   const check=(level,msg)=>alerts.push({level,pos:m.s,quote:q,msg,mark:m});d=`atacou${tg?' '+tg.name:''} com ${v}`;
   const own=list(s.c.attacks);
   if(!own.length)check('verificar',`${nm} está sem lista de ataques na ficha.`);
   else if(!own.some(x=>norm(x)===norm(v)))warn(`"${v}" não está na lista de ataques de ${nm}.`);
   if(!r)check('verificar',`O ataque "${v}" não está na lista de regras.`);
   else{const min=+r.level||0,cost=+r.cost||0;
    if(min){if(!String(s.c.level??'').trim())check('verificar',`"${v}" exige nível ${min}, mas ${nm} está sem nível na ficha.`);else if(+s.c.level<min)warn(`${nm} é nível ${s.c.level} e "${v}" exige nível ${min}.`)}
    if(cost){if(cost>s.en)warn(`${nm} não tem energia suficiente: precisa de ${cost} e tem ${s.en}.`);d+=`, energia ${s.en} → ${Math.max(0,s.en-cost)}`;s.en=Math.max(0,s.en-cost)}}
   if(tg){const g=norm((s.c.group||'').trim()),h=norm((tg.group||'').trim());
    if(bans.some(b=>g&&h&&norm(b.from.trim())===g&&norm(b.to.trim())===h))warn(`${nm} (${s.c.group}) não pode atacar ${tg.name} (${tg.group}).`)}}
  else if(m.type==='spend'){if(amt>s.en)warn(`${nm} não tem energia suficiente: precisa de ${amt} e tem ${s.en}.`);d=`energia ${s.en} → ${Math.max(0,s.en-amt)}`;s.en=Math.max(0,s.en-amt)}
  else if(m.type==='gain'){const n=s.max?Math.min(s.max,s.en+amt):s.en+amt;d=`energia ${s.en} → ${n}`;s.en=n}
  else if(m.type==='add'){const n=qtyOf(m.qty);for(let i=0;i<n;i++)s.items.push(v);d=`ganhou ${v}${n>1?' x'+n:''}`}
  else if(m.type==='remove'){const n=qtyOf(m.qty),have=count(s.items,v);if(!have)warn(`${nm} perdeu "${v}", mas não tinha esse item.`);else if(have<n)warn(`${nm} perdeu ${n} de "${v}", mas tinha ${have}.`);take(s.items,v,n);d=`perdeu ${v}${n>1?' x'+n:''}`;
   const it=catalog.find(x=>norm((x.name||'').trim())===norm(v)),fx=FN[it?.func];if(it&&it.consume!=='sim'&&fx&&!['hp','en'].includes(fx[0])&&!count(s.items,v)&&s.boosted.includes(norm(v))){s[fx[0]]-=+it.points||0;s.boosted=s.boosted.filter(x=>x!==norm(v));d+=`, perdeu o bônus de ${fx[1]}`}}
  else if(m.type==='use'){const n=qtyOf(m.qty),have=count(s.items,v),it=catalog.find(x=>norm((x.name||'').trim())===norm(v)),min=+it?.level||0;let ok=have>=n;
   if(!have)warn(`${nm} usou "${v}", que não está no inventário.`);else if(!ok)warn(`${nm} usou ${n} de "${v}", mas tinha ${have}.`);d=`usou ${v}${n>1?' x'+n:''}`;
   if(min){if(!String(s.c.level??'').trim()){alerts.push({level:'verificar',pos:m.s,quote:q,msg:`"${v}" exige nível ${min}, mas ${nm} está sem nível na ficha.`,mark:m})}else if(+s.c.level<min){warn(`${nm} é nível ${s.c.level} e o item "${v}" exige nível ${min}.`);ok=false}}
   if(ok&&it){const eat=it.consume==='sim';if(eat)take(s.items,v,n);const fx=FN[it.func],pts=(+it.points||0)*(eat?n:1);
    if(fx&&pts){const [k,label]=fx;
     if(k==='hp'||k==='en'){const top=k==='hp'?s.hpmax:s.max,after=top?Math.max(s[k],Math.min(top,s[k]+pts)):s[k]+pts;d+=`, ${label} ${s[k]} → ${after}`;s[k]=after}
     else if(eat||!s.boosted.includes(norm(v))){d+=`, ${label} ${s[k]} → ${s[k]+pts}`;s[k]+=pts;s.boosted.push(norm(v))}}}}
  else if(m.type==='hurt'){const i={name:v,block:list(m.block),at:m.e};s.inj.push(i);windows[m.char].push({...i,end:Infinity});d=`ferimento: ${v}`}
  else if(m.type==='heal'){const had=s.inj.some(x=>norm(x.name)===norm(v));if(!had)warn(`Cura de "${v}", mas ${nm} não tinha esse ferimento.`);s.inj=s.inj.filter(x=>norm(x.name)!==norm(v));for(const w of windows[m.char])if(norm(w.name)===norm(v)&&w.end===Infinity)w.end=m.s;d=`curou ${v}`}
  log.push({pos:m.s,name:nm,desc:d,quote:q})}
 for(const c of chars)for(const w of windows[c.id])for(const term of w.block)for(const [a,b] of findAll(text,term))
  if(a>=w.at&&a<w.end)alerts.push({level:'verificar',pos:a,quote:snippet(text,a,b),msg:`"${text.slice(a,b)}" aparece enquanto ${c.name} está com ${w.name}. Confira se é ele e se a ação é possível.`});
 for(const r of rules.filter(r=>+r.cost))for(const [a,b] of findAll(text,r.term)){const [ps,pe]=para(text,a);
  if(!marks.some(m=>(m.type==='spend'||m.type==='attack')&&m.s<pe&&m.e>ps))alerts.push({level:'verificar',pos:a,quote:snippet(text,a,b),msg:`"${r.term}" custa ${r.cost} de energia, mas não há marcação de gasto neste parágrafo.`})}
 for(const {m} of ev){if(m.type!=='spend')continue;const q=text.slice(m.s,m.e);
  for(const r of rules)if(findAll(q,r.term).length&&Math.abs(+m.value)!==+r.cost)alerts.push({level:'erro',pos:m.s,quote:q,msg:`Gasto marcado (${m.value}) difere do custo de "${r.term}" (${r.cost}).`})}
 alerts.sort((a,b)=>a.pos-b.pos);return{state:Object.values(st),log,alerts}}
function para(t,i){const s=t.lastIndexOf('\n',i)+1;let e=t.indexOf('\n',i);return[s,e<0?t.length:e]}
function snippet(t,a,b){const [s,e]=para(t,a);const x=Math.max(s,a-35),y=Math.min(e,b+35);return(x>s?'…':'')+t.slice(x,y)+(y<e?'…':'')}
// liga personagens e marcações às regras por id, para renomear sem quebrar
function migrate(D){D.items=D.items||[];let n=0;const newId=()=>'r'+Date.now().toString(36)+(n++)+Math.random().toString(36).slice(2,5);
 for(const r of D.rules)r.id=r.id||newId();
 const by=name=>D.rules.find(r=>r.term.trim()&&norm(r.term.trim())===norm((name||'').trim()));
 for(const c of D.chars)if(!c.known){c.known=[];const left=[];for(const x of list(c.attacks)){const r=by(x);if(r)c.known.push(r.id);else left.push(x)}c.attacks=left.join(', ')}
 for(const m of D.marks)if(m.type==='attack'&&!m.rule){const r=by(m.value);if(r)m.rule=r.id}
 for(const i of D.items)i.id=i.id||'i'+newId();
 const item=name=>{const t=(name||'').trim();if(!t)return'';let i=D.items.find(x=>norm(x.name.trim())===norm(t));if(!i){i={id:'i'+newId(),name:t,level:''};D.items.push(i)}return i.id};
 for(const c of D.chars)if(!c.has){c.has=list(c.items).map(item);c.items=''}
 for(const m of D.marks)if(['add','remove','use'].includes(m.type)&&m.item===undefined)m.item=item(m.value);
 return D}
function resolve(D){const get=id=>D.rules.find(r=>r.id===id),it=id=>(D.items||[]).find(i=>i.id===id)?.name.trim();
 return{chars:D.chars.map(c=>({...c,items:[...(c.has||[]).flatMap(id=>it(id)?Array(qtyOf(c.qty?.[id])).fill(it(id)):[]),...list(c.items)].join(','),attacks:[...(c.known||[]).map(id=>get(id)?.term.trim()).filter(Boolean),...list(c.attacks)].join(',')})),
 marks:D.marks.map(m=>m.type==='attack'&&get(m.rule)?{...m,value:get(m.rule).term}:it(m.item)?{...m,value:it(m.item)}:m)}}
// ataques citados no texto e quem foi nomeado por último antes de cada um
function mentions(text,chars,rules){const names=chars.flatMap(c=>[c.name,...list(c.alias)].flatMap(n=>findAll(text,n).map(([s,e])=>({s,e,id:c.id}))));
 return rules.filter(r=>r.term.trim()).flatMap(r=>findAll(text,r.term).map(([s,e])=>{const [ps]=para(text,s),before=names.filter(n=>n.e<=s).sort((x,y)=>y.s-x.s)[0];
  return{s,e,rule:r.id,char:before?.id||'',sure:!!before&&before.s>=ps}})).sort((x,y)=>x.s-y.s)}
// confere um ataque no ponto do texto em que acontece
function checkAttack(text,chars,rules,marks,bans,cand){const upto=[...marks.filter(m=>m.s<cand.s),cand];
 return analyze(text,chars,rules,upto,bans).alerts.filter(a=>a.mark===cand)}
if(typeof module!=='undefined')module.exports={bagText,analyze,remap,findAll,migrate,resolve,mentions,checkAttack};
