import {rule,hit,blank,records} from './rule.js'
export const RULES=[
 rule('INV0','Data Inventory','Medium','Missing data owner','No one is accountable for the asset.','Assign a named owner.','safeguard'),
 rule('INV1','Data Inventory','Medium','Missing data classification','Protection level cannot be decided.','Classify as public, internal, confidential or restricted.','safeguard'),
 rule('INV2','Data Inventory','Medium','Missing retention period','Data may be kept longer than needed.','Set a retention period and deletion process.','retention'),
 rule('INV3','Privacy','Medium','Personal data without recorded purpose','Lawful processing cannot be shown.','Record purpose and notice or consent basis.','notice'),
 rule('INV4','Privacy','High','Personal data not confirmed encrypted','Exposure risk for personal data.','Encrypt at rest and record it.','safeguard')]
export const auditInventory=data=>records(data).flatMap(r=>{
 const pd=r.containsPersonalData===true
 const fail=[blank(r.owner),blank(r.classification),!(Number(r.retentionDays)>0),pd&&blank(r.purpose),pd&&r.encrypted!==true]
 return RULES.filter((_,i)=>fail[i]).map(x=>hit(x,r.asset))})
