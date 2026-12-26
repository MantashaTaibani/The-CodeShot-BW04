// In-memory sliding window. Resets on restart and is per process.
const hits=new Map()
export function limit(key,max,windowMs,message='Too many requests. Try again later.'){
 const now=Date.now(),recent=(hits.get(key)||[]).filter(t=>now-t<windowMs)
 if(recent.length>=max)throw Object.assign(new Error(message),{status:429})
 recent.push(now);hits.set(key,recent)
 if(hits.size>10000)hits.delete(hits.keys().next().value)
}
