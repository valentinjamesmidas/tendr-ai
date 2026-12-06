import {LotPacketExercise,LotPacketWorksheet} from './guide-lots';
import {lotsSlug} from './guide-lots-content';
import {EzakRevisionExercise} from './guide-ezak';
import {ezakSlug} from './guide-ezak-content';
import {ReferenceReuseExercise,ReferenceReuseWorksheet} from './guide-reference-reuse';
import {SupportPricingWorksheet,SupportVolumeExercise} from './guide-support-pricing';
import {supportPricingSlug} from './guide-support-pricing-content';
import {SubmissionChannelExercise} from './guide-submission-channel';
import {SecondReviewerExercise} from './guide-checklist-review';
import {PriceSheetsExercise} from './guide-price-sheets';
import {AmendmentXlsxCard} from './guide-amendment-xlsx';
import {DualCaseCards,DualHandoffWorksheet} from './guide-dual';
import {dualSlug} from './guide-dual-content';
import {FixedPriceExercise,FixedPriceWorksheet} from './guide-fixed-price';
import {fixedPriceSlug} from './guide-fixed-price-content';
import { useEffect } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ClipboardList, FileText } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import {MonthOverlap,DevelopmentWorksheet,ReferenceTransfer} from './guide-development';
import {developmentSlug} from './guide-development-content';
import {DnsGate,DnsArchive,DnsWorksheet} from './guide-dns';
import {DnsFileHelp} from './guide-dns-file-help';
import {dnsSlug} from './guide-dns-content';
import { PricingCases, PricingScenarios, PricingWorksheet } from './guide-pricing';
import { pricingSlug } from './guide-pricing-content';
import { BidDecisionEvidence, BidDecisionTool, BidDecisionWorksheet } from './guide-bid-decision';
import { bidDecisionSlug } from './guide-bid-decision-content';
import { guides, sampleNen } from './guides-content';
import { guidesPath } from './guides-route';
import { toolsPath } from './tools-route';
import metadata from './guides-meta.json';
import './guides.css';

const template = '/pruvodce-materialy/kontrolni-seznam-nabidky.md';
const amendmentsWorksheet = '/pruvodce-materialy/evidence-zmen-zadani.md';
const amendmentsSlug = 'jak-zpracovat-zmeny-zadani-v-nen';
const checklistRoute = `${guidesPath}/kontrolni-seznam-pred-podanim`;

function SampleAside() {
 return <aside className="guide-example" aria-labelledby="guide-example-title">
  <FileText size={23} aria-hidden="true"/>
  <div>
   <span className="guide-index-label">Z archivu · N006/26/V00015697</span>
   <h2 id="guide-example-title">Ze zadání k modelové nabídce</h2>
   <p>Externí evaluace pro projekt Obec pro všechny. Porovnejte veřejné zadání MMR s ukázkovým krycím listem, harmonogramem a přílohami.</p>
   <div className="guide-actions">
    <Link className="secondary" to="/#ukazka-nabidky">Ukázková nabídka <ArrowRight size={16} aria-hidden="true"/></Link>
    <a className="guide-action-link" href={sampleNen}>Detail zakázky v NEN <ArrowUpRight size={16} aria-hidden="true"/></a>
   </div>
  </div>
 </aside>;
}

function EvidenceTable() {
 return <div className="guide-table-scroll" role="region" aria-label="Příklad dvou požadavků z archivované zakázky" tabIndex={0}>
  <table className="guide-evidence-table">
   <caption>Dva řádky z modelové kontroly zakázky N006/26/V00015697</caption>
   <thead><tr><th scope="col">Co zkontrolovat</th><th scope="col">Zdroj v ukázce</th><th scope="col">Kam bod patří</th></tr></thead>
   <tbody>
    <tr><th scope="row">Lhůta podání: 24. 8. 2026 v 10:00</th><td>Vysvětlení č. 1, str. 3</td><td>Checklist k podání</td></tr>
    <tr><th scope="row">Dokončení plnění do 30. 6. 2027</th><td>Návrh smlouvy, odst. 49–60 v rozboru</td><td>Harmonogram plnění</td></tr>
   </tbody>
  </table>
 </div>;
}

