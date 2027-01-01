// Explicit one-time import from the old BiControl backup. Read only.
// Never used by normal game registration, login, read or write.
import {firebaseSDK} from './cloud.js'
const legacyConfig={
  apiKey:'AIzaSyCrQKjTTLE5tW6vY3z9YTkcJ5uEAtGeymE',
  authDomain:'birkt-e8517.firebaseapp.com',projectId:'birkt-e8517',
  appId:'1:88962379556:web:9f51c9e496f42e703ecdb1'
}
export async function readLegacy(email,password,sdk){
  const [app,A,D]=sdk||await firebaseSDK()
  const old=app.initializeApp(legacyConfig,'old-game-backup-import')
  try{
    const auth=A.initializeAuth(old,{persistence:A.inMemoryPersistence})
    const db=D.initializeFirestore(old,{localCache:D.memoryLocalCache()})
    try{
      const result=await A.signInWithEmailAndPassword(auth,email,password)
      const doc=await D.getDocFromServer(D.doc(db,'users',result.user.uid,'bigardsmesteren','save-v1'))
      return doc.exists()?doc.data():null
    }finally{await A.signOut(auth)}
  }finally{await app.deleteApp(old)}
}
