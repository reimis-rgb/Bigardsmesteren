import {el} from '../../ui.js'
import {connect} from '../../cloud.js'
import {decode} from './storage.js'
const hint=text=>el('p',{class:'hint'},text)
const btn=(text,onclick,cls='subtle wide')=>el('button',{type:'button',class:'button '+cls,onclick},text)
export function backupFrom(data){
  if(data===null)return null
  try{
    if(data.version!==1||!Number.isSafeInteger(data.revision)||data.revision<1||typeof data.payload!=='string')throw Error()
    const s=JSON.parse(data.payload)
    if(!decode(JSON.stringify({...s,version:1,revision:1})))throw Error()
    if(s.profile&&(!/^[a-f0-9-]{36}$/.test(s.profile.id)||typeof s.profile.name!=='string'||s.profile.homeLot!==s.game.homeLot))throw Error()
    return s
  }catch{throw Error('invalid')}
}
export async function account(api){
  const {modal,close,snapshot,restore}=api
  const message=hint('Kobler til innlogging …')
  message.setAttribute('role','status')
  modal('Skylagring',message)
  let session
  const problem=e=>({
    'auth/too-many-requests':'For mange forsøk. Prøv igjen senere.',
    'auth/invalid-email':'Kontroller e-postadressen.',
    'auth/invalid-credential':'Sjekk e-post og passord.',
    'auth/wrong-password':'Sjekk e-post og passord.',
    'auth/user-not-found':'Sjekk e-post og passord.',
    'auth/email-already-in-use':'E-postadressen er allerede registrert. Logg inn eller tilbakestill passordet.',
    'auth/weak-password':'Velg et sterkere passord (minst 6 tegn).',
    'auth/operation-not-allowed':'Innlogging er ikke aktivert for spillet ennå.',
    'auth/network-request-failed':'Ingen forbindelse. Spillet er fortsatt lagret lokalt.',
    'permission-denied':'Kontoen har ikke tilgang til spillmappen.',
    'signed-out':'Logg inn på nytt.',
    conflict:'En annen enhet har lagret. Åpne skylagring på nytt før du fortsetter.',
    size:'Spillet er for stort til én sikkerhetskopi.',
    occupied:'En annen lokal profil har en av plassene. Den lokale profilen er beholdt.',
    invalid:'Kopien kunne ikke valideres.'
  })[e.code||e.message]||'Ingen forbindelse til skylagringen. Spillet er fortsatt lagret lokalt.'
  try{session=await connect()}catch(e){message.textContent=problem(e);return}
  const active=()=>message.isConnected&&message.closest('dialog')?.open
  if(!active())return
  const describe=s=>(s.profile?.name||'Lokalt spill')+' · måned '+(s.game.turn+1)+' · '+s.game.cash+' kr'
  const back=()=>session.user()?overview():login()
  function login(register=false){
    const email=el('input',{type:'email',autocomplete:'username',required:true})
    const pass=el('input',{type:'password',autocomplete:register?'new-password':'current-password',required:true,minLength:register?6:1})
    const submit=el('button',{class:'button primary wide',type:'submit'},register?'Opprett spillkonto':'Logg inn')
    message.textContent=''
    const form=el('form',{class:'player-form',onsubmit:async event=>{
      event.preventDefault()
      submit.disabled=true
      message.textContent=register?'Oppretter spillkonto …':'Logger inn …'
      try{
        await (register?session.register(email.value.trim(),pass.value):session.login(email.value.trim(),pass.value))
        if(form.isConnected&&active())await overview()
      }catch(e){if(form.isConnected)message.textContent=problem(e)}
      finally{pass.value='';submit.disabled=false}
    }},el('label',{},'E-post',email),el('label',{},'Passord',pass),submit)
    modal(register?'Opprett spillkonto':'Bigårdsmesteren-innlogging',
      hint('Spillkontoen er separat fra BiControl. Du kan fortsatt spille uten konto.'),form,message,
      btn(register?'Har allerede en spillkonto': 'Opprett spillkonto',()=>login(!register)),
      register?null:btn('Glemt passord',()=>reset(email.value)),
      btn('Hent gammel spillkopi fra BiControl',legacy),
      hint('Du logges ut av skylagringen når spillsiden lastes på nytt.'),btn('Tilbake',close))
  }
  function reset(initial){
    const email=el('input',{type:'email',autocomplete:'email',required:true,value:initial})
    const submit=el('button',{class:'button primary wide',type:'submit'},'Send e-post')
    message.textContent=''
    const form=el('form',{class:'player-form',onsubmit:async event=>{
      event.preventDefault();submit.disabled=true
      try{
        await session.reset(email.value.trim())
        if(form.isConnected)message.textContent='Hvis kontoen finnes, får du en e-post for å velge nytt passord.'
      }catch(e){if(form.isConnected)message.textContent=e.code==='auth/user-not-found'?'Hvis kontoen finnes, får du en e-post for å velge nytt passord.':problem(e)}
      finally{submit.disabled=false}
    }},el('label',{},'E-post',email),submit)
    modal('Tilbakestill passord',hint('Gjelder kun spillkontoen.'),form,message,btn('Tilbake',()=>login()))
  }
  function legacy(){
    const email=el('input',{type:'email',autocomplete:'username',required:true})
    const pass=el('input',{type:'password',autocomplete:'current-password',required:true})
    const submit=el('button',{class:'button primary wide',type:'submit'},'Finn gammel spillkopi')
    message.textContent=''
    const form=el('form',{class:'player-form',onsubmit:async event=>{
      event.preventDefault();submit.disabled=true;message.textContent='Henter gammel spillkopi …'
      try{
        const {readLegacy}=await import('../../legacy-backup.js')
        const backup=backupFrom(await readLegacy(email.value.trim(),pass.value))
        if(!form.isConnected||!active())return
        if(!backup){message.textContent='Ingen gammel spillkopi funnet.';return}
        confirm('Hent gammel spillkopi',describe(backup)+' – kopien lagres lokalt. Samme profil-ID erstattes. Andre profiler beholdes. Lagre deretter i skyen med den nye spillkontoen.',()=>restore(backup),legacy)
      }catch(e){if(form.isConnected)message.textContent=problem(e)}
      finally{pass.value='';submit.disabled=false}
    }},el('label',{},'Gammel BiControl-e-post',email),el('label',{},'BiControl-passord',pass),submit)
    modal('Hent gammel spillkopi',hint('Kun for tidligere spill som ble lagret i BiControl. Den gamle kopien leses, men endres eller slettes ikke.'),form,message,btn('Tilbake',back))
  }
  function confirm(label,info,action,cancel){
    const submit=btn('Bekreft',async()=>{
      submit.disabled=true
      try{await action()}catch(e){if(active()){message.textContent=problem(e);submit.disabled=false}}
    },'primary wide')
    message.textContent=''
    modal(label,hint(info),submit,message,btn('Avbryt',cancel))
  }
  async function overview(){
    message.textContent='Henter status …'
    const logout=btn('Logg ut',async()=>{await session.logout();close()})
    modal('Skylagring',hint(session.user().email),message,logout)
    let data,backup
    try{data=await session.read();backup=backupFrom(data)}
    catch(e){if(active())message.textContent=problem(e);return}
    if(!active())return
    const local=snapshot()
    message.textContent=''
    const updated=data?.updatedAt?.toDate?.()?.toLocaleString('nb-NO')
    modal('Skylagring',hint(session.user().email),hint('Lagring skjer når du trykker på knappen. Ett spill per spillkonto.'),
      el('strong',{},'På enheten'),hint(local?describe(local):'Ingen aktiv lagring'),
      el('strong',{},'Privat spillmappe'),hint(backup?describe(backup)+(updated?' · '+updated:''):'Ingen kopi ennå.'),
      message,
      local?btn('Lagre i skyen',()=>confirm('Lagre i skyen',backup?'Erstatt kopien i skyen med spillet på denne enheten?':'Lagre en privat kopi av denne profilen og spillet?',async()=>{
        const changed=await session.write(local,data?.revision||0)
        if(active())modal(changed?'Spillet er lagret':'Allerede lagret',hint('Kopien ligger i din private spillmappe.'),btn('Lukk',close))
      },overview),'primary wide'):null,
      backup?btn('Hent fra skyen',()=>confirm('Hent spill','Et spill med samme profil-ID på denne enheten erstattes med kopien i skyen. Andre profiler beholdes.',()=>restore(backup),overview)):null,
      btn('Hent gammel spillkopi fra BiControl',legacy),logout)
  }
  if(session.user())await overview()
  else login()
}
