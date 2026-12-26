import {useCallback,useEffect,useState} from 'react'
import Layout from './components/Layout'
import {FindingModal,AuditModal} from './components/Modals'
import Organization from './pages/Organization'
import {Controls,Frameworks,Evidence,Integrations,DemoRequests} from './pages/Platform'
import {navFor,slug} from './nav'
import {Empty,Prefs} from './components/ui'
import SettingsPage,{Setup} from './pages/Settings'
import Dashboard from './pages/Dashboard'
import Modules from './pages/Modules'
import {getDashboard,setStatus,getReport,getSettings,imageUrl,call} from './services/api'
const fromHash=nav=>nav.flatMap(g=>g[1]).find(([n])=>location.hash==='#/app/'+slug(n))?.[0]||'Overview'
export default function App({ws,switcher,choose,session,refresh}){
 const nav=navFor(session),role=session.user.role,canAudit=role!=='viewer',admin=['owner','admin'].includes(role)
 const [controls,setControls]=useState([]),[demos,setDemos]=useState([])
 const [data,setData]=useState(null),[error,setError]=useState('')
 const [page,setPage]=useState(()=>fromHash(nav)),[query,setQuery]=useState('')
 const [modal,setModal]=useState(null),[finding,setFinding]=useState(null)
 const [msg,setMsg]=useState(''),[settings,setSettings]=useState(null)
 const load=useCallback(()=>{setError('');return Promise.all([getDashboard(),getSettings(),call('/controls')]).then(([d,s,c])=>{setSettings(s);setData(d);setControls(c)}).catch(e=>setError(e.message))},[])
 useEffect(()=>{if(session.user.platformAdmin)call('/platform/demo-requests').then(setDemos).catch(()=>{})},[session,page])
 useEffect(()=>{const f=()=>{setPage(fromHash(navFor(session)));scrollTo(0,0)};addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[session])
 useEffect(()=>{load()},[load])
 useEffect(()=>{if(!msg)return;const t=setTimeout(()=>setMsg(''),3000);return()=>clearTimeout(t)},[msg])
 const close=useCallback(()=>{setModal(null);setFinding(null)},[])
 const go=p=>{setPage(p);setQuery('');scrollTo(0,0);location.hash='#/app/'+slug(p)}
 const audit=settings?.audit
 const newAudit=type=>audit&&setModal(audit.modules.includes(type)?type:audit.defaultType)
 const actions={upload:()=>newAudit('config'),audit:()=>newAudit(audit?.defaultType),report:async()=>{
  try{const format=audit.format;setMsg('Preparing report…');const url=URL.createObjectURL(await getReport(format))
   Object.assign(document.createElement('a'),{href:url,download:'secureaudit-report.'+format}).click()
   setTimeout(()=>URL.revokeObjectURL(url),1000);setMsg('Report generated')}catch(e){setMsg(e.message)}}}
 const changeStatus=async(id,status)=>{try{await setStatus(id,status);await load();close();setMsg('Finding status set to '+status)}catch(e){setMsg(e.message)}}
 const p=settings?.profile
 const who={name:p?.displayName||p?.fullName||'Set up profile',workspace:settings?.workspace.name||'',photo:imageUrl('avatar',settings?.images.avatar)}
 const shared={data,query,actions,onView:setFinding,go,canAudit}
 const pages=nav.flatMap(g=>g[1]).map(([n])=>n)
 const searchIndex=[...pages.map(n=>({label:n,kind:'Page',go:()=>go(n)})),
  ...(data?.findings||[]).map(f=>({label:f.title,kind:`Finding ${f.id}, ${f.asset}`,extra:f.id+' '+f.asset,go:()=>setFinding(f)})),
  ...controls.map(c=>({label:c.title,kind:`Control, ${c.status}`,go:()=>go('Security Controls')})),
  ...session.workspaces.filter(w=>w.id!==ws).map(w=>({label:w.name,kind:'Switch workspace',go:()=>choose(w.id)}))
 ].map(i=>({...i,text:`${i.label} ${i.extra||''}`.toLowerCase()}))
 const notices={key:`sa-seen-${session.user.id}-${ws}`,items:[
  ...demos.filter(d=>d.status==='New').slice(0,5).map(d=>({id:d.id,title:'Demo request from '+d.company,note:'New',go:()=>go('Demo Requests')})),
  ...(data?.findings||[]).filter(f=>['Critical','High'].includes(f.severity)&&f.status!=='Resolved').slice(0,15).map(f=>({id:f.id,title:f.title,note:`${f.severity}, ${f.asset}${data.usingSamples?' (workspace includes sample data)':''}`,go:()=>setFinding(f)}))]}
 const org=view=><Organization view={view} session={session} settings={settings} ws={ws} choose={choose} refresh={refresh} toast={setMsg} go={go}/>
 const view=()=>{switch(page){
  case 'Overview':return <Dashboard {...shared}/>
  case 'Organization Overview':return org('overview')
  case 'Workspaces':return org('workspaces')
  case 'Members & Roles':return org('members')
  case 'Organization Settings':return <SettingsPage key="org" role={role} initial="Organization & Workspace" settings={settings} onSaved={setSettings} toast={setMsg}/>
  case 'Settings':return <SettingsPage key="all" role={role} settings={settings} onSaved={setSettings} toast={setMsg}/>
  case 'Security Controls':return <Controls rows={controls} query={query}/>
  case 'Compliance Frameworks':return <Frameworks rows={controls}/>
  case 'Evidence Management':return <Evidence controls={controls} role={role} toast={setMsg}/>
  case 'Integrations':return <Integrations go={go}/>
  case 'Demo Requests':return <DemoRequests rows={demos} setRows={setDemos} toast={setMsg}/>
  default:return <Modules {...shared} page={page} audits={data.audits}/>}}
 return <Prefs.Provider value={audit||{severity:'All',dateFormat:'iso'}}><Layout nav={nav} session={session} switcher={switcher} logo={settings?.images.logo} searchIndex={searchIndex} notices={notices} who={who} page={page} go={go} query={query} setQuery={setQuery} onNew={canAudit?actions.audit:null}>
  {error?<Empty text={`Could not load the dashboard. ${error}`} action="Try again" onAction={load}/>
  :!data?<div className="grid stats" aria-label="Loading">{[1,2,3,4].map(i=><div key={i} className="card skeleton"/>)}</div>
  :view()}
  {finding&&<FindingModal f={finding} onClose={close} onStatus={canAudit?changeStatus:null}/>}
  {modal&&<AuditModal modules={audit.modules} initial={modal} onClose={close} onDone={async r=>{await load();close();setMsg(`Audit complete: ${r.count} findings, score ${r.score}/100`)}}/>}
  {msg&&<div className="toast" role="status">{msg}</div>}
 </Layout>{admin&&settings&&!settings.accountType&&<Setup onSaved={s=>{setSettings(s);setMsg('Workspace created')}}/>}</Prefs.Provider>
}
