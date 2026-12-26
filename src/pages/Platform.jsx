import {useCallback,useEffect,useState} from 'react'
import {Card,Badge,Empty,Modal} from '../components/ui'
import {call,upload,download} from '../services/api'
const Table=({head,children})=><div className="scroll"><table><thead><tr>{head.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
const NOTE=({rows})=><p>{rows.some(r=>r.sample)&&'Some results come from synthetic sample data. '}“Passed” means the automated check found nothing in the latest file. “Marked resolved” was set by a person and has not been re-checked.</p>

export function Controls({rows,query}){
 const [status,setStatus]=useState('All'),q=query.toLowerCase()
 const list=rows.filter(r=>(status==='All'||r.status===status)&&`${r.title} ${r.module}`.toLowerCase().includes(q))
 return <><NOTE rows={rows}/><Card title="Security controls" note={`${rows.filter(r=>r.status==='Passed').length} of ${rows.length} passed`}>
  <div className="filters"><select aria-label="Control status" value={status} onChange={e=>setStatus(e.target.value)}>{['All','Failed','Passed','Marked resolved','Not run'].map(s=><option key={s} value={s}>{s==='All'?'All statuses':s}</option>)}</select></div>
  {list.length?<Table head={['Control','Module','Severity if failed','Result','Last audit']}>{list.map(r=><tr key={r.id}><td>{r.title}</td><td>{r.module}</td><td><Badge v={r.severity}/></td><td><Badge v={r.status}/></td><td>{r.date||'Never'}{r.sample&&' (sample)'}</td></tr>)}</Table>:<Empty text="No controls match."/>}</Card></>
}
export function Frameworks({rows}){
 return <><NOTE rows={rows}/>{['DPDP','CERT-In'].map(fw=>{
  const groups={};rows.forEach(r=>r.mappings.filter(m=>m.framework===fw).forEach(m=>(groups[m.ref]??={why:m.why,list:[]}).list.push(r)))
  return <Card key={fw} title={fw==='DPDP'?'DPDP Act 2023 and Rules 2025':'CERT-In Directions, April 2022'} note="Indicative mapping">
   {Object.entries(groups).map(([ref,g])=><details key={ref}><summary><b>{ref}</b><span>{g.list.filter(r=>r.status==='Passed').length} of {g.list.length} checks passed</span></summary><p>{g.why}</p>{g.list.map(r=><div className="row" key={r.id}><span>{r.title}</span><Badge v={r.status}/></div>)}</details>)}</Card>})}
  <p>These checks cover only part of each framework. They are not legal advice or certification and do not guarantee compliance.</p></>
}
export function Evidence({controls,role,toast}){
 const [rows,setRows]=useState(null),[f,setF]=useState({title:'',controlId:'',file:null}),[busy,setBusy]=useState(false),[removing,setRemoving]=useState(null),[key,setKey]=useState(0)
 const load=useCallback(()=>call('/evidence').then(setRows).catch(e=>{setRows([]);toast(e.message)}),[toast])
 useEffect(()=>{load()},[])
 const close=useCallback(()=>setRemoving(null),[])
 const add=async()=>{setBusy(true);try{await upload('/evidence',f);setF({title:'',controlId:'',file:null});setKey(key+1);await load();toast('Evidence uploaded')}catch(e){toast(e.message)}setBusy(false)}
 const name=id=>controls.find(c=>c.id===id)?.title||'Not linked'
 if(!rows)return <div className="card skeleton"/>
 return <><Card title="Evidence files" note="This workspace only">
  {rows.length?<Table head={['Title','Control','File','Uploaded','By','SHA-256','']}>{rows.map(r=><tr key={r.id}><td>{r.title}</td><td>{name(r.controlId)}</td><td>{r.file}</td><td>{r.createdAt.slice(0,10)}</td><td>{r.uploadedBy}</td><td title={r.sha256}>{r.sha256.slice(0,12)}</td>
   <td><button className="link" onClick={()=>download('/evidence/'+r.id,r.file).catch(e=>toast(e.message))}>Download</button> <select aria-label={'Review status of '+r.title} disabled={role==='viewer'} value={r.status||'Pending'} onChange={e=>call('/evidence/'+r.id,{status:e.target.value},'PATCH').then(load).catch(x=>toast(x.message))}><option>Pending</option><option>Verified</option><option>Rejected</option></select>{['owner','admin'].includes(role)&&<> <button className="link" onClick={()=>setRemoving(r)}>Delete</button></>}</td></tr>)}</Table>
  :<Empty text="No evidence yet. Upload policies, screenshots or exports that support your controls."/>}</Card>
  {role!=='viewer'&&<Card title="Add evidence" note="PDF, PNG, JPEG, TXT, CSV or JSON, up to 1 MB"><div className="filters">
   <input aria-label="Evidence title" placeholder="Title" maxLength={120} value={f.title} onChange={e=>setF({...f,title:e.target.value})}/>
   <select aria-label="Linked control" value={f.controlId} onChange={e=>setF({...f,controlId:e.target.value})}><option value="">No linked control</option>{controls.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>
   <input key={key} aria-label="Evidence file" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.json" onChange={e=>setF({...f,file:e.target.files[0]})}/>
   <button className="btn primary" disabled={!f.title||!f.file||busy} onClick={add}>{busy?'Uploading…':'Upload evidence'}</button></div></Card>}
  {removing&&<Modal title="Delete evidence" onClose={close}><p>Delete “{removing.title}”? This cannot be undone.</p><button className="btn primary" onClick={()=>call('/evidence/'+removing.id,{},'DELETE').then(()=>{close();load();toast('Evidence deleted')}).catch(e=>toast(e.message))}>Delete evidence</button></Modal>}</>
}
export function Integrations({go}){
 return <>
  <Card title="Data sources" note="File upload"><p>Audits run on JSON or CSV files that you upload. SecureAudit has no live connectors to cloud, identity, ticketing, email or SIEM services.</p></Card></>
}
export function DemoRequests({rows,setRows,toast}){
 const [open,setOpen]=useState(null),close=useCallback(()=>setOpen(null),[])
 const change=(r,status)=>call('/platform/demo-requests/'+r.id,{status},'PATCH').then(n=>setRows(rows.map(x=>x.id===n.id?n:x))).catch(e=>toast(e.message))
 const remove=r=>call('/platform/demo-requests/'+r.id,{},'DELETE').then(()=>{setRows(rows.filter(x=>x.id!==r.id));close();toast('Request deleted')}).catch(e=>toast(e.message))
 return <Card title="Demo requests" note={`${rows.length} total`}>{rows.length?<Table head={['Received','Name','Company','Headcount','Status','']}>{rows.map(r=><tr key={r.id}><td>{r.createdAt.slice(0,10)}</td><td>{r.fullName}<br/><small>{r.email}</small></td><td>{r.company}</td><td>{r.headcount}</td>
   <td><select aria-label={'Status for '+r.company} value={r.status} onChange={e=>change(r,e.target.value)}>{['New','Contacted','Closed'].map(s=><option key={s}>{s}</option>)}</select></td><td><button className="link" onClick={()=>setOpen(r)}>View</button></td></tr>)}</Table>
  :<Empty text="No demo requests yet. Submissions from the public form appear here."/>}
  {open&&<Modal title={open.company} onClose={close}><dl>{[['Name',open.fullName],['Email',open.email],['Job title',open.jobTitle],['Phone',open.phone||'—'],['Message',open.message||'—'],['Headcount',open.headcount],['Needs',open.requirements.join(', ')],['Consent',open.consentAt]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><button className="btn" onClick={()=>remove(open)}>Delete request</button></Modal>}</Card>
}
