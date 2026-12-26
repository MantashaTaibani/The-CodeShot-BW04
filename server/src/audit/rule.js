import {MAP} from './compliance.js'
export const rule=(id,category,severity,title,explanation,fix,maps)=>({id,category,severity,title,explanation,fix,mappings:maps.split(' ').map(k=>MAP[k])})
export const hit=(r,asset,extra={})=>({...r,asset:String(asset??'unknown').slice(0,80),...extra})
export const bad=msg=>Object.assign(new Error(msg),{status:400})
export const blank=v=>v===undefined||v===null||String(v).trim()===''
export function records(data){
 const a=Array.isArray(data)?data:data?.records
 if(!Array.isArray(a)||!a.length||a.length>5000||a.some(x=>!x||typeof x!=='object'))throw bad('Expected 1 to 5000 records (a JSON array, or {"records": [...]}).')
 return a
}
