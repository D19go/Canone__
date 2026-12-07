const a=require('assert'),{analyze,remap,findAll}=require('../src/logic');
const t='Kael lançou uma bola de fogo.\nOutra bola de fogo saiu.\nEle tentou correr.\nCurado, voltou a correr.';
const c=[{id:'k',name:'Kael',energy:100,max:100,items:'espada',injury:'perna quebrada',block:'correr, pular'}];
const at=(q,from=0)=>{const s=t.indexOf(q,from);return{s,e:s+q.length,char:'k'}};
const r=analyze(t,c,[{term:'bola de fogo',cost:40}],[
 {...at('lançou uma bola de fogo'),type:'spend',value:'70'},
 {...at('Outra bola de fogo'),type:'spend',value:'40'},
 {...at('Curado'),type:'heal',value:'perna quebrada'},
 {...at('saiu'),type:'remove',value:'tocha'}]);
a(r.alerts.some(x=>/precisa de 40 e tem 30/.test(x.msg)));
a(r.alerts.some(x=>/difere do custo/.test(x.msg)));
a(r.alerts.some(x=>/não tinha esse item/.test(x.msg)));
a.strictEqual(r.alerts.filter(x=>/aparece enquanto/.test(x.msg)).length,1);
a.strictEqual(r.state[0].en,0);
a.strictEqual(findAll('Não correria; vai correr.','correr').length,1);
const m=remap('abc def','XX abc def',[{s:4,e:7}]);a.deepStrictEqual(m.kept[0],{s:7,e:10});
a.strictEqual(remap('abc def','abc dXf',[{s:4,e:7}]).lost,0);
console.log('lógica ok')
const ch=[{id:'a',name:'A',level:'3',group:'Luz',attacks:'Raio',energy:50},{id:'b',name:'B',group:'Sombra',attacks:'raio',energy:50}];
const x=analyze('A atacou B.',ch,[{term:'raio',level:'5',cost:'20'}],[{s:0,e:10,char:'a',type:'attack',value:'raio',target:'b'}],[{from:'luz',to:'sombra'}]);
a(x.alerts.some(y=>/exige nível 5/.test(y.msg)));a(x.alerts.some(y=>/não pode atacar/.test(y.msg)));a.strictEqual(x.state[0].en,30);
const y=analyze('B atacou A.',ch,[{term:'raio',level:'',cost:''}],[{s:0,e:10,char:'b',type:'attack',value:'raio',target:'a'}],[{from:'Luz',to:'Sombra'}]);
a.strictEqual(y.alerts.length,0);console.log('regras ok')
const z=analyze('A atacou.',[{id:'a',name:'A',attacks:'soco',energy:9}],[{term:'raio'}],[{s:0,e:8,char:'a',type:'attack',value:'raio'}]);
a(z.alerts.some(q=>/não está na lista de ataques de A/.test(q.msg)));console.log('lista ok')
const {migrate,resolve}=require('../src/logic');
const D=migrate({rules:[{term:'Raio',cost:'1'}],chars:[{id:'a',name:'A',attacks:'raio, soco',energy:9}],marks:[{s:0,e:1,char:'a',type:'attack',value:'raio'}]});
a.deepStrictEqual(D.chars[0].known,[D.rules[0].id]);a.strictEqual(D.chars[0].attacks,'soco');
D.rules[0].term='Trovão';const R=resolve(D);a.strictEqual(R.marks[0].value,'Trovão');
a.strictEqual(analyze('A',R.chars,D.rules,R.marks).alerts.filter(q=>q.level==='erro').length,0);console.log('associação ok')
const {mentions,checkAttack}=require('../src/logic');
const tx='Ana olhou.\nBia usou raio. Raio de novo.',cs=[{id:'a',name:'Ana'},{id:'b',name:'Bia',level:'1',energy:30,attacks:'raio'}],rs=[{id:'r',term:'raio',level:'2',cost:'20'}];
const mn=mentions(tx,cs,rs);a.strictEqual(mn.length,2);a(mn[0].char==='b'&&mn[0].sure);
const k1={s:mn[0].s,e:mn[0].e,type:'attack',value:'raio',char:'b'},k2={...k1,s:mn[1].s,e:mn[1].e};
a.strictEqual(checkAttack(tx,cs,rs,[],[],k1).length,1);
a(checkAttack(tx,cs,rs,[k1],[],k2).some(q=>/energia suficiente: precisa de 20 e tem 10/.test(q.msg)));console.log('marcação ok')
const I=migrate({rules:[],chars:[{id:'a',name:'A',level:'1',items:'espada'}],marks:[{s:0,e:1,char:'a',type:'use',value:'Espada'}]});
a.strictEqual(I.items.length,1);I.items[0].name='lâmina';I.items[0].level='3';const J=resolve(I);
const q=analyze('A',J.chars,[],J.marks,[],I.items);a(q.alerts.length===1&&/item "lâmina" exige nível 3/.test(q.alerts[0].msg));console.log('itens ok')
const cat=[{name:'poção',func:'cura',points:'30',consume:'sim'},{name:'elixir',func:'energia',points:'50',consume:'sim'},{name:'espada',func:'atk',points:'5',consume:''}];
const who=[{id:'a',name:'A',hp:'50',hpmax:'60',atk:'10',energy:'10',max:'100',items:'poção,poção,elixir,espada'}];
const mk=(p,type,value,qty)=>({s:p,e:p+1,char:'a',type,value,qty});
let F=analyze('abcdefgh',who,[],[mk(0,'use','poção'),mk(1,'use','elixir'),mk(2,'use','espada'),mk(3,'use','espada')],[],cat).state[0];
a.deepStrictEqual([F.hp,F.en,F.atk,F.items.length],[60,60,15,2]);
F=analyze('abcdefgh',who,[],[mk(0,'use','espada'),mk(1,'remove','espada')],[],cat).state[0];a.strictEqual(F.atk,10);
let G=analyze('abcdefgh',who,[],[mk(0,'use','poção','3')],[],cat);a(G.alerts.some(q=>/usou 3 de "poção", mas tinha 2/.test(q.msg)));a.strictEqual(G.state[0].hp,50);
G=analyze('abcdefgh',who,[],[mk(0,'damage','99'),mk(1,'use','poção')],[],cat);a(G.alerts.some(q=>/vida 0/.test(q.msg)));
const K=resolve(migrate({rules:[],chars:[{id:'a',name:'A',items:'flecha'}],marks:[]}));a.strictEqual(K.chars[0].items,'flecha');console.log('funções de item ok')
const {story,newChapter}=require('../src/logic');
const mm=[{s:2,e:6}],ed=(o,n,c)=>remap(o,n,mm,c).kept.map(x=>n.slice(x.s,x.e));
a.deepStrictEqual(ed('o aros x','o ar x',4),['ar']);a.deepStrictEqual(ed('o aros x','o  x',2),[]);
a.deepStrictEqual(ed('o aros x','o arco x',5),['arco']);a.deepStrictEqual(ed('o aros x','o arcos x',5),['arcos']);
a.deepStrictEqual(ed('o aros x','o aross x',7),['aross']);a.deepStrictEqual(ed('o aros x','z',1),[]);a.deepStrictEqual(ed('o aros x','o aros, x',7),['aros']);
const S=migrate({text:'raio feriu',marks:[{s:0,e:4,char:'a',type:'attack',value:'raio'},{s:5,e:10,char:'a',type:'hurt',value:'corte',block:'correr'}],rules:[{term:'raio',cost:'30'}],bans:[],chars:[{id:'a',name:'A',energy:'50',max:'50',attacks:'raio',hp:'10',atk:'1'}]});
const c2=newChapter('2');c2.text='Ele disparou. raio';c2.marks=[{s:14,e:18,char:'a',type:'attack',value:'raio',rule:S.rules[0].id}];S.chapters.push(c2);S.syn=[{word:'correr',alts:'disparou'}];
let T=story(S,1);a.strictEqual(T.chars[0].energy,20);a(T.r.alerts.some(q=>q.level==='verificar'&&/"disparou" aparece/.test(q.msg)));a(T.r.alerts.some(q=>/precisa de 30 e tem 20/.test(q.msg)));
c2.flash=[{s:0,e:18}];T=story(S,1);a.strictEqual(T.r.alerts.length,0);a.strictEqual(T.r.state[0].en,20);
S.chapters[0].marks=[];c2.flash=[];a(!story(S,1).r.alerts.some(q=>/energia suficiente/.test(q.msg)));
a.strictEqual(JSON.parse(JSON.stringify(S)).chapters.length,2);console.log('capítulos, sinônimos e edição ok')
const {conjugate,suggestions}=require('../src/logic');
const has=(v,...f)=>f.forEach(x=>a(conjugate(v).includes(x),v+' '+x));
has('correr','corre','correu','correndo','correram');has('pular','pulou','pulando');has('atacar','ataquei','atacou');has('pegar','peguei');has('lançar','lancei','lançou');
has('erguer','ergo','ergueu');has('fugir','fujo','foge','fugiu');has('proteger','protejo');has('descer','desço');
['ir','fazer','dizer','pedir','bola de fogo','tocha','passear'].forEach(v=>a.deepStrictEqual(conjugate(v),[],v));
a.deepStrictEqual(suggestions('correu').base,'correr');a(suggestions('Pular').syns.includes('saltar'));console.log('conjugações ok')
a(conjugate('agredir').includes('agride'));a.deepStrictEqual(conjugate('sumir'),[]);console.log('irregulares ok')

