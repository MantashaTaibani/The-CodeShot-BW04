import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {ctx,root,readJson,writeJson} from './ctx.js'
import PDFDocument from 'pdfkit'
import {bad} from './audit/rule.js'
const MODULES=['config','logs','time','inventory']
const defaults=()=>({accountType:null,profile:{fullName:'',displayName:'',email:'',role:''},
 workspace:{name:'',organizationName:'',industry:'',website:'',email:'',description:''},
 audit:{defaultType:'config',modules:[...MODULES],severity:'All',dateFormat:'iso',format:'pdf'},
 report:{footer:'',logo:true,includeResolved:true,date:true,summary:true,score:true,findings:true,remediation:true,dpdp:true,certin:true},images:{}})
// Organization settings are shared; profile and avatar belong to one user.
const orgDir=()=>join('orgs',ctx().org), userDir=()=>join('users',ctx().user)
const dirFor=kind=>join(root(),kind==='avatar'?userDir():orgDir())
export function getSettings(){
 const d=defaults(),saved=readJson(join(orgDir(),'settings.json'),{}),own=readJson(join(userDir(),'profile.json'),{profile:{},images:{}})
 for(const k in saved)d[k]=d[k]&&typeof d[k]==='object'?{...d[k],...saved[k]}:saved[k]
 d.profile={...defaults().profile,...own.profile};d.images={...(d.images.logo?{logo:d.images.logo}:{}),...own.images}
 return d
}
function save({profile,images,...rest}){
 const {avatar,...shared}=images
 writeJson(join(orgDir(),'settings.json'),{...rest,images:shared})
 writeJson(join(userDir(),'profile.json'),{profile,images:avatar?{avatar}:{}})
 return getSettings()
}
const clean=(v,max)=>{if(typeof v!=='string')throw bad('Invalid text value.');const s=v.replace(/[\u0000-\u001f\u007f]/g,' ').trim();if(s.length>max)throw bad(`Text is longer than ${max} characters.`);return s}
const LIMIT={description:500,footer:160}
const oneOf={defaultType:MODULES,severity:['All','Critical','High','Medium','Low'],dateFormat:['iso','long','dmy'],format:['pdf','json']}
function section(name,input,current){
 if(!input||typeof input!=='object')throw bad('Missing settings data.')
 const out={...current}
 for(const key in current){
  if(!Object.hasOwn(input,key))continue
  const v=input[key]
  if(key==='modules'){if(!Array.isArray(v)||!v.length||v.some(x=>!MODULES.includes(x)))throw bad('Keep at least one audit module enabled.');out[key]=[...new Set(v)]}
  else if(oneOf[key]){if(!oneOf[key].includes(v))throw bad('Invalid choice for '+key+'.');out[key]=v}
  else if(typeof current[key]==='boolean'){if(typeof v!=='boolean')throw bad('Invalid switch value.');out[key]=v}
  else out[key]=clean(v,LIMIT[key]||100)
 }
 if(out.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email))throw bad('Enter a valid email address.')
 if(out.website&&!/^https?:\/\/[^\s/]+\.[^\s]+$/.test(out.website))throw bad('Website must start with http:// or https://.')
 if(name==='audit'&&!out.modules.includes(out.defaultType))throw bad('The default audit type must be an enabled module.')
 return out
}
function requireFields(s){
 const need=s.accountType==='organization'?[['workspace','organizationName','Organization name'],['workspace','industry','Industry'],['workspace','email','Organization email']]
  :[['profile','fullName','Full name'],['profile','email','Email'],['workspace','name','Personal workspace name']]
 for(const [a,b,label] of need)if(!s[a][b])throw bad(label+' is required.')
 if(!s.workspace.name)s.workspace.name=s.workspace.organizationName
}
export function update(name,body){
 const s=structuredClone(getSettings())
 if(name==='signup'){s.accountType=body.accountType;s.workspace.name=s.workspace.organizationName=body.name;return save(s)}
 if(name==='setup'||name==='workspace'){
  if(body.accountType!==undefined){if(!['organization','individual'].includes(body.accountType))throw bad('Choose an account type.');s.accountType=body.accountType}
  if(!s.accountType)throw bad('Choose an account type.')
  s.workspace=section('workspace',body.workspace,s.workspace)
  if(body.profile)s.profile=section('profile',body.profile,s.profile)
  requireFields(s)
 }else if(['profile','audit','report'].includes(name)){
  s[name]=section(name,body,s[name])
  if(name==='profile'&&s.accountType==='individual')requireFields(s)
 }else throw bad('Unknown settings section.')
 return save(s)
}
const KINDS=['avatar','logo']
const kindOf=k=>{if(!KINDS.includes(k))throw bad('Unknown image type.');return k}
export function saveImage(kind,buf){
 kindOf(kind)
 if(!buf)throw bad('Attach an image.')
 const type=buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'image/png':buf[0]===255&&buf[1]===216&&buf[2]===255?'image/jpeg':null
 if(!type)throw bad('Use a PNG or JPEG image.')
 try{new PDFDocument().openImage(buf)}catch{throw bad('The image is damaged or unsupported.')}
 mkdirSync(dirFor(kind),{recursive:true});writeFileSync(join(dirFor(kind),kind),buf)
 const s=getSettings()
 return save({...s,images:{...s.images,[kind]:{type,v:Date.now()}}})
}
export function removeImage(kind){
 rmSync(join(dirFor(kindOf(kind)),kind),{force:true})
 const s=structuredClone(getSettings());delete s.images[kind]
 return save(s)
}
export function readImage(kind){
 const meta=getSettings().images[kindOf(kind)]
 if(!meta)return null
 try{return {type:meta.type,data:readFileSync(join(dirFor(kind),kind))}}catch{return null}
}
