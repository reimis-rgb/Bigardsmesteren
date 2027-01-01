// Alle beløp, levetider, kapasiteter og effekter er spillverdier.
export const groups={yard:'Kuber',tools:'Verktøy og klær',spin:'Slyngerom',sell:'Emballasje',breed:'Dronningavl',feed:'Fôr og helse'}
export const outlets={9:'Fjordvik',1:'Fjellby'}
export const catalog=Object.create(null)
let group='yard'
function add(id,name,price,art,detail,extra={}){
  catalog[id]={id,group,name,price,art,detail,time:0,...extra}
}
function supply(id,name,price,art,resource,units,unit,detail){
  add(id,name,price,art,detail,{resource,units,unit})
}
function tool(id,name,price,art,action,minutes,life,task){
  add(id,name,price,art,'Sparer '+minutes+' min '+task+'.',{action,minutes,life})
}
add('hive','Komplett kube',1200,'hive','Én tom kube med bunn, tak og ti rammer. Klar for bier.',{time:.5})
add('box','Skattekasse med rammer',500,'box','Ti rammer følger med. Gir plass til 18 kg ekstra honning når du setter den på en kube.',{time:.5})
for(const [id,name,price,art] of [['body','Yngelkasse',340,'body'],['base','Bunnbrett',170,'base'],['roof','Kubetak',145,'roof'],['shallow','Tom skattekasse',235,'shallow']])
  supply(id,name,price,art,id,1,'stk.',id==='shallow'?'Bygg en skattekasse på lageret med ti ferdige rammer.':'Del til en ny kube. Sett den sammen på lageret med bunn, tak, yngelkasse og ti ferdige rammer.')
