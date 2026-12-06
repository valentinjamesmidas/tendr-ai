import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, CircleAlert, Download, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { makeOfferDocx } from './offer-docx';
import { toolsPath } from './tools-route';
import { workspacePaths } from './workspace-route';
import { publicOfferDraft, publicOfferReference, publicOfferRequirements, publicOfferSources } from './public-offer-example-content';
import './public-offer-example.css';

const exampleName='Software pro řízení rizik';
const exampleStatus='Historická ukázka, není určena k podání';
const exampleTitle='Ukázková pracovní nabídka: Software pro řízení rizik | tendr.ai';
const exampleFilename='ukazkova-pracovni-nabidka-P26V00002347.docx';
const exportMessages={
 initial:'',
 preparing:'Připravuji Word z aktuálního textu.',
 requested:'Stažení ukázky bylo vyžádáno.',
 updated:'Text se změnil. Stáhněte Word znovu, aby odpovídal aktuální verzi.',
 interrupted:'Text se při přípravě změnil. Word nebyl stažen; zkuste to znovu.',
} as const;
type ExportStatus=keyof typeof exportMessages;
const sourcesById=new Map<string,(typeof publicOfferSources)[number]>(publicOfferSources.map(x=>[x.id,x]));

function documentText(edited:string[]) {
 return [
  '# Ukázková pracovní nabídka: Software pro řízení rizik',
  `**${exampleStatus}.** Zakázka ${publicOfferReference} byla zadána; lhůta 30. 7. 2026 v 09:00 uplynula. Tento dokument neobsahuje skutečnou nabídku konkrétního dodavatele a nic se jím nepodává.`,
  'Údaje dodavatele a oprávněná osoba: [DOPLNIT].',
  ...publicOfferDraft.flatMap((section,index)=>[`## ${section.title}`,edited[index]]),
  '## Co zbývá ověřit',
  ...publicOfferRequirements.map(x=>`- ${x.id}: ${x.title} · ${x.location}. Další krok: ${x.action} Co chybí: ${x.gap}`),
  '## Veřejné zdroje',
  ...publicOfferSources.map(x=>`- ${x.label}: ${x.href}`),
 ].join('\n\n');
}

