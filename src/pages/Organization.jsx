import {useCallback,useEffect,useState} from 'react'
import {Card,Badge,Empty,Modal} from '../components/ui'
import {call,imageUrl} from '../services/api'
const ROLES=['admin','auditor','viewer']
const ABOUT=[['Owner','Full control, including managing admins.'],['Admin','Manages workspaces, members, settings and evidence deletion in all workspaces.'],['Auditor','Runs audits, updates finding status and uploads evidence in assigned workspaces.'],['Viewer','Reads results and reports in assigned workspaces.']]
export default function Organization({view,session,settings,ws:current,choose,refresh,toast,go}){
 const [data,setData]=useState(null),[ws,setWs]=useState({name:'',description:''}),[m,setM]=useState({fullName:'',email:'',password:'',role:'viewer',workspaces:[]}),[edit,setEdit]=useState(null),[removing,setRemoving]=useState(null)
 const admin=['owner','admin'].includes(session.user.role),company=!session.org.individual,manage=admin&&company
 const load=useCallback(()=>call('/org/overview').then(setData).catch(e=>toast(e.message)),[toast])
 useEffect(()=>{load()},[])
 const act=(path,body,method)=>call(path,body,method).then(()=>{load();refresh();toast('Saved');return true}).catch(e=>toast(e.message))
 const close=useCallback(()=>{setEdit(null);setRemoving(null)},[])
 if(!data)return <div className="card skeleton"/>
 const live=data.workspaces.filter(w=>!w.archived),sum=k=>live.reduce((n,w)=>n+w[k],0)
 const input=(o,set,k,label,type='text')=><input aria-label={label} placeholder={label} type={type} value={o[k]} onChange={e=>set({...o,[k]:e.target.value})}/>
 if(view==='overview'){const logo=imageUrl('logo',settings.images.logo),w=settings.workspace
  return <>
   <Card><div className="org-head">{logo?<img src={logo} alt="Organization logo"/>:<img src="/logo.svg" alt=""/>}<div><h2>{session.org.name}</h2><p>{[w.industry,w.website,w.email].filter(Boolean).join(', ')||'No organization details yet.'}</p></div>{admin&&<button className="btn" onClick={()=>go('Organization Settings')}>Edit details and logo</button>}</div></Card>
   <div className="grid stats">{[['Active workspaces',live.length],['Total assets',sum('assets')],['Open findings',sum('open')],['Critical risks',sum('critical')]].map(([t,v])=><Card key={t}><h3>{t}</h3><strong className="big">{v}</strong></Card>)}</div>
   <p>Totals cover the active workspaces you can access.{data.workspaces.some(x=>x.samples)&&' Some include synthetic sample data.'}</p></>}
 if(view==='workspaces')return <Card title="Workspaces" note={session.org.name}><div className="scroll"><table><thead><tr>{['Workspace','Posture','Checks passed','Open','Critical','Audits','Created',''].map(h=><th key={h}>{h}</th>)}</tr></thead>
   <tbody>{data.workspaces.map(w=><tr key={w.id}><td>{w.name}{w.archived&&' (archived)'}{w.samples&&<> <Badge v="Sample"/></>}<br/><small>{w.description}</small></td><td>{w.score}/100</td><td>{w.readiness}%</td><td>{w.open}</td><td>{w.critical}</td><td>{w.audits}</td><td>{w.createdAt.slice(0,10)}</td>
    <td>{w.id===current?<small>Current</small>:<button className="link" onClick={()=>choose(w.id)}>Switch</button>}{manage&&<> <button className="link" onClick={()=>setEdit({id:w.id,name:w.name,description:w.description})}>Edit</button> <button className="link" onClick={()=>act('/org/workspaces/'+w.id,{archived:!w.archived},'PATCH')}>{w.archived?'Restore':'Archive'}</button></>}</td></tr>)}</tbody></table></div>
   {manage&&<div className="filters">{input(ws,setWs,'name','New workspace name')}{input(ws,setWs,'description','Description')}<button className="btn primary" onClick={async()=>{if(await act('/org/workspaces',ws))setWs({name:'',description:''})}}>Create workspace</button></div>}
   {edit&&<Modal title="Edit workspace" onClose={close}><label>Name<input value={edit.name} maxLength={80} onChange={e=>setEdit({...edit,name:e.target.value})}/></label><label>Description<input value={edit.description} maxLength={300} onChange={e=>setEdit({...edit,description:e.target.value})}/></label>
    <button className="btn primary" onClick={async()=>{if(await act('/org/workspaces/'+edit.id,{name:edit.name,description:edit.description},'PATCH'))close()}}>Save workspace</button></Modal>}</Card>
 if(!manage)return <Card><Empty text="Only organization owners and admins can manage members."/></Card>
 return <><Card title="Members">{data.members.map(u=><div className="row" key={u.id}><b>{u.name}</b><span>{u.email}</span>
    {u.role==='owner'?<span>owner</span>:<><select aria-label={'Role for '+u.name} value={u.role} onChange={e=>act('/org/members/'+u.id,{role:e.target.value},'PATCH')}>{ROLES.map(r=><option key={r}>{r}</option>)}</select>
    {data.workspaces.map(w=><label key={w.id} className="check"><input type="checkbox" checked={u.workspaces.includes(w.id)} onChange={e=>act('/org/members/'+u.id,{workspaces:e.target.checked?[...u.workspaces,w.id]:u.workspaces.filter(i=>i!==w.id)},'PATCH')}/>{w.name}</label>)}
    <button className="link" onClick={()=>setRemoving(u)}>Remove</button></>}</div>)}
   <p>No email is sent. Share the temporary password with the person securely. After adding an auditor or viewer, tick their workspaces. Admins see all of them.</p>
   <div className="filters">{input(m,setM,'fullName','Full name')}{input(m,setM,'email','Email','email')}{input(m,setM,'password','Temporary password','password')}<select aria-label="Role" value={m.role} onChange={e=>setM({...m,role:e.target.value})}>{ROLES.map(r=><option key={r}>{r}</option>)}</select><button className="btn primary" onClick={async()=>{if(await act('/org/members',m))setM({...m,fullName:'',email:'',password:''})}}>Add member</button></div></Card>
  <Card title="What each role can do">{ABOUT.map(([r,d])=><div className="row" key={r}><b>{r}</b><span>{d}</span></div>)}</Card>
  {removing&&<Modal title="Remove member" onClose={close}><p>Remove {removing.name} ({removing.email})? They lose access immediately.</p><button className="btn primary" onClick={async()=>{if(await act('/org/members/'+removing.id,{},'DELETE'))close()}}>Remove member</button></Modal>}</>
}
