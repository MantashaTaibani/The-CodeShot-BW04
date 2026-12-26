// The only file that knows provider wire formats. Add providers here.
const DEFAULT_URL={anthropic:'https://api.anthropic.com',openai:'https://api.openai.com'}
export function config(){
 const {AI_PROVIDER='',AI_API_KEY='',AI_MODEL='',AI_BASE_URL=''}=process.env
 const provider=AI_PROVIDER.trim().toLowerCase()
 // A key is optional only for a self-hosted OpenAI-compatible endpoint.
 const configured=Object.hasOwn(DEFAULT_URL,provider)&&!!AI_MODEL&&(!!AI_API_KEY||(provider==='openai'&&!!AI_BASE_URL))
 return {configured,provider,model:AI_MODEL,key:AI_API_KEY,base:(AI_BASE_URL||DEFAULT_URL[provider]||'').replace(/\/+$/,''),custom:!!AI_BASE_URL}
}
const fail=msg=>Object.assign(new Error(msg),{status:502,expose:true})
export async function complete(system,messages){
 const c=config(),anthropic=c.provider==='anthropic'
 const url=c.base+(anthropic?'/v1/messages':'/v1/chat/completions')
 const headers={'content-type':'application/json',...(anthropic?{'x-api-key':c.key,'anthropic-version':'2023-06-01'}:c.key?{authorization:'Bearer '+c.key}:{})}
 const body=anthropic?{model:c.model,max_tokens:1500,system,messages}
  :{model:c.model,[c.custom?'max_tokens':'max_completion_tokens']:1500,messages:[{role:'system',content:system},...messages]}
 let res,data
 try{res=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(60000),redirect:'error'});data=await res.json()}
 catch{throw fail('The AI provider could not be reached. Try again.')}
 // Log the status only: provider errors can echo request content.
 if(!res.ok){console.error('AI provider returned HTTP '+res.status);throw fail(`The AI provider rejected the request (HTTP ${res.status}). Check the server's AI settings.`)}
 const out=anthropic?data.content?.filter(x=>x.type==='text').map(x=>x.text).join('\n'):data.choices?.[0]?.message?.content
 if(typeof out!=='string'||!out.trim())throw fail('The AI provider returned an empty answer.')
 return out.trim().slice(0,12000)
}
