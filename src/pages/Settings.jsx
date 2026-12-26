import {useState} from 'react'
import {User,Building2,SlidersHorizontal,Scale,FileText,Info} from 'lucide-react'
import {Card,Avatar} from '../components/ui'
import {saveSettings,saveImage,removeImage,imageUrl} from '../services/api'
import pkg from '../../package.json'
const MODULES=[['config','Configuration baseline'],['logs','Log monitoring'],['time','Time synchronization'],['inventory','Data inventory']]
const PROFILE=[['fullName','Full name'],['displayName','Display name'],['email','Email address','email'],['role','Professional role (optional)']]
const workspaceFields=type=>type==='organization'?[['name','Workspace name'],['organizationName','Organization name'],['industry','Industry'],['email','Organization email','email'],['website','Website','url'],['description','Organization description (optional)','area']]
 :[['name','Personal workspace name'],['email','Contact email','email'],['description','Workspace description (optional)','area']]
const Fields=({list,value,set})=><div className="fields">{list.map(([k,label,type])=><label key={k} className={type==='area'?'wide':''}>{label}
 {type==='area'?<textarea rows={3} maxLength={500} value={value[k]} onChange={e=>set({...value,[k]:e.target.value})}/>:<input type={type||'text'} maxLength={k==='footer'?160:100} value={value[k]} onChange={e=>set({...value,[k]:e.target.value})}/>}</label>)}</div>