supply('ready','10 rammer med voks',215,'frames','ready',10,'rammer','Klare til montering i en kube eller skattekasse på lageret.')
supply('wood','10 trådede rammer',100,'wood','wood',10,'rammer','Monter ti vokstavler på disse rammene i lageret.')
supply('wax','10 voksplater',70,'wax','wax',10,'plater','Gir ti ferdige rammer sammen med ti trådede rammer.')
tool('grid','Dronninggitter',135,'grid','harvest',4,48,'per kube ved høsting fordi du slipper å lete etter dronningen i skattekassene')
tool('feeder','Fôringskar',150,'feeder','feed',7,36,'per kube ved fôring')
tool('strap','Transportstropper',115,'strap','move',10,35,'per kube ved flytting til lyngtrekk')
tool('lift','Kasseløfter',1250,'lift','add',12,100,'per skattekasse som settes på')
group='tools'
tool('smoker','Røykpuster',295,'smoker','check',8,60,'per svermekontroll')
tool('knife','Kubekniv',95,'knife','check',5,80,'per svermekontroll')
tool('suit','Birøkterdress',730,'suit','check',8,100,'per svermekontroll')
tool('gloves','Birøkterhansker',125,'gloves','check',4,28,'per svermekontroll')
tool('brush','Bibørste',75,'brush','remove',5,50,'per skattekasse som tas av')
tool('grip','Rammeløfter',165,'grip','check',5,70,'per svermekontroll')
tool('cart','Kubetralle',1550,'lift','move',25,90,'per kube ved flytting til lyngtrekk')
tool('escape','Bitømmer',120,'grid','remove',8,40,'per skattekasse som tas av')
add('hire','Arbeidshjelp',600,'hire','Gir fire ekstra arbeidstimer denne måneden.',{time:-4})
group='spin'
for(const [id,frames,electric,price,minutes,life] of [
  ['manual3',3,false,2850,5,45],['manual4',4,false,4000,10,75],
  ['motor4',4,true,6750,17,100],['motor8',8,true,11900,24,160],['motor12',12,true,19800,30,240]
]){
  add(id,(electric?'Elektrisk':'Manuell')+' slynge · '+frames+' rammer',price,'extractor',
    'Slynger '+frames+' rammer om gangen. Du slipper leie og sparer '+minutes+' min per kube. En større modell erstatter den gamle med innbytte.',
    {machine:true,frames,electric,minutes,life,time:1})
}
tool('fork','Skrellegaffel',95,'fork','harvest',3,55,'per kube ved høsting')
tool('table','Skrellebord',1550,'table','harvest',6,120,'per kube ved høsting')
tool('filter','Dobbel honningsil',290,'filter','harvest',3,80,'per kube ved høsting')
tool('knifeHot','Varm skrellekniv',850,'knife','harvest',4,80,'per kube ved høsting')
tool('tap','Tappekran',195,'tap','sale',3,80,'per parti på inntil fem kg ved direktesalg')
tool('scale','Digital vekt',375,'scale','sale',3,80,'per parti på inntil fem kg ved direktesalg')
for(const capacity of [25,50,100]){
  add('tank'+capacity,'Honningtank · '+capacity+' kg',capacity===25?650:capacity===50?1100:1900,'tank',
    'Sparer 5 min per påbegynt 5 kg ved direktesalg av inntil '+capacity+' kg per måned. Tankene kan kombineres.',
    {capacity,life:capacity/5*24})
}
group='sell'
for(const [id,name,cost,n] of [['glass1','12 glass · 1 kg',100,12],['glass5','24 glass · 500 g',122,12],['glass25','40 glass · 250 g',109,10],['glassB','60 glass · 1 kg',435,60]]){
  supply(id,name,cost,'jar','glass',n,'kg','Glass med lokk til '+n+' kg. Sparer 12 kr per kg i emballasje ved direktesalg.')
}
supply('labels','24 etiketter · 1 kg',36,'labels','labels',24,'kg','Etiketter til 24 kg. Sparer 3 kr per kg i emballasje ved direktesalg.')
supply('labelsB','100 etiketter · 1 kg',125,'labels','labels',100,'kg','Etiketter til 100 kg. Sparer 3 kr per kg i emballasje ved direktesalg.')
tool('labeler','Etikettmaskin',1200,'labels','sale',6,120,'per parti på inntil fem kg ved direktesalg')
group='breed'
tool('nucBox','Avleggerkasse',450,'body','split',20,48,'ved deling. Den nye familien trenger fortsatt en ledig kube')
tool('mating','Parekassett',350,'mating','split',15,36,'ved avl av ny dronning under deling')
tool('needle','Omlarvingsnål',85,'needle','split',8,55,'ved deling')
tool('pen','Merkepenn',60,'pen','market',4,30,'ved innsetting av innkjøpt dronning eller bifolk')
tool('clip','Dronningfanger',90,'grip','market',6,60,'ved innsetting av innkjøpt dronning eller bifolk')
supply('cups','20 cellekopper',100,'cups','cups',20,'stk.','Bruker én per deling. Reduserer kostnaden ved egen avl med 35 kr.')
supply('cage','5 dronningbur',85,'cage','cage',5,'stk.','Bruker ett bur per deling. Reduserer kostnaden ved egen avl med 45 kr.')
tool('cellBar','Avlsramme',155,'frames','split',10,36,'ved deling')
group='feed'
for(const [id,name,cost,n] of [['sugar','Sukker · 10 kg',95,10],['sugarB','Sukker · 25 kg',215,25],['winter','Vinterfôr · 10 kg',110,10],['winterB','Vinterfôr · 20 kg',195,20],['paste','Fôrdeig · 5 kg',65,5]]){
  supply(id,name,cost,'feed','food',n,'kg','Gir '+n+' kg fôr på lageret. Fôring bruker 10 kg per kube. Manglende fôr koster 14 kr/kg.')
}
supply('protein','Proteinfôr · 5 porsjoner',320,'protein','protein',5,'porsjoner','Én porsjon dekker kostnaden for å styrke ett svakt bifolk.')
supply('treat','Varroabehandling · 5 kuber',580,'health','treat',5,'doser','Én dose dekker kostnaden for helsetiltak i én kube.')
supply('treatB','Varroabehandling · 15 kuber',1500,'health','treat',15,'doser','Dekker helsetiltak i 15 kuber. Én dose per kube.')
tool('tray','Varroabrett',110,'tray','health',8,45,'per kube ved helsetiltak')
tool('meter','Varroamåler',335,'meter','health',12,65,'per kube ved helsetiltak')
tool('mixer','Fôrblander',680,'tank','feed',8,80,'per kube ved fôring')

