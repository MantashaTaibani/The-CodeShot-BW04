import {rule,hit,bad} from './rule.js'
const num=min=>v=>typeof v==='number'&&v>=min, is=x=>v=>v===x
// [path, passes, severity, title, why it matters, fix, mappings]
const T=[
 ['passwordPolicy.minLength',num(12),'High','Weak minimum password length','Short passwords are easier to guess. Baseline: 12 or more.','Require at least 12 characters.','safeguard'],
 ['passwordPolicy.lockoutThreshold',v=>num(1)(v)&&v<=10,'High','Account lockout not enforced','Unlimited attempts allow brute force.','Lock or throttle after at most 10 failures.','safeguard'],
 ['accessControl.mfaForAdmins',is(true),'Critical','Admin accounts without MFA','A stolen password alone gives privileged access.','Enforce MFA for every privileged role.','safeguard'],
 ['accessControl.defaultAccountsEnabled',is(false),'Critical','Default accounts not disabled','Default credentials are widely known.','Disable default accounts and rotate credentials.','safeguard'],
 ['accessControl.publicAdminInterface',is(false),'Critical','Admin interface exposed publicly','Public exposure invites direct attack.','Restrict to VPN or an allow list.','safeguard'],
 ['securityHeaders.Strict-Transport-Security',v=>/max-age=[1-9]/.test(v),'Medium','HSTS header missing or ineffective','Browsers may connect without TLS.','Send max-age=31536000; includeSubDomains.','safeguard'],
 ['securityHeaders.Content-Security-Policy',v=>typeof v==='string'&&v.length>0&&!v.includes('unsafe-'),'Medium','Content Security Policy missing or unsafe','Raises exposure to script injection.','Define a policy without unsafe-inline or unsafe-eval.','safeguard'],
 ['securityHeaders.X-Content-Type-Options',is('nosniff'),'Low','MIME sniffing not blocked','Files may be interpreted as another type.','Send nosniff.','safeguard'],
 ['encryption.atRest',is(true),'High','Encryption at rest disabled or unstated','Stolen storage exposes data.','Enable disk or database encryption.','safeguard'],
 ['encryption.tlsMinVersion',v=>['1.2','1.3'].includes(String(v)),'High','Outdated or unstated TLS version','TLS 1.0 and 1.1 are deprecated.','Require TLS 1.2 or later.','safeguard'],
 ['logging.enabled',is(true),'High','Audit logging disabled or unstated','Incidents cannot be detected or investigated.','Enable security and audit logs.','dpdpLogs certLogs'],
 ['logging.retentionDays',num(180),'High','Log retention below 180 days','Below the CERT-In retention period.','Keep at least 180 days; plan for one year under DPDP r.6.','certLogs'],
 ['logging.retentionDays',num(365),'Medium','Log retention below one year','Below the DPDP r.6 period that applies from 13 May 2027.','Keep logs for at least 365 days.','dpdpLogs']]
export const RULES=T.map(([path,ok,sev,title,why,fix,maps],i)=>({...rule('CFG'+i,'Configuration',sev,title,why,fix,maps),path,ok}))
export function auditConfig(data){
 if(!data||typeof data!=='object'||Array.isArray(data)||!RULES.some(r=>data[r.path.split('.')[0]]))throw bad('Not a recognised configuration. See server/samples/config-insecure.json.')
 return RULES.flatMap(({path,ok,...r})=>{
  const [a,b]=path.split('.'),v=data[a]?.[b]
  return ok(v)?[]:[hit(r,data.system,{explanation:`${r.explanation} Found ${path}: ${v===undefined?'missing':JSON.stringify(v).slice(0,60)}.`})]
 })
}
