import {createHash,randomUUID} from 'node:crypto'
import {mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {ctx,root,readJson,writeJson} from './ctx.js'
import {bad} from './audit/rule.js'
import {TYPES} from './store.js'
const dir=()=>join('evidence',ctx().ws),index=()=>join(dir(),'index.json')
export const all=()=>readJson(index(),[])
const missing=()=>{throw Object.assign(new Error('Evidence not found.'),{status:404})}
const starts=(b,sig)=>b.subarray(0,sig.length).equals(Buffer.from(sig))
const CHECK={pdf:b=>starts(b,[37,80,68,70]),png:b=>starts(b,[137,80,78,71]),jpg:b=>starts(b,[255,216,255]),jpeg:b=>starts(b,[255,216,255]),
 txt:b=>!b.includes(0),csv:b=>!b.includes(0),json:b=>!b.includes(0)}
export const list=(req,res)=>res.json(all())
export function add(req,res){
 const f=req.file,title=String(req.body?.title||'').trim(),controlId=String(req.body?.controlId||'')
 if(!f)throw bad('Attach a file.')
 if(!title||title.length>120)throw bad('Title is required (up to 120 characters).')
 const ext=f.originalname.split('.').pop().toLowerCase()
 if(!Object.hasOwn(CHECK,ext)||!CHECK[ext](f.buffer))throw bad('Use a valid PDF, PNG, JPEG, TXT, CSV or JSON file.')
 if(controlId&&!Object.values(TYPES).some(t=>t.rules.some(r=>r.id===controlId)))throw bad('Unknown control.')
 const rows=all()
 if(rows.length>=200)throw bad('This workspace has reached 200 evidence files.')
 const item={id:randomUUID(),title,controlId,file:f.originalname.replace(/[^\w.\- ]/g,'_').slice(-80),size:f.size,
  sha256:createHash('sha256').update(f.buffer).digest('hex'),uploadedBy:req.auth.user.name,createdAt:new Date().toISOString(),status:'Pending'}
 mkdirSync(join(root(),dir()),{recursive:true});writeFileSync(join(root(),dir(),item.id),f.buffer)
 writeJson(index(),[item,...rows]);res.status(201).json(item)
}
export function download(req,res){
 const item=all().find(x=>x.id===req.params.id)||missing()
 res.set('X-Content-Type-Options','nosniff').attachment(item.file).type('application/octet-stream').send(readFileSync(join(root(),dir(),item.id)))
}
export function remove(req,res){
 const rows=all(),item=rows.find(x=>x.id===req.params.id)||missing()
 writeJson(index(),rows.filter(x=>x!==item));rmSync(join(root(),dir(),item.id),{force:true});res.json({ok:true})
}
export function review(req,res){
 const status=req.body?.status,note=String(req.body?.note||'').trim().slice(0,500)
 if(!['Pending','Verified','Rejected'].includes(status))throw bad('Choose Pending, Verified or Rejected.')
 const rows=all(),item=rows.find(x=>x.id===req.params.id)||missing()
 Object.assign(item,{status,note,reviewedBy:req.auth.user.name,reviewedAt:new Date().toISOString()})
 writeJson(index(),rows);res.json(item)
}
