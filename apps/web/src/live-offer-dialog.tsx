import {useEffect,useId,useRef,useState,type RefObject} from 'react';
import {ArrowRight,ArrowUpRight,ClipboardCheck,Download,FileText,Mail,Save} from 'lucide-react';
import {maxSavedOfferDraftLength,savedOfferSchema,type NenAnalysis,type SavedOffer} from '@tendr/schemas';
import {WorkspaceDialog} from './customer-dialog';
import {offerDate,offerRequest,offersPath} from './customer-offer-request';
import {OfferDocxDownload} from './offer-docx-download';
import {OfferMail} from './offer-mail';
import {wordProfileSnapshot} from './word-profile-snapshot';
import {buildOfferReviewHandoff,checklistProgress,offerReviewItems,sourceReviewOutstanding} from './offer-review-handoff';

function makeBidDraft(report:NenAnalysis) {
 const referenceSources=new Map(report.bibliography.map(source=>[source.id,source]));
 const requirements=report.findings.map((finding,index)=>{
  const quotes=finding.evidence.map(evidence=>{
   const source=referenceSources.get(evidence.documentId);
   return `   - Podklad – ${source?.name??evidence.documentId}, ${evidence.locator}\n     > ${evidence.quote}`;
  });
  return [`${index+1}. **${finding.title}**`, `   - Požadavek – ${finding.requirement}`, `   - Další krok – ${finding.action}`, ...quotes].join('\n');
 });
 return [
  `# Pracovní nabídka – ${report.title}`,
  `Číslo zakázky NEN ${report.reference}${report.authority?`\nZadavatel – ${report.authority}`:''}`,
  '## Údaje dodavatele\n[Název firmy, IČO, sídlo a oprávněná osoba]\n[Kontaktní e-mail a telefon]',
  '## Nabízené plnění a cena\n[Popis plnění podle zadávací dokumentace]\n[Cena plnění v předepsané struktuře, měně a režimu DPH]',
  '## Doklady a podpis\n[Povinné formuláře, kvalifikační doklady a ostatní přílohy]\n[Místo, datum a podpis oprávněné osoby]',
  `## Podklady k dopracování\n${requirements.join('\n\n')||'Doplňte ověřené požadavky ze zadávací dokumentace.'}`,
  ...(report.gaps.length ? [`## K ověření před podáním\n${report.gaps.map(gap=>`- ${gap}`).join('\n')}`] : []),
 ].join('\n\n');
}

function OfferSourceCoverage({report,heading,headingRef,detailsRef,onReturn,returnTarget}:{
 report:NenAnalysis; heading:string; headingRef:RefObject<HTMLHeadingElement|null>;
 detailsRef:RefObject<HTMLDetailsElement|null>; onReturn?:()=>void; returnTarget:string;
}) {
 const incomplete=report.files.filter(file=>file.status!=='read');
 const hasDetails=Boolean(incomplete.length||report.gaps.length||report.rejectedFindings);
 return <section className="customer-intro customer-source-coverage" aria-labelledby={heading} style={{overflowWrap:'anywhere'}}>
  <h3 id={heading} ref={headingRef} tabIndex={-1}>Rozsah převzatých podkladů</h3>
  <p className="customer-privacy">Snímek analýzy: <time dateTime={report.checkedAt}>{offerDate.format(new Date(report.checkedAt))}</time></p>
  <p>{hasDetails?'Ve snímku zůstaly mezery k ruční kontrole.':report.files.length?'Ve snímku nejsou zaznamenané mezery.':'Snímek neobsahuje přehled souborů.'} Úplnost ani aktuální verzi zadání tento snímek nepotvrzuje.</p>
  {!report.findings.length&&<p>Z dostupného rozsahu se nepodařilo doložit žádný bod. To neznamená, že zakázka nemá požadavky ani povinné přílohy.</p>}
  {hasDetails&&<details ref={detailsRef}>
   <summary>Co ověřit v podkladech</summary>
   <ul>
    {incomplete.map((file,index)=><li key={index}><strong>{file.status==='partial'?'Částečně zpracováno':'Nezpracováno'}: {file.name}</strong>{file.notes.length>0&&<p>{file.notes.join(' ')}</p>}</li>)}
    {report.gaps.map((gap,index)=><li key={'gap-'+index}>{gap}</li>)}
    {report.rejectedFindings>0&&<li>Některá zjištění neměla ověřitelný podklad a nejsou v přehledu.</li>}
   </ul>
  </details>}
  {onReturn&&<button type="button" className="secondary customer-source-jump" aria-controls={returnTarget} onClick={onReturn}>Zpět ke kontrole před Wordem</button>}
 </section>;
}

