import { useId, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Layers3, Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { guidesPath } from './guides-route';
import { toolsPath } from './tools-route';
import { BillingDetails, privacyPath } from './privacy';
import './public-shell.css';

const links = [
 ['/#postup','Jak to funguje'], ['/ukazka-nabidky','Ukázka nabídky'], ['/#analyza','Analýza'],
 ['/#pricing','Poptávka'], ['/cenik','Ceník'], [toolsPath,'Nástroje'], [guidesPath,'Průvodce'],
] as const;

export function PublicHeader({onHome,account}:{onHome?:()=>void;account?:ReactNode}){
 const {pathname,hash}=useLocation();
 const [open,setOpen]=useState(false);
 const toggle=useRef<HTMLButtonElement>(null);
 const navId=useId();
 const close=()=>setOpen(false);
 const identity=<><span className="brand-mark"><Layers3 size={20} aria-hidden="true"/></span>tendr<span>.ai</span></>;
 return <header className="topbar public-header" onKeyDown={event=>{
  if(event.key==='Escape'&&open){event.preventDefault();close();toggle.current?.focus();}
 }}>
  <div className="topbar-inner">
   {onHome?<button className="brand" type="button" onClick={()=>{close();onHome();}} aria-label="tendr.ai úvod">{identity}</button>:<Link className="brand" to="/" aria-label="tendr.ai úvod">{identity}</Link>}
   <button ref={toggle} type="button" className="public-menu-toggle" aria-expanded={open} aria-controls={navId} onClick={()=>setOpen(!open)}>
    {open?<X size={17} aria-hidden="true"/>:<Menu size={17} aria-hidden="true"/>} Menu
   </button>
   <nav id={navId} aria-label="Hlavní navigace" data-open={open}>
    {links.map(([to,label])=>{
     const current=to.startsWith('/#')?pathname+hash===to:pathname===to||pathname.startsWith(to+'/');
     return <Link key={to} to={to} aria-current={current?'page':undefined} onClick={close}>{label}</Link>;
    })}
   </nav>
   <div className="customer-account-controls" onClick={close}>
    {account??<Link className="customer-account-button" to="/app" onClick={close}>Pracovní prostor</Link>}
    <Link className="primary header-cta" to="/#nabidka" onClick={close}>Připravit nabídku <ArrowUpRight size={16} aria-hidden="true"/></Link>
   </div>
  </div>
 </header>;
}

export function PublicFooter({onHome}:{onHome?:()=>void}){
 return <footer className="site-footer">
  <div className="offer-footer-identity">
   {onHome?<button className="brand footer-brand" type="button" onClick={onHome}>tendr<span>.ai</span></button>:<Link className="brand footer-brand" to="/">tendr<span>.ai</span></Link>}
   <p>AI příprava nabídek pro veřejné zakázky</p>
  </div>
  <BillingDetails/>
  <div className="footer-links"><Link to="/cenik">Ceník</Link><Link to={toolsPath}>Nástroje</Link><Link to={guidesPath}>Průvodce</Link><Link to="/#faq">Časté dotazy</Link><Link to={privacyPath}>Ochrana osobních údajů</Link></div>
 </footer>;
}

export function PublicFrame({children}:{children:ReactNode}){
 const {pathname}=useLocation();
 return <div className="standalone-public">
  <a className="offer-skip" href="#obsah">Přeskočit na obsah</a>
  <PublicHeader key={pathname}/>
  <div id="obsah" tabIndex={-1}>{children}</div>
  <PublicFooter/>
 </div>;
}
