import {readFileSync} from 'node:fs'
import {parse} from 'csv-parse/sync'
import * as c from './audit/config.js'
import * as l from './audit/logs.js'
import * as t from './audit/timesync.js'
import * as n from './audit/inventory.js'
import {ctx,readJson,writeJson} from './ctx.js'
import {bad} from './audit/rule.js'
import {score,open,prioritize} from './audit/risk.js'
export const TYPES={config:{label:'Configuration baseline',run:c.auditConfig,rules:c.RULES,sample:'config-insecure.json'},logs:{label:'Log monitoring',run:l.auditLogs,rules:l.RULES,sample:'logs.csv'},
 time:{label:'Time synchronization',run:t.auditTime,rules:t.RULES,sample:'timesync.json'},inventory:{label:'Data inventory',run:n.auditInventory,rules:n.RULES,sample:'inventory.json'}}
// One persisted state file per workspace; new workspaces start with labelled samples.
const path=()=>`workspaces/${ctx().ws}.json`
const persist=st=>writeJson(path(),st)
function state(){
 const saved=readJson(path())
 if(saved)return saved
 const st={latest:{},history:[],seq:0}
 for(const type in TYPES){const s=sample(type);record(st,type,s.data,{file:s.file,isSample:true,name:'Sample: '+TYPES[type].label})}
 persist(st);return st
}
export function parseFile(type,name,text){
 const csv=/\.csv$/i.test(name)&&type==='logs'
 if(!csv&&!/\.json$/i.test(name))throw bad(type==='logs'?'Use a .json or .csv file.':'Use a .json file.')
 try{return csv?parse(text,{columns:true,skip_empty_lines:true,trim:true,bom:true}):JSON.parse(text.replace(/^\uFEFF/,''))}
 catch{throw bad('The file could not be parsed.')}
}
export const sample=type=>{const f=TYPES[type].sample;return {file:f,data:parseFile(type,f,readFileSync(new URL('../samples/'+f,import.meta.url),'utf8'))}}
export function runAudit(type,data,options){const st=state(),audit=record(st,type,data,options);persist(st);return audit}
function record(st,type,data,{name,file,isSample=false}={}){
 const found=TYPES[type].run(data),id='A'+(++st.seq),date=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'})
 const findings=found.map((f,i)=>({...f,id:`${id}-${i+1}`,status:'Open',date}))
 st.latest[type]={id,type,name:String(name||TYPES[type].label).slice(0,80),scope:TYPES[type].label,file:String(file||'').slice(0,80),date,isSample,findings,score:score(findings),count:findings.length,
  assets:type==='inventory'?(data.records||data).length:undefined}
 st.history.push({month:`Run ${st.seq}`,findings:findings.length,passed:TYPES[type].rules.filter(r=>!findings.some(f=>f.title===r.title)).length})
 return st.latest[type]
}
export function setStatus(id,status){
 const st=state(),f=Object.values(st.latest).flatMap(a=>a.findings).find(x=>x.id===id)
 if(f){f.status=status;persist(st)}
 return f
}
export function dashboard(){
 const {latest,history}=state(),audits=Object.values(latest),all=audits.flatMap(a=>a.findings)
 const findings=[...prioritize(all),...all.filter(f=>f.status==='Resolved')]
 const checks=audits.flatMap(a=>TYPES[a.type].rules.map(r=>({type:a.type,maps:r.mappings,ok:!open(a.findings).some(f=>f.title===r.title)})))
 const pct=fn=>{const x=checks.filter(fn);return x.length?Math.round(100*x.filter(y=>y.ok).length/x.length):0}
 const fw=name=>c=>c.maps.some(m=>m.framework===name)
 const coverage=[{name:'DPDP',value:pct(fw('DPDP'))},{name:'CERT-In',value:pct(fw('CERT-In'))},{name:'Baseline',value:pct(x=>x.type==='config')},{name:'Logging',value:pct(x=>['logs','time'].includes(x.type))}]
 return {stats:{score:score(findings),readiness:Math.round((coverage[0].value+coverage[1].value)/2),assets:latest.inventory?.assets||0},findings,coverage,activity:history.slice(-12),
  audits:audits.map(({findings,...a})=>a),usingSamples:audits.some(a=>a.isSample)}
}
// Every automated check with its result from the latest audit of its type.
export function controls(){
 const {latest}=state()
 return Object.entries(TYPES).flatMap(([type,t])=>t.rules.map(r=>{
  const a=latest[type],hits=a?.findings.filter(f=>f.title===r.title)||[]
  return {id:r.id,module:t.label,title:r.title,severity:r.severity,fix:r.fix,mappings:r.mappings,sample:!!a?.isSample,date:a?.date||null,
   status:!a?'Not run':!hits.length?'Passed':open(hits).length?'Failed':'Marked resolved',findings:hits.length}
 }))
}
