// Only manual, private Bigårdsmesteren backups; never the BiControl database.
const config={
  apiKey:'AIzaSyCFtUtNlu2ZyyploD6TKr8wWhZqx3fXYnI',
  authDomain:'bigardsmesteren.firebaseapp.com',
  projectId:'bigardsmesteren',
  storageBucket:'bigardsmesteren.firebasestorage.app',
  messagingSenderId:'792754683690',
  appId:'1:792754683690:web:b369e59f5cd11997712853'
}
let pending
export async function firebaseSDK(){
  const root='https://www.gstatic.com/firebasejs/10.12.5/'
  return Promise.all(['app','auth','firestore'].map(name=>import(root+'firebase-'+name+'.js')))
}
export function createBackupClient([app,A,D]){
  const name='bigardsmesteren'
  const game=app.getApps().find(a=>a.name===name)||app.initializeApp(config,name)
  const auth=A.initializeAuth(game,{persistence:A.inMemoryPersistence})
  const db=D.initializeFirestore(game,{localCache:D.memoryLocalCache()})
  const ref=()=>{
    if(!auth.currentUser)throw Error('signed-out')
    return D.doc(db,'players',auth.currentUser.uid,'saves','current')
  }
  return {
    user:()=>auth.currentUser,
    async login(email,password){await A.signInWithEmailAndPassword(auth,email,password)},
    async register(email,password){await A.createUserWithEmailAndPassword(auth,email,password)},
    async reset(email){await A.sendPasswordResetEmail(auth,email)},
    async logout(){await A.signOut(auth)},
    async read(){
      const result=await D.getDocFromServer(ref())
      return result.exists()?result.data():null
    },
    async write(snapshot,revision){
      const payload=JSON.stringify(snapshot)
      if(new Blob([payload]).size>950000)throw Error('size')
      const dest=ref()
      return D.runTransaction(db,async tx=>{
        const previous=await tx.get(dest)
        const current=previous.data()
        if((current?.revision||0)!==revision)throw Error('conflict')
        if(current?.payload===payload)return false
        tx.set(dest,{version:1,revision:revision+1,payload,updatedAt:D.serverTimestamp()})
        return true
      })
    }
  }
}
export function connect(){
  if(!pending)pending=firebaseSDK().then(createBackupClient).catch(e=>{pending=null;throw e})
  return pending
}
