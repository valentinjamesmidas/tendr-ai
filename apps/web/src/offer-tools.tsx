import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ClipboardList, FileText, GitCompareArrows, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { guidesPath } from './guides-route';
import './offer-tools.css';

const steps=[
 {
  title:'Porovnejte dvě verze zadání',
  text:'Vložte původní a nové znění stejné pasáže. Uvidíte přidané, odebrané i nezměněné řádky.',
  meta:'Prostý text · bez účtu',
  path:'/porovnani-zmen',action:'Otevřít porovnání změn',icon:GitCompareArrows,
 },
 {
  title:'Sepište přílohy a odpovědnosti',
  text:'Rozlište podání a kroky po výběru. U každé položky zaznamenejte zdroj, verzi a odpovědnost. Vybrané položky stáhnete v CSV.',
  meta:'Ruční seznam · bez účtu',
  path:'/mapa-priloh',action:'Otevřít mapu příloh',icon:ClipboardList,
 },
 {
  title:'Vyzkoušejte upravitelný návrh',
  text:'Otevřete analýzu z archivu bez účtu. V pracovním návrhu upravte text a stáhněte jej jako DOCX nebo Markdown.',
  meta:'Ukázka · DOCX a Markdown',
  path:'/#ukazky',action:'Otevřít ukázkovou analýzu',icon:FileText,
 },
 {
  title:'Zjistěte, co ještě ověřit',
  text:'Průvodce ukazuje, jak pracovat s novými verzemi, připravit doklady a projít kontrolní seznam před podáním.',
  meta:'Návody · pracovní šablony',
  path:guidesPath,action:'Přejít do průvodce',icon:BookOpen,
 },
];

export default function OfferToolsPage(){
 useEffect(()=>{
  const previous=document.title;
  document.title='Pracovní nástroje tendr.ai';
  window.scrollTo(0,0);
  return()=>{document.title=previous;};
 },[]);
 return <div className="offer-tools">
  <div className="offer-tools-bar">
   <nav className="offer-tools-width" aria-label="Navigace pracovních nástrojů">
    <Link to="/"><ArrowLeft size={17} aria-hidden="true"/> Zpět na tendr.ai</Link>
    <Link to={guidesPath}>Průvodce <ArrowRight size={16} aria-hidden="true"/></Link>
   </nav>
  </div>
  <main className="offer-tools-width offer-tools-main" id="obsah" tabIndex={-1}>
   <header className="offer-tools-intro">
    <p>NÁSTROJE PRO DODAVATELE</p>
    <h1>Pracovní nástroje</h1>
    <p>Začněte tam, kde jste se v přípravě zastavili. Každý nástroj řeší jiný krok, od porovnání zadání po stažení pracovního návrhu.</p>
    <Link className="secondary" style={{marginTop:16,textDecoration:'none'}} to="/ukazka-nabidky">Prohlédnout ukázkovou pracovní nabídku <ArrowRight size={17} aria-hidden="true"/></Link>
   </header>
   <ol className="offer-tools-grid" aria-label="Kroky při přípravě nabídky">
    {steps.map(({title,text,meta,path,action,icon:Icon},index)=><li className="offer-tools-card" key={path}>
     <div className="offer-tools-card-mark"><span><Icon size={22} aria-hidden="true"/></span><span aria-hidden="true">{String(index+1).padStart(2,'0')}</span></div>
     <p className="offer-tools-meta">{meta}</p><h2>{title}</h2><p>{text}</p>
     <Link to={path} className="secondary">{action} <ArrowRight size={17} aria-hidden="true"/></Link>
    </li>)}
   </ol>
   <aside className="offer-tools-note"><ShieldCheck size={21} aria-hidden="true"/><p><strong>Údaje z ručních nástrojů zůstávají na stránce.</strong> Porovnání ani mapa nic neodesílá. Před podáním potvrďte aktuální dokumenty zadavatele; vlastní podání děláte vy.</p></aside>
  </main>
 </div>;
}
