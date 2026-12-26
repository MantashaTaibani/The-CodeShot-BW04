import {useContext,useState} from 'react'
import {Card,Badge,Empty,Prefs,formatDate} from '../components/ui'
export default function Findings({title,rows,query,onView}){
 const prefs=useContext(Prefs)
 const [sev,setSev]=useState(prefs.severity),[status,setStatus]=useState('All')
 const q=query.toLowerCase()
 const list=rows.filter(f=>(sev==='All'||f.severity===sev)&&(status==='All'||f.status===status)&&`${f.title} ${f.asset} ${f.category}`.toLowerCase().includes(q))
 const pick=(label,v,set,opts)=><select aria-label={label} value={v} onChange={e=>set(e.target.value)}>{['All',...opts].map(o=><option key={o} value={o}>{o==='All'?`All ${label}`:o}</option>)}</select>
 return <Card title={title}>
  <div className="filters">{pick('severities',sev,setSev,['Critical','High','Medium','Low'])}{pick('statuses',status,setStatus,['Open','In progress','Resolved'])}</div>
  {list.length?<div className="scroll"><table><thead><tr>{['Finding','Category','Severity','Asset','Status','Date',''].map(h=><th key={h}>{h}</th>)}</tr></thead>
   <tbody>{list.map(f=><tr key={f.id}><td>{f.title}</td><td>{f.category}</td><td><Badge v={f.severity}/></td><td>{f.asset}</td><td><Badge v={f.status}/></td><td>{formatDate(f.date,prefs.dateFormat)}</td><td><button className="link" onClick={()=>onView(f)}>View details</button></td></tr>)}</tbody></table></div>
  :<Empty text="No findings match. Clear the search or change the filters." action="Reset filters" onAction={()=>{setSev('All');setStatus('All')}}/>}
 </Card>
}
