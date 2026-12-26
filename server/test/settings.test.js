import {login} from './login.js'
import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
process.env.SECUREAUDIT_DATA=mkdtempSync(tmpdir()+'/sa-')
const {app}=await import('../src/app.js')
let srv,url
before(()=>{return new Promise(r=>{srv=app.listen(0,'127.0.0.1',()=>{url=`http://127.0.0.1:${srv.address().port}/api`;r()})}).then(()=>login(url))})
after(()=>srv.close())
const put=(s,body)=>fetch(`${url}/settings/${s}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
const upload=(kind,buf)=>{const f=new FormData();f.append('file',new Blob([buf]),'x.png');return fetch(`${url}/images/${kind}`,{method:'POST',body:f})}
const json=async p=>(await fetch(url+p)).json()
test('individual and organization setup',async()=>{
 assert.equal((await put('setup',{accountType:'individual',workspace:{name:'My space'},profile:{fullName:'Asha Rao',email:'bad'}})).status,400)
 assert.equal((await put('setup',{accountType:'individual',workspace:{name:'My space'},profile:{fullName:'Asha Rao',email:'asha@example.com'}})).status,200)
 assert.equal((await put('setup',{accountType:'organization',workspace:{organizationName:''}})).status,400)
 assert.equal((await put('workspace',{accountType:'organization',workspace:{organizationName:'Demo Org',industry:'Education',email:'it@example.org',website:'javascript:alert(1)'}})).status,400)
 assert.equal((await put('workspace',{accountType:'organization',workspace:{organizationName:'Demo Org',industry:'Education',email:'it@example.org'}})).status,200)
 assert.equal(JSON.parse(readFileSync(process.env.SECUREAUDIT_DATA+'/orgs/'+(await import('node:fs')).readdirSync(process.env.SECUREAUDIT_DATA+'/orgs')[0]+'/settings.json')).workspace.organizationName,'Demo Org')})
test('disabled modules are rejected, then work again',async()=>{
 const run=()=>{const f=new FormData();f.append('sample','true');return fetch(url+'/audits/logs',{method:'POST',body:f})}
 assert.equal((await put('audit',{modules:[]})).status,400)
 await put('audit',{modules:['config'],defaultType:'config'});assert.equal((await run()).status,400)
 await put('audit',{modules:['config','logs','time','inventory']});assert.equal((await run()).status,201)})
test('report preferences change the report',async()=>{
 await put('report',{footer:'Internal only',dpdp:false,remediation:false,score:false})
 const r=await json('/report.json')
 assert.equal(r.header,'Demo Org');assert.equal(r.footer,'Internal only');assert.equal(r.score,null)
 assert.ok(r.findings.every(f=>!f.fix&&f.mappings.every(m=>m.framework!=='DPDP')))
 await put('report',{findings:false});assert.equal((await json('/report.json')).findings,null)
 assert.equal(Buffer.from(await (await fetch(url+'/report.pdf')).arrayBuffer()).subarray(0,4).toString(),'%PDF')})
test('image upload, serve and remove',async()=>{
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpMIQAAAABJRU5ErkJggg==','base64')
 assert.equal((await upload('avatar','<svg/>')).status,400)
 assert.equal((await upload('other',png)).status,400)
 for(const k of ['avatar','logo'])assert.equal((await upload(k,png)).status,200)
 assert.equal((await fetch(url+'/images/avatar')).headers.get('content-type'),'image/png')
 assert.equal((await fetch(url+'/report.pdf')).status,200)
 await fetch(url+'/images/avatar',{method:'DELETE'});assert.equal((await fetch(url+'/images/avatar')).status,404)})
