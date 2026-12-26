import {useContext} from 'react'
import {Card,Empty,Prefs,formatDate} from '../components/ui'
import Findings from './Findings'
const INFO={'Configuration Checks':['Configuration','Review hardening gaps from uploaded configurations.'],'Log Monitoring':['Logging','CERT-In directions call for 180 days of ICT logs kept within India.'],'Time Synchronization':['Time Sync','Keep clocks aligned to NIC or NPL NTP, or a traceable source.'],'Data Inventory':['Data Inventory','Track where personal data lives and who owns it.'],'Privacy Governance':['Privacy','Review notice, consent and data principal request controls.'],'Risk Center':[null,'Unresolved findings, most severe first.']}
const ORDER=['Critical','High','Medium','Low']
export default function Modules({page,data,query,audits,actions,onView,canAudit}){
 const {dateFormat}=useContext(Prefs)
 if(INFO[page]){const [cat,text]=INFO[page]
  const rows=data.findings.filter(f=>cat?f.category===cat:f.status!=='Resolved').sort((a,b)=>ORDER.indexOf(a.severity)-ORDER.indexOf(b.severity))
  return <><p className="demo">{text} </p>{page==='Configuration Checks'&&canAudit&&<button className="btn primary" onClick={actions.upload}>Upload configuration</button>}<Findings key={page} title={page} rows={rows} query={query} onView={onView}/></>}
 if(page==='Security Audits')return <Card title="Latest audit of each type">{audits.length?audits.map((a,i)=><div className="row" key={i}><b>{a.name}</b><span>{a.scope}</span><span>{formatDate(a.date,dateFormat)}</span><span>{a.count} findings, score {a.score}/100</span></div>):<Empty text="No audits yet." action={canAudit?'Start security audit':undefined} onAction={actions.audit}/>}</Card>
 if(page==='Compliance Reports')return <Card title="Compliance report"><p>Download a report of the current findings and mappings.</p><button className="btn primary" onClick={actions.report}>Generate report</button></Card>
}
