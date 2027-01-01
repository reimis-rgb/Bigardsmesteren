import assert from 'node:assert/strict'
import {createBackupClient} from './dist/cloud.js'
import {readLegacy} from './dist/legacy-backup.js'
import {backupFrom} from './dist/spill/mester/account-ui.js'
import {start} from './dist/spill/mester/engine.js'
function mock(){
  const calls=[], records=new Map(), sessions=new Map(), apps=[]
  const stamp={server:true}
  const SDK=[
    {
      getApps:()=>apps,
      initializeApp(config,name){const a={config,name};apps.push(a);calls.push(['app',config.projectId]);return a},
      async deleteApp(a){calls.push(['delete-app',a.config.projectId])}
    },
    {
      inMemoryPersistence:'memory',
      initializeAuth(a,opts){assert.equal(opts.persistence,'memory');const s={a,currentUser:null};sessions.set(a.name,s);return s},
      async signInWithEmailAndPassword(s,email){s.currentUser={uid:email,email};return {user:s.currentUser}},
      async createUserWithEmailAndPassword(s,email){s.currentUser={uid:email,email};return {user:s.currentUser}},
      async sendPasswordResetEmail(s,email){calls.push(['reset',s.a.config.projectId,email])},
      async signOut(s){s.currentUser=null;calls.push(['logout',s.a.config.projectId])}
    },
    {
      memoryLocalCache:()=>({}),
      initializeFirestore(a){return a},
      doc(a,...path){return [a.config.projectId,...path].join('/')},
      async getDocFromServer(ref){calls.push(['read',ref]);return {exists:()=>records.has(ref),data:()=>records.get(ref)}},
      async runTransaction(db,fn){
        calls.push(['transaction',db.config.projectId])
        return fn({get:ref=>({data:()=>records.get(ref)}),
          set:(ref,data)=>{calls.push(['write',ref]);records.set(ref,data)}})
      },
      serverTimestamp:()=>stamp
    }
  ]
  return {SDK,calls,records,sessions,stamp}
}
const {SDK,calls,records,sessions,stamp}=mock()
const c=createBackupClient(SDK)
await assert.rejects(c.read(),/signed-out/)
await c.register('test-user','password')
assert.equal(c.user().uid,'test-user')
assert.equal(await c.read(),null)
const snapshot={profile:null,game:start(120),best:null}
const live='bigardsmesteren/players/test-user/saves/current'
assert.equal(await c.write(snapshot,0),true)
assert.equal(records.get(live).revision,1)
assert.equal(records.get(live).updatedAt,stamp)
assert.deepEqual(backupFrom(await c.read()),snapshot)
assert.equal(await c.write(snapshot,1),false)
assert.equal(calls.filter(x=>x[0]==='write').length,1)
await assert.rejects(c.write({...snapshot,best:1},0),/conflict/)
assert.equal(await c.write({...snapshot,best:1},1),true)
assert.equal(records.get(live).revision,2)
await assert.rejects(c.write('x'.repeat(950001),2),/size/)
await c.reset('test-user')
assert.ok(calls.some(x=>x[0]==='reset'&&x[1]==='bigardsmesteren'))
assert.throws(()=>backupFrom({version:1,revision:1,payload:'{}'}),/invalid/)
assert.throws(()=>backupFrom({version:1,revision:1,payload:'invalid'}),/invalid/)
assert.equal(calls.filter(x=>x[1]==='birkt-e8517').length,0)
const old='birkt-e8517/users/legacy-user/bigardsmesteren/save-v1'
const oldSave={version:1,revision:4,payload:JSON.stringify(snapshot)}
records.set(old,oldSave)
assert.deepEqual(await readLegacy('legacy-user','old-password',SDK),oldSave)
assert.equal(sessions.get('old-game-backup-import').currentUser,null)
assert.equal(c.user().uid,'test-user')
assert.deepEqual(records.get(old),oldSave)
assert.equal(calls.filter(x=>x[0]==='write'&&x[1].startsWith('birkt-e8517/')).length,0)
await c.logout()
assert.equal(c.user(),null)
console.log('Godkjent. Separat prosjekt og konto, privat sti, lesing, lagring, uendret kopi, revisjonskonflikt, størrelsesgrense, validering, passordreset og gammel kopi kun for lesing.')
