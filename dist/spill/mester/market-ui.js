import {strengthText} from './comb.js'
import {familyBook} from './farm-ui.js'
import {el} from '../../ui.js'
import {month,year} from './engine.js'
import {C} from './config.js'
import {months,errors} from './labels.js'
import {isGoods,itemTitle} from './catalog.js'
import {cartFor} from './trip.js'
import {sellers,wares,offers,grade,gradeNames,purchases,isPurchase,titleOf,waitMonths} from './market.js'
import {stall,fairScene} from './stalls.js'
import {season} from './landscape.js'
import {places,stopId,route,timeLabel,homeId,isUsed,secondHand,secondHandLabel,inventoryNames} from './places.js'
import {productArt} from './shop.js'

const div=(cls,...args)=>el('div',{class:cls},args)
const strong=label=>el('strong',{},label)
const span=label=>el('span',{},label)
const hint=label=>el('p',{class:'hint'},label)
const button=(text,onclick,cls='subtle',attrs={})=>el('button',{type:'button',class:'button '+cls,onclick,...attrs},text)
const when=turn=>months[month({turn})].toLowerCase()+' år '+year({turn})
const revealDate=turn=>'1. '+when(turn+waitMonths)
export function rating(g,a){
  const n=grade(g,a)
  return n?div('grade-result',el('span',{'aria-label':n+' av 5',class:'grade-stars'},'★'.repeat(n)+'☆'.repeat(5-n)),strong(gradeNames[n])):
    div('grade-result pending',strong('Ukjent'),span(revealDate(a.turn)))
}
export function bookLine(g,a){
  return div('book-line',strong(sellers[a.seller]+' · Kube '+a.ids[0]),
    span(wares[a.kind].name+' · '+when(a.turn)),rating(g,a))
}
export function queenBook(g,api,back){
  const list=purchases(g).slice().reverse()
  const records=div('journal')
  const filter=el('select',{'aria-label':'Filtrer på birøkter'},
    el('option',{value:'all'},'Alle birøktere'),
    sellers.map((name,i)=>list.some(a=>a.seller===i)?el('option',{value:String(i)},name):null))
  function refresh(){
    records.replaceChildren(...list.filter(a=>filter.value==='all'||a.seller===Number(filter.value)).map(a=>bookLine(g,a)))
  }
  filter.onchange=refresh
  refresh()
  api.modal('Dronningboka',familyBook(g),hint('Etter seks måneder får hver dronning én til fem stjerner. Sammenlign egne kjøp for å finne gode selgere.'),
    list.length?filter:hint('Ingen kjøp ennå. Her blir hver dronning knyttet til selgeren og kuben den kom til.'),
    records,button('Tilbake',back||api.close,'subtle wide'))
}
function calendar(g){
  return div('season-list',Object.values(wares).map(item=>
    div(month(g)>=item.first?'for-sale':'later',span(item.name),strong('Fra 1. '+months[item.first].toLowerCase()))))
}
export function seasonDialog(g,api){
  api.modal('Salgsdatoer',calendar(g),hint('Hvert år selges bier fra datoene over og ut desember. Nye og brukte varer selges hele året.'),
    hint('Besøk birøkterne for å finne ut hva de selger. Etter seks måneder kan du se kvaliteten i dronningboka.'),
    button('Tilbake',api.close,'subtle wide'))
}

