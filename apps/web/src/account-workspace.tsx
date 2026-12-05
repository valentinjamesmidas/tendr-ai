import {useEffect,useRef,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {ArrowDownToLine,ArrowRight,ArrowUpRight,Clock3,Coins,FileText,FolderOpen,Layers3,LayoutDashboard,Plus,Search,ShieldCheck,UserRound} from 'lucide-react';
import {savedOfferListSchema,savedOfferSchema,maxSavedOffers,type CustomerAccount,type NenAnalysis,type SavedOffer,type SavedOfferSummary} from '@tendr/schemas';
import {NenIntake} from './nen-analysis';
import {ManualOfferEntry} from './manual-offer-draft';
import {parseNenInput} from './nen-reference';
import {privacyPath} from './privacy';
import {publicOfferExamplePath,workspacePaths} from './workspace-route';
import './account-workspace.css';

export {workspacePaths} from './workspace-route';
export type WorkspaceView = keyof typeof workspacePaths;
export const workspaceOffersKey = ['workspace-offers'] as const;
const offersPath = '/api/customer-offers';
const offerDate = new Intl.DateTimeFormat('cs-CZ',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Prague'});
const formatCount = new Intl.NumberFormat('cs-CZ');
const week = 7 * 24 * 60 * 60 * 1000;
const navigation=[{view:'overview',label:'Přehled',Icon:LayoutDashboard},{view:'offers',label:'Moje nabídky',Icon:FolderOpen},{view:'newOffer',label:'Nová nabídka',Icon:Plus}] as const;
const normalize=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('cs');

function offerSearch(value:string){
 const text=value.trim();
 const parsed=parseNenInput(text);
 if(/^(?:https?:|[a-z][a-z\d+.-]*:\/\/|\/\/|(?:www\.|nen\.nipez\.cz\/))/i.test(text)){
  try{
   const url=new URL(text);
   if(/^https:\/\//i.test(text)&&parsed.success&&!url.username&&!url.password)return {reference:parsed.data,terms:[],invalidLink:false};
  }catch{ /* URL-like input is never opened or treated as a tender ID. */ }
  return {reference:null,terms:[],invalidLink:true};
 }
 return {reference:parsed.success?parsed.data:null,terms:normalize(text).split(/\s+/).filter(Boolean),invalidLink:false};
}

class WorkspaceRequestError extends Error {
 constructor(readonly status:number){super(String(status));}
}
async function request(path:string,signal:AbortSignal){
 const response=await fetch(path,{signal,cache:'no-store'});
 if(!response.ok)throw new WorkspaceRequestError(response.status);
 const value:unknown=await response.json();
 return value;
}
const isExpired=(error:unknown)=>error instanceof WorkspaceRequestError&&error.status===401;

export function WorkspaceGate({loading,failed,onSignIn,onRetry}:{loading:boolean;failed:boolean;onSignIn:()=>void;onRetry:()=>void}){
 const {pathname}=useLocation();
 const startingOffer=pathname.toLowerCase().replace(/\/$/,'')===workspacePaths.newOffer;
 return <main className="saas-gate" id="obsah" tabIndex={-1}>
  <Link className="saas-brand" to="/" aria-label="tendr.ai úvod"><span><Layers3 size={20} aria-hidden="true"/></span>tendr.ai</Link>
  <div className="saas-card saas-gate-card"><p className="saas-kicker">SOUKROMÝ PRACOVNÍ PROSTOR</p><h1>Pracovní prostor</h1>
   {loading?<p role="status">Ověřujeme přihlášení…</p>:failed?<><p role="alert">Přihlášení se teď nepodařilo ověřit. Vaše nabídky jsme nezobrazili.</p><button className="secondary" onClick={onRetry}>Zkusit znovu</button></>:<>
    {startingOffer?<>
     <p>Přihlaste se nebo si vytvořte účet a zvolte způsob přípravy.</p>
     <ul aria-label="Způsoby přípravy nabídky">
      <li><strong>Zakázka z NEN:</strong> AI pomůže připravit návrh z dostupných podkladů. Analýza využívá kredity.</li>
      <li><strong>Ruční nabídka pro E-ZAK a jiné profily:</strong> Začnete vlastním textem bez kreditu. Do účtu se neukládá. Word nebo zálohu JSON stáhnete ručně.</li>
     </ul>
     <p>Text ani údaje z veřejné ukázky se nepřenášejí. Kontrolu a podání zajišťujete vy.</p>
    </>:<p>Přihlaste se, abyste mohli pokračovat v uložených nabídkách nebo připravit novou.</p>}
    <button className="primary" onClick={onSignIn}>Přihlásit se <ArrowRight size={17} aria-hidden="true"/></button>
    {startingOffer&&<Link className="saas-text-link saas-demo-back" to={publicOfferExamplePath}>Zpět k veřejné ukázce <ArrowRight size={15} aria-hidden="true"/></Link>}
   </>}
  </div>
  <Link className="saas-gate-privacy" to={privacyPath}>Ochrana osobních údajů</Link>
 </main>;
}

export function AccountWorkspace({view,customer,onOpenOffer,onCreateOffer,onOpenAccount,onReauthenticate,onBuyCredit,onAnalysisFinished}:{
 view:WorkspaceView;customer:CustomerAccount;onOpenOffer:(saved:SavedOffer)=>void;onCreateOffer:(report:NenAnalysis)=>void;
 onOpenAccount:()=>void;onReauthenticate:()=>void;onBuyCredit:()=>void;onAnalysisFinished:()=>void;
}){
 const [query,setQuery]=useState('');
 const [period,setPeriod]=useState<'all'|'week'>('all');
 const [opening,setOpening]=useState('');
 const [openError,setOpenError]=useState<'session'|'offer'|null>(null);
 const pending=useRef<AbortController|null>(null);
 const heading=useRef<HTMLHeadingElement>(null);
 const searchInput=useRef<HTMLInputElement>(null);
 const manualStart=useRef<HTMLButtonElement>(null);
 const searchHelp='saas-search-help';
 useEffect(()=>{
  heading.current?.focus({preventScroll:true});
  return()=>pending.current?.abort();
 },[view]);
 const list=useQuery({queryKey:[...workspaceOffersKey,customer.id],enabled:view!=='newOffer',
  queryFn:async ({signal})=>savedOfferListSchema.parse(await request(offersPath,signal)).offers});
 const visible=list.isError?undefined:list.data;
 const asOf=list.dataUpdatedAt;
 const recentlyUpdated=(offer:SavedOfferSummary)=>Date.parse(offer.updatedAt)>=asOf-week;
 const fresh=visible?.filter(recentlyUpdated).length;
 const sorted=[...(visible??[])].sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
 const next=sorted[0];
 const search=offerSearch(query);
 const filtered=view==='overview'?sorted.slice(0,4):sorted.filter(offer=>{
  if(search.invalidLink||(period==='week'&&!recentlyUpdated(offer)))return false;
  if(search.reference)return offer.reference===search.reference;
  const title=normalize(offer.title);
  const reference=offer.reference.toLowerCase();
  return search.terms.every(term=>title.includes(term)||reference.includes(term.replaceAll('-','/')));
 });
 const status=view==='newOffer'?'Zvolte přípravu z podkladů v NEN, nebo začněte ruční nabídkou.'
  :view==='offers'?'Najděte svůj pracovní návrh podle názvu, čísla nebo odkazu z NEN.':'Pokračujte v přípravě nabídek pro veřejné zakázky.';
 const expired=isExpired(list.error)||openError==='session';
 const firstRun=view!=='newOffer'&&visible?.length===0&&!expired;

 async function open(offer:SavedOfferSummary){
  if(pending.current&&!pending.current.signal.aborted)return;
  const controller=new AbortController();pending.current=controller;
  setOpening(offer.id);setOpenError(null);
  try{
   const value=savedOfferSchema.parse(await request(offersPath+'/'+offer.id,controller.signal));
   if(value.id!==offer.id||value.reference!==offer.reference)throw new Error('Offer mismatch');
   if(!controller.signal.aborted)onOpenOffer(value);
  }catch(error){if(!controller.signal.aborted)setOpenError(isExpired(error)?'session':'offer');}
  finally{if(pending.current===controller){pending.current=null;setOpening('');}}
 }

 return <div className="saas-shell">
  <aside className="saas-rail">
   <Link className="saas-brand" to="/" aria-label="tendr.ai úvod"><span><Layers3 size={20} aria-hidden="true"/></span>tendr.ai</Link>
   <div className="saas-rail-main"><p className="saas-kicker">PRACOVNÍ PROSTOR</p><nav aria-label="Pracovní prostor">
    {navigation.map(({view:item,label,Icon})=><Link className="saas-nav-link" key={item} to={workspacePaths[item]} aria-current={view===item?'page':undefined}>
     <Icon size={18} aria-hidden="true"/><span>{label}</span>
    </Link>)}
   </nav></div>
   <div className="saas-rail-foot">
    <button type="button" className="saas-account" onClick={onOpenAccount}><UserRound size={18} aria-hidden="true"/><span><strong>Můj účet</strong><small>{customer.email}</small></span><ArrowUpRight size={14} aria-hidden="true"/></button>
    <Link className="saas-privacy" to={privacyPath}>Ochrana osobních údajů</Link>
   </div>
  </aside>
  <main className="saas-content" id="obsah" tabIndex={-1}>
   <header className="saas-page-head">
    <div><p className="saas-kicker">PRACOVNÍ PROSTOR</p><h1 ref={heading} tabIndex={-1}>{navigation.find(item=>item.view===view)?.label}</h1><p>{status}</p></div>
    {view!=='newOffer'&&!firstRun&&<Link className="primary saas-primary" to={workspacePaths.newOffer}><Plus size={19} aria-hidden="true"/> Nová nabídka</Link>}
   </header>
   {view==='newOffer'?<><section className="saas-card saas-intake" aria-labelledby="saas-intake-title">
    <p className="saas-kicker">KROK 1 · ZADÁNÍ</p><h2 id="saas-intake-title">Najděte zakázku v NEN</h2>
    <p>Použijte vlastní číslo zakázky nebo odkaz na její detail v NEN. Samotné otevření stránky nezahajuje analýzu ani nevytváří návrh.</p>
    <p className="saas-start-note">Dokončená analýza stojí jeden kredit. Návrh se do účtu uloží, až v editoru zvolíte <strong>Uložit nabídku</strong>.</p>
    <NenIntake offerMode onCreateOffer={onCreateOffer} onOpenAccount={onReauthenticate} onOpenPricing={onBuyCredit} onAnalysisFinished={onAnalysisFinished} onGoToManual={()=>manualStart.current?.focus()} examplesHref="/#ukazky"/>
   </section>
   <ManualOfferEntry startRef={manualStart}/>
   </>:<>
    {view==='overview'&&<div className="saas-metrics" aria-label="Přehled účtu">
     <div className="saas-card saas-metric"><FileText size={19} aria-hidden="true"/><span>Uložené návrhy</span><strong>{visible?formatCount.format(visible.length):'–'}</strong></div>
     <div className="saas-card saas-metric"><Clock3 size={19} aria-hidden="true"/><span>Upravené za 7 dní</span><strong>{fresh===undefined?'–':formatCount.format(fresh)}</strong></div>
     <div className="saas-card saas-metric"><Coins size={19} aria-hidden="true"/><span>Dostupné kredity</span><strong>{formatCount.format(customer.credits)}</strong></div>
    </div>}
    {firstRun&&<section className="saas-card saas-first-run" aria-labelledby="saas-first-run-title">
     <p className="saas-kicker">PRVNÍ NABÍDKA</p>
     <h2 id="saas-first-run-title">Začněte vlastní zakázkou z NEN</h2>
     <p>Zatím nemáte uložené návrhy. Připravte první pracovní verzi v těchto třech krocích:</p>
     <ol>
      <li><strong>Zadejte vlastní zakázku.</strong> Použijte číslo NEN nebo odkaz na její detail.</li>
      <li><strong>Projděte podklady a upravte návrh.</strong> Doplňte firemní údaje, cenu a doklady.</li>
      <li><strong>Rozhodněte, co uložíte.</strong> Návrh se v účtu objeví až po ručním uložení. Podepisujete a podáváte jej sami.</li>
     </ol>
     <div className="saas-first-run-actions">
      <Link className="primary" to={workspacePaths.newOffer}>Zadat vlastní zakázku <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="saas-text-link" to={publicOfferExamplePath}>Nejdřív si projít veřejnou ukázku <ArrowRight size={15} aria-hidden="true"/></Link>
     </div>
    </section>}
    {view==='overview'&&next&&!expired&&<section className="saas-card saas-next" aria-labelledby="saas-next-title">
     <div><p className="saas-kicker">DALŠÍ KROK</p><h2 id="saas-next-title">Pokračujte v posledním návrhu</h2><p>{next.title}</p></div>
     <button type="button" className="secondary" aria-disabled={Boolean(opening)||undefined} onClick={()=>void open(next)}>Pokračovat <ArrowRight size={16} aria-hidden="true"/></button>
    </section>}
    {!firstRun&&<section className="saas-card saas-list" aria-labelledby="saas-list-title">
     <div className="saas-list-head"><div><h2 id="saas-list-title">{view==='overview'?'Poslední nabídky':'Uložené návrhy'}</h2><p>Pracovní verze, ne podané nabídky.</p></div>
      {view==='overview'&&visible&&visible.length>0&&<Link className="saas-text-link" to={workspacePaths.offers}>Zobrazit všechny <ArrowRight size={16} aria-hidden="true"/></Link>}</div>
     {view==='offers'&&visible&&visible.length>0&&!expired&&<>
      <div className="saas-filters">
       <label><span>Hledat nabídku</span><span className="saas-search"><Search size={17} aria-hidden="true"/><input ref={searchInput} type="search" value={query} onChange={event=>setQuery(event.target.value)} aria-describedby={searchHelp} maxLength={256}/></span></label>
       <label><span>Naposledy upraveno</span><select value={period} onChange={event=>setPeriod(event.target.value==='week'?'week':'all')}><option value="all">Kdykoli</option><option value="week">Posledních 7 dní</option></select></label>
      </div>
      <p className="saas-search-help" id={searchHelp}>Zadejte část názvu či čísla nebo vložte přímý odkaz na detail v NEN. Odkaz neotevíráme.</p>
      <p className="saas-search-help" role="status">{search.invalidLink?'Odkaz nerozpoznán. Vložte přímý odkaz na detail v NEN nebo použijte číslo zakázky.':`Zobrazeno ${formatCount.format(filtered.length)} z ${formatCount.format(visible.length)} uložených návrhů.`}</p>
     </>}
     {list.isPending&&<p role="status" className="saas-list-message">Načítáme vaše uložené návrhy…</p>}
     {expired?<div className="saas-list-message"><p role="alert">Přihlášení vypršelo. Znovu se přihlaste, abyste mohli zobrazit nabídky.</p><button className="primary" onClick={onReauthenticate}>Přihlásit se</button></div>
      :list.isError?<div className="saas-list-message"><p role="alert">Nabídky teď nelze načíst. Žádné uložené údaje jsme nezměnili.</p><button className="secondary" onClick={()=>void list.refetch()}>Načíst znovu</button></div>
      :visible&&<>
       {openError==='offer'&&<p role="alert" className="saas-list-message">Návrh se nepodařilo otevřít. Možná byl mezitím smazán. <button className="saas-text-link" onClick={()=>{setOpenError(null);void list.refetch();}}>Obnovit seznam</button></p>}
       {!filtered.length?
        <div className="saas-list-message saas-search-empty">Žádný uložený návrh neodpovídá hledání. <button type="button" className="saas-text-link" onClick={()=>{setQuery('');setPeriod('all');searchInput.current?.focus();}}>Zrušit filtry</button></div>:<ul className="saas-offers">{filtered.map(offer=><li key={offer.id}>
         <button type="button" onClick={()=>void open(offer)} aria-label={`Otevřít ${offer.title}`} aria-disabled={Boolean(opening)||undefined}>
          <span className="saas-row-icon"><FileText size={18} aria-hidden="true"/></span><span className="saas-offer-name"><strong>{offer.title}</strong><small>{offer.reference}</small></span>
          <time dateTime={offer.updatedAt}>{offerDate.format(new Date(offer.updatedAt))}</time><ArrowRight size={16} aria-hidden="true"/>
         </button>
        </li>)}</ul>}
       {opening&&<p role="status" className="saas-list-message">Otevíráme pracovní návrh…</p>}
       {visible.length>=maxSavedOffers&&<p className="saas-list-message">V účtu máte maximální počet uložených návrhů ({maxSavedOffers}). Spravovat je můžete v Můj účet.</p>}
      </>}
    </section>}
   </>}
   <footer className="saas-footer"><p><ShieldCheck size={16} aria-hidden="true"/> Pracovní verze jsou dostupné v tomto účtu.</p>
    <a className="saas-text-link" href="/api/account/privacy" download><ArrowDownToLine size={16} aria-hidden="true"/> Export osobních údajů</a>
   </footer>
  </main>
 </div>;
}
