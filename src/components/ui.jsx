import {createContext,useEffect} from 'react'
import {X} from 'lucide-react'
export const Card=({title,note,children,className=''})=><section className={'card '+className}>{title&&<header><h3>{title}</h3>{note&&<small>{note}</small>}</header>}{children}</section>
export const Badge=({v})=><span className={'badge '+v.toLowerCase().replace(' ','-')}>{v}</span>
export const Empty=({text,action,onAction})=><div className="empty"><p>{text}</p>{action&&<button className="btn" onClick={onAction}>{action}</button>}</div>
export function Modal({title,onClose,children}){
 useEffect(()=>{const k=e=>e.key==='Escape'&&onClose();addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[onClose])
 return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal" role="dialog" aria-modal="true" aria-label={title}><header><h3>{title}</h3><button autoFocus className="icon" aria-label="Close" onClick={onClose}><X size={18}/></button></header>{children}</div></div>
}
export const Prefs=createContext({severity:'All',dateFormat:'iso'})
export const formatDate=(iso,style)=>style==='long'?new Date(iso+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):style==='dmy'?iso.split('-').reverse().join('/'):iso
export const Avatar=({src,name})=><span className="avatar">{src?<img src={src} alt=""/>:(name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'SA')}</span>
