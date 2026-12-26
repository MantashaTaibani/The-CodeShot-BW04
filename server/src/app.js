import express from 'express'
import multer from 'multer'
import {router} from './routes.js'
export const app=express()
app.disable('x-powered-by')
// Set TRUST_PROXY=1 only behind one reverse proxy, so rate limits see real client addresses.
if(process.env.TRUST_PROXY)app.set('trust proxy',Number(process.env.TRUST_PROXY)||1)
app.use((q,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store'});next()})
app.use(express.json({limit:'10kb'}))
app.use('/api',router)
app.use((q,res)=>res.status(404).json({error:'Not found.'}))
app.use((err,q,res,next)=>{
 const code=err.code==='LIMIT_FILE_SIZE'?413:err instanceof multer.MulterError?400:err.status||500
 if(code===500)console.error(err)
 res.status(code).json({error:code===413?'File is over 1 MB.':code===500?'Server error.':err.message})
})
