import {useEffect,useRef,useState} from 'react'
import {Avatar} from './ui'
import {Search,Bell,Menu,Plus,LogOut,ChevronDown,UserRound} from 'lucide-react'
import {call,imageUrl} from '../services/api'

function usePopup(){
 const [open,setOpen]=useState(false),ref=useRef(null)
 useEffect(()=>{if(!open)return
  const away=e=>!ref.current?.contains(e.target)&&setOpen(false),esc=e=>e.key==='Escape'&&setOpen(false)
  addEventListener('pointerdown',away);addEventListener('keydown',esc)
  return()=>{removeEventListener('pointerdown',away);removeEventListener('keydown',esc)}},[open])
 return {open,setOpen,ref}
}
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||[]}catch{return []}}

function GlobalSearch({query,setQuery,index}){
 const {open,setOpen,ref}=usePopup(),q=query.trim().toLowerCase()
 const hits=q?index.filter(i=>i.text.includes(q)).slice(0,8):[]
 const choose=h=>{setOpen(false);setQuery('');h.go()}
 return <div className="pop search-wrap" ref={ref}>
  <label className="search"><Search size={15}/><input aria-label="Search" placeholder="Search pages, findings, controls" value={query} onFocus={()=>setOpen(true)}
   onChange={e=>{setQuery(e.target.value);setOpen(true)}} onKeyDown={e=>e.key==='Enter'&&hits[0]&&choose(hits[0])}/></label>
  {open&&q&&<div className="menu-list results">{hits.length?hits.map((h,i)=><button key={i} onClick={()=>choose(h)}><b>{h.label}</b><small>{h.kind}</small></button>):<p>Nothing matches “{query}”.</p>}</div>}
 </div>
}

function Notifications({items,storeKey}){
 const {open,setOpen,ref}=usePopup(),[seen,setSeen]=useState(()=>read(storeKey))
 const unread=items.filter(i=>!seen.includes(i.id)).length
 const toggle=()=>{if(!open){const ids=items.map(i=>i.id);setSeen(ids);try{localStorage.setItem(storeKey,JSON.stringify(ids))}catch{/* storage unavailable */}}setOpen(!open)}
 return <div className="pop" ref={ref}><button className="icon" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={toggle}><Bell size={18}/>{unread>0&&<i/>}</button>
  {open&&<div className="menu-list">{items.length?items.map(i=><button key={i.id} onClick={()=>{setOpen(false);i.go()}}><b>{i.title}</b><small>{i.note}</small></button>):<p>You have no notifications.</p>}</div>}</div>
}

function ProfileMenu({who,session,go}){
 const {open,setOpen,ref}=usePopup(),u=session.user
 return <div className="pop" ref={ref}><button className="user" aria-label="Account menu" aria-expanded={open} onClick={()=>setOpen(!open)}><Avatar src={who.photo} name={who.name}/><ChevronDown size={14}/></button>
  {open&&<div className="menu-list"><p><b>{u.name}</b><br/>{u.email}<br/>{session.org.name}, {u.role}</p>
   <button onClick={()=>{setOpen(false);go('Settings')}}><UserRound size={15}/> Account settings</button>
   <button onClick={()=>call('/auth/logout',{}).finally(()=>{location.hash='';location.reload()})}><LogOut size={15}/> Log out</button></div>}</div>
}

export default function Layout({nav,page,go,query,setQuery,onNew,who,session,switcher,logo,searchIndex,notices,children}){
 const [open,setOpen]=useState(false),logoUrl=imageUrl('logo',logo)
 return <div className="shell">
  <aside className={open?'open':''}><a className="brand" href="#/home"><img src="/logo.svg" alt="" width="28"/>SecureAudit</a>
   <div className="switcher">{logoUrl?<img src={logoUrl} alt="Organization logo"/>:<Avatar name={session.org.name}/>}<div><b>{session.org.name}</b>{switcher}</div></div>
   <nav aria-label="Main">{nav.map(([group,items])=><div key={group||'top'}>{group&&<h4>{group}</h4>}{items.map(([n,I])=><button key={n} aria-current={n===page?'page':undefined} className={n===page?'active':''} onClick={()=>{go(n);setOpen(false)}}><I size={16}/>{n}</button>)}</div>)}</nav></aside>
  {open&&<div className="scrim" onClick={()=>setOpen(false)}/>}
  <main><div className="top">
   <button className="icon menu" aria-label="Open menu" onClick={()=>setOpen(true)}><Menu size={19}/></button><h1>{page}</h1>
   <GlobalSearch query={query} setQuery={setQuery} index={searchIndex}/>
   <Notifications key={notices.key} storeKey={notices.key} items={notices.items}/>
   <ProfileMenu who={who} session={session} go={go}/>
   {onNew&&<button className="btn primary new" onClick={onNew}><Plus size={16}/><span>New audit</span></button>}
  </div><div className="content">{children}</div></main></div>
}
