import {useEffect,useRef,useState} from 'react'
import {Sparkles,X,Trash2} from 'lucide-react'
import {Badge} from '../components/ui'
import {call} from '../services/api'
const SUGGESTED=['Explain this security finding.','How can I fix this issue?','Explain the compliance impact.','Generate remediation guidance.','Summarize my latest audit.','Explain this error in simple language.']

export function Chat({ask,onView}){
 const [status,setStatus]=useState(null),[list,setList]=useState([]),[id,setId]=useState(''),[findings,setFindings]=useState([]),[focus,setFocus]=useState(''),[text,setText]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const end=useRef(null),conv=list.find(c=>c.id===id)
 useEffect(()=>{Promise.all([call('/ai/status'),call('/ai/conversations'),call('/dashboard')]).then(([s,l,d])=>{setStatus(s);setList(l);setFindings(d.findings)}).catch(e=>setError(e.message))},[])
 useEffect(()=>{if(ask){setFocus(ask.findingId);setId('')}},[ask])
 useEffect(()=>{end.current?.scrollIntoView({block:'nearest'})},[conv?.messages.length,busy])
 const send=async message=>{
  if(!message.trim()||busy)return
  // These prompts refer to a specific finding or a pasted error.
  if(/this (security finding|issue)/.test(message)&&!focus)return setError('Choose a finding above first.')
  if(/this error/.test(message)){setText('Explain this error in simple language:\n');return}
  setBusy(true);setError('')
  try{const c=await call('/ai/chat',{message,findingId:focus||undefined,conversationId:id||undefined});setList(l=>[c,...l.filter(x=>x.id!==c.id)]);setId(c.id);setText('')}catch(e){setError(e.message)}
  setBusy(false)}
 if(!status)return error?<p className="error" role="alert">{error}</p>:<p>Loading assistant…</p>
 if(!status.configured)return <div className="chat"><div className="setup-note"><h3>AI assistant setup needed</h3><p>{status.message}</p><p>Your audits and reports work without it.</p></div></div>
 return <div className="chat">
  <div className="filters"><select aria-label="Conversation history" value={id} onChange={e=>{setId(e.target.value);setError('')}}><option value="">New conversation</option>{list.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>
   {id&&<button className="icon" aria-label="Delete conversation" onClick={()=>call('/ai/conversations/'+id,{},'DELETE').then(()=>{setList(list.filter(c=>c.id!==id));setId('')}).catch(e=>setError(e.message))}><Trash2 size={16}/></button>}
   <select aria-label="Finding to discuss" value={focus} onChange={e=>setFocus(e.target.value)}><option value="">All findings</option>{findings.map(f=><option key={f.id} value={f.id}>{f.id} {f.title}</option>)}</select></div>
  <div className="log" aria-live="polite">
   {!conv&&<><p>Ask about findings in this workspace.</p><div className="suggest">{SUGGESTED.map(s=><button key={s} className="btn" onClick={()=>send(s)}>{s}</button>)}</div></>}
   {conv?.messages.map((m,i)=><div key={i} className={'bubble from-'+m.role}>{m.role==='assistant'&&<small>AI-generated. Check before acting.</small>}<div>{m.text}</div>
    {m.unknownIds?.length>0&&<p className="error">The answer mentions {m.unknownIds.join(', ')}, which is not in your audit data.</p>}
    {m.sources?.length>0&&<div className="sources"><small>Recorded findings, from your audit data at the time of asking</small>{m.sources.map(s=><button key={s.id} onClick={()=>onView(s.id)}><Badge v={s.severity}/> {s.id} {s.title} <small>{s.asset}, {s.status}</small></button>)}</div>}</div>)}
   {busy&&<p>Waiting for the AI provider…</p>}<div ref={end}/></div>
  {error&&<p className="error" role="alert">{error}</p>}
  <div className="composer"><textarea aria-label="Message" rows={2} maxLength={4000} placeholder="Ask a question or paste an error" value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(text)}}}/><button className="btn primary" disabled={busy||!text.trim()} onClick={()=>send(text)}>Send</button></div>
  <small>Workspace findings, including asset and user names, are sent to {status.provider} to answer. The assistant cannot change anything.</small>
 </div>
}
export function FloatingAssistant({ask,onView}){
 const [open,setOpen]=useState(false)
 useEffect(()=>{if(ask)setOpen(true)},[ask])
 return <>{open&&<section className="assistant-panel" aria-label="AI assistant"><header><h3>SecureAudit AI Assistant</h3><button className="icon" aria-label="Close assistant" onClick={()=>setOpen(false)}><X size={18}/></button></header><Chat ask={ask} onView={onView}/></section>}
  <button className="fab" aria-label="AI assistant" aria-expanded={open} onClick={()=>setOpen(!open)}><Sparkles size={22}/></button></>
}
export default function Assistant({onView}){return <section className="card assistant-page"><Chat onView={onView}/></section>}