function AmendmentExample() {
 return <div className="guide-table-scroll" role="region" aria-label="Příklad dopadů změn v zakázce Ministerstva financí" tabIndex={0}>
  <table className="guide-evidence-table guide-amendment-table">
   <caption>Co ověřit po vydání nových podkladů</caption>
   <thead><tr><th scope="col">Co se mění</th><th scope="col">Kam dopadá</th><th scope="col">Co udělám</th><th scope="col">Kdo kontroluje</th></tr></thead>
   <tbody>
    <tr><th scope="row">Lhůta na profilu</th><td>Kalendář a interní předání nabídky</td><td>Aktualizuji oba termíny a uložím odkaz na profil.</td><td>Vedoucí nabídky</td></tr>
    <tr><th scope="row">Nová verze přílohy 1.7</th><td>Technická část</td><td>Srovnám verze přílohy, označím dotčené kapitoly a přepíšu je až po potvrzení změn.</td><td>Technický garant</td></tr>
    <tr><th scope="row">Nová zadávací dokumentace</th><td>Checklist a odevzdávané soubory</td><td>Prověřím změny a u každé dotčené položky zaznamenám použitou verzi.</td><td>Druhá kontrolující osoba</td></tr>
   </tbody>
  </table>
 </div>;
}

function AmendmentWorksheet() {
 return <div className="guide-worksheet">
  <p>Sloupce: <strong>Zdroj (odkaz, datum, strana) | Stará → nová verze | Dopad na kapitolu nebo přílohu | Úkol | Kdo | Do kdy | Stav</strong></p>
  <a className="secondary guide-template-button" href={amendmentsWorksheet} download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout evidenci změn (Markdown)</a>
 </div>;
}

