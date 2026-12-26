export async function login(url){
 const real=globalThis.fetch,body={accountType:'organization',organizationName:'Test Org',fullName:'Test Owner',email:'owner@example.com',password:'correct-horse-1',confirm:'correct-horse-1'}
 const r=await real(url+'/auth/signup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
 const cookie=r.headers.get('set-cookie').split(';')[0]
 globalThis.fetch=(u,o={})=>real(u,{...o,headers:{cookie,'x-sa':'1',...o.headers}})
 return real
}
