import {ResponsiveContainer,PieChart,Pie,Cell,BarChart,Bar,AreaChart,Area,XAxis,YAxis,Tooltip,CartesianGrid} from 'recharts'
import {Upload,Play,TriangleAlert,FileText} from 'lucide-react'
import {Card} from '../components/ui'
import Findings from './Findings'
export const COLORS={Critical:'#EF4444',High:'#F59E0B',Medium:'#A855F7',Low:'#22C55E'}
const tip={contentStyle:{background:'#15121C',border:'1px solid #292033',borderRadius:8},itemStyle:{color:'#F4F0FA'},cursor:{fill:'#ffffff08'}}
export default function Dashboard({data,query,actions,onView,go,canAudit}){
 const active=data.findings.filter(f=>f.status!=='Resolved')
 const risk=Object.keys(COLORS).map(name=>({name,value:active.filter(f=>f.severity===name).length}))
 const {score,readiness,assets}=data.stats
 return <>
  <p className="demo">{data.usingSamples?'Includes synthetic sample data. ':''}Scores reflect automated checks only, not certification or legal compliance.</p>
  <div className="grid stats">
   <Card className="hero"><div className="ring" style={{'--p':score}}><strong>{score}</strong><small>/100</small></div><div><h3>Security posture</h3><p>From open findings</p></div></Card>
   {[['Compliance readiness',readiness+'%','Mapped checks passed'],['Total assets',assets,'In latest inventory'],['Critical findings',risk[0].value,'Unresolved findings']].map(([t,v,s])=><Card key={t}><h3>{t}</h3><strong className="big">{v}</strong><p>{s}</p></Card>)}
  </div>
  <div className="actions">{[['Upload configuration',Upload,actions.upload],['Start security audit',Play,actions.audit],['View risk center',TriangleAlert,()=>go('Risk Center')],['Generate report',FileText,actions.report]].filter((_,i)=>canAudit||i>1).map(([t,I,fn])=><button key={t} className="btn" onClick={fn}><I size={16}/>{t}</button>)}</div>
  <div className="grid charts">
   <Card title="Risk distribution" note="Unresolved"><ResponsiveContainer height={200}><PieChart><Pie data={risk} dataKey="value" innerRadius={55} outerRadius={80} paddingAngle={3} stroke="none">{risk.map(r=><Cell key={r.name} fill={COLORS[r.name]}/>)}</Pie><Tooltip {...tip}/></PieChart></ResponsiveContainer><div className="legend">{risk.map(r=><span key={r.name}><i style={{background:COLORS[r.name]}}/>{r.name} {r.value}</span>)}</div></Card>
   <Card title="Compliance coverage" note="Checks passed %"><ResponsiveContainer height={225}><BarChart data={data.coverage}><CartesianGrid stroke="#292033" vertical={false}/><XAxis dataKey="name" stroke="#A49AAF" fontSize={12}/><YAxis domain={[0,100]} stroke="#A49AAF" fontSize={12} width={28}/><Tooltip {...tip}/><Bar dataKey="value" fill="#A855F7" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></Card>
   <Card title="Audit activity" note="Findings and passed checks per run" className="wide"><ResponsiveContainer height={220}><AreaChart data={data.activity}><CartesianGrid stroke="#292033" vertical={false}/><XAxis dataKey="month" stroke="#A49AAF" fontSize={12}/><YAxis stroke="#A49AAF" fontSize={12} width={28}/><Tooltip {...tip}/><Area dataKey="findings" stroke="#C084FC" fill="#A855F733"/><Area dataKey="passed" stroke="#22C55E" fill="#22C55E18"/></AreaChart></ResponsiveContainer></Card>
  </div>
  <div className="grid stats">{['DPDP readiness','CERT-In security controls','Configuration baseline','Logging and monitoring'].map((t,i)=><Card key={t}><h3>{t}</h3><strong className="big">{data.coverage[i].value}%</strong><div className="meter"><i style={{width:data.coverage[i].value+'%'}}/></div><p>Automated checks passed</p></Card>)}</div>
  <Findings title="Recent findings" rows={data.findings} query={query} onView={onView}/>
 </>
}
