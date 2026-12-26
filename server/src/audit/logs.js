import {rule,hit,bad,records} from './rule.js'
export const RULES=[
 rule('LOG0','Logging','High','Repeated failed logins','5 or more failures for one user from one IP within 10 minutes.','Lock the account, review the source IP and require MFA.','safeguard certIncident'),
 rule('LOG1','Logging','Critical','Successful login after repeated failures','A success followed a burst of failures, a possible account takeover.','Revoke sessions, reset credentials and investigate.','safeguard certIncident'),
 rule('LOG2','Logging','High','Possible password spraying','One IP failed against 5 or more users within 10 minutes.','Block the IP and enforce MFA.','safeguard certIncident'),
 rule('LOG3','Logging','Medium','Off-hours login','Successful login between 00:00 and 05:00 IST.','Confirm with the user and consider conditional access.','dpdpLogs'),
 rule('LOG4','Logging','Critical','Suspicious security event','Log tampering, privilege escalation or bulk export was recorded.','Verify authorisation and preserve evidence.','dpdpLogs certIncident')]
const SUS=['log_cleared','logging_disabled','privilege_escalation','bulk_export']
export function auditLogs(data){
 const rows=records(data).map((r,i)=>{const t=Date.parse(r.timestamp)
  if(!t||!/(Z|[+-]\d\d:?\d\d)$/.test(r.timestamp)||!r.event)throw bad(`Record ${i+1}: needs event and an ISO timestamp with timezone.`)
  return {...r,t,event:String(r.event).toLowerCase(),status:String(r.status).toLowerCase()}}).sort((a,b)=>a.t-b.t)
 const out=new Map(),add=(i,key,r,asset)=>out.has(i+key)||out.set(i+key,hit(RULES[i],asset,{timestamp:r.timestamp}))
 const fails=[]
 for(const r of rows){
  if(SUS.includes(r.event))add(4,r.event+r.user,r,`${r.user} (${r.event})`)
  if(r.event!=='login')continue
  const recent=fails.filter(f=>r.t-f.t<=600000)
  const same=recent.filter(f=>f.user===r.user&&f.ip===r.ip)
  if(r.status==='failed'){fails.push(r)
   if(same.length>=4)add(0,r.user+r.ip,r,`${r.user} from ${r.ip}`)
   if(new Set([...recent,r].filter(f=>f.ip===r.ip).map(f=>f.user)).size>=5)add(2,r.ip,r,r.ip)
  }else if(r.status==='success'){
   if(same.length>=5)add(1,r.user+r.ip,r,`${r.user} from ${r.ip}`)
   if(new Date(r.t+19800000).getUTCHours()<5)add(3,r.user,r,r.user)
  }
 }
 return [...out.values()]
}
