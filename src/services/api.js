const BASE=import.meta.env.VITE_API_URL||'/api'
let workspace=''
export const useWorkspace=id=>{workspace=id}
async function request(path,options={}){
 options={...options,credentials:'include',headers:{'x-sa':'1',...(workspace&&{'x-workspace':workspace}),...options.headers}}
 let res
 try{res=await fetch(BASE+path,options)}catch{throw new Error('Cannot reach the API. Is the server running?')}
 if(!res.ok)throw new Error((await res.json().catch(()=>({}))).error||`Server returned ${res.status}. Is the API running?`)
 return res
}
export const getDashboard=()=>request('/dashboard').then(r=>r.json())
export const runAudit=(type,{file,name})=>{const f=new FormData();f.append('name',name);file?f.append('file',file):f.append('sample','true');return request('/audits/'+type,{method:'POST',body:f}).then(r=>r.json())}
export const setStatus=(id,status)=>request('/findings/'+id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({status})})
export const getReport=(format='pdf')=>request('/report.'+format).then(r=>r.blob())
const json=r=>r.json()
export const getSettings=()=>request('/settings').then(json)
export const saveSettings=(section,body)=>request('/settings/'+section,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(json)
export const saveImage=(kind,file)=>{const f=new FormData();f.append('file',file);return request('/images/'+kind,{method:'POST',body:f}).then(json)}
export const removeImage=kind=>request('/images/'+kind,{method:'DELETE'}).then(json)
export const imageUrl=(kind,meta)=>meta?`${BASE}/images/${kind}?v=${meta.v}`:null
export const call=(path,body,method='POST')=>request(path,body===undefined?{method:'GET'}:{method,headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(json)
export const upload=(path,fields)=>{const f=new FormData();for(const [k,v] of Object.entries(fields))f.append(k,v);return request(path,{method:'POST',body:f}).then(json)}
export const download=async(path,name)=>{const url=URL.createObjectURL(await request(path).then(r=>r.blob()));Object.assign(document.createElement('a'),{href:url,download:name}).click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

