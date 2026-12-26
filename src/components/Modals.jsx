import {useContext,useState} from 'react'
import {Upload} from 'lucide-react'
import {Modal,Badge,Prefs,formatDate} from './ui'
import {runAudit} from '../services/api'
export function FindingModal({f,onClose,onStatus}){const {dateFormat}=useContext(Prefs);return <Modal title={f.title} onClose={onClose}>
 <p><Badge v={f.severity}/> <Badge v={f.status}/></p>
 <dl>{[['ID',f.id],['Category',f.category],['Asset',f.asset],['Detected',formatDate(f.date,dateFormat)],...(f.timestamp?[['Event time',f.timestamp]]:[]),['Why',f.explanation],['Remediation',f.fix],...f.mappings.map(m=>[m.framework,`${m.ref}. ${m.why}`])].map(([k,v])=><div key={k+v}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 <div className="actions">{onStatus&&<select aria-label="Finding status" value={f.status} onChange={e=>onStatus(f.id,e.target.value)}>{['Open','In progress','Resolved'].map(s=><option key={s}>{s}</option>)}</select>}
 {onStatus&&f.status!=='Resolved'&&<button className="btn primary" onClick={()=>onStatus(f.id,'Resolved')}>Mark resolved</button>}
 </div></Modal>}
export function AuditModal({modules,initial,onClose,onDone}){
 const [type,setType]=useState(initial),[name,setName]=useState(''),[file,setFile]=useState(null),[err,setErr]=useState(''),[busy,setBusy]=useState(false)
 const kind=type==='logs'?'JSON or CSV':'JSON'
 async function start(f){setBusy(true);setErr('')
  try{await onDone(await runAudit(type,{file:f,name}))}catch(e){setErr(e.message);setBusy(false)}}
 function pick(f){if(!f)return;setErr('')
  if(!(type==='logs'?/\.(json|csv)$/i:/\.json$/i).test(f.name)||f.size>1048576){setFile(null);return setErr(`Choose a ${kind} file up to 1 MB.`)}setFile(f)}
 return <Modal title="New audit" onClose={onClose}>
  <label>Audit name<input value={name} maxLength={80} onChange={e=>setName(e.target.value)} placeholder="Quarterly review"/></label>
  <label>Scope<select value={type} onChange={e=>{setType(e.target.value);setFile(null);setErr('')}}>{[['config','Configuration baseline'],['logs','Log monitoring'],['time','Time synchronization'],['inventory','Data inventory']].filter(([v])=>modules.includes(v)).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
  <label className="drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();pick(e.dataTransfer.files[0])}}><Upload/><span>{file?file.name:`Drop a ${kind} file, or click to browse`}</span><input type="file" accept={type==='logs'?'.json,.csv':'.json'} onChange={e=>pick(e.target.files[0])}/></label>
  {err&&<p className="error" role="alert">{err}</p>}
  <button className="btn primary" disabled={!file||busy} onClick={()=>start(file)}>{busy?'Auditing…':'Run audit'}</button>
  <button className="btn" disabled={busy} onClick={()=>start(null)}>Run with sample data</button></Modal>
}
