import express from 'express'
import multer from 'multer'
import * as c from './controllers.js'
import * as a from './auth.js'
import * as demo from './demo.js'
import * as ev from './evidence.js'
import {controls} from './store.js'
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:1024*1024,files:1,fields:4,fieldSize:200}})
export const router=express.Router()
router.get('/health',c.health);router.post('/auth/signup',a.signup);router.post('/auth/login',a.login)
router.post('/demo-requests',demo.submit)
router.use(a.authenticate)
const view=h=>a.allow('viewer',h),org=(role,h)=>a.allow(role,h,{scoped:false})
router.post('/auth/logout',a.logout);router.get('/auth/me',org('viewer',a.me))
router.get('/org/overview',org('viewer',a.overview))
router.post('/org/workspaces',org('admin',a.saveWorkspace));router.patch('/org/workspaces/:id',org('admin',a.saveWorkspace))
router.post('/org/members',org('admin',a.saveMember));router.route('/org/members/:id').patch(org('admin',a.saveMember)).delete(org('admin',a.saveMember))
router.get('/dashboard',view(c.dashboard));router.get('/report.pdf',view(c.report));router.get('/report.json',view(c.reportJson))
router.post('/audits/:type',upload.single('file'),a.allow('auditor',c.audit));router.patch('/findings/:id',a.allow('auditor',c.status))
router.get('/settings',org('viewer',c.getSettings))
router.put('/settings/:section',(req,res)=>org(req.params.section==='profile'?'viewer':'admin',c.putSettings)(req,res))
const image=h=>[upload.single('file'),(req,res)=>org(req.params.kind==='avatar'?'viewer':'admin',h)(req,res)]
router.route('/images/:kind').get(org('viewer',c.getImage)).post(image(c.putImage)).delete(image(c.deleteImage))
router.get('/controls',view((q,res)=>res.json(controls())))
router.get('/evidence',view(ev.list));router.get('/evidence/:id',view(ev.download))
router.patch('/evidence/:id',a.allow('auditor',ev.review))
router.post('/evidence',upload.single('file'),a.allow('auditor',ev.add));router.delete('/evidence/:id',a.allow('admin',ev.remove))
router.get('/platform/demo-requests',demo.platformOnly(demo.list))
router.route('/platform/demo-requests/:id').patch(demo.platformOnly(demo.setStatus)).delete(demo.platformOnly(demo.remove))
