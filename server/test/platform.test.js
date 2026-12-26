import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
process.env.SECUREAUDIT_DATA=mkdtempSync(tmpdir()+'/sa-')
for(const k of ['AI_PROVIDER','AI_MODEL','AI_API_KEY','AI_BASE_URL'])delete process.env[k]
const {app}=await import('../src/app.js')
let srv,url,mock,mockUrl,seen,reply='',owner,viewer,auditor,other,ws2,ws1
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r(`http://127.0.0.1:${s.address().port}`)))
const req=(cookie,path,{method='GET',body,ws,headers={}}={})=>{
 const form=body instanceof FormData
 return fetch(url+path,{method,headers:{'x-sa':'1',...(cookie&&{cookie}),...(ws&&{'x-workspace':ws}),...(body&&!form&&{'content-type':'application/json'}),...headers},body:form?body:body&&JSON.stringify(body)})
}
const json=async(...a)=>(await req(...a)).json()
const code=async(...a)=>(await req(...a)).status
const session=r=>r.headers.get('set-cookie').split(';')[0]
const signup=async(email,org)=>session(await req(null,'/auth/signup',{method:'POST',body:{accountType:'organization',organizationName:org,fullName:'Test Person',email,password:'correct-horse-1',confirm:'correct-horse-1'}}))
const login=async(email)=>session(await req(null,'/auth/login',{method:'POST',body:{email,password:'correct-horse-1'}}))
const data=f=>JSON.parse(readFileSync(process.env.SECUREAUDIT_DATA+'/'+f,'utf8'))
const form=fields=>{const f=new FormData();for(const [k,v] of Object.entries(fields))Array.isArray(v)?f.append(k,new Blob([v[0]]),v[1]):f.append(k,v);return f}
before(async()=>{
 srv=http.createServer(app);url=await listen(srv)+'/api'
 // Stand-in for an AI provider: records what the server sends.
 mock=http.createServer((q,res)=>{let b='';q.on('data',c=>b+=c);q.on('end',()=>{seen={headers:q.headers,body:JSON.parse(b)};res.setHeader('content-type','application/json');res.end(JSON.stringify({content:[{type:'text',text:reply}]}))})})
 mockUrl=await listen(mock)
 owner=await signup('owner@example.com','Org One');other=await signup('other@example.com','Org Two')
 ws1=(await json(owner,'/auth/me')).current
 ws2=(await json(owner,'/org/workspaces',{method:'POST',body:{name:'Second'}})).id
 for(const role of ['viewer','auditor'])assert.equal(await code(owner,'/org/members',{method:'POST',body:{fullName:role,email:role+'@example.com',password:'correct-horse-1',role,workspaces:[ws1]}}),200)
 viewer=await login('viewer@example.com');auditor=await login('auditor@example.com')
})
after(()=>{srv.close();mock.close()})

