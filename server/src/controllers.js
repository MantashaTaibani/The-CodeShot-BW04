import * as store from './store.js'
import {bad} from './audit/rule.js'
import {writeReport,buildReport} from './report.js'
import * as prefs from './settings.js'
export const health=(q,res)=>res.json({status:'ok'})
export const dashboard=(q,res)=>res.json(store.dashboard())
export function audit(req,res){
 const {type}=req.params
 if(!Object.hasOwn(store.TYPES,type))throw bad('Unknown audit type.')
 if(!prefs.getSettings().audit.modules.includes(type))throw bad('This audit module is disabled in Settings.')
 if(!req.file&&req.body?.sample!=='true')throw bad('Attach a file or choose the sample data.')
 const s=req.file?{file:req.file.originalname,data:store.parseFile(type,req.file.originalname,req.file.buffer.toString('utf8'))}:store.sample(type)
 res.status(201).json(store.runAudit(type,s.data,{name:req.body?.name,file:s.file,isSample:!req.file}))
}
export function status(req,res){
 const v=req.body?.status
 if(!['Open','In progress','Resolved'].includes(v))throw bad('Invalid status.')
 const f=store.setStatus(req.params.id,v)
 f?res.json(f):res.status(404).json({error:'Finding not found.'})
}
export function report(q,res){res.type('application/pdf').attachment('secureaudit-report.pdf');writeReport(store.dashboard(),res)}
export const getSettings=(q,res)=>res.json(prefs.getSettings())
export const putSettings=(req,res)=>req.params.section==='signup'?res.status(404).json({error:'Not found.'}):res.json(prefs.update(req.params.section,req.body||{}))
export const putImage=(req,res)=>res.json(prefs.saveImage(req.params.kind,req.file?.buffer))
export const deleteImage=(req,res)=>res.json(prefs.removeImage(req.params.kind))
export function getImage(req,res){
 const img=prefs.readImage(req.params.kind)
 img?res.set({'Content-Type':img.type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}).send(img.data):res.status(404).json({error:'No image.'})
}
export const reportJson=(q,res)=>res.attachment('secureaudit-report.json').json(buildReport(store.dashboard()))