const Toggle=({label,on,set,disabled})=><label className="toggle">{label}<input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={e=>set(e.target.checked)}/></label>
const Select=({label,value,set,options})=><label>{label}<select value={value} onChange={e=>set(e.target.value)}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
const TypePicker=({value,set})=><div className="choice">{[['organization','Organization','A workspace for a company or institution'],['individual','Individual','A personal workspace']].map(([v,t,d])=><button type="button" key={v} aria-pressed={value===v} onClick={()=>set(v)}><b>{t}</b><small>{d}</small></button>)}</div>
function useSave(onSaved,toast){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false)
 const run=async(job,done='Changes saved')=>{setBusy(true);setError('');try{onSaved(await job());toast?.(done);return true}catch(e){setError(e.message);toast?.(e.message);return false}finally{setBusy(false)}}
 return {run,busy,error}
}
const Save=({s,onClick,label='Save changes'})=><>{s.error&&<p className="error" role="alert">{s.error}</p>}<div><button className="btn primary" disabled={s.busy} onClick={onClick}>{s.busy?'Saving…':label}</button></div></>
export function Setup({onSaved}){
 const [type,setType]=useState('organization'),[profile,setProfile]=useState({fullName:'',email:'',role:''})
 const [ws,setWs]=useState({name:'',organizationName:'',industry:'',email:'',website:'',description:''}),s=useSave(onSaved)
 const org=type==='organization'
 return <div className="overlay"><div className="modal setup" role="dialog" aria-modal="true" aria-label="Workspace setup"><h3>Set up your workspace</h3><TypePicker value={type} set={setType}/>
  {org?<Fields list={workspaceFields(type).slice(1)} value={ws} set={setWs}/>:<><Fields list={PROFILE.filter(f=>f[0]!=='displayName')} value={profile} set={setProfile}/><Fields list={[['name','Personal workspace name']]} value={ws} set={setWs}/></>}
  <Save s={s} label="Create workspace" onClick={()=>s.run(()=>saveSettings('setup',{accountType:type,workspace:org?{...ws,name:ws.organizationName}:ws,...(org?{}:{profile})}))}/></div></div>
}
function ImagePicker({kind,meta,name,label,onSaved,toast}){
 const [file,setFile]=useState(null),[preview,setPreview]=useState(null),s=useSave(onSaved,toast)
 const reset=()=>{if(preview)URL.revokeObjectURL(preview);setFile(null);setPreview(null)}
 const pick=e=>{const f=e.target.files[0];e.target.value='';if(!f)return
  if(!['image/png','image/jpeg'].includes(f.type)||f.size>1048576)return toast('Choose a PNG or JPEG up to 1 MB.')
  reset();setFile(f);setPreview(URL.createObjectURL(f))}
 const src=preview||imageUrl(kind,meta)
 return <div className="picker">{kind==='avatar'?<Avatar src={src} name={name}/>:src?<img className="logo" src={src} alt="Report logo"/>:<span className="logo">No logo</span>}
  <label className="btn">{meta?'Change':'Upload'} {label}<input type="file" hidden accept="image/png,image/jpeg" onChange={pick}/></label>
  {file&&<><button className="btn primary" disabled={s.busy} onClick={async()=>{if(await s.run(()=>saveImage(kind,file),'Image saved'))reset()}}>Save {label}</button><button className="btn" onClick={reset}>Cancel</button></>}
  {!file&&meta&&<button className="btn" disabled={s.busy} onClick={()=>s.run(()=>removeImage(kind),'Image removed')}>Remove</button>}</div>
}
const TABS=[['Profile',User],['Organization & Workspace',Building2],['Audit Preferences',SlidersHorizontal],['Compliance',Scale],['Report Preferences',FileText],['About SecureAudit',Info]]
export default function Settings({settings,onSaved,toast,role,initial='Profile'}){
 // Saving shared settings needs admin; others only see tabs they can use.
 const tabs=['owner','admin'].includes(role)?TABS:TABS.filter(([t])=>['Profile','Compliance','About SecureAudit'].includes(t))
 const [tab,setTab]=useState(initial),[profile,setProfile]=useState(settings.profile),[ws,setWs]=useState(settings.workspace),[type,setType]=useState(settings.accountType||'individual')
 const [audit,setAudit]=useState(settings.audit),[report,setReport]=useState(settings.report),s=useSave(onSaved,toast)
 const common={onSaved,toast},name=profile.displayName||profile.fullName
 const set=(k,v)=>setAudit({...audit,[k]:v})
 const panels={
  'Profile':<Card title="Your profile"><ImagePicker kind="avatar" label="photo" meta={settings.images.avatar} name={name} {...common}/><Fields list={PROFILE} value={profile} set={setProfile}/><Save s={s} onClick={()=>s.run(()=>saveSettings('profile',profile))}/></Card>,
  'Organization & Workspace':<Card title={type==='organization'?'Organization workspace':'Personal workspace'}><TypePicker value={type} set={setType}/><Fields list={workspaceFields(type)} value={ws} set={setWs}/><Save s={s} onClick={()=>s.run(()=>saveSettings('workspace',{accountType:type,workspace:ws}))}/></Card>,
  'Audit Preferences':<Card title="Audit preferences">
   <h3>Enabled modules</h3>{MODULES.map(([v,l])=><Toggle key={v} label={l} on={audit.modules.includes(v)} disabled={audit.modules.length===1&&audit.modules[0]===v} set={on=>{const modules=on?[...audit.modules,v]:audit.modules.filter(m=>m!==v);setAudit({...audit,modules,defaultType:modules.includes(audit.defaultType)?audit.defaultType:modules[0]})}}/>)}
   <div className="fields"><Select label="Default audit type" value={audit.defaultType} set={v=>set('defaultType',v)} options={MODULES.filter(m=>audit.modules.includes(m[0]))}/>
   <Select label="Default severity filter" value={audit.severity} set={v=>set('severity',v)} options={['All','Critical','High','Medium','Low'].map(v=>[v,v])}/>
   <Select label="Default report format" value={audit.format} set={v=>set('format',v)} options={[['pdf','PDF'],['json','JSON']]}/>
   <Select label="Audit date display" value={audit.dateFormat} set={v=>set('dateFormat',v)} options={[['iso','2026-12-26'],['long','26 Dec 2026'],['dmy','26/12/2026']]}/></div>
   <p>Resolved findings in reports are controlled under Report Preferences.</p><Save s={s} onClick={()=>s.run(()=>saveSettings('audit',audit))}/></Card>,
  'Compliance':<Card title="Compliance references">
   {[['DPDP Act, 2023 and DPDP Rules, 2025','Rules notified November 2025 with phased commencement. Security safeguard (r.6) and breach (r.7) duties start on 13 May 2027.','https://pib.gov.in/PressReleasePage.aspx?PRID=2190655'],
    ['CERT-In Directions, 28 April 2022','Covers time synchronization, incident reporting within 6 hours and 180-day log retention in India.','https://www.cert-in.org.in/Directions70B.jsp']].map(([t,d,u])=><div key={t}><h3>{t}</h3><p>{d} <a href={u} target="_blank" rel="noreferrer">Official source</a></p></div>)}
   <p>SecureAudit’s mappings are automated and indicative. They are not legal advice or certification and do not guarantee compliance. Check the official texts for later amendments.</p></Card>,
  'Report Preferences':<Card title="Report preferences"><ImagePicker kind="logo" label="logo" meta={settings.images.logo} name="" {...common}/>
   {[['logo','Show organization logo'],['date','Generation date'],['summary','Audit summary'],['score','Risk posture score'],['findings','Findings'],['remediation','Remediation recommendations'],['dpdp','DPDP mappings'],['certin','CERT-In mappings'],['includeResolved','Resolved findings']].map(([k,l])=><Toggle key={k} label={l} on={report[k]} disabled={!report.findings&&['remediation','dpdp','certin','includeResolved'].includes(k)} set={v=>setReport({...report,[k]:v})}/>)}
   <Fields list={[['footer','Footer text']]} value={report} set={setReport}/><p>The header uses your organization or workspace name. Logo and toggles apply to PDF; JSON follows the content toggles.</p><Save s={s} onClick={()=>s.run(()=>saveSettings('report',report))}/></Card>,
  'About SecureAudit':<Card title="SecureAudit" note={'Version '+pkg.version}><p>An Automated Information Security Auditing and Compliance Assessment Platform for Organizations and Individuals.</p>
   <p>It runs transparent, rule-based checks on files you supply, scores the risk and produces reports.</p><h3>Technology</h3><p>React, Vite, JavaScript, CSS, Recharts, Lucide icons, Node.js, Express, Multer, PDFKit, csv-parse and local JSON file storage.</p>
   <h3>Audit modules</h3><p>{MODULES.map(m=>m[1]).join(', ')}.</p><h3>Legal disclaimer</h3><p>Results are indicative only and are not legal advice, certification or a guarantee of compliance or security.</p></Card>}
 return <div className="settings"><div className="tabs" role="tablist">{tabs.map(([t,I])=><button role="tab" aria-selected={t===tab} key={t} onClick={()=>setTab(t)}><I size={16}/>{t}</button>)}</div><div role="tabpanel">{panels[tab]}</div></div>
}