export function LiveOfferDialog({ report, open, onClose, onOrder, signedIn, saved, returnFocus }: {
 report:NenAnalysis; open:boolean; onClose:()=>void; onOrder:()=>void; signedIn:boolean; saved?:SavedOffer; returnFocus?:HTMLElement|null;
}) {
 const [draft,setDraft]=useState(()=>saved?.draft??makeBidDraft(report));
 const [view,setView]=useState<'draft'|'checklist'|'mail'>('draft');
 const [completed,setCompleted]=useState<string[]>(()=>saved?.completed??[]);
 const [caseId]=useState(()=>saved?.id??crypto.randomUUID());
 const [savedVersion,setSavedVersion]=useState(saved);
 const [saving,setSaving]=useState(false);
 const [saveError,setSaveError]=useState('');
 const [reviewError,setReviewError]=useState('');
 const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>request.current?.abort(),[]);
 const statusId=useId();
 const savedCurrent=savedVersion?.draft===draft&&JSON.stringify(savedVersion?.completed)===JSON.stringify(completed);

 async function saveOffer() {
  if(!signedIn||saving||savedCurrent||request.current)return;
  const controller=new AbortController();
  request.current=controller;
  setSaving(true);setSaveError('');
  const working={draft,completed};
  try {
   const result=savedOfferSchema.parse(await offerRequest(savedVersion?offersPath+'/'+caseId:offersPath,{
    method:savedVersion?'PATCH':'POST',
    headers:{'Content-Type':'application/json'},
    signal:controller.signal,
    body:JSON.stringify(savedVersion?{...working,revision:savedVersion.revision}:{...working,id:caseId,report}),
   }));
   if(result.id!==caseId)throw new Error('Uloženou verzi se nepodařilo ověřit.');
   if(!controller.signal.aborted)setSavedVersion(result);
  } catch (failure) {
   if(!controller.signal.aborted)setSaveError(failure instanceof Error&&failure.name==='Error'?failure.message:'Návrh se nepodařilo uložit. Zkuste to znovu.');
  } finally {
   if(request.current===controller)request.current=null;
   if(!controller.signal.aborted)setSaving(false);
  }
 }
 const items=offerReviewItems(report);
 const progress=checklistProgress(items,completed);
 const sourceOutstanding=sourceReviewOutstanding(report);
 const profileSnapshot=wordProfileSnapshot(report);
 const nenUrl=`https://nen.nipez.cz/verejne-zakazky/detail-zakazky/${report.reference.replaceAll('/','-')}`;
 const reviewHeading=useId();
 const sourceHeading=useId();
 const reviewRef=useRef<HTMLHeadingElement>(null);
 const sourceRef=useRef<HTMLHeadingElement>(null);
 const sourceDetails=useRef<HTMLDetailsElement>(null);
 function focusSection(element:HTMLHeadingElement|null){
  element?.focus({preventScroll:true});
  element?.scrollIntoView({block:'start',behavior:'instant'});
 }
 function openSources(){
  if(sourceDetails.current)sourceDetails.current.open=true;
  focusSection(sourceRef.current);
 }
 const listHeading=useRef<HTMLHeadingElement>(null);
 const focusChecklist=useRef(false);
 useEffect(()=>{
  if(view==='checklist'&&focusChecklist.current){
   focusChecklist.current=false;
   listHeading.current?.focus();
  }
 },[view]);
 function openChecklist(){
  focusChecklist.current=true;
  setView('checklist');
 }

 function downloadReviewHandoff(){
  setReviewError('');
  try{
   const output=buildOfferReviewHandoff(report,completed,new Date().toISOString());
   if(!output.ok){
    setReviewError(output.reason==='too-large'
     ? 'Přehled je příliš rozsáhlý. Nebyl stažen žádný neúplný soubor. Kontrolní seznam a originály otevřete přímo.'
     : 'Přehled nelze spolehlivě vytvořit. Zkontrolujte body v editoru a podklady v originálu.');
    return;
   }
   const url=URL.createObjectURL(new Blob([output.text],{type:'text/plain;charset=utf-8'}));
   const link=document.createElement('a');
   link.href=url;
   link.download=`interni-kontrola-${report.reference.replaceAll('/','-')}.txt`;
   setTimeout(()=>URL.revokeObjectURL(url),1200);
   link.click();
  }catch{setReviewError('Přehled se nepodařilo stáhnout. Můžete to zkusit znovu nebo použít kontrolní seznam přímo.');}
 }
 function downloadDraft() {
  const url=URL.createObjectURL(new Blob([draft],{type:'text/markdown;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=`nabidka-${report.reference.replaceAll('/','-')}.md`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <WorkspaceDialog open={open} onClose={onClose} title="Pracovní nabídka" wide editor returnFocus={returnFocus}>
  {signedIn&&<div className="customer-editor-save">
   <div className="customer-editor-state">
    <p id={statusId} role="status">{saving?'Ukládám…':savedCurrent&&savedVersion?`Uloženo · ${offerDate.format(new Date(savedVersion.updatedAt))}`:savedVersion?'Neuložené změny':'Zatím neuloženo'}</p>
    {saveError&&<p className="error" role="alert">{saveError}</p>}
   </div>
   <button type="button" className="primary" onClick={()=>void saveOffer()} aria-disabled={saving||savedCurrent||undefined} aria-describedby={statusId}><Save size={16} aria-hidden="true"/> Uložit nabídku</button>
  </div>}
  <div className="customer-editor-scroll">
  <div className="customer-dialog-body">
   <div className="customer-offer-title"><span className="customer-dialog-icon"><FileText size={23}/></span><div><h3>{report.title}</h3><a href={nenUrl} target="_blank" rel="noreferrer">{report.reference} v NEN <ArrowUpRight size={14}/></a></div></div>
   <p className="customer-intro">Doplňte údaje firmy a cenu plnění. Před podáním ověřte požadavky a použijte formuláře zadavatele.</p>
   {signedIn&&<OfferSourceCoverage report={report} heading={sourceHeading} headingRef={sourceRef} detailsRef={sourceDetails} returnTarget={reviewHeading} onReturn={sourceOutstanding?()=>focusSection(reviewRef.current):undefined}/>}
   <div className="customer-view-buttons" role="group" aria-label="Zobrazení nabídky">
    <button type="button" aria-pressed={view==='draft'} onClick={()=>setView('draft')}><FileText size={16}/> Návrh nabídky</button>
    <button type="button" aria-pressed={view==='checklist'} onClick={()=>setView('checklist')}><ClipboardCheck size={16}/> Kontrolní seznam {progress&&<span>{progress.marked}/{progress.total}</span>}</button>
    <button type="button" aria-pressed={view==='mail'} onClick={()=>setView('mail')}><Mail size={16}/> E-mail s přílohami</button>
   </div>
   {view==='draft' && <label className="customer-field">Upravit návrh nabídky<textarea rows={13} maxLength={maxSavedOfferDraftLength} readOnly={saving} value={draft} onChange={event=>setDraft(event.target.value)}/></label>}
   {view==='checklist' && <section className="customer-checklist" aria-label="Kontrolní seznam nabídky">
    <h3 className="customer-checklist-heading" ref={listHeading} tabIndex={-1}>Kroky k ruční kontrole</h3>
    {progress&&<progress max={progress.total} value={progress.marked} aria-label="Zaškrtnuté kroky"/>}
    {items.map((item,index)=><label key={item.id+':'+index}><input type="checkbox" disabled={saving} checked={completed.includes(item.id)} onChange={event=>{
     const checked=event.target.checked;
     setCompleted(previous=>checked?[...previous,item.id]:previous.filter(id=>id!==item.id));
    }}/><span><strong>{item.title}</strong>{item.task}</span></label>)}
    <p className="customer-privacy">Přehled pro interního kolegu obsahuje otevřené kroky a podklady z analýzy. Neobsahuje váš text nabídky a nic neodesílá.</p>
    <div><button type="button" className="secondary" onClick={downloadReviewHandoff}><Download size={17} aria-hidden="true"/> Stáhnout pro interní kontrolu (.txt)</button></div>
    {reviewError&&<p role="alert" className="error">{reviewError}</p>}
   </section>}
   {view==='mail'&&<OfferMail report={report} draft={draft}/>}
   {!signedIn&&<div className="saved-offer-feedback"><p className="customer-privacy">Pro uložení v účtu se přihlaste. Návrh můžete stáhnout i bez přihlášení.</p></div>}
  </div>
  {signedIn&&<section className="customer-word-review" aria-labelledby={reviewHeading}>
   <div><h3 id={reviewHeading} ref={reviewRef} tabIndex={-1}>Než předáte pracovní Word</h3>
    <p>{progress
     ? progress.marked===progress.total
      ? 'Všechny kroky v tomto seznamu jsou zaškrtnuté.'
      : `${progress.marked} z ${progress.total} kroků je zaškrtnuto.`
     : 'Počet kroků nelze spolehlivě určit.'}
     {' '}Zaškrtnutí nepotvrzuje správnost ani připravenost k podání.</p>
    {sourceOutstanding&&<>
     <p><strong>Zkontrolujte podklady.</strong> Snímek má mezery nebo neobsahuje přehled souborů. Aktuální znění ověřte v originálu zadání.</p>
     <button type="button" className="secondary customer-source-jump" aria-controls={sourceHeading} onClick={openSources}>Zobrazit mezery v podkladech</button>
    </>}
    <div className="customer-word-profile">
     <p><strong>Údaje NEN ze snímku</strong> · <time dateTime={report.checkedAt}>{profileSnapshot.snapshotLabel}</time></p>
     {profileSnapshot.status||profileSnapshot.deadline?<dl>
      <div><dt>Stav řízení</dt><dd>{profileSnapshot.status??'Ve snímku neuveden'}</dd></div>
      <div><dt>Lhůta k podání</dt><dd>{profileSnapshot.deadline?<time dateTime={profileSnapshot.deadline.dateTime}>{profileSnapshot.deadline.label}</time>:'Ve snímku neuvedena'}</dd></div>
     </dl>:<p>Snímek neuvádí stav řízení ani lhůtu k podání.</p>}
     <p>Nejde o živý stav. Aktuální lhůtu a způsob podání ověřte podle původního zadání a jeho změn.</p>
     <a className="customer-word-profile-link" href={nenUrl} target="_blank" rel="noreferrer">Ověřit údaje na profilu NEN <ArrowUpRight size={14} aria-hidden="true"/></a>
    </div>
   </div>
   {view!=='checklist'&&<button type="button" className="secondary" onClick={openChecklist}>Projít kroky</button>}
  </section>}
  <footer className="customer-dialog-actions">
   <OfferDocxDownload draft={draft} reference={report.reference} sourceReport={signedIn?report:undefined}/>
   <button type="button" className="secondary" onClick={downloadDraft} disabled={!draft.trim()}><Download size={17}/> Stáhnout návrh</button>
   <button type="button" className="secondary" onClick={onOrder}>Poptat přípravu <ArrowRight size={17}/></button>
  </footer>
  </div>
 </WorkspaceDialog>;
}