test('passwords are hashed, session cookie is protected, logout revokes',async()=>{
 assert.ok(!readFileSync(process.env.SECUREAUDIT_DATA+'/db.json','utf8').includes('correct-horse-1'))
 const r=await req(null,'/auth/login',{method:'POST',body:{email:'owner@example.com',password:'correct-horse-1'}})
 assert.match(r.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/)
 const c=session(r)
 assert.equal(await code(c,'/auth/logout',{method:'POST',body:{}}),200)
 assert.equal(await code(c,'/dashboard'),401)
 assert.equal((await fetch(url+'/auth/logout',{method:'POST',headers:{cookie:owner}})).status,403)
})
test('workspace switching, isolation and persistent finding status',async()=>{
 const id=(await json(owner,'/dashboard',{ws:ws1})).findings[0].id
 assert.equal(await code(auditor,'/findings/'+id,{method:'PATCH',body:{status:'In progress'},ws:ws1}),200)
 assert.equal(data(`workspaces/${ws1}.json`).latest&&(await json(owner,'/dashboard',{ws:ws1})).findings.find(f=>f.id===id).status,'In progress')
 assert.equal((await json(owner,'/dashboard',{ws:ws2})).findings.filter(f=>f.status!=='Open').length,0)
 assert.equal((await json(owner,'/auth/me',{ws:ws2})).current,ws2)
 for(const path of ['/dashboard','/controls','/evidence','/report.pdf']){
  assert.equal(await code(other,path,{ws:ws1}),403,path)
  assert.equal(await code(viewer,path,{ws:ws2}),403,path)
 }
})
test('role permissions and audit execution',async()=>{
 const run=c=>code(c,'/audits/config',{method:'POST',body:form({sample:'true'}),ws:ws1})
 assert.equal(await run(viewer),403);assert.equal(await run(auditor),201)
 assert.equal(await code(auditor,'/settings/audit',{method:'PUT',body:{}}),403)
 assert.equal(await code(auditor,'/org/workspaces',{method:'POST',body:{name:'x'}}),403)
 assert.equal((await json(viewer,'/org/overview')).members.length,0)
 const controls=await json(viewer,'/controls',{ws:ws1})
 assert.ok(controls.some(c=>c.status==='Failed'))
 const pdf=Buffer.from(await (await req(viewer,'/report.pdf',{ws:ws1})).arrayBuffer());assert.equal(pdf.subarray(0,4).toString(),'%PDF')
})
test('evidence upload, download, permissions and isolation',async()=>{
 const body=()=>form({title:'Policy',file:['hello','policy.txt']})
 assert.equal(await code(viewer,'/evidence',{method:'POST',body:body(),ws:ws1}),403)
 assert.equal(await code(auditor,'/evidence',{method:'POST',body:form({title:'Bad',file:['<html>','x.html']}),ws:ws1}),400)
 const item=await json(auditor,'/evidence',{method:'POST',body:body(),ws:ws1})
 assert.equal(await (await req(viewer,'/evidence/'+item.id,{ws:ws1})).text(),'hello')
 assert.equal(await code(owner,'/evidence/'+item.id,{ws:ws2}),404)
 assert.equal(await code(other,'/evidence/'+item.id),404)
 assert.equal(await code(auditor,'/evidence/'+item.id,{method:'DELETE',ws:ws1}),403)
 assert.equal(await code(owner,'/evidence/'+item.id,{method:'DELETE',ws:ws1}),200)
})

const good={fullName:'Asha Rao',email:'asha@corp.example',company:'Corp',headcount:'11–20',jobTitle:'CISO',country:'India',requirements:['Security Audits'],referral:'Search Engine',consent:true}
const demo=body=>code(null,'/demo-requests',{method:'POST',body})
test('demo form validation, duplicates, admin-only review and rate limit',async()=>{
 assert.equal(await demo({...good,consent:false}),400)
 assert.equal(await demo({...good,headcount:'7'}),400)
 assert.equal(await demo(good),201);assert.equal(await demo(good),201)
 assert.equal(data('demo-requests.json').length,1)
 assert.equal(await demo({...good,email:'bot@x.example',companyUrl:'spam'}),201)
 assert.equal(data('demo-requests.json').length,1)
 assert.equal(await demo(good),429)
 assert.equal(await code(null,'/platform/demo-requests'),401)
 for(const c of [owner,auditor,viewer])assert.equal(await code(c,'/platform/demo-requests'),403)
 const d=data('db.json');d.users.find(u=>u.email==='owner@example.com').platformAdmin=true
 writeFileSync(process.env.SECUREAUDIT_DATA+'/db.json',JSON.stringify(d))
 const [row]=await json(owner,'/platform/demo-requests');assert.equal(row.company,'Corp')
 assert.equal(await code(owner,'/platform/demo-requests/'+row.id,{method:'PATCH',body:{status:'Contacted'}}),200)
 assert.equal(await code(other,'/platform/demo-requests/'+row.id,{method:'DELETE'}),403)
 assert.equal(await code(owner,'/platform/demo-requests/'+row.id,{method:'DELETE'}),200)
})

test('evidence review: role and workspace checks',async()=>{
 assert.equal(await code(null,'/evidence/x',{method:'PATCH',body:{status:'Verified'}}),401)
 assert.equal(await code(viewer,'/evidence/x',{method:'PATCH',ws:ws1,body:{status:'Verified'}}),403)
})