{const assert=require('assert'),L_=require('../src/logic.js');
const mem=()=>{const f=new Map();return{f,fail:false,list:()=>[...f.keys()],read:n=>f.get(n),write(n,t){if(this.fail)return false;f.set(n,t);return true},remove:n=>f.delete(n)}};
const st=(id,img)=>({id,title:'T'+id,desc:'',img,D:{chars:[{id:'c',img}],rules:[]}}),s=mem(),lib={cur:1,list:[st('a','data:A'),st('b','data:A')]},cache=new Map();
assert(L_.sync(s,lib,cache));assert.equal(s.f.size,4);assert(!s.f.get('story-a.json').includes('data:A'));
let r=L_.unpack(s);assert.deepStrictEqual(r.L,lib);assert.deepStrictEqual(r.broken,[]);
let n=0;const w=s.write;s.write=function(a,b){n++;return w.call(this,a,b)};L_.sync(s,lib,cache);assert.equal(n,0);lib.list[0].title='novo';L_.sync(s,lib,cache);assert.equal(n,1);
s.fail=true;const gone=lib.list.pop();lib.cur=0;assert(!L_.sync(s,lib,cache));assert(s.f.has('story-b.json'));s.fail=false;assert(L_.sync(s,lib,cache));assert(!s.f.has('story-b.json'));
lib.list.push(gone);L_.sync(s,lib,cache);s.f.set('story-a.json','{quebrado');r=L_.unpack(s);assert.equal(r.L.list.length,1);assert(r.broken.includes('story-a.json'));
r.L.cur=0;L_.sync(s,r.L,r.cache);assert.equal(s.f.get('story-a.json'),'{quebrado');
r=L_.unpack(s);L_.sync(s,r.L,r.cache);assert.equal(s.f.get('story-a.json'),'{quebrado');
s.f.delete('library.json');r=L_.unpack(s);assert.equal(r.L.list.length,1);
assert.equal(L_.unpack(mem()).L,null);console.log('arquivos ok')}

