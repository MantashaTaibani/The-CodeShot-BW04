import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {login} from './login.js'
process.env.SECUREAUDIT_DATA=mkdtempSync(tmpdir()+'/sa-')
const {app}=await import('../src/app.js')
test('auth, roles and isolation',async t=>{
 const srv=app.listen(0,'127.0.0.1');await new Promise(r=>srv.on('listening',r));t.after(()=>srv.close())
 const url=`http://127.0.0.1:${srv.address().port}/api`,anon=await login(url)
 const send=(f,path,body,method='POST',headers={})=>f(url+path,{method,headers:{'content-type':'application/json','x-sa':'1',...headers},body:JSON.stringify(body)})
 assert.equal((await anon(url+'/dashboard')).status,401)
 const ws=await (await send(fetch,'/org/workspaces',{name:'IT'})).json()
 const creds={email:'v@example.com',password:'viewer-pass-123'}
 assert.equal((await send(fetch,'/org/members',{...creds,fullName:'View Er',role:'viewer',workspaces:[ws.id]})).status,200)
 const cookie=(await send(anon,'/auth/login',creds)).headers.get('set-cookie').split(';')[0]
 const as=(u,o={})=>anon(u,{...o,headers:{cookie,...o.headers}})
 const me=await (await as(url+'/auth/me')).json();assert.deepEqual(me.workspaces.map(w=>w.id),[ws.id])
 assert.equal((await send(as,'/audits/config',{sample:'true'})).status,403)
 assert.equal((await send(as,'/org/workspaces',{name:'x'})).status,403)
 const all=(await (await fetch(url+'/auth/me')).json()).workspaces
 assert.equal((await as(url+'/dashboard',{headers:{'x-workspace':all[0].id}})).status,403)
 const dash=async id=>(await fetch(url+'/dashboard',{headers:{'x-workspace':id}})).json()
 const first=(await dash(ws.id)).findings[0].id
 await send(fetch,'/findings/'+first,{status:'Resolved'},'PATCH',{'x-workspace':ws.id})
 assert.equal((await dash(all[0].id)).findings.filter(f=>f.status==='Resolved').length,0)
 for(let i=0;i<5;i++)assert.equal((await send(anon,'/auth/login',{...creds,password:'wrong'})).status,401)
 assert.equal((await send(anon,'/auth/login',creds)).status,429)
 await send(fetch,'/auth/logout',{});assert.equal((await fetch(url+'/dashboard')).status,401)
})
