import {useState} from 'react'
import {FEATURES,AUDITS,SOLUTIONS,FAQ} from './content'
import {HEADCOUNT,REQUIREMENTS} from '../../../server/src/demo-options.js'
import {call} from '../../services/api'
import './site.css'
import Guidelines from './Guidelines'
export const PUBLIC=['home','product','solutions','compliance','resources','pricing','demo','privacy','terms']
const NAV=['home','product','solutions','compliance','resources','pricing']
const title=s=>s[0].toUpperCase()+s.slice(1)
const Brand=()=><a className="brand" href="#/home"><img src="/logo.svg" alt="" width="30"/>SecureAudit</a>
const Cards=({items})=><div className="s-grid">{items.map(([t,d])=><article key={t}><h3>{t}</h3><p>{d}</p></article>)}</div>
const Section=({heading,text,children})=><section className="s-section"><h2>{heading}</h2>{text&&<p className="lead">{text}</p>}{children}</section>
const Ctas=()=><div className="ctas"><a className="btn primary" href="#/demo">Request a demo</a><a className="btn" href="#/signup">Create an account</a></div>

const Preview=()=><figure className="preview"><div className="p-bar"><img src="/logo.svg" alt="" width="18"/>SecureAudit<span>Overview</span></div>
 <div className="p-body"><div className="p-score"><div className="ring" style={{'--p':62}}><strong>62</strong></div><p>Security posture</p></div>
  <ul>{[['critical','Admin accounts without MFA'],['high','Log retention below 180 days'],['medium','Missing data owner'],['low','MIME sniffing not blocked']].map(([s,t])=><li key={t}><span className={'badge '+s}>{title(s)}</span>{t}</li>)}</ul>
  <div className="p-bars">{[['DPDP',55],['CERT-In',70]].map(([n,v])=><label key={n}>{n}<span className="meter"><i style={{width:v+'%'}}/></span></label>)}</div></div>
 <figcaption>Illustrative preview with made-up values, not results from any organization.</figcaption></figure>

