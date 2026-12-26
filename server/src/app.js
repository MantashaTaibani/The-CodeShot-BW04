import express from 'express'
import multer from 'multer'
import {router} from './routes.js'

export const app=express()
app.disable('x-powered-by')

if(process.env.TRUST_PROXY)app.set('trust proxy',Number(process.env.TRUST_PROXY)||1)

const allowed=process.env.FRONTEND_ORIGIN

app.use((req,res,next)=>{
 const origin=req.headers.origin
 if(origin&&origin===allowed){
  res.setHeader('Access-Control-Allow-Origin',origin)
  res.setHeader('Access-Control-Allow-Credentials','true')
  res.setHeader('Vary','Origin')
 }
 if(req.method==='OPTIONS'){
  res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers','Content-Type,x-sa,x-workspace')
  return res.sendStatus(204)
 }
 next()
})

app.use((q,res,next)=>{
 res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store'})
 next()
})

app.use(express.json({limit:'10kb'}))
app.use('/api',router)

app.use((q,res)=>res.status(404).json({error:'Not found.'}))

app.use((err,q,res,next)=>{
 const code=err.code==='LIMIT_FILE_SIZE'?413:err instanceof multer.MulterError?400:err.status||500
 if(code===500)console.error(err)
 res.status(code).json({error:code===413?'File is over 1 MB.':code===500?'Server error.':err.message})
})
