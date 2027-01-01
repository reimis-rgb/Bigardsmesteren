import {el} from '../../ui.js'
import {combView,strengthText,needsWall,wallName,slots,levelTitle,operations} from './comb.js'
import {frameArt,topArt} from './comb-art.js'
import {months,names} from './labels.js'
import {site} from './apiaries.js'

const div=(cls,...children)=>el('div',{class:cls},children)
const note=s=>el('p',{class:'hint'},s)
const bold=s=>el('strong',{},s)
const btn=(s,fn,cls='subtle',attrs={})=>el('button',{type:'button',class:'button '+cls,onclick:fn,...attrs},s)
const tools=(...children)=>div('tools',children)
const tones={'Egg':'#653715','Ledig celle':'#502909','Lukket yngel':'#cd7d3b','Larver':'#fff8dd',
 'Åpen honning':'#cb6a0c','Forseglet honning':'#ffe5a5','Fôr':'#f9d295','Pollen':'#ef8200','Droneyngel':'#e9b06c'}

export function inspectHive(id,{get,modal,quote,commit,back}){
  const game=()=>get(),current=()=>game().hives[id-1]
  const seen=new Set()
  let level=current().boxes
  let message=''
  const order=type=>({type,ids:[id]})
  const view=()=>combView(game(),current(),level)
  const caption=()=>div('comb-meta',bold(strengthText(current())),months[game().turn%12+1])
  function page(title,...nodes){
    modal(title,div('inspection',message?div('comb-info',message):null,nodes))
    message=''
  }
  function perform(o,after){
    const {reason}=quote(o)
    if(reason){message=reason;return after()}
    commit(o)
    message=o.physical?'':'Lagt i månedsplanen · '+(operations[o.type]||names[o.type])
    after()
  }
  function offer(o,after,text){
    const q=quote(o)
    return q.reason?note(q.reason):btn((text||operations[o.type]||names[o.type])+' · '+q.label,()=>perform(o,after),'primary wide')
  }
  function control(){
    const check={...order('check'),physical:true}
    if(current().checked)return div('comb-info','Kontrollen er lagt i månedsplanen.')
    const q=quote(check)
    return q.reason?note('Kontroll med effekt på vekst og sverming · '+q.reason):
      btn('Fullfør kontroll · '+q.label,()=>perform(check,overview),'primary wide')
  }
  function summary(){
    const f=combView(game(),current())
    return div('comb-summary',...['Yngel','Pollen','Honning'].map((label,i)=>
      div('',bold(f.filter(a=>[a.brood,a.pollen,a.honey||a.brood&&a.stores][i]).length),label)))
  }
  function grid(){
    const frames=combView(game(),current())
    page('Dronninggitter',caption(),div('comb-top',topArt(frames,needsWall(current()),current().insulated,seen,true)),
      btn('Løft av dronninggitter',overview,'primary wide'),btn('Sett kassen tilbake',()=>{level=1;overview()}))
  }
  function overview(){
    const h=current()
    const frames=view()
    const wall=!level&&needsWall(h)
    const top=div('comb-top',topArt(frames,wall,h.insulated,seen),
      div('comb-targets',frames.map(f=>btn('',()=>lift(f.pos),'comb-hit',{'aria-label':'Løft ramme '+(f.pos+1)})),
        wall?btn('',wallPanel,'comb-hit',{'aria-label':'Flytt pakkevegg'}):null))
    const seenBoth=frames.filter(f=>seen.has(f.key+':0')&&seen.has(f.key+':1')).length
    const down=()=>{level--;if(level===0&&game().gear.grid?.left)grid();else overview()}
    const up=()=>{level++;overview()}
    page('Kube '+id+' · '+levelTitle(level),caption(),
      div('comb-line',bold(frames.filter(f=>f.covered).length+' av '+frames.length+' med bier'),seenBoth+' undersøkt'),
      top,
      note('Trykk på en ramme for å løfte den. Grønt nummer betyr at du har sett begge sider.'),
      wall?btn(wallName(h)+' etter ramme '+slots(h),wallPanel,'subtle wide'):null,
      level?btn('Løft av skattekasse '+level,down,'primary wide'):summary(),
      level<h.boxes?btn('Sett tilbake skattekasse '+(level+1),up,'subtle wide'):null,
      level?null:control(),
      btn('Lukk kuben',back,'flat wide'))
  }
  function wallPanel(){
    const h=current(),n=slots(h)
    page('Pakkevegg · Kube '+id,caption(),
      div('comb-top comb-mini',topArt(view(),true,h.insulated,seen)),
      bold(wallName(h)+' etter ramme '+n),
      note('Kuben har '+(10-n)+' reserverammer på lager. Under ti rammer med bier må pakkeveggen stå i. Ved ti rammer tas den ut.'),
      n<9?offer(order('expand'),overview,'Utvid til '+(n+1)+' rammer'):note('Den siste rammen settes inn når biene dekker ti rammer.'),
      n>view().filter(f=>f.covered).length?offer(order('contract'),overview,'Flytt veggen ett hakk inn'):null,
      note('Isolerte vegger på lager · '+(game().supplies.wall||0)+'. En isolert vegg tett inntil biene sparer 1 kg fôr i kalde måneder.'),
      offer(order(h.insulated?'storeWall':'insulate'),overview),btn('Tilbake til kassen',overview))
  }
  function exchange(f){
    const h=current()
    const candidates=game().hives.filter(b=>b.power&&site(b)===site(h)&&b.away===h.away&&(!level||b.id===id))
    const choose=el('select',{'aria-label':'Velg kube'},candidates.map(b=>el('option',{value:b.id},'Kube '+b.id+' · '+strengthText(b))))
    choose.value=id
    const list=div('comb-swaps')
    function options(){
      const b=game().hives[Number(choose.value)-1]
      list.replaceChildren(...combView(game(),b,level).filter(a=>a.key!==f.key).map(a=>{
        const o={type:'swap',ids:[id,b.id],i:f.i,j:a.i,key:f.key,targetKey:a.key}
        const {reason}=quote(o)
        return btn('Ramme '+(a.pos+1)+' · '+a.label+(reason?' · '+reason:''),()=>perform(o,overview),'subtle wide',{disabled:!!reason})
      }))
    }
    choose.onchange=options;options()
    page('Bytt ramme '+(f.pos+1),bold(f.label),note('Velg rammen du vil bytte med. Biene og dronningen blir i sin egen kube ved bytte mellom kuber. Byttet tar 5 min.'),
      choose,list,btn('Avbryt',()=>lift(f.pos)))
  }
  function lift(pos,side=0,brushed=false,turn=false){
    const frames=view(),f=frames[pos]
    if(!f)return overview()
    const {image,kinds}=frameArt(f,side,brushed)
    seen.add(f.key+':'+side)
    const packet=type=>({...order(type),i:f.i,key:f.key})
    const picture=div('comb-face'+(turn?' turned':''),image)
    const zoom=btn('Forstørr',()=>{
      const large=picture.classList.toggle('enlarged')
      zoom.textContent=large?'Vis hele':'Forstørr'
      if(large){
        picture.scrollLeft=(picture.scrollWidth-picture.clientWidth)/2
        picture.scrollTop=(picture.scrollHeight-picture.clientHeight)/2
      }
    })
    const queen=f.queen===side
    const panel=el('details',{class:'comb-options'},el('summary',{},'Arbeid med rammen'),
      div('inspection',btn('Bytt plass med en ramme',()=>exchange(f)),
        f.drone?offer(packet('cut'),overview):null,
        f.honey&&!f.brood?offer(packet('extract'),overview,'Høst '+f.honey+' kg'):null,
        f.brood?offer(packet('split'),overview,'Lag avlegger med denne rammen'):null,
        f.wax?offer(packet('drawn'),overview):!level&&!f.brood&&!f.stores&&!f.pollen&&f.queen<0?offer(packet('wax'),overview):null))
    page('Ramme '+(pos+1)+' · Side '+(side?'B':'A'),
      div('comb-line',bold('Kube '+id),levelTitle(level)),picture,
      tools(btn('Forrige',()=>lift(pos-1),'subtle',{disabled:!pos}),
        btn('Snu ramme',()=>lift(pos,1-side,brushed,true),'primary'),
        btn('Neste',()=>lift(pos+1),'subtle',{disabled:pos===frames.length-1})),
      bold(f.label+(f.honey?' · '+f.honey+' kg høsteklar':'')+(f.covered?' · Med bier':' · Uten bier')),
      div('comb-key',kinds.map(kind=>el('span',{},el('i',{style:'background:'+(tones[kind]||'#ffd674')}),kind))),
      queen?div('comb-info','Dronningen er her · turkis merke'):null,
      f.cells&&side?div('comb-warn','Svermceller nederst på rammen'):null,
      f.mites&&!brushed?div('comb-warn','Varroa på biene · se etter røde prikker'):null,
      tools(zoom,f.covered?btn(brushed?'Vis biene igjen':'Børst biene til side',()=>lift(pos,side,!brushed)):null),
      panel,btn('Sett rammen tilbake',overview,'primary wide'))
  }
  overview()
}
