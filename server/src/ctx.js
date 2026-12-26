import {AsyncLocalStorage} from 'node:async_hooks'
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
export const als=new AsyncLocalStorage()
export const ctx=()=>als.getStore()||{org:'local',ws:'local',user:'local'}
export const root=()=>process.env.SECUREAUDIT_DATA||fileURLToPath(new URL('../data/',import.meta.url))
export function readJson(path,fallback){
 try{return JSON.parse(readFileSync(join(root(),path),'utf8'))}catch(e){if(e.code==='ENOENT')return fallback;throw e}
}
export function writeJson(path,value){
 const f=join(root(),path);mkdirSync(dirname(f),{recursive:true})
 writeFileSync(f+'.tmp',JSON.stringify(value));renameSync(f+'.tmp',f)
}