export function marketView(base,trip,api){
  const {money,hours,modal,close,depart,change,openMap}=api
  const site=places[stopId(trip)],i=site.seller,used=site.type==='used'
  const square=site.type==='square'
  const visited=new Set(base.visitedStalls||[])
  const m=month(base),packed=trip.packed||0
  const time=route(stopId(trip),homeId,trip.base).km+' km · '+timeLabel(route(stopId(trip),homeId,trip.base).seconds)
  let basket=trip.basket.slice()
  const historyFor=id=>purchases(base).filter(a=>a.seller===id).reverse()
  const stock=used?secondHand(base,i):offers(base,i)
  const history=historyFor(i)
  const budget=div('market-budget')
  const head=div('fair-top',el('h2',{},site.name),budget)
  const shelf=div('visit-offers')
  const cartBtn=button('Handlekurv',cart,'subtle')
  const leave=button('',depart,'primary')
  const status=el('p',{role:'status',class:'market-status'})
  const booth=square?null:div('visit-place '+season(m),fairScene(m),stall(i))
  const words=used?'Jeg selger brukt utstyr. Jeg har én av hver vare denne måneden.':
    (square?m>=3:stock.length)?'Dette har jeg til salgs i '+months[m].toLowerCase()+'.':'Velkommen! Jeg begynner å selge bier 1. mars.'
  const bio=div('host-info',booth,strong(used?'Brukt utstyr':'Birøkter'),el('p',{},words),
    history.length?el('details',{},el('summary',{},'Mine kjøp her ('+history.length+')'),history.map(a=>bookLine(base,a))):null)
  const steer=button('Kart · Kjør videre',()=>openMap('all'))
  const nav=div('market-nav',steer,button('Dronningboka',()=>queenBook(base,api)),button('Sesong',()=>seasonDialog(base,api)))
  const pay=div('market-pay',status,div('market-actions',cartBtn,leave))
  const stands=div('stands')
  const view=square?div('market-view',head,nav,
    div('fair-tip',button('Min salgsbod',api.sales,'subtle'),m<3?'Salget åpner 1. mars. Trykk på en bod for å hilse på birøkteren.':'Trykk på en bod for å se hva birøkteren selger.'),
    div('fairground '+season(m),fairScene(m),stands),pay):div('visit-page',head,nav,div('visit-content',bio,shelf),pay)
  if(square)sellers.forEach((name,id)=>{
    stands.append(el('button',{type:'button',class:'stall',onclick:()=>visitSeller(id)},
      stall(id),strong(name),el('span',{class:'found-goods'})))
  })
  function visitSeller(id){
    if(!visited.has(id)){
      visited.add(id)
      api.visit([...visited])
      refresh()
    }
    const items=offers(base,id)
    const previous=historyFor(id)
    const {next}=cartFor(base,basket)
    modal(sellers[id],div('merchant',stall(id),el('p',{},words)),
      items.map(a=>offerCard(a,next)),items.length?qualityHint():calendar(base),
      previous.length?el('details',{},el('summary',{},'Mine kjøp her ('+previous.length+')'),previous.map(a=>bookLine(base,a))):null,
      button('Tilbake til bodene',close,'subtle wide'))
  }
  function qualityHint(){
    return hint('Kvaliteten er ukjent til '+revealDate(base.turn)+'.')
  }
  function updateStands(){
    for(const [id,node] of Array.from(stands.children).entries()){
      const found=visited.has(id)
      const picked=basket.some(k=>isPurchase(k)&&k.seller===id)
      const label=found?(offers(base,id).map(a=>wares[a.kind].short).join(' · ')||'Fra mars'):''
      node.lastChild.textContent=(picked?'✓ ':'')+label
      node.setAttribute('aria-label','Besøk '+sellers[id]+(found?' · '+label:''))
    }
  }
  function changeCart(list,text){
    if(!cartFor(base,list).next)return false
    basket=list
    change(basket)
    refresh()
    status.textContent=text
    return true
  }
  function cart(){
    const {next,total:sum,time:spent}=cartFor(base,basket)
    const rows=basket.map((a,j)=>{
      const entry=next.plan[base.plan.length+j]
      const text=isGoods(a)?itemTitle(a):isPurchase(a)?titleOf(a):isUsed(a)?secondHandLabel(a):api.names[entry.type]
      const cut=()=>basket.filter((_,idx)=>idx!==j)
      const locked=!cartFor(base,cut()).next
      return div('market-item',strong(text),div('pair',span(money(entry.cost)),
        j<packed?span('I bilen'):button('Ta ut',()=>{if(changeCart(cut(),'Fjernet fra kurven'))cart()},'flat',{'aria-label':'Ta ut '+text,disabled:locked})),
        locked&&j>=packed?hint('Fjern først varen som avhenger av dette kjøpet.'):null)
    })
    modal('Handlekurv',rows.length?rows:hint('Kurven er tom.'),
      div('pair',strong('Totalt'),strong(money(sum)+' · '+api.duration(spent))),
      button('Tilbake',close,'subtle wide'),button('Kart · Kjør videre',()=>{close();openMap('all')},'subtle wide'),
      button('Kjør hjem · '+time,()=>{close();depart()},'primary wide'))
  }
  function refresh(){
    const {next,total:sum}=cartFor(base,basket)
    budget.replaceChildren(strong(months[m]+' · år '+year(base)),span(money(next.cash)+' · '+hours(next.hours)))
    cartBtn.textContent='Kurv ('+basket.length+')'
    leave.textContent=(basket.length?'Kjør hjem · '+money(sum):'Kjør hjem')+' · '+time
    if(square)return updateStands()
    const items=stock.map(a=>offerCard(a,next))
    if(!stock.length)items.push(calendar(base))
    if(!used&&stock.length)items.push(qualityHint())
    shelf.replaceChildren(...items)
  }
  function offerCard(a,next){
    const match=b=>b?.seller===a.seller&&a.kind===b.kind
    const sold=next.plan.some(match)
    const inCart=basket.some(match)
    const label=used?inventoryNames[a.kind]:wares[a.kind].name
    const error=used&&!sold?cartFor(base,[...basket,a]).error:null
    const add=()=>used?changeCart([...basket,a],label+' lagt i kurven'):pick(a)
    const title=sold?(inCart?'I kurven':'Solgt'):(used?'Legg i kurven':'Velg kube')
    return div('offer',used?productArt(a.kind):null,div('pair',strong(label),strong(money(a.cost))),
      used?hint('Brukt · Nypris '+money(C.price[a.kind])+' · '+hours(a.time)):hint(wares[a.kind].detail),
      error?hint(errors[error]):null,
      button(title,add,'primary wide',{disabled:sold||!!error,'aria-label':title+' · '+label}))
  }
  function pick(a){
    const {next}=cartFor(base,basket),item=wares[a.kind]
    const options=next.hives.filter(h=>item.empty?!h.power:h.power)
    const select=el('select',{'aria-label':'Velg kube'},options.map(h=>el('option',{value:h.id},
      'Kube '+h.id+(item.empty?' · ledig':' · styrke '+strengthText(h)))))
    const output=div('pick-result')
    function quote(){
      const id=Number(select.value)
      const order={type:'market',seller:a.seller,kind:a.kind,ids:[id]}
      const list=[...basket,order]
      const {error,next:after}=cartFor(base,list)
      output.replaceChildren()
      if(error){
        output.append(hint(errors[error]||'Velg en annen kube.'))
        return
      }
      const add=()=>{
        if(changeCart(list,item.name+' · '+sellers[a.seller]+' · Kube '+id))close()
      }
      output.append(div('pair',span('Tidsbruk'),strong(hours(after.plan.at(-1).time))),
        div('pair',span('Igjen etter kjøp'),strong(money(after.cash)+' · '+hours(after.hours))),
        button('Legg i kurven',add,'primary wide'))
    }
    if(options.length){
      select.onchange=quote
      select.value=String(options.find(h=>item.empty||h.age>0&&h.line?.turn!==next.turn)?.id||options[0].id)
      quote()
    }else{
      output.append(hint(item.empty?'Du trenger en ledig kube. Velg en utstyrsbutikk eller en bruktselger på kartet.':'Du trenger et levende bifolk. Besøk en bod som selger bifolk eller avleggere.'))
      if(item.empty)output.append(button('Finn butikk på kartet',()=>{close();openMap('shop')},'primary wide'))
    }
    modal(item.name,strong(sellers[a.seller]+' · '+money(a.cost)),
      hint(item.detail),hint('Du får vurderingen '+revealDate(base.turn)+'.'),
      options.length?el('label',{},item.empty?'Velg en ledig kube':'Velg kube for dronningbytte',select):null,output,
      button('Tilbake',square?()=>visitSeller(a.seller):close,'subtle wide'))
  }
  refresh()
  return view
}
