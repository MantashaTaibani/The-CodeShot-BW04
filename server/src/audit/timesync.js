import {rule,hit,blank,records} from './rule.js'
const R=(i,sev,title,why,fix)=>rule('TIME'+i,'Time Sync',sev,title,why,fix,'certTime')
export const RULES=[
 R(0,'High','No time source recorded','Timestamps cannot be trusted or correlated.','Configure NIC or NPL NTP.'),
 R(1,'Medium','Time source traceability unconfirmed','Source is not a listed NIC or NPL server. It may still be traceable.','Use samay1.nic.in, samay2.nic.in or time.nplindia.org, or document traceability.'),
 R(2,'High','Host not synchronized','Status is missing or unhealthy.','Restart the time service and alert on sync loss.'),
 R(3,'High','Clock offset missing or above 1000 ms','Drift breaks event ordering. The 1000 ms limit is a SecureAudit default.','Investigate the NTP path and resynchronize.'),
 R(4,'Medium','Last synchronization missing or stale','No sync within 24 hours of the newest record in the file.','Check polling and connectivity.')]
const OK=['samay1.nic.in','samay2.nic.in','time.nplindia.org']
export function auditTime(data){
 const a=records(data),newest=Math.max(0,...a.map(r=>Date.parse(r.lastSync)||0))
 return a.flatMap(r=>{const fail=[blank(r.source),!blank(r.source)&&!OK.includes(String(r.source).toLowerCase()),String(r.status).toLowerCase()!=='synchronized',
  typeof r.offsetMs!=='number'||Math.abs(r.offsetMs)>1000,!Date.parse(r.lastSync)||newest-Date.parse(r.lastSync)>864e5]
  return RULES.filter((_,i)=>fail[i]).map(x=>hit(x,r.host))})
}