export default function GuidesPage() {
 const { pathname } = useLocation();
 const path = pathname.replace(/\/$/, '');
 const guide = guides.find(entry => path === `${guidesPath}/${entry.slug}`);
 const hub = path === guidesPath;
 const isAmendments = guide?.slug === amendmentsSlug;
 const isDual = guide?.slug === dualSlug;
 const isSupportPricing = guide?.slug === supportPricingSlug;
 const isFixedPrice = guide?.slug === fixedPriceSlug;
 const isDevelopment = guide?.slug === developmentSlug;
 const isDns = guide?.slug === dnsSlug;
 const isEzak = guide?.slug === ezakSlug;
 const isLots = guide?.slug === lotsSlug;
 const isPricing = guide?.slug === pricingSlug;
 const isBidDecision = guide?.slug === bidDecisionSlug;
 const heading = guide?.title ?? (hub ? metadata.pages[guidesPath].title : 'Tento návod jsme nenašli');
 const description = guide?.summary ?? metadata.pages[guidesPath].description;
 useEffect(() => {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  document.title = `${heading} | tendr.ai`;
  if(meta)meta.content = description;
  window.scrollTo(0,0);
  return () => { document.title = metadata.home.title; if(meta)meta.content = metadata.home.description; };
 }, [heading, description]);

 if(!guide && !hub)return <main id="obsah" tabIndex={-1} className="guide-shell guide-empty"><h1>{heading}</h1><p>Všechny dostupné návody najdete v přehledu průvodce.</p><Link className="primary" to={guidesPath}>Zpět k přehledu <ArrowRight size={17} aria-hidden="true"/></Link></main>;

 return <main className={isDns?'guide-shell guide-dns':'guide-shell'} id="obsah" tabIndex={-1}>
  <nav className="guide-breadcrumb" aria-label="Drobečková navigace">
   <Link to="/"><ArrowLeft size={15} aria-hidden="true"/> Úvod</Link>
   {guide ? <><Link to={guidesPath}>Průvodce</Link><span aria-current="page">{guide.shortTitle}</span></> : <span aria-current="page">Průvodce</span>}
  </nav>

  <header className={guide ? 'guide-top guide-top-article' : 'guide-top'}>
   <div>
    <h1>{heading}</h1>
    <p>{guide ? (guide.intro ?? description) : 'Konkrétní postupy pro dodavatele, kteří připravují nabídky do českých veřejných zakázek. Projděte si práci s podklady, kontrolu dokumentů i modelovou nabídku ze skutečného řízení.'}</p>
   </div>
   {guide ? <div className="guide-reading-meta"><BookOpen size={19} aria-hidden="true"/><div><strong>{guide.category}</strong><span>Přibližně {guide.duration} čtení</span></div></div> : <div className="guide-top-mark" aria-hidden="true"><BookOpen size={50} strokeWidth={1.35}/></div>}
  </header>

  {guide ? <div className="guide-article-layout">
   <nav className="guide-toc" aria-label="Obsah návodu">
    <strong>V tomto návodu</strong>
    <ol>{guide.sections.map(item => <li key={item.id}><a href={`#${item.id}`}>{item.title}</a></li>)}</ol>
    <a href="#zdroje">Oficiální zdroje</a>
   </nav>
   <article className="guide-copy" aria-label={guide.title}>
    {guide.sections.map((item, index) => <section id={item.id} key={item.id} aria-labelledby={`guide-section-${item.id}`}>
     <h2 id={`guide-section-${item.id}`}><span aria-hidden="true">{String(index+1).padStart(2,'0')}</span>{item.title}</h2>
     {item.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
     {item.points && <ul>{item.points.map(point => <li key={point}>{point}</li>)}</ul>}
     {item.id==='tabulka' && <a className="secondary guide-template-button" href={template} download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout kontrolní seznam (Markdown)</a>}
     {item.id==='tabulka' && <Link className="guide-action-link" to="/mapa-priloh">Otevřít pracovní mapu příloh <ArrowRight size={15} aria-hidden="true"/></Link>}
     {item.id==='rozhodnuti-it' && <BidDecisionTool/>}
     {item.id==='tdoc-rozhodnuti' && <BidDecisionEvidence/>}
     {item.id==='rozhodovaci-sablona' && <BidDecisionWorksheet/>}
     {item.id==='dve-nabidky-archiv' && <DualCaseCards/>}
     {item.id==='dve-nabidky-list' && <DualHandoffWorksheet/>}
     {item.id==='reuse-posouzeni' && <ReferenceReuseExercise/>}
     {item.id==='reuse-karta' && <><ReferenceReuseWorksheet/><Link className="guide-action-link" to={`${guidesPath}/${developmentSlug}`}>Navázat přípravou nabídky na vývoj softwaru <ArrowRight size={15} aria-hidden="true"/></Link></>}
     {item.id==='podpora-cerpani' && <SupportVolumeExercise/>}
     {item.id==='podpora-predani' && <SupportPricingWorksheet/>}
     {item.id==='pevna-cena-kapacita' && <FixedPriceExercise/>}
     {item.id==='pevna-cena-list' && <FixedPriceWorksheet/>}
     {item.id==='vyvoj-prenos-reference' && <ReferenceTransfer/>}
     {item.id==='vyvoj-mesice' && <MonthOverlap/>}
     {item.id==='vyvoj-predani' && <DevelopmentWorksheet/>}
     {item.id==='cast-zkouska' && <LotPacketExercise/>}
     {item.id==='cast-predani' && <LotPacketWorksheet/>}
     {item.id==='ezak-mena-jednotka' && <div className="guide-worksheet">
      <ul>
       <li><a href="https://mfcr.ezak.cz/contract_display_3092.html">Archiv E-ZAK P19V00000059</a></li>
       <li><a href="https://mfcr.ezak.cz/document_23841/2fa6a72a5469e86fdaff9453fca8cc4b-spcss_zd-komplet_0019_190329_signed-pdf#page=9">Původní zadávací dokumentace, § 6.1 (PDF)</a></li>
       <li><a href="https://mfcr.ezak.cz/contract_display_inbox_12132.html">Vysvětlení č. 1 a nový editovatelný krycí list</a></li>
      </ul>
      <details>
       <summary>Co předat kalkulantovi do pracovního Wordu</summary>
       <p>Zdroj: vysvětlení č. 1 ze dne 24. 4. 2019, strana 2. Nahrazen: krycí list č. 2. Úkol: doložte stejnou částku v EUR bez DPH za jednu jednotku v obou předepsaných dokumentech. Stav: čeká na potvrzení kalkulanta.</p>
       <p>Fiktivní příklad: při 101,25 EUR za jednu jednotku zůstává v poli jednotkové ceny 101,25 EUR. Částka 1 012,50 EUR je až součet za deset jednotek a do tohoto pole nepatří.</p>
       <p>Pracovní Word je pro domluvu a kontrolu. Nenahrazuje krycí list, není podáním a nic se do něj z tohoto návodu automaticky nepřenese.</p>
      </details>
      <Link className="guide-action-link" to="/ukazka-nabidky">Nanečisto upravit a stáhnout Word na jiné IT zakázce <ArrowRight size={15} aria-hidden="true"/></Link>
     </div>}
     {item.id==='ezak-stres' && <EzakRevisionExercise/>}
     {item.id==='dns-overeni' && <DnsGate/>}
     {item.id==='dns-archiv' && <DnsArchive/>}
     {item.id==='dns-soubory' && <DnsFileHelp/>}
     {item.id==='dns-word' && <DnsWorksheet/>}
     {item.id==='scenare-ceny' && <PricingScenarios/>}
     {item.id==='historicke-ceny-it' && <PricingCases/>}
     {item.id==='cenova-sablona' && <PricingWorksheet/>}
     {item.id==='kanal-podani' && <SubmissionChannelExercise/>}
     {item.id==='druhy-par-oci' && <SecondReviewerExercise/>}
     {item.id==='priklad' && <EvidenceTable/>}
     {item.id==='historicky-priklad' && <AmendmentExample/>}
     {item.id==='revize-cenoveho-listu' && <AmendmentXlsxCard/>}
     {item.id==='kontrola-listu-ceniku' && <PriceSheetsExercise/>}
     {item.id==='evidence-zmen' && <><AmendmentWorksheet/><Link className="guide-action-link" to="/porovnani-zmen">Porovnat dvě znění <ArrowRight size={15} aria-hidden="true"/></Link></>}
    </section>)}
    <section className="guide-sources" id="zdroje" aria-labelledby="guide-sources-title">
     <h2 id="guide-sources-title">Oficiální zdroje</h2>
     <ul>{guide.sources.map(source => <li key={source.href}><a href={source.href}>{source.label} <ArrowUpRight size={15} aria-hidden="true"/></a></li>)}</ul>
     <p>Pracovní doporučení nenahrazují aktuální dokumentaci konkrétní zakázky ani odborné právní posouzení.</p>
    </section>
    {!isAmendments && !isPricing && !isBidDecision && !isDns && !isDevelopment && !isDual && !isFixedPrice && !isSupportPricing && !isEzak && !isLots && <SampleAside/>}
    <div className="guide-actions guide-article-end">
     {isLots ? <>
      <Link className="primary" to="/app/nova">Otevřít ruční návrh pro svou část <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="guide-action-link" to="/mapa-priloh">Otevřít pracovní mapu příloh <ArrowRight size={16} aria-hidden="true"/></Link>
     </> : isEzak ? <>
      <Link className="primary" to="/app/nova">Otevřít ruční návrh nabídky <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="guide-action-link" to="/mapa-priloh">Přiřadit odpovědnost za přílohy <ArrowRight size={16} aria-hidden="true"/></Link>
      <Link className="guide-action-link" to={`${guidesPath}/${lotsSlug}`}>Rozlišit části jedné zakázky <ArrowRight size={16} aria-hidden="true"/></Link>
     </> : isSupportPricing ? <Link className="primary" to={`${guidesPath}/jak-nacenit-it-nabidku`}>Srovnat s naceněním IT nabídky <ArrowRight size={17} aria-hidden="true"/></Link> : isFixedPrice ? <>
      <Link className="primary" to="/app/nova">Začít pracovní návrh nabídky <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="guide-action-link" to={`${guidesPath}/${developmentSlug}`}>Srovnat s hodinovou cenou v případu LF MU <ArrowRight size={16} aria-hidden="true"/></Link>
     </> : isDual ? <>
      <Link className="primary" to={checklistRoute}>Projít kontrolní seznam před podáním <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="guide-action-link" to={`${guidesPath}/${amendmentsSlug}`}>Jak zpracovat změnu zadání <ArrowRight size={16} aria-hidden="true"/></Link>
     </> : isDevelopment ? <Link className="primary" to="/app/nova">Do ruční nabídky <ArrowRight size={17} aria-hidden="true"/></Link> : isDns ? <>
      <Link className="primary" to="/app/nova">Otevřít ruční nabídku v účtu <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="guide-action-link" to={checklistRoute}>Projít kontrolní seznam před podáním <ArrowRight size={16} aria-hidden="true"/></Link>
     </> : isBidDecision ? <>
      <Link className="primary" to="/#nabidka">Začít přípravu nabídky <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="guide-action-link" to={checklistRoute}>Projít kontrolní seznam před podáním <ArrowRight size={16} aria-hidden="true"/></Link>
     </> : isPricing ? <Link className="primary" to="/ukazka-nabidky">Otevřít editovatelnou ukázku IT nabídky <ArrowRight size={17} aria-hidden="true"/></Link> : isAmendments ? <Link className="primary" to={checklistRoute}>Projděte kontrolní seznam před podáním <ArrowRight size={17} aria-hidden="true"/></Link> : <>
      <Link className="primary" to="/#nabidka">Začít přípravu nabídky <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="guide-action-link" to={`${guidesPath}/${guides.find(entry => entry.slug!==guide.slug)?.slug}`}>Další návod <ArrowRight size={16} aria-hidden="true"/></Link>
     </>}
    </div>
   </article>
  </div> : <>
   <section className="guide-library" aria-labelledby="guide-library-title">
    <h2 id="guide-library-title">Vyberte si návod</h2>
    <Link className="guide-action-link" to={toolsPath}>Přejít na pracovní nástroje <ArrowRight size={15} aria-hidden="true"/></Link>
    <ol>{guides.map((entry,index) => <li key={entry.slug}>
     <span className="guide-library-index" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>
     <div><p className="guide-index-label">{entry.category} · {entry.duration}</p><h3><Link to={`${guidesPath}/${entry.slug}`}>{entry.title} <ArrowRight size={20} aria-hidden="true"/></Link></h3><p>{entry.summary}</p></div>
    </li>)}</ol>
   </section>
   <div className="guide-hub-bottom">
    <SampleAside/>
    <aside className="guide-download" aria-labelledby="guide-download-title"><ClipboardList size={23} aria-hidden="true"/><div>
     <h2 id="guide-download-title">Mějte doklady pod kontrolou</h2>
     <p>Jednoduchá šablona propojí požadavek s důkazem, finálním souborem, odpovědnou osobou a kontrolou.</p>
     <a className="guide-action-link" href={template} download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout kontrolní seznam</a>
    </div></aside>
   </div>
  </>}
 </main>;
}