const Audits=()=><Section heading="Security auditing" text="Four audit modules with transparent rules. You can read why every finding was raised."><Cards items={AUDITS}/></Section>
const Risk=()=><Section heading="Risk management" text="A posture score weighted by severity, a prioritized risk center and a status on every finding, saved per workspace."/>
const Compliance=()=><Section heading="DPDP and CERT-In" text="Indicative mappings connect each check to the DPDP Act and Rules or the CERT-In Directions of April 2022."><Cards items={[['DPDP','Security safeguards, logging, retention and purpose checks. Several DPDP Rules duties start on 13 May 2027.'],['CERT-In','Time synchronization, log retention and incident-related log events.']]}/><p className="note">SecureAudit does not certify compliance or give legal advice.</p></Section>
const Workspaces=()=><Section heading="Workspaces and roles" text="Separate departments into workspaces. Owner, admin, auditor and viewer permissions are enforced by the server."/>
const Faq=()=><Section heading="Frequently asked questions"><div className="faq">{FAQ.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></Section>

const PAGES={
 home:()=><><section className="hero-s"><div><h1>Simplifying Security. Strengthening Compliance.</h1><p>SecureAudit helps organizations audit, monitor and improve their information security posture through automated security assessments, risk management and compliance monitoring.</p><Ctas/></div><Preview/></section>
  <Section heading="What you can do"><Cards items={FEATURES}/></Section><Audits/><Risk/><Compliance/><Workspaces/><Faq/></>,
 product:()=><><Section heading="The product" text="From an uploaded file to a tracked finding and a report."><Cards items={FEATURES}/></Section><Audits/><Risk/><Workspaces/><Ctas/></>,
 solutions:()=><><Section heading="Solutions"><Cards items={SOLUTIONS}/></Section><Ctas/></>,
 compliance:()=><><Compliance/><Ctas/></>,
 resources:Guidelines,
 pricing:()=><Section heading="Pricing" text="Prices are not published. Tell us about your organization and ask for a demo."><a className="btn primary" href="#/demo">Request a demo</a></Section>,
 demo:DemoForm,
 privacy:()=><Legal heading="Privacy Policy" items={[['What we collect','Account details, organization and workspace settings, files you upload, audit results and demo request fields.'],['How it is used','To run the service and, for demo requests, to contact you about your request. It is not sold.'],['Storage and access','Data is stored on the server that runs SecureAudit. Demo requests are visible only to platform administrators.'],['Your choices','Ask the operator of this service to access, correct or delete your data or to withdraw consent. The operator must publish a contact address and retention periods here.']]}/>,
 terms:()=><Legal heading="Terms of Use" items={[['The service','SecureAudit runs automated checks on information you provide.'],['No guarantee','Results may be incomplete or wrong. They are not certification, legal advice or a guarantee of security or compliance.'],['Your responsibilities','Upload only data you are authorized to process, protect your account and verify results before acting.'],['Operator details','The operator must add its legal name, governing law, liability terms and contact address before public launch.']]}/>
}
const Legal=({heading,items})=><Section heading={heading}><p className="note">Draft template. It needs review by a qualified lawyer before public use.</p>{items.map(([t,d])=><div key={t}><h3>{t}</h3><p>{d}</p></div>)}</Section>

const EMPTY={fullName:'',email:'',company:'',headcount:'',jobTitle:'',phone:'',message:'',requirements:[],consent:false,companyUrl:''}
function DemoForm(){
 const [f,setF]=useState(EMPTY),[error,setError]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false)
 const set=(k,v)=>setF(o=>({...o,[k]:v}))
 const field=(k,label,type='text',max=120,auto)=><label>{label}<input required type={type} maxLength={max} autoComplete={auto} value={f[k]} onChange={e=>set(k,e.target.value)}/></label>
 const select=(k,label,options)=><label>{label}<select required value={f[k]} onChange={e=>set(k,e.target.value)}><option value="">Choose one</option>{options.map(o=><option key={o}>{o}</option>)}</select></label>
 const submit=async e=>{e.preventDefault();setError('');if(!f.requirements.length)return setError('Choose at least one area of interest.');setBusy(true);try{await call('/demo-requests',f);setDone(true)}catch(x){setError(x.message)}setBusy(false)}
 if(done)return <Section heading="Request received"><p role="status">Your demo request has been saved for our team to review. No confirmation email is sent.</p><a className="btn" href="#/home">Back to home</a></Section>
 return <Section heading="Request a demo" text="Tell us about your organization."><form className="card demo-form" onSubmit={submit}>
  <div className="fields">{field('fullName','Full name','text',80,'name')}{field('email','Work email','email',120,'email')}{field('company','Company name','text',120,'organization')}{select('headcount','Company size',HEADCOUNT)}{field('jobTitle','Job title','text',80,'organization-title')}<label>Contact number (optional)<input type="tel" maxLength={20} value={f.phone} onChange={e=>set('phone',e.target.value)}/></label><label>Additional message<textarea maxLength={1000} value={f.message} onChange={e=>set('message',e.target.value)}/></label></div>
  <fieldset><legend>Areas of interest</legend>{REQUIREMENTS.map(r=><label className="check" key={r}><input type="checkbox" checked={f.requirements.includes(r)} onChange={e=>set('requirements',e.target.checked?[...f.requirements,r]:f.requirements.filter(x=>x!==r))}/>{r}</label>)}</fieldset>
  <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="companyUrl" value={f.companyUrl} onChange={e=>set('companyUrl',e.target.value)}/>
  <label className="check"><input required type="checkbox" checked={f.consent} onChange={e=>set('consent',e.target.checked)}/><span>I agree to the <a href="#/privacy" target="_blank" rel="noreferrer">Privacy Policy</a> and to being contacted about this request.</span></label>
  {error&&<p className="error" role="alert">{error}</p>}
  <div><button className="btn primary" disabled={busy}>{busy?'Sending…':'Request a demo'}</button></div></form></Section>
}
export default function Site({route,signedIn}){
 const [open,setOpen]=useState(false),Page=PAGES[route]
 return <div className="site"><header className="s-top"><Brand/>
  <button className="btn s-menu" aria-expanded={open} onClick={()=>setOpen(!open)}>Menu</button>
  <nav aria-label="Website" className={open?'open':''} onClick={()=>setOpen(false)}>{NAV.map(n=><a key={n} href={'#/'+n} aria-current={n===route?'page':undefined}>{title(n)}</a>)}
   {signedIn?<a href="#/app/overview">Open app</a>:<a href="#/signin">Sign in</a>}<a className="btn primary" href="#/demo">Request a demo</a></nav></header>
  <main><Page/></main>
  <footer><Brand/><nav aria-label="Footer">{[...NAV.slice(1),'demo','privacy','terms'].map(n=><a key={n} href={'#/'+n}>{n==='demo'?'Request a demo':title(n)}</a>)}</nav><p>SecureAudit results are automated and indicative. They are not legal advice or certification.</p></footer></div>
}
