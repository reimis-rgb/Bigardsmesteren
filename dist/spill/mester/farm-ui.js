import {strengthText} from './comb.js'
import {lotRoute} from './places.js'
import {yardAt} from './world.js'
import {el} from '../../ui.js'
import {yards,site,spots,atSite,rented,freeNucs,queenPrice,drones,odds} from './apiaries.js'
import {grade,gradeNames} from './market.js'
import {remaining,stockOf} from './equipment.js'
import {illustration} from './product-art.js'
import {months,weather} from './labels.js'

const div=(cls,...args)=>el('div',{class:cls},args)
const strong=s=>el('strong',{},s)
const hint=s=>el('p',{class:'hint'},s)
const button=(s,onclick,cls='subtle wide',attrs={})=>el('button',{type:'button',class:'button '+cls,onclick,...attrs},s)
const option=(n,s)=>el('option',{value:String(n)},s)
const pick=(name,list,fn)=>el('select',{'aria-label':name,onchange:fn},list)
const head=s=>el('h3',{},s)
const panel=(...nodes)=>div('farm-panel',nodes)
const date=t=>months[t%12+1].toLowerCase()+' år '+(1+Math.floor(t/12))
const image=art=>{
  const n=div('farm-art')
  n.innerHTML=illustration({art})
  return n
}
export const stageText={cell:'Dronningcelle',virgin:'Uparet dronning',check:'Klar for kontroll',mated:'Paret dronning'}
export function familyBook(g){
  const past={installQueen:'Satt inn i kube ',sellQueen:'Solgt',discard:'Avsluttet',expired:'Frist utløpt',inspectQueen:'Ikke paret'}
  return el('details',{},el('summary',{},'Egen avl ('+((g.records?.length||0)+(g.brood?.length||0))+')'),
    [...(g.brood||[]),...(g.records||[]).slice().reverse()].map(a=>panel(
      strong('D'+a.batch+' · Mor fra kube '+a.mother),
      hint(date(a.turn??a.start)+' · '+(stageText[a.stage]||past[a.type]+(a.id||''))+(a.price?' · '+a.price+' kr':'')+(a.stars?' · '+gradeNames[a.stars]:'')))))
}
export function farmUI(api){
  const homeName=(g,y)=>y.id||!g.homeLot?y.name:'Hjemme · '+yards[g.homeLot].name
  const {get,modal,quote,commit,money,hours,map,summary,view}=api
  const act=(label,o,after,cls='primary wide')=>{
    const {entry,reason}=quote(o)
    if(!entry)return hint(reason)
    const cost=entry.cost?(entry.cost<0?'+':'')+money(-entry.cost)+' · ':''
    return button(label+' · '+cost+hours(entry.time),()=>{commit(o);after?.(entry)},cls)
  }
  function list(){
    const g=get(),busy=api.occupied()
    modal('Bigårder',summary(g),button('Finn leieplass på kartet',()=>map('yards'),'primary wide'),
      spots(g).map(y=>panel(div('pair',head(homeName(g,y)),strong((g.totals?.[y.id]||0)+' kg')),
        hint(atSite(g,y.id).length+' kuber · '+(y.id?'Leid til og med '+date(g.leases[y.id]-1):'Ingen leie')),
        div('tools',button('Vis kuber',()=>view(y.id),'subtle'),button('Administrer',()=>location(y.id),'subtle')))),
      hint('Produksjon i kg er samlet avling på hver plass gjennom hele spillet.'),
      el('details',{open:false},el('summary',{},'Ledige plasser'),
        div('stack',yards.filter(y=>y.id!==g.homeLot&&!busy[y.id]&&!rented(g,y.id)).sort((a,b)=>a.rent-b.rent).map(y=>button(y.name+' · '+money(y.rent)+'/år',()=>location(y.id))))))
  }
  function location(id){
    const g=get(),y=yards[id],active=rented(g,id),local=atSite(g,id)
    modal(homeName(g,y),summary(g),
      panel(head(yardAt(g,id).detail),hint(id?lotRoute(g.homeLot||0,id).km+' km fra hjemmet · Plass til '+y.max+' kuber · '+money(y.rent)+'/år':'Hjemmebigården har ingen leie eller plassgrense.'),
      active?strong(local.length+' kuber · '+(g.totals?.[id]||0)+' kg produsert'):null,
      active&&id?hint('Leid til og med '+date(g.leases[id]-1)):null),
      id&&(!active||g.leases[id]===g.turn+1)?div('stack',
        hint('Du betaler for 12 måneder på forskudd. Uten fornyelse blir kubene fraktet hjem ved utløp. Returen er inkludert.'),
        act(active?'Forny leien':'Lei plassen',{type:'lease',site:id},()=>location(id))):null,
      active?[button('Flytt kuber hit',()=>transfer(id),'primary wide'),
        div('select-hives',local.map(h=>button('Kube '+h.id,()=>api.hive(h.id),'subtle'))),
        button('Vis denne bigården',()=>view(id))]:null,
      button('Alle bigårder',list))
  }
  function transfer(id){
    const g=get(),sources=spots(g).filter(y=>y.id!==id&&atSite(g,y.id).length)
    if(!sources.length)return modal('Flytt kuber',hint('Du trenger kuber på et annet sted.'),button('Bigårder',list))
    const choices=div('select-hives'),footer=div('stack')
    const from=pick('Flytt fra',sources.map(y=>option(y.id,y.name)),draw)
    const selected=new Set()
    function draw(){
      selected.clear()
      choices.replaceChildren(...atSite(g,Number(from.value)).map(h=>{
        const control=button('Kube '+h.id+(h.power?'':' · tom'),()=>{
          if(selected.has(h.id))selected.delete(h.id)
          else selected.add(h.id)
          control.setAttribute('aria-pressed',String(selected.has(h.id)))
          refresh()
        },'subtle',{'aria-pressed':'false'})
        return control
      }))
      refresh()
    }
    function refresh(){
      footer.replaceChildren(selected.size?act('Kjør med '+selected.size+' '+(selected.size===1?'kube':'kuber'),{type:'transfer',site:id,ids:[...selected]},()=>location(id)):hint('Velg kubene som skal flyttes.'))
    }
    draw()
    modal('Flytt til '+yards[id].name,summary(g),head('Fra bigård'),from,choices,footer,
      hint('Varebilen tar '+(remaining(g,'trailer')?12:4)+' kuber. Turen føres i månedsplanen med tid og kjørekostnad.'),button('Tilbake',()=>location(id)))
  }
  function start(){
    const g=get(),m=g.turn%12+1
    const needs=[!stockOf(g,'cups')?'cellekopper':'',!remaining(g,'needle')?'omlarvingsnål':'',!stockOf(g,'apidea')&&!remaining(g,'mating')?'Apidea':''].filter(Boolean)
    modal('Dronningavl',summary(g),panel(div('farm-intro',image('apidea'),div('',head('Apidea og parekassetter'),
      hint(freeNucs(g)+' ledige · '+stockOf(g,'cups')+' cellekopper · '+remaining(g,'needle')+' bruk av nåla igjen'))),
      needs.length?hint('Du mangler '+new Intl.ListFormat('nb-NO').format(needs)+'. Se Dronningavl i butikken.'):null,
      needs.length?button('Finn butikk',()=>map('shop')):null),
      g.brood.map(q=>panel(div('pair',head('D'+q.batch+' · '+stageText[q.stage]),strong('Morkube '+q.mother)),
        q.site!=null?hint(yards[q.site].name+' · '+date(q.start)):null,
        q.stage==='cell'?[hint('Flytt cellen før månedsskiftet.'),button('Velg plass for Apidea',()=>place(q.batch),'primary wide')]:
        q.stage==='virgin'?[hint('La henne stå til neste måned for paring, eller selg henne uparet nå.'),sell(q)]:
        q.stage==='check'?[hint('Vær ved paring · '+weather[g.calendar[q.start].actual]+' · '+q.chance+' % sjanse. Kontroller nå.'),
          act('Kontroller paring',{type:'inspectQueen',batch:q.batch},e=>modal('D'+q.batch+' · Paringskontroll',head(e.notes[0]),button('Til avlsoversikten',start,'primary wide')))]:[
          hint(gradeNames[q.stars]+' · '+q.stars+'/5 · Bruk eller selg senest i '+date(q.start+2)),
          button('Sett inn i kube',()=>install(q.batch),'primary wide'),sell(q)],
        el('details',{},el('summary',{},'Avslutt forsøket'),act('Avslutt D'+q.batch,{type:'discard',batch:q.batch},start,'subtle wide')))),
      m>=5&&m<=7?(needs.length?null:freeNucs(g)<=g.brood.filter(q=>q.stage==='cell').length?hint('Alle kassettene er opptatt eller reservert.'):button('Velg avlsdronning',mother,'primary wide')):hint('Du kan starte avl fra mai til juli.'),
      button('Min salgsbod',sales),familyBook(g),
      el('details',{open:!g.brood.length},el('summary',{},'Slik fungerer avl i spillet'),
      hint('Velg mor i en frisk kube. Omlarving bruker en cellekopp og noe av bifolkets styrke. Flytt cellen til en parekassett samme måned. Spillet samler celleutvikling og klekking i dette trinnet.'),
      hint('Vær, droner, utstyr og mors kvalitet påvirker resultatet. Kontroller paringen neste måned. Bruk dronningen selv eller selg henne. Ubrukte kassetter kan fylles på nytt.')))
  }
  function mother(){
    const g=get()
    modal('Velg avlsdronning',summary(g),hint('Omlarving tar litt under en halv ramme med bier. Velg et friskt bifolk med minst 7 rammer med bier.'),
      g.hives.filter(h=>h.power).map(h=>panel(head('Kube '+h.id+' · '+yards[site(h)].name),
      hint('Styrke '+strengthText(h)+' · '+(h.line?gradeNames[grade(g,h.line)]:'Middels')+' · '+h.age+' md.'),
      act('Omlarv',{type:'graft',ids:[h.id]},e=>place(e.batch)))),button('Tilbake',start))
  }
  function place(batch){
    const g=get(),forecast=g.calendar[g.turn].forecast
    const bonus=(stockOf(g,'protector')?4:0)+(remaining(g,'incubator')?6:0)+(stockOf(g,'miniFrame')?3:0)
    modal('D'+batch+' · Velg pareplass',summary(g),hint('Værvarsel · '+weather[forecast]+'. Utstyr gir +'+bonus+' prosentpoeng. Beregningen antar middels morslinje.'),
      spots(g).map(y=>panel(head(y.name),hint(drones(g,y.id)+(drones(g,y.id)===1?' sterkt bifolk':' sterke bifolk')+' · ca. '+odds({drones:drones(g,y.id),site:y.id,terrain:yardAt(g,y.id).kind,quality:3,bonus},forecast)+' % sjanse for paring'),
      act('Sett i Apidea',{type:'placeCell',batch,site:y.id},start))),hint('1 kg fôr brukes per kassett. Manglende fôr kjøpes automatisk.'),button('Tilbake',start))
  }
  function install(batch){
    const g=get()
    modal('Sett inn D'+batch,summary(g),hint('Den nye dronningen erstatter den gamle.'),
      g.hives.filter(h=>h.power).map(h=>panel(head('Kube '+h.id+' · '+yards[site(h)].name),hint('Nåværende dronning · '+h.age+' md.'),
        act('Bytt dronning',{type:'installQueen',batch,ids:[h.id]},start))),button('Tilbake',start))
  }
  function sell(b){
    return act(b.stage==='mated'?'Selg paret':'Selg uparet',{type:'sellQueen',batch:b.batch},sales,'subtle wide')
  }
  function sales(){
    const g=get(),queens=g.brood.filter(q=>['mated','virgin'].includes(q.stage))
    const eligible=g.hives.filter(h=>h.power&&!quote({type:'sellColony',ids:[h.id]}).reason)
    modal('Min salgsbod',summary(g),hint('Markedet · Omdømme gir '+money(Math.min(150,10*(g.reputation||0)))+' ekstra per dronning. Salg med fire eller fem stjerner øker omdømmet.'),
      head('Dronninger'),queens.length?queens.map(q=>panel(strong('D'+q.batch+' · '+stageText[q.stage]+' · '+money(queenPrice(g,q))),sell(q))):hint('Ingen dronninger klare for salg.'),
      hint('Et bur koster 25 kr hvis du ikke har et på lager.'),g.trip?hint('Salg føres før kjøpene som ligger i bilen.'):button('Dronningavl',start),
      head('Avleggere og bifolk'),hint('Fra mai til august. Tøm kuben for honning og skattekasser. Behold minst ett bifolk. Kubeutstyret blir igjen.'),
      eligible.map(h=>panel(strong('Kube '+h.id+' · Styrke '+strengthText(h)),act(h.young||h.power<55?'Selg avlegger':'Selg bifolk',{type:'sellColony',ids:[h.id]},sales,'subtle wide'))))
  }
  return {list,location,start,sales,transfer}
}