{const assert=require('assert'),L_=require('../src/logic.js');
assert.equal(new Set(L_.STYLES.map(s=>s.id)).size,L_.STYLES.length);
const D=L_.migrate({style:'xianxia',text:'a b c d e f',bans:[],chars:[{id:'c',name:'Lin',level:'1',energy:'100',attacks:''}],rules:[{term:'Palma',level:'2',cost:'10'}],marks:[]});
const r=D.rules[0].id,mk=(s,type,value,x={})=>({s,e:s+1,type,value,char:'c',...x});
D.marks=[mk(0,'attack','Palma',{rule:r})];let a=L_.story(D).r.alerts.map(x=>x.msg);
assert(a.some(m=>m.includes('não está na lista de técnicas')||m.includes('sem lista de técnicas')),a);assert(a.includes('Lin é Refinamento de Qi e "Palma" exige Fundação.'),a);
// subir de grau e aprender passam a valer dali em diante e seguem para o próximo capítulo
D.marks=[mk(0,'level','2'),mk(2,'learn','Palma',{rule:r}),mk(4,'attack','Palma',{rule:r})];assert.deepStrictEqual(L_.story(D).r.alerts,[]);
D.chapters.push({...L_.newChapter('2'),text:'x',marks:[mk(0,'attack','Palma',{rule:r})]});let n=L_.story(D,1);assert.deepStrictEqual(n.r.alerts,[]);assert.equal(n.r.state[0].en,80);assert.equal(n.r.state[0].level,'2');
D.rules[0].term='Palma Celeste';assert.deepStrictEqual(L_.story(D,1).r.alerts,[]);
// antes de aprender, o erro continua
D.chapters[0].marks=[mk(0,'attack','Palma',{rule:r}),mk(2,'learn','Palma',{rule:r})];assert(L_.story(D,0).r.alerts.some(x=>x.level!=='x'));
const V=L_.voc({style:'shoujo',voc:{energy:'<img>ânimo'},ranks:'A, B'});assert.equal(V.energy,'imgânimo');assert.deepStrictEqual(V.ranks,['A','B']);assert.equal(V.body,false);
assert.equal(L_.voc({style:'inexistente'}).id,'geral');console.log('estilos ok')}

