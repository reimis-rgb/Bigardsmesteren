import {C} from './config.js'

// Fiktive selgere. Ansikt, navn, utvalg og pris røper ikke avlskvaliteten.
export const sellers=['Liv Mo','Knut Lia','Mira Vik','Eirik Dal','Solveig Ro','Jon Ask',
  'Sara Berg','Ole Lund','Ingrid Eik','Tariq Li','Vera Ås','Petter Bø']
export const wares={
  folk:{first:3,price:C.price.colony,time:1,empty:true,name:'Bifolk med dronning',short:'Bifolk',
    detail:'Et etablert bifolk med dronning flytter inn i en ledig kube.'},
  virgin:{first:5,price:250,time:1,empty:false,name:'Uparet dronning',short:'Uparet',
    detail:'Erstatter dronningen i et bifolk. Dronningen pares i løpet av den første måneden. Da blir det ingen avling.'},
  mated:{first:6,price:C.price.queen,time:1,empty:false,name:'Paret dronning',short:'Paret',
    detail:'Erstatter dronningen i et bifolk. Biene kan samle honning allerede denne måneden.'},
  nuc:{first:6,price:1200,time:1,empty:true,name:'Avlegger',short:'Avlegger',
    detail:'Et lite bifolk med ung dronning trenger en ledig kube. Det vokser raskt, men gir lite honning de første månedene.'}
}
const kinds=Object.keys(wares)
export const waitMonths=6
export const gradeNames=['Ukjent','Svært dårlig','Dårlig','Middels','God','Svært god']
export const isPurchase=a=>a?.type==='market'
export const purchases=g=>[...g.ledger,...g.plan].filter(isPurchase)
export const dueNow=g=>g.ledger.filter(a=>isPurchase(a) && a.turn+waitMonths===g.turn)
export const titleOf=a=>wares[a.kind].name+' · '+sellers[a.seller]+' · Kube '+a.ids[0]

// Egne trekninger gjør at en tur, ny innlasting eller angring aldri endrer tilbudet.
function draw(seed,stream,index){
  let x=(seed ^ Math.imul(stream+1,0x9e3779b1) ^ Math.imul(index+1,0x85ebca6b))>>>0
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return (x^(x>>>16))>>>0
}
function shuffled(seed,stream){
  const list=sellers.map((_,i)=>i)
  for(let i=list.length-1;i>0;i--){
    const j=draw(seed,stream,i)%(i+1)
    const tmp=list[j]
    list[j]=list[i]
    list[i]=tmp
  }
  return list
}

// Alle åpne varegrupper har flere selgere og minst ett tilbud til grunnpris.
export function offers(g,seller){
  if(!Number.isInteger(seller)||seller<0||seller>=sellers.length)return []
  const open=kinds.filter(k=>g.turn%12+1>=wares[k].first)
  if(!open.length)return []
  const pos=shuffled(g.seed,100+g.turn).indexOf(seller)
  const n=open.length
  const indices=[pos%n]
  if(n>1 && draw(g.seed,200+g.turn,seller)%3===0)indices.push((pos+1)%n)
  return indices.map(idx=>{
    const kind=open[idx],item=wares[kind]
    const extra=pos<n?0:draw(g.seed,300+g.turn,seller*4+idx)%6
    return {seller,kind,cost:item.price+extra*(item.empty?50:25),time:item.time}
  })
}

// En kjøpt dronning påvirker verken vurdering, vekst eller avling før fristen.
export function grade(g,line){
  if(line?.kind==='bred')return line.stars
  if(!line || g.turn<line.turn+waitMonths)return 0
  const rank=shuffled(g.seed,1).indexOf(line.seller)
  const typical=[1,1,2,2,2,3,3,4,4,4,5,5][rank]
  const sample=draw(g.seed,500+line.turn,line.seller*4+kinds.indexOf(line.kind))%10
  return Math.min(5,Math.max(1,typical+(sample<2?-1:sample>7?1:0)))
}
export function qualityFactor(g,h){
  const stars=grade(g,h.line)
  return stars ? 1+(stars-3)*.17 : 1
}
export function marketQuote(g,order){
  const {seller,kind,ids}=order
  const offer=offers(g,seller).find(a=>a.kind===kind)
  if(!offer)return {error:'unavailable'}
  if(g.plan.some(a=>isPurchase(a)&&a.seller===seller&&a.kind===kind))return {error:'reserved'}
  const h=Array.isArray(ids)&&ids.length===1 && Number.isInteger(ids[0])?g.hives[ids[0]-1]:null
  if(!h)return {error:'select'}
  if(wares[kind].empty){
    if(h.power)return {error:'empty'}
  }else{
    if(!h.power)return {error:'living'}
    if(!h.age || h.line?.turn===g.turn)return {error:'newQueen'}
  }
  return {offer,h}
}
