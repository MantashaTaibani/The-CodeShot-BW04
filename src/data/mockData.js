// Synthetic demo data only. Replace via src/services/api.js.
const f=(id,title,category,severity,asset,status,date,fix)=>({id,title,category,severity,asset,status,date,fix})
export default {
 stats:{score:78,readiness:72,assets:128},
 findings:[
  f('F-108','Public storage bucket holds customer exports','Data Inventory','Critical','s3-demo-exports','Open','2026-12-25','Block public access and review access logs.'),
  f('F-109','Default credentials on network device','Configuration','Critical','fw-demo-01','Open','2026-12-20','Rotate credentials and disable default accounts.'),
  f('F-110','Audit logging disabled on production database','Logging','Critical','db-demo-05','In progress','2026-12-18','Enable audit logs and forward them to the SIEM.'),
  f('F-111','No breach notification workflow','Privacy','Critical','privacy-program','Open','2026-12-16','Define owners, timelines and notification templates.'),
  f('F-101','Admin accounts without MFA','Configuration','Critical','idp-demo-01','Open','2026-12-24','Enforce MFA for every privileged role.'),
  f('F-102','Database port open to the internet','Configuration','Critical','db-demo-02','In progress','2026-12-23','Restrict the port to application subnets.'),
  f('F-103','Log retention below 180 days','Logging','High','siem-demo','Open','2026-12-22','Retain ICT system logs for a rolling 180 days within India.'),
  f('F-104','Clock drift from approved NTP source','Time Sync','High','app-demo-07','Open','2026-12-21','Sync to NIC or NPL NTP, or a source traceable to them.'),
  f('F-105','Consent record missing purpose','Privacy','Medium','crm-demo','In progress','2026-12-19','Store notice version and purpose with each consent.'),
  f('F-106','Personal data store not classified','Data Inventory','Medium','s3-demo-archive','Open','2026-12-18','Assign an owner, category and retention period.'),
  f('F-107','Outdated TLS version enabled','Configuration','Low','web-demo-03','Resolved','2026-12-15','Allow TLS 1.2 and later only.')],
 coverage:[{name:'DPDP',value:72},{name:'CERT-In',value:68},{name:'Baseline',value:81},{name:'Logging',value:64}],
 activity:[['Jul',8,21],['Aug',11,18],['Sep',9,24],['Oct',14,19],['Nov',12,15],['Dec',17,13]].map(([month,audits,findings])=>({month,audits,findings}))
}
