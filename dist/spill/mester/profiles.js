import {el} from '../../ui.js'
import {world,yards,claimIds} from './world.js'
import {mapView} from './map-view.js'
import {store} from './storage.js'
import {project} from './engine.js'

const root='bigardsmesteren.fjordland.'
const div=(cls,...nodes)=>el('div',{class:cls},nodes)
const strong=s=>el('strong',{},s)
const hint=s=>el('p',{class:'hint'},s)
const btn=(s,onclick,cls='subtle wide',attrs={})=>el('button',{class:'button '+cls,type:'button',onclick,...attrs},s)
export function directory(storage){
  const read=()=>JSON.parse(storage.getItem(root+'profiles')||'[]')
  const last=()=>storage.getItem(root+'last')||'lokalt'
  const select=id=>storage.setItem(root+'last',id)
  const get=id=>store(storage,id).load()
  function occupied(except){
    const claims={}
    for(const id of ['lokalt',...read().map(p=>p.id)]){
      if(id===except)continue
      const g=get(id).game
      if(!g||g.end)continue
      for(const i of claimIds(project(g).next))claims[i]=id
    }
    return claims
  }
  function save(profile,game,best=null){
    const list=read()
    if(list.some(p=>p.id===profile.id||p.name.toLocaleLowerCase()===profile.name.toLocaleLowerCase()))throw Error('Spillernavnet er i bruk her.')
    const busy=occupied()
    if(claimIds(project(game).next).some(id=>busy[id]))throw Error('En plass er allerede i bruk i denne nettleseren.')
    store(storage,profile.id).save(game,best)
    storage.setItem(root+'profiles',JSON.stringify([...list,profile]))
    select(profile.id)
  }
  return {read,last,get,select,save,occupied}
}
const lang={
  nb:{
    title:'Spillerprofil',name:'Spillernavn',choose:'Velg startplass',start:'Start her',available:'ledige',
    guide:'Du starter med to kuber og 10 000 kr. Første plass er gratis. Du kan drive så lenge du vil.',
    note:'Spillmenyene er på norsk.',missing:'Skriv inn et spillernavn.',taken:'Spillernavnet er i bruk.'
  },
  en:{
    title:'Player profile',name:'Player name',choose:'Choose a starting site',start:'Start here',available:'available sites',
    guide:'Start with two hives and 10,000 kr. Your first site is free. Play without a time limit.',
    note:'Gameplay is in Norwegian.',missing:'Enter a player name.',taken:'This player name is already in use.'
  },
  pl:{
    title:'Profil gracza',name:'Nazwa gracza',choose:'Wybierz pasiekę',start:'Zacznij tutaj',available:'wolnych miejsc',
    guide:'Zaczynasz z dwoma ulami i 10 000 kr. Pierwsza działka jest bezpłatna. Grasz bez limitu czasu.',
    note:'Gra jest po norwesku.',missing:'Wpisz nazwę gracza.',taken:'Ta nazwa gracza jest już zajęta.'
  }
}
export function profileUI(api){
  const {modal,close,db,active,switchTo,newGame,cloud}=api
  function list(){
    const entries=db.read()
    if(db.get('lokalt').game)entries.unshift({id:'lokalt',name:'Opprinnelig spill'})
    modal('Spillere',hint('Profilene er lagret i denne nettleseren. Alle her kan åpne dem.'),
      btn('Opprett spillerprofil',()=>register(),'primary wide'),
      entries.map(p=>{
        const g=db.get(p.id).game
        return g?btn([strong(p.name),hint((g.homeLot?yards[g.homeLot].name:'Hjemme')+' · '+g.cash+' kr')],()=>switchTo(p.id),'subtle wide player-row',{'aria-pressed':String(p.id===active())}):null
      }),btn('Innlogging og skylagring',cloud))
  }
  function register(data={}){
    const name=el('input',{type:'text',required:true,maxLength:24,value:data.name||'',autocomplete:'off',placeholder:'Birøkter'})
    const msg=el('p',{class:'hint',role:'alert'})
    const next=btn('',null,'primary wide',{type:'submit'})
    const label=el('span'),guide=hint(''),note=hint('')
    const language=el('select',{'aria-label':'Språk',onchange:refresh},['Norsk','English','Polski'].map((s,i)=>el('option',{value:Object.keys(lang)[i]},s)))
    language.value=data.language||'nb'
    const form=el('form',{class:'player-form',onsubmit:event=>{
      event.preventDefault()
      const p={name:name.value.trim(),language:language.value}
      const words=lang[p.language]
      if(!p.name){msg.textContent=words.missing;return}
      if(db.read().some(q=>q.name.toLocaleLowerCase()===p.name.toLocaleLowerCase())){msg.textContent=words.taken;return}
      choose(p)
    }},language,el('label',{},label,name),guide,note,msg,next)
    modal('Spillerprofil',form,btn('Alle profiler',list))
    function refresh(){
      const words=lang[language.value]
      document.querySelector('#dialog-heading').textContent=words.title
      label.textContent=words.name
      guide.textContent=words.guide
      note.textContent=words.note
      next.textContent=words.choose
      msg.textContent=''
    }
    refresh()
  }
  function choose(p){
    const busy=db.occupied(),free=yards.slice(1).filter(y=>!busy[y.id]),words=lang[p.language]
    if(!free.length)return modal('Fullt kart',hint('Ingen ledige plasser i denne lokale verdenen.'),btn('Spillere',list))
    const dialog=document.querySelector('#game-dialog')
    let dispose
    function release(){
      dialog.removeEventListener('close',release)
      dispose?.()
    }
    const atlas=mapView(null,null,'start',{
      occupied:busy,players:db.read(),language:p.language,words,
      back:()=>{release();register(p)},
      choose:homeLot=>newGame({...p,id:crypto.randomUUID(),worldId:world.id,homeLot})
    })
    modal(words.choose,atlas.view)
    dispose=atlas.mount()
    dialog.addEventListener('close',release,{once:true})
  }
  return {list,register}
}