export default function PublicOfferExamplePage() {
 const [edited,setEdited]=useState<string[]>(()=>publicOfferDraft.map(section=>section.text));
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [exportStatus,setExportStatus]=useState<ExportStatus>('initial');
 const exportInFlight=useRef(false);
 const draftRevision=useRef(0);
 const requestedBefore=useRef(false);
 const firstField=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{
  const previousTitle=document.title;
  document.title=exampleTitle;
  window.scrollTo(0,0);
  return ()=>{draftRevision.current+=1;document.title=previousTitle;};
 },[]);

 function startEditing(event:MouseEvent<HTMLAnchorElement>){
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  // Preserve the native fragment/navigation; focus the actual field after its anchor has scrolled.
  requestAnimationFrame(()=>{
   const field=firstField.current;
   if(!field)return;
   field.focus({preventScroll:true});
   field.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  });
 }

 function updateDraft(next:string[]){
  if(next.every((value,index)=>value===edited[index]))return;
  draftRevision.current+=1;
  setEdited(next);
  setError('');
  setExportStatus(exportInFlight.current?'interrupted':requestedBefore.current?'updated':'initial');
 }

 async function download() {
  if(exportInFlight.current)return;
  exportInFlight.current=true;
  const revision=draftRevision.current;
  setError('');
  setExportStatus('preparing');
  setBusy(true);
  try {
   const blob=await makeOfferDocx(documentText(edited));
   if(revision!==draftRevision.current)return;
   const url=URL.createObjectURL(blob);
   const link=document.createElement('a');
   link.href=url;
   link.download=exampleFilename;
   setTimeout(()=>URL.revokeObjectURL(url),1200);
   link.click();
   requestedBefore.current=true;
   setExportStatus('requested');
  } catch {
   if(revision===draftRevision.current){
    setExportStatus('initial');
    setError('Word se nepodařilo vytvořit. Zkuste stažení znovu.');
   }
  } finally {exportInFlight.current=false;setBusy(false);}
 }

 return <div className="public-offer-example">
  <div className="example-nav"><nav aria-label="Navigace ukázky" className="example-width">
   <Link to={toolsPath}><ArrowLeft size={17} aria-hidden="true"/> Pracovní nástroje</Link>
   <Link to={workspacePaths.newOffer}>Připravit vlastní nabídku <ArrowRight size={17} aria-hidden="true"/></Link>
  </nav></div>
  <main className="example-width" id="obsah" tabIndex={-1}>
   <header className="example-hero">
    <div>
     <p className="example-kicker"><FileText size={17} aria-hidden="true"/> Ukázka pracovního výstupu</p>
     <h1>Ukázková pracovní nabídka</h1>
     <p>Podívejte se, jak lze ze zadání připravit pracovní text, dohledatelné požadavky a seznam toho, co dodavatel ještě musí doložit. Text si můžete upravit a stáhnout ve Wordu.</p>
     <div className="example-actions">
      <a className="primary" href="#pracovni-text" onClick={startEditing}>Začít upravovat ukázku <ArrowRight size={17} aria-hidden="true"/></a>
      <a className="example-text-link" href="#pozadavky">Přejít k požadavkům</a>
     </div>
    </div>
    <div className="example-dossier">
     <code>{publicOfferReference}</code>
     <h2>{exampleName}</h2>
     <p>Státní pozemkový úřad · E-ZAK</p>
     <p className="example-historical"><CircleAlert size={19} aria-hidden="true"/><span><strong>Zakázka byla zadána.</strong> Lhůta 30. 7. 2026 v 09:00 uplynula. Ukázka není určena k podání.</span></p>
    </div>
   </header>

   <section className="example-section" id="pracovni-text" aria-labelledby="sample-edit-title">
    <h2 id="sample-edit-title">Pracovní text k úpravě</h2>
    <p>Výchozí text je demonstrace na skutečném historickém zadání, nikoli nabídka konkrétní firmy. Nezadávejte soukromé údaje; změny na stránce se neukládají ani neodesílají.</p>
    <div className="example-editor">
     {publicOfferDraft.map((section,index)=><div key={section.id} className="example-editor-section">
      <label htmlFor={`sample-${section.id}`}>{section.title}</label>
      <textarea id={`sample-${section.id}`} ref={index===0?firstField:undefined} value={edited[index]} maxLength={5000} rows={4} onChange={event=>{
       const next=event.target.value;updateDraft(edited.map((value,i)=>index===i?next:value));
      }}/>
      {index===0&&<>
       <div className="example-actions example-edit-actions">
        <button type="button" className="primary" disabled={busy} onClick={()=>void download()}><Download size={17} aria-hidden="true"/> {busy?'Připravuji Word…':'Stáhnout ukázku ve Wordu (.docx)'}</button>
        <p className="example-download-note">Word obsahuje aktuální text všech polí.</p>
       </div>
       <p role="status" className="example-export-status">{exportMessages[exportStatus]}</p>
       {error&&<p role="alert" className="error">{error}</p>}
       {exportStatus==='requested'&&<aside aria-label="Co dál po stažení ukázky">
        <p>Stažený Word je jen historická ukázka. Vlastní nabídku začnete po přihlášení s prázdným zadáním; text z ukázky se nepřenese.</p>
        <div className="example-actions example-edit-actions">
         <Link className="secondary" to={workspacePaths.newOffer}>Začít s vlastní zakázkou <ArrowRight size={17} aria-hidden="true"/></Link>
         <Link className="example-text-link" to="/cenik">Ceník a asistence</Link>
        </div>
        <p>Ručně můžete začít bez kreditu. Asistenci lze nezávazně poptat, bez platby při odeslání.</p>
       </aside>}
      </>}
     </div>)}
     <div className="example-actions example-edit-actions">
      <button type="button" className="secondary" disabled={busy} onClick={()=>updateDraft(publicOfferDraft.map(section=>section.text))}>Obnovit výchozí text</button>
     </div>
    </div>
   </section>

   <section className="example-section" id="pozadavky" aria-labelledby="sample-req-title">
    <h2 id="sample-req-title">Požadavek, zdroj, krok a co chybí</h2>
    <p>Ukázka nepředvyplňuje cenu dodavatele ani nedokládá jeho způsobilost. Podrobnost najdete vždy v originálním zadání.</p>
    <ol className="example-requirements">
     {publicOfferRequirements.map(item=>{
      const source=sourcesById.get(item.source);
      return <li key={item.id}>
       <code>{item.id}</code>
       <div><h3>{item.title}</h3><p className="example-location">{item.location}</p>
        {source&&<a href={source.href} className="example-text-link">{source.label} <ArrowUpRight size={15} aria-hidden="true"/></a>}
       </div>
       <dl><div><dt>Další krok</dt><dd>{item.action}</dd></div><div><dt>Co ještě chybí</dt><dd>{item.gap}</dd></div></dl>
      </li>;
     })}
    </ol>
   </section>

   <section className="example-section" aria-labelledby="sample-sources-title">
    <h2 id="sample-sources-title">Původní zdroje</h2>
    <ul className="example-source-list">{publicOfferSources.map(source=><li key={source.id}><a href={source.href} className="example-text-link">{source.label} <ArrowUpRight size={16} aria-hidden="true"/></a></li>)}</ul>
    <p>Jde o výukovou ukázku, ne o rekonstrukci celé historie změn ani potvrzení souladu. Před podáním vlastní nabídky zkontrolujte aktuální dokumenty, originální formuláře, cenu a podpis.</p>
   </section>

   <section className="example-section example-handoff" aria-labelledby="sample-next-title">
    <h2 id="sample-next-title">Máte vlastní zakázku z NEN?</h2>
    <p>V soukromém pracovním prostoru začnete s prázdným zadáním. Historická zakázka ani vaše úpravy ukázky se do účtu nepřenesou. Chcete-li si úpravy ponechat, stáhněte si nejdřív Word.</p>
    <div className="example-actions">
     <Link className="primary" to={workspacePaths.newOffer}>Začít přípravu vlastní nabídky <ArrowRight size={17} aria-hidden="true"/></Link>
     <Link className="example-text-link" to="/#ukazky">Prohlédnout archivní analýzy NEN <ArrowRight size={17} aria-hidden="true"/></Link>
    </div>
   </section>
  </main>
 </div>;
}
