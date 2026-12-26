import {randomUUID} from 'node:crypto'
import {readJson,writeJson} from './ctx.js'
import {limit} from './limit.js'
import {bad} from './audit/rule.js'
import * as O from './demo-options.js'
const FILE='demo-requests.json'
const all=()=>readJson(FILE,[])
const fail=(status,msg)=>{throw Object.assign(new Error(msg),{status})}
function text(v,label,max,min=1){
 const s=typeof v==='string'?v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').trim():''
 if(s.length<min||s.length>max)throw bad(`${label} is required (up to ${max} characters).`)
 return s
}
const optional=(v,label,max)=>v?text(v,label,max,0):''
const pick=(v,list,label)=>{if(!list.includes(v))throw bad(`Choose ${label}.`);return v}
export function submit(req,res){
 const b=req.body||{}
 if(!req.is('application/json'))throw bad('Send the form as JSON.')
 limit('demo:'+req.ip,5,36e5);limit('demo:all',100,36e5)
 // Honeypot: people never see this field, so a value means a bot. Store nothing.
 if(b.companyUrl)return res.status(201).json({ok:true})
 const email=text(b.email,'Work email',120).toLowerCase()
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw bad('Enter a valid work email.')
 if(!Array.isArray(b.requirements)||!b.requirements.length||b.requirements.some(x=>!O.REQUIREMENTS.includes(x)))throw bad('Choose at least one area of interest.')
 if(b.consent!==true)throw bad('Accept the privacy policy to continue.')
 const entry={id:randomUUID(),fullName:text(b.fullName,'Full name',80,2),email,company:text(b.company,'Company name',120),
  headcount:pick(b.headcount,O.HEADCOUNT,'a company headcount'),jobTitle:text(b.jobTitle,'Job title',80,2),phone:optional(b.phone,'Contact number',20),message:optional(b.message,'Message',1000),
  requirements:[...new Set(b.requirements)],
  consentAt:new Date().toISOString(),createdAt:new Date().toISOString(),status:'New'}
 const list=all()
 // Same response for a repeat within 24 hours, so the form never reveals who has applied.
 if(!list.some(r=>r.email===email&&Date.now()-Date.parse(r.createdAt)<864e5)){
  if(list.length>=5000)fail(503,'We cannot accept requests right now.')
  writeJson(FILE,[...list,entry])
 }
 res.status(201).json({ok:true})
}
// Platform operators only. Organization roles give no access here.
export const platformOnly=h=>(req,res)=>{if(req.auth.user.platformAdmin!==true)fail(403,'Platform administrator access is required.');return h(req,res)}
export const list=(req,res)=>res.json([...all()].reverse())
export function setStatus(req,res){
 const status=pick(req.body?.status,['New','Contacted','Closed'],'a status'),rows=all(),r=rows.find(x=>x.id===req.params.id)
 if(!r)fail(404,'Request not found.')
 r.status=status;writeJson(FILE,rows);res.json(r)
}
export function remove(req,res){
 const rows=all()
 if(!rows.some(x=>x.id===req.params.id))fail(404,'Request not found.')
 writeJson(FILE,rows.filter(x=>x.id!==req.params.id));res.json({ok:true})
}