// Nye varer legges sist for å bevare tilbud og priser i lagrede planer.
group='breed'
supply('apidea','Apidea parekassett',450,'apidea','apidea',1,'stk.','Plass til én dronning av gangen. Bruk den om igjen etter salg eller innsetting. Tre små rammer følger med.')
supply('miniFrame','Ekstra Apidea-ramme',35,'frames','miniFrame',1,'stk.','Én ekstra ramme per forsøk gir 3 prosentpoeng bedre sjanse for paring.')
supply('cupPack','50 cellekopper',120,'cups','cups',50,'stk.','Én cellekopp brukes ved hver omlarving.')
supply('singleCage','Dronningbur',25,'cage','cage',1,'stk.','Brukes ved salg av en dronning.')
supply('protector','Cellebeskytter',30,'cage','protector',1,'stk.','Brukes ved innsetting i Apidea og gir 4 prosentpoeng bedre sjanse for paring.')
add('incubator','Dronninginkubator',4500,'incubator','Brukes automatisk for hver celle i Apidea og øker sjansen med 6 prosentpoeng.',{life:120})
group='tools'
add('trailer','Tilhenger',18000,'trailer','Øker kapasiteten fra fire til tolv kuber per tur. Brukes for mer enn fire kuber.',{life:160})
catalog.mating.detail+=' Gir også én plass til avl under Dronningavl.'
catalog.needle.detail+=' Kreves ved omlarving.'
catalog.cellBar.detail+=' Halverer tiden for omlarving.'
catalog.cups.detail+=' Brukes også ved omlarving.'
catalog.cage.detail+=' Brukes også ved salg av dronninger.'
group='yard'
supply('wall','Isolert pakkevegg',95,'wall','wall',1,'stk.','Bytt ut den enkle pakkeveggen under fysisk kontroll. Sparer 1 kg fôr i kalde måneder når veggen står inntil bifolket.')
export const goods=Object.values(catalog)
export const equipmentGrade=item=>item.life>=100?'Proff':item.life>=50?'Standard':'Basis'
const local=new Set('wall hive box body base roof shallow ready wood wax grid feeder strap smoker knife suit gloves brush hire manual3 manual4 fork filter glass1 glass5 labels nucBox pen cage sugar winter paste protein treat tray apidea needle cups singleCage'.split(' '))
export function range(shop){
  return shop===9?goods.filter(x=>local.has(x.id)):shop===1?goods:[]
}
export const isGoods=a=>a?.type==='goods'
export function itemTitle(a){
  const item=catalog[a.kind]
  return (a.type==='service'?'Service · ':'')+(item?.name||'Utstyr')+(isGoods(a)?' · '+outlets[a.shop]:'')
}
export function offer(g,shop,id){
  const item=catalog[id]
  if(!item||![1,9].includes(shop)||(shop===9&&!local.has(id)))return null
  const i=goods.indexOf(item)
  const m=g.turn%12+1
  const x=(Math.imul(g.seed^Math.imul(g.turn+1,87911)^Math.imul(i+19,1619)^shop,2654435761)>>>0)
  const peak=({yard:[4,5,6],spin:[7,8,9],breed:[5,6,7],feed:[9,10],sell:[8,9,10],tools:[4,5]})[item.group].includes(m)
  const deal=(x%11===0 || id===['hive','smoker','winter','manual3','glass1','cage'][(g.turn+shop)%6])
  const regular=Math.round(item.price*(100+(x>>>8)%9-4+(peak?6:0)+(shop===9?2:0))/100)
  const cost=deal?Math.round(regular*.8):regular
  const units=item.life?1:item.id==='hire'?4:6
  const stock=units+(x>>>12)%(shop===9?3:7)+(shop===1?units:0)
  const reserved=g.plan.filter(a=>isGoods(a)&&a.shop===shop&&a.kind===id).length
  return {cost,deal,regular,stock,left:Math.max(0,stock-reserved)}
}
export const resourceNames={wall:'Isolerte pakkevegger',drawn:'Utbygde rammer',apidea:'Apidea',miniFrame:'Ekstra Apidea-rammer',protector:'Cellebeskyttere',ready:'Rammer med voks',wood:'Trådede rammer',wax:'Voksplater',body:'Yngelkasser',base:'Bunnbrett',roof:'Kubetak',shallow:'Tomme skattekasser',glass:'Glass med lokk',labels:'Etiketter',food:'Fôr',protein:'Proteinfôr',cups:'Cellekopper',cage:'Dronningbur',treat:'Varroabehandling'}
export const resourceUnit=key=>key==='drawn'?'stk.':goods.find(x=>x.resource===key)?.unit
export const builds={
 ready:{name:'Monter 10 rammer',parts:{wood:10,wax:10},time:.5},
 hive:{name:'Bygg kube',parts:{body:1,base:1,roof:1,ready:10},time:1},
 box:{name:'Bygg skattekasse',parts:{shallow:1,ready:10},time:.5}
}
