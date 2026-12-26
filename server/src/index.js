import './env.js'
import {app} from './app.js'
const port=process.env.PORT||4000
app.listen(port,'127.0.0.1',()=>console.log(`SecureAudit API on http://127.0.0.1:${port}`))
