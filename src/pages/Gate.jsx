import {lazy,Suspense,useCallback,useEffect,useState} from 'react'
import Site,{PUBLIC} from './public/Site'
import {call,useWorkspace} from '../services/api'
const App=lazy(()=>import('../App'))
const useHash=()=>{const [hash,set]=useState(location.hash);useEffect(()=>{const f=()=>set(location.hash);addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[]);return hash}
const remembered=()=>{try{return localStorage.getItem('sa-workspace')||''}catch{return ''}}
const Loading=()=><div className="auth"><img src="/logo.svg" alt="Loading SecureAudit" width="64"/></div>

export default function Gate(){
 const [session,setSession]=useState(undefined),[ws,setWs]=useState(remembered),hash=useHash()
 const choose=id=>{useWorkspace(id);setWs(id);try{localStorage.setItem('sa-workspace',id)}catch{/* storage unavailable */}}
 const refresh=useCallback(()=>call('/auth/me').then(s=>{setWs(old=>{const id=s.workspaces.some(w=>w.id===old)?old:s.current;useWorkspace(id);return id});setSession(s)}).catch(()=>setSession(null)),[])
 useEffect(()=>{useWorkspace('');refresh()},[refresh])
 const route=hash.replace(/^#\/?/,'').split('/')[0]
 useEffect(()=>{scrollTo(0,0)},[route])
 if(PUBLIC.includes(route))return <Site route={route} signedIn={!!session}/>
 if(session===undefined)return <Loading/>
 const authRoute=route==='signin'||route==='signup'
 // The bare address shows the website to visitors and the app to signed-in users.
 if(!session)return authRoute||route==='app'?<Auth mode={route==='signup'?'signup':'signin'} onDone={async()=>{await refresh();if(authRoute)location.hash='#/app/overview'}}/>:<Site route="home"/>
 const switcher=<select aria-label="Workspace" value={ws} onChange={e=>choose(e.target.value)}>{session.workspaces.map(w=><option key={w.id} value={w.id}>{w.name}{w.archived?' (archived)':''}</option>)}</select>
 return <Suspense fallback={<Loading/>}><App key={ws} ws={ws} switcher={switcher} choose={choose} session={session} refresh={refresh}/></Suspense>
}
function Auth({mode,onDone}){
 const signup=mode==='signup',[f,setF]=useState({accountType:'organization'}),[error,setError]=useState('')
 const field=(k,label,type='text')=><label>{label}<input type={type} value={f[k]||''} onChange={e=>setF({...f,[k]:e.target.value})}/></label>
 const submit=e=>{e.preventDefault();setError('');call(signup?'/auth/signup':'/auth/login',f).then(onDone).catch(x=>setError(x.message))}
 return <div className="auth"><form className="modal" onSubmit={submit}>
  <a className="brand" href="#/home"><img src="/logo.svg" alt="" width="36"/>SecureAudit</a><p>Simplifying Security. Strengthening Compliance.</p>
  {signup&&<>{field('fullName','Full name')}{field('displayName','Display name')}<label>Account type<select value={f.accountType} onChange={e=>setF({...f,accountType:e.target.value})}><option value="organization">Organization</option><option value="individual">Individual</option></select></label>{f.accountType==='organization'&&field('organizationName','Organization name')}</>}
  {field('email','Email','email')}{field('password','Password','password')}{signup&&field('confirm','Confirm password','password')}
  {error&&<p className="error" role="alert">{error}</p>}
  <button className="btn primary">{signup?'Create account':'Sign in'}</button>
  <a className="link" href={signup?'#/signin':'#/signup'} onClick={()=>setError('')}>{signup?'I already have an account':'Create an account'}</a></form></div>
}
