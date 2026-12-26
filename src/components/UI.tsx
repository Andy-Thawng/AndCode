import { Link } from 'react-router-dom'
import { ArrowUpRight, type LucideIcon, ArrowRight, Info } from 'lucide-react'
import type { ReactNode } from 'react'
export function PageHeading({title,description,action}:{title:string;description?:string;action?:ReactNode}){
  return <div className="page-heading"><div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</div>
}
export function SectionHeading({title,action}:{title:string;action?:ReactNode}){
  return <div className="section-heading"><h2>{title}</h2>{action}</div>
}
export function Status({children}:{children:ReactNode}) {return <span className="status-tag">{children}</span>}
export function Panel({children,className=''}:{children:ReactNode;className?:string}){return <section className={'panel '+className}>{children}</section>}
export function EmptyState({icon:Icon,title,description,action}:{icon:LucideIcon;title:string;description:string;action?:ReactNode}){
  return <div className="empty-state"><div className="empty-icon"><Icon size={25}/></div><h2>{title}</h2><p>{description}</p>{action}</div>
}
export function TextLink({to,children}:{to:string;children:ReactNode}){return <Link className="text-link" to={to}>{children}<ArrowRight size={16} aria-hidden="true"/></Link>}
export function ExternalLink({href,children}:{href:string;children:ReactNode}){return <a className="text-link" href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={16} aria-hidden="true"/></a>}
export function Notice({children}:{children:ReactNode}){return <div className="notice"><Info size={18} aria-hidden="true"/><div>{children}</div></div>}
