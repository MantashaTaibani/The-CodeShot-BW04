import PDFDocument from 'pdfkit'
import {all as evidence} from './evidence.js'
import {getSettings,readImage} from './settings.js'
export const formatDate=(iso,style)=>style==='long'?new Date(iso+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):style==='dmy'?iso.split('-').reverse().join('/'):iso
export function buildReport(d){
 const s=getSettings(),o=s.report
 const header=(s.accountType==='organization'&&s.workspace.organizationName)||s.workspace.name||'SecureAudit workspace'
 const findings=d.findings.filter(f=>o.includeResolved||f.status!=='Resolved').map(f=>({...f,mappings:f.mappings.filter(m=>m.framework==='DPDP'?o.dpdp:o.certin)}))
 return {evidence:evidence().map(e=>({title:e.title,controlId:e.controlId,file:e.file,sha256:e.sha256,status:e.status||'Pending',reviewedBy:e.reviewedBy,reviewedAt:e.reviewedAt})),header,footer:o.footer,date:o.date?formatDate(new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'}),s.audit.dateFormat):null,usingSamples:d.usingSamples,
  score:o.score?d.stats.score:null,summary:o.summary?{coverage:d.coverage,audits:d.audits.map(a=>`${a.name} (${a.file}), ${formatDate(a.date,s.audit.dateFormat)}`),open:d.findings.filter(f=>f.status!=='Resolved').length}:null,
  findings:o.findings?findings.map(f=>({...f,fix:o.remediation?f.fix:undefined})):null}
}
export function writeReport(d,res){
 const r=buildReport(d),s=getSettings(),doc=new PDFDocument({size:'A4',margin:50,bufferPages:true});doc.pipe(res)
 const logo=s.report.logo&&readImage('logo')
 if(logo){doc.image(logo.data,455,40,{fit:[90,45]});doc.x=50;doc.y=50}
 const h=t=>doc.moveDown().font('Helvetica-Bold').fontSize(13).fillColor('#6b21a8').text(t).moveDown(.3).font('Helvetica').fontSize(10).fillColor('#111')
 doc.font('Helvetica-Bold').fontSize(18).text(r.header,{width:390}).fontSize(12).text('SecureAudit report').font('Helvetica').fontSize(10)
 if(r.date)doc.text('Generated: '+r.date)
 doc.text('Automated rule-based assessment of supplied data. Indicative mappings. Not a certification, legal advice or a guarantee of compliance.',{width:495})
 if(r.usingSamples)doc.text('Includes results from synthetic sample data.')
 if(r.score!==null)h(`Risk posture score: ${r.score}/100 (higher is better)`)
 if(r.summary){h('Audit summary');doc.text(`Open findings: ${r.summary.open}`);r.summary.coverage.forEach(c=>doc.text(`${c.name} automated checks passed: ${c.value}%`));r.summary.audits.forEach(a=>doc.text(a))}
 if(r.findings){h('Findings');if(!r.findings.length)doc.text('No findings to list.')
  for(const f of r.findings){
   doc.moveDown(.6).font('Helvetica-Bold').text(`[${f.severity}] ${f.title} - ${f.asset} (${f.status})`).font('Helvetica')
   doc.text(f.explanation+(f.timestamp?` Time: ${f.timestamp}`:''))
   if(f.fix)doc.text('Remediation: '+f.fix)
   f.mappings.forEach(m=>doc.text(`${m.framework} ${m.ref}: ${m.why}`))
  }}
 h('Evidence');if(!r.evidence.length)doc.text('No evidence on file.')
 for(const e of r.evidence)doc.text(`[${e.status==='Verified'?'Verified':e.status+' - not verified'}] ${e.title} (${e.controlId||'no control'}, ${e.file})${e.reviewedAt?` reviewed by ${e.reviewedBy}, ${e.reviewedAt.slice(0,10)}`:''}`)
 const {start,count}=doc.bufferedPageRange()
 for(let i=start;i<start+count;i++){doc.switchToPage(i);doc.page.margins.bottom=0
  doc.fontSize(8).fillColor('#666').text([r.footer,`Page ${i+1} of ${count}`].filter(Boolean).join('  |  '),50,doc.page.height-32,{width:495,align:'center',lineBreak:false})}
 doc.end()
}
