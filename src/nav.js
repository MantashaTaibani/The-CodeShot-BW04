import {LayoutDashboard,Building2,Boxes,Users,Settings2,ClipboardCheck,SlidersHorizontal,ScrollText,Clock,Database,ShieldCheck,TriangleAlert,Lock,BookCheck,FolderCheck,FileText,Plug,Settings,Inbox} from 'lucide-react'
const admin=s=>['owner','admin'].includes(s.user.role)
// show() only hides links. The API enforces every permission itself.
export const NAV=[
 [null,[['Overview',LayoutDashboard]]],
 ['Organization',[['Organization Overview',Building2],['Workspaces',Boxes],['Members & Roles',Users,s=>admin(s)&&!s.org.individual],['Organization Settings',Settings2,admin]]],
 ['Security',[['Security Audits',ClipboardCheck],['Configuration Checks',SlidersHorizontal],['Log Monitoring',ScrollText],['Time Synchronization',Clock],['Data Inventory',Database],['Security Controls',ShieldCheck]]],
 ['Risk & compliance',[['Risk Center',TriangleAlert],['Privacy Governance',Lock],['Compliance Frameworks',BookCheck],['Evidence Management',FolderCheck],['Compliance Reports',FileText]]],
 ['Platform',[['Integrations',Plug,admin],['Settings',Settings],['Demo Requests',Inbox,s=>s.user.platformAdmin]]]]
export const navFor=s=>NAV.map(([g,items])=>[g,items.filter(i=>!i[2]||i[2](s))]).filter(([,i])=>i.length)
export const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-')
