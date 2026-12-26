import {login} from './login.js'
import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {app} from '../src/app.js'
import {sample,TYPES} from '../src/store.js'
process.env.SECUREAUDIT_DATA=(await import('node:fs')).mkdtempSync((await import('node:os')).tmpdir()+'/sa-')
let srv,url
before(()=>{return new Promise(r=>{srv=app.listen(0,'127.0.0.1',()=>{url=`http://127.0.0.1:${srv.address().port}/api`;r()})}).then(()=>login(url))})
after(()=>srv.close())
const post=(type,text,name)=>{const f=new FormData();f.append('file',new Blob([text]),name);return fetch(`${url}/audits/${type}`,{method:'POST',body:f})}
const get=async p=>(await fetch(url+p)).json()
test('health and dashboard',async()=>{
 assert.equal((await get('/health')).status,'ok')
 const d=await get('/dashboard');assert.ok(d.findings.length>10);assert.ok(d.stats.score<100)})
test('each module finds issues in its sample',()=>{for(const t in TYPES)assert.ok(TYPES[t].run(sample(t).data).length,t)})
test('all log rules fire',()=>assert.equal(new Set(TYPES.logs.run(sample('logs').data).map(f=>f.id)).size,5))
test('secure config is clean',async()=>{
 const r=await post('config',readFileSync(new URL('../samples/config-secure.json',import.meta.url)),'ok.json')
 assert.equal(r.status,201);assert.equal((await r.json()).score,100)})
test('JSON logs accepted',async()=>assert.equal((await post('logs','[{"timestamp":"2026-12-20T12:00:00Z","event":"log_cleared","user":"a"}]','l.json')).status,201))
test('bad input rejected',async()=>{
 for(const [t,body,name,code] of [['config','{oops','a.json',400],['config','{}','a.json',400],['time','x','a.exe',400],['config','x'.repeat(2e6),'a.json',413],['constructor','{}','a.json',400]])
  assert.equal((await post(t,body,name)).status,code,t+name)})
test('status update and PDF',async()=>{
 const d=await get('/dashboard')
 const r=await fetch(`${url}/findings/${d.findings[0].id}`,{method:'PATCH',headers:{'content-type':'application/json'},body:'{"status":"Resolved"}'})
 assert.equal(r.status,200)
 const pdf=Buffer.from(await (await fetch(url+'/report.pdf')).arrayBuffer());assert.equal(pdf.subarray(0,4).toString(),'%PDF')})
