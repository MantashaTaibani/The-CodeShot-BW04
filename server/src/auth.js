import {randomBytes,randomUUID,scryptSync,timingSafeEqual,createHash} from 'node:crypto'
import {cpSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {ctx,als,root,readJson,writeJson} from './ctx.js'
import {update,getSettings} from './settings.js'
import {dashboard} from './store.js'
export const RANK={viewer:1,auditor:2,admin:3,owner:4}
const db=()=>readJson('db.json',{users:[],orgs:[],sessions:{}})
const save=d=>writeJson('db.json',d)
const fail=(status,msg)=>{throw Object.assign(new Error(msg),{status})}
const sha=t=>createHash('sha256').update(t).digest('hex')
const hash=(pw,salt=randomBytes(16).toString('hex'))=>salt+':'+scryptSync(pw,salt,64).toString('hex')
const verify=(pw,stored)=>timingSafeEqual(Buffer.from(hash(pw,stored.split(':')[0])),Buffer.from(stored))
const text=(v,label,max=80)=>{const s=typeof v==='string'?v.trim():'';if(!s||s.length>max)fail(400,label+' is required (up to '+max+' characters).');return s}
function newUser(d,body,extra){
 const email=text(body.email,'Email',120).toLowerCase(),pw=body.password
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Enter a valid email address.')
 if(typeof pw!=='string'||pw.length<10||pw.length>128)fail(400,'Password needs 10 to 128 characters.')
 if(d.users.some(u=>u.email===email))fail(409,'That email cannot be used.')
 const u={id:randomUUID(),email,name:text(body.fullName,'Full name'),password:hash(pw),...extra};d.users.push(u);return u
}
const workspace=(name,description='')=>({id:randomUUID(),name,description,archived:false,createdAt:new Date().toISOString()})
const cookie=(res,token,age)=>res.set('Set-Cookie',`sa=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${age}${process.env.NODE_ENV==='production'?'; Secure':''}`)
function start(d,u,res){
 const token=randomBytes(32).toString('hex')
 for(const [k,s] of Object.entries(d.sessions))if(s.expires<Date.now())delete d.sessions[k]
 d.sessions[sha(token)]={user:u.id,expires:Date.now()+288e5};save(d);cookie(res,token,28800)
}
export function signup(req,res){
 const b=req.body||{},d=db(),individual=b.accountType==='individual'
 if(!individual&&b.accountType!=='organization')fail(400,'Choose an account type.')
 if(b.password!==b.confirm)fail(400,'Passwords do not match.')
 const name=individual?'Personal workspace':text(b.organizationName,'Organization name')
 const org={id:randomUUID(),name,individual,workspaces:[workspace(individual?name:'Default workspace')]}
 const first=!d.orgs.length
 const u=newUser(d,b,{org:org.id,role:'owner',workspaces:[]});d.orgs.push(org)
 // The first account adopts settings saved before sign-in existed.
 const dest=join(root(),'orgs',org.id),legacy=first&&existsSync(join(root(),'settings.json'))
 if(legacy){mkdirSync(dest,{recursive:true});for(const f of ['settings.json','logo'])if(existsSync(join(root(),f)))cpSync(join(root(),f),join(dest,f))}
 als.run({org:org.id,ws:org.workspaces[0].id,user:u.id},()=>{
  const profile={fullName:u.name,displayName:typeof b.displayName==='string'?b.displayName.slice(0,80):'',email:u.email}
  update('profile',profile)
  if(!legacy)update('signup',{accountType:b.accountType,name})
 })
 start(d,u,res);res.status(201).json({ok:true})
}
const attempts=new Map()
export function login(req,res){
 const email=String(req.body?.email||'').toLowerCase().slice(0,120),a=attempts.get(email)
 if(a&&a.n>=5&&Date.now()<a.until)fail(429,'Too many attempts. Try again in 15 minutes.')
 const d=db(),u=d.users.find(x=>x.email===email)
 if(!u||!verify(String(req.body?.password||'').slice(0,128),u.password)){
  attempts.set(email,{n:a&&Date.now()<a.until?a.n+1:1,until:Date.now()+9e5});fail(401,'Email or password is incorrect.')
 }
 attempts.delete(email);start(d,u,res);res.json({ok:true})
}
const token=req=>/(?:^|;\s*)sa=([a-f0-9]{64})/.exec(req.headers.cookie||'')?.[1]
export function logout(req,res){const d=db();delete d.sessions[sha(token(req)||'')];save(d);cookie(res,'',0);res.json({ok:true})}
export function authenticate(req,res,next){
 const d=db(),s=d.sessions[sha(token(req)||'')],u=s&&s.expires>Date.now()&&d.users.find(x=>x.id===s.user)
 if(!u)fail(401,'Sign in to continue.')
 if(req.method!=='GET'&&req.get('x-sa')!=='1')fail(403,'Request blocked.')
 const org=d.orgs.find(o=>o.id===u.org),mine=org.workspaces.filter(w=>RANK[u.role]>=3||u.workspaces.includes(w.id))
 req.auth={user:u,org,mine};next()
}
// Role check, then run the handler inside the caller's organization and workspace.
export const allow=(role,handler,{scoped=true}={})=>(req,res)=>{
 const {user,org,mine}=req.auth
 if(RANK[user.role]<RANK[role])fail(403,'Your role does not allow this.')
 const wanted=req.get('x-workspace'),ws=wanted?mine.find(w=>w.id===wanted):mine.find(w=>!w.archived)
 if(scoped&&!ws)fail(403,'You do not have access to this workspace.')
 if(scoped&&ws.archived&&req.method!=='GET')fail(409,'This workspace is archived and read-only.')
 return als.run({org:org.id,ws:ws?.id,user:user.id},()=>handler(req,res))
}
export function me(req,res){
 const {user,org,mine}=req.auth
 res.json({user:{id:user.id,name:user.name,email:user.email,role:user.role,platformAdmin:user.platformAdmin===true},org:{name:org.name,individual:getSettings().accountType==='individual'},workspaces:mine,current:ctx().ws})
}
export function overview(req,res){
 const {user,org,mine}=req.auth,base=ctx()
 const workspaces=mine.map(w=>als.run({...base,ws:w.id},()=>{const d=dashboard(),open=d.findings.filter(f=>f.status!=='Resolved')
  return {...w,assets:d.stats.assets,open:open.length,critical:open.filter(f=>f.severity==='Critical').length,score:d.stats.score,readiness:d.stats.readiness,audits:d.activity.length,samples:d.usingSamples}}))
 const members=RANK[user.role]>=3?db().users.filter(u=>u.org===org.id).map(({id,name,email,role,workspaces})=>({id,name,email,role,workspaces})):[]
 res.json({workspaces,members})
}
export function saveWorkspace(req,res){
 const d=db(),org=d.orgs.find(o=>o.id===req.auth.org.id),b=req.body||{}
 if(getSettings().accountType==='individual')fail(400,'Department workspaces need an organization account.')
 let w=req.params.id?org.workspaces.find(x=>x.id===req.params.id):null
 if(req.params.id&&!w)fail(404,'Workspace not found.')
 if(!w){w=workspace(text(b.name,'Workspace name'));org.workspaces.push(w)}
 if(b.name!==undefined)w.name=text(b.name,'Workspace name')
 if(typeof b.description==='string')w.description=b.description.trim().slice(0,300)
 if(typeof b.archived==='boolean'){w.archived=b.archived;if(org.workspaces.every(x=>x.archived))fail(400,'Keep at least one active workspace.')}
 save(d);res.json(w)
}
export function saveMember(req,res){
 const d=db(),{user,org}=req.auth,b=req.body||{}
 const target=req.params.id&&d.users.find(u=>u.id===req.params.id&&u.org===org.id)
 if(req.params.id&&!target)fail(404,'Member not found.')
 const role=b.role??target?.role
 if(!Object.hasOwn(RANK,role)||role==='owner'||target?.role==='owner')fail(400,'That role change is not allowed.')
 if(user.role!=='owner'&&(role==='admin'||target?.role==='admin'))fail(403,'Only the owner can manage admins.')
 if(req.method==='DELETE'){d.users=d.users.filter(u=>u!==target);save(d);return res.json({ok:true})}
 const valid=d.orgs.find(o=>o.id===org.id).workspaces.map(w=>w.id)
 const workspaces=Array.isArray(b.workspaces)?b.workspaces.filter(id=>valid.includes(id)):target?.workspaces||[]
 if(target)Object.assign(target,{role,workspaces});else newUser(d,b,{org:org.id,role,workspaces})
 save(d);res.json({ok:true})
}
