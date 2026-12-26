// Usage: npm run platform-admin -- you@example.com [--revoke]
// Stop the API first so it cannot overwrite the change.
import {readJson,writeJson} from '../src/ctx.js'
try{process.loadEnvFile(new URL('../.env',import.meta.url))}catch(e){if(e.code!=='ENOENT')throw e}
const [email,flag]=process.argv.slice(2),d=readJson('db.json',{users:[]}),u=d.users.find(x=>x.email===String(email).toLowerCase())
if(!u){console.error('No account with that email. Sign up in the app first, then run this again.');process.exit(1)}
u.platformAdmin=flag!=='--revoke';writeJson('db.json',d)
console.log(`${u.email}: platform administrator ${u.platformAdmin?'granted':'revoked'}.`)