{const assert=require('assert'),L_=require('../src/logic.js');
assert.equal(L_.voc({style:'geral'}).combat,true);for(const x of L_.STYLES)if(x.id!=='geral')assert.equal(L_.voc({style:x.id}).combat,false,x.id);
assert.equal(L_.voc({style:'romance'}).foes,'antagonistas');assert.equal(L_.voc({}).foe,'monstro');
const D=L_.migrate({chars:[{id:'c',name:'A',level:'1',attacks:'Outro',energy:'50',attrs:[{name:'Força',value:7},5,null],kind:'x'},{id:'m',name:'Lobo',kind:'monstro'}],rules:[{term:'Corte',cost:'10'}],items:[{name:'Espada',attacks:['x',3]}],bans:[],text:'a b',marks:[]});
assert.deepStrictEqual(D.chars[0].attrs,[{name:'Força',value:'7'}]);assert.equal(D.chars[0].kind,'pessoa');assert.equal(D.chars[1].kind,'monstro');assert.deepStrictEqual(D.items[0].attacks,['x']);
const rid=D.rules[0].id;D.items[0].attacks=[rid];const atk=s=>({s,e:s+1,type:'attack',value:'Corte',rule:rid,char:'c'}),ad=s=>({s,e:s+1,type:'add',value:'Espada',char:'c',item:D.items[0].id});
// sem o item: erro, citando a fonte; com o item: livre; ao perdê-lo: erro de novo
D.marks=[atk(0)];let m=L_.story(D).r.alerts.map(x=>x.msg);assert(m.some(x=>x.includes('O item "Espada" concede')),m);
D.marks=[ad(0),atk(2)];assert.deepStrictEqual(L_.story(D).r.alerts,[]);
D.marks=[ad(0),{s:1,e:2,type:'remove',value:'Espada',char:'c',item:D.items[0].id},atk(2)];assert(L_.story(D).r.alerts.some(x=>x.level==='erro'));
assert.equal(JSON.parse(L_.pack({cur:0,list:[{id:'a',title:'T',desc:'d',img:'',D}]})['story-a.json']).desc,'d');console.log('atributos, monstros e itens ok')}
