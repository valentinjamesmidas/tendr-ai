import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Check, ClipboardCheck, Coins, Download, FileText, Layers3, Mail, Save, X } from 'lucide-react';
import { analysisCreditPriceMinor, customerAccountSchema, maxSavedOfferDraftLength, maxSavedOffers, plans, savedOfferListSchema, savedOfferSchema, singleOfferPriceMinor, subscriptionReceiptSchema, type CustomerAccount, type NenAnalysis, type PurchaseSelection, type SavedOffer, type SavedOfferSummary } from '@tendr/schemas';
import { SampleOffer } from './sample-offer';
import { privacyPath, privacyVersion } from './privacy';
import { OfferDocxDownload } from './offer-docx-download';
import { OfferMail } from './offer-mail';
import { buildOfferReviewHandoff, offerReviewItems } from './offer-review-handoff';
import './customer-workflows.css';
import './saved-offers.css';

const customerPrice = new Intl.NumberFormat('cs-CZ',{style:'currency',currency:'CZK',maximumFractionDigits:0});
const formatPrice = (minor:number) => customerPrice.format(minor/100);

function WorkspaceDialog({ open, onClose, title, children, wide=false, sample=false, editor=false }: {
 open:boolean; onClose:()=>void; title:string; children:ReactNode; wide?:boolean; sample?:boolean; editor?:boolean;
}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const heading=useId();
 useEffect(()=>{
  const element=dialog.current;
  if(editor)return;
  if(open&&!element?.open)element?.showModal();
  if(!open&&element?.open)element.close();
 },[open,editor]);
 useLayoutEffect(()=>{
  if(!editor||!open)return;
  const element=dialog.current;
  if(!element)return;
  const trigger=document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const viewport=window.visualViewport;
  let previousHeight=viewport?.height;
  let viewportFrame=0;
  if(previousHeight!==undefined)element.style.setProperty('--editor-viewport',previousHeight+'px');
  const resize=()=>{
   if(!viewport||viewport.height===previousHeight)return;
   const height=viewport.height;
   const shrank=previousHeight!==undefined&&height<previousHeight;
   previousHeight=height;
   element.style.setProperty('--editor-viewport',height+'px');
   cancelAnimationFrame(viewportFrame);
   if(!shrank)return;
   const focused=document.activeElement;
   if(!(focused instanceof HTMLElement)||!focused.matches('textarea,input,select,[contenteditable="true"]'))return;
   const scroll=element.querySelector<HTMLElement>('.customer-editor-scroll');
   if(!scroll?.contains(focused))return;
   viewportFrame=requestAnimationFrame(()=>{
    if(document.activeElement!==focused||!element.open)return;
    const field=focused.getBoundingClientRect();
    const clip=scroll.getBoundingClientRect();
    const visible=Math.min(field.bottom,clip.bottom)-Math.max(field.top,clip.top);
    if(visible<Math.min(44,field.height,clip.height)){
     scroll.scrollTop+=field.top-clip.top-12;
    }
   });
  };
  viewport?.addEventListener('resize',resize);
  element.showModal();
  element.querySelector<HTMLElement>('h2')?.focus({preventScroll:true});
  return()=>{
   viewport?.removeEventListener('resize',resize);
   cancelAnimationFrame(viewportFrame);
   if(element.open)element.close();
   requestAnimationFrame(()=>{
    if(document.querySelector('dialog[open]'))return;
    if(document.activeElement!==document.body&&document.activeElement?.isConnected)return;
    const fallback=document.querySelector<HTMLElement>('#obsah h1[tabindex], #obsah h2[tabindex]');
    if(trigger?.isConnected&&trigger!==document.body)trigger.focus({preventScroll:true});
    else fallback?.focus({preventScroll:true});
   });
  };
 },[open,editor]);
 return <dialog ref={dialog} className={`customer-dialog${wide?' customer-dialog-wide':''}${sample?' customer-dialog-sample':''}${editor?' customer-dialog-editor':''}`} aria-labelledby={heading} onClose={editor?undefined:onClose} onCancel={editor?event=>{event.preventDefault();onClose();}:undefined}>
  <header className="customer-dialog-head">
   <h2 id={heading} tabIndex={editor?-1:undefined}>{title}</h2>
   <button className="customer-dialog-close" type="button" onClick={onClose} aria-label="Zavřít"><X size={22}/></button>
  </header>
  {children}
 </dialog>;
}

export function SampleOfferDialog({ onClose, onStart }: {onClose:()=>void; onStart:()=>void}) {
 return <WorkspaceDialog open wide sample title="Ukázková nabídka" onClose={onClose}>
  <SampleOffer onStart={onStart} onDownload={()=>{
   const link=document.createElement('a');
   link.href='/nabidka-N006-26-V00015697.pdf';
   link.download='nabidka-N006-26-V00015697.pdf';
   link.click();
  }}/>
 </WorkspaceDialog>;
}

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

const offersPath='/api/customer-offers';

async function offerRequest(path:string, options?:RequestInit) {
 const response=await fetch(path,{...options,cache:'no-store'});
 if(response.status===401) throw new Error('Relace skončila. Přihlaste se ke svému účtu a zkuste to znovu.');
 const data:unknown=await response.json();
 if(!response.ok){
  if(data&&typeof data==='object'&&'message' in data&&typeof data.message==='string')throw new Error(data.message);
  throw new Error('Pracovní nabídky teď nejsou dostupné. Zkuste to za chvíli.');
 }
 return data;
}

const offerDate = new Intl.DateTimeFormat('cs-CZ',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Prague'});

export function SavedOffersDialog({ onClose,onOpen }: {onClose:()=>void;onOpen:(offer:SavedOffer)=>void}) {
 const [offers,setOffers]=useState<SavedOfferSummary[]|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [progress,setProgress]=useState('');
 const [refresh,setRefresh]=useState(0);
 const [confirm,setConfirm]=useState<SavedOfferSummary|null>(null);
 const action=useRef<AbortController|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  offerRequest(offersPath,{signal:controller.signal}).then(value=>{
   setOffers(savedOfferListSchema.parse(value).offers);
  }).catch((failure:unknown)=>{
   if(!controller.signal.aborted)setError(failure instanceof Error&&failure.message.startsWith('Relace')?failure.message:'Seznam se nepodařilo načíst. Zkuste to znovu.');
  });
  return()=>controller.abort();
 },[refresh]);
 useEffect(()=>()=>action.current?.abort(),[]);

 async function act(offer:SavedOfferSummary,remove=false) {
  if(busy)return;
  const controller=new AbortController();
  action.current=controller;
  setBusy(true);setError('');setProgress('');
  const path=offersPath+'/'+offer.id;
  try {
   if(remove){
    const value=await offerRequest(path+'?revision='+offer.revision,{method:'DELETE',signal:controller.signal});
    if(!value||typeof value!=='object'||!('deleted' in value)||value.deleted!==true)throw new Error('Smazání se nepodařilo ověřit.');
    setOffers(previous=>previous?.filter(item=>item.id!==offer.id)??null);
    setConfirm(null);setProgress('Pracovní nabídka byla smazána.');
   } else {
    const saved=savedOfferSchema.parse(await offerRequest(path,{signal:controller.signal}));
    if(saved.id!==offer.id)throw new Error('Nabídka se nepodařila načíst.');
    onOpen(saved);
   }
  } catch (failure) {
   if(!controller.signal.aborted)setError(failure instanceof Error&&failure.name==='Error'?failure.message:'Akci se nepodařilo dokončit. Zkuste to znovu.');
  } finally { if(!controller.signal.aborted)setBusy(false); }
 }
 function reload() { setError('');setConfirm(null);setOffers(null);setRefresh(previous=>previous+1); }

 return <WorkspaceDialog open title="Moje nabídky" wide onClose={onClose}>
  <div className="customer-dialog-body">
   <p className="customer-intro">Uložené pracovní verze návrhů. Před podáním znovu ověřte aktuální podklady v NEN.</p>
   <div role="status">{progress || (offers===null&&!error?'Načítám uložené nabídky…':'')}</div>
   {offers?.length===0&&<p>Zatím nemáte žádné uložené nabídky. Návrh můžete uložit z analýzy nebo z veřejné ukázky.</p>}
   {offers&&offers.length>0&&<ul className="saved-offer-cases">
    {offers.map(offer=><li key={offer.id}>
     <div><strong>{offer.title}</strong><p><span className="mono">{offer.reference}</span> · {offerDate.format(new Date(offer.updatedAt))}</p></div>
     <div className="customer-rights">
      <button type="button" className="secondary" disabled={busy||!!confirm} aria-label={'Otevřít '+offer.title} onClick={()=>void act(offer)}>Otevřít</button>
      <button type="button" className="secondary" disabled={busy||!!confirm} aria-label={'Smazat '+offer.title} onClick={()=>{setConfirm(offer);setError('');}}>Smazat</button>
     </div>
    </li>)}
   </ul>}
   {confirm&&<section className="saved-offer-confirm" aria-label="Potvrzení smazání">
    <p>Trvale smazat pracovní návrh „{confirm.title}“ a jeho kontrolní seznam?</p>
    <div className="customer-rights">
     <button type="button" className="secondary" disabled={busy} onClick={()=>{setConfirm(null);setError('');}}>Zrušit</button>
     <button type="button" className="customer-remove" disabled={busy} onClick={()=>void act(confirm,true)}>Trvale smazat</button>
    </div>
   </section>}
   {(offers?.length??0)>=maxSavedOffers&&<p className="customer-privacy">Dosáhli jste limitu {maxSavedOffers} uložených nabídek.</p>}
   {error&&<div className="saved-offer-feedback"><p role="alert" className="error">{error}</p><button className="secondary" onClick={reload}>Obnovit seznam</button></div>}
  </div>
 </WorkspaceDialog>;
}

function OfferSourceCoverage({report}:{report:NenAnalysis}) {
 const heading=useId();
 const incomplete=report.files.filter(file=>file.status!=='read');
 const hasDetails=Boolean(incomplete.length||report.gaps.length||report.rejectedFindings);
 return <section className="customer-intro" aria-labelledby={heading} style={{overflowWrap:'anywhere'}}>
  <h3 id={heading}>Rozsah převzatých podkladů</h3>
  <p className="customer-privacy">Snímek analýzy: <time dateTime={report.checkedAt}>{offerDate.format(new Date(report.checkedAt))}</time></p>
  <p>{hasDetails?'Ve snímku zůstaly mezery k ruční kontrole.':report.files.length?'Ve snímku nejsou zaznamenané mezery.':'Snímek neobsahuje přehled souborů.'} Úplnost ani aktuální verzi zadání tento snímek nepotvrzuje.</p>
  {!report.findings.length&&<p>Z dostupného rozsahu se nepodařilo doložit žádný bod. To neznamená, že zakázka nemá požadavky ani povinné přílohy.</p>}
  {hasDetails&&<details>
   <summary>Co ověřit v podkladech</summary>
   <ul>
    {incomplete.map((file,index)=><li key={index}><strong>{file.status==='partial'?'Částečně zpracováno':'Nezpracováno'}: {file.name}</strong>{file.notes.length>0&&<p>{file.notes.join(' ')}</p>}</li>)}
    {report.gaps.map((gap,index)=><li key={'gap-'+index}>{gap}</li>)}
    {report.rejectedFindings>0&&<li>Některá zjištění neměla ověřitelný podklad a nejsou v přehledu.</li>}
   </ul>
  </details>}
 </section>;
}

export function LiveOfferDialog({ report, open, onClose, onOrder, signedIn, saved }: {
 report:NenAnalysis; open:boolean; onClose:()=>void; onOrder:()=>void; signedIn:boolean; saved?:SavedOffer;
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
 return <WorkspaceDialog open={open} onClose={onClose} title="Pracovní nabídka" wide editor>
  {signedIn&&<div className="customer-editor-save">
   <div className="customer-editor-state">
    <p id={statusId} role="status">{saving?'Ukládám…':savedCurrent&&savedVersion?`Uloženo · ${offerDate.format(new Date(savedVersion.updatedAt))}`:savedVersion?'Neuložené změny':'Zatím neuloženo'}</p>
    {saveError&&<p className="error" role="alert">{saveError}</p>}
   </div>
   <button type="button" className="primary" onClick={()=>void saveOffer()} aria-disabled={saving||savedCurrent||undefined} aria-describedby={statusId}><Save size={16} aria-hidden="true"/> Uložit nabídku</button>
  </div>}
  <div className="customer-editor-scroll">
  <div className="customer-dialog-body">
   <div className="customer-offer-title"><span className="customer-dialog-icon"><FileText size={23}/></span><div><h3>{report.title}</h3><a href={`https://nen.nipez.cz/verejne-zakazky/detail-zakazky/${report.reference.replaceAll('/','-')}`} target="_blank" rel="noreferrer">{report.reference} v NEN <ArrowUpRight size={14}/></a></div></div>
   <p className="customer-intro">Doplňte údaje firmy a cenu plnění. Před podáním ověřte požadavky a použijte formuláře zadavatele.</p>
   {signedIn&&<OfferSourceCoverage report={report}/>}
   <div className="customer-view-buttons" role="group" aria-label="Zobrazení nabídky">
    <button type="button" aria-pressed={view==='draft'} onClick={()=>setView('draft')}><FileText size={16}/> Návrh nabídky</button>
    <button type="button" aria-pressed={view==='checklist'} onClick={()=>setView('checklist')}><ClipboardCheck size={16}/> Kontrolní seznam <span>{completed.length}/{items.length}</span></button>
    <button type="button" aria-pressed={view==='mail'} onClick={()=>setView('mail')}><Mail size={16}/> E-mail s přílohami</button>
   </div>
   {view==='draft' && <label className="customer-field">Upravit návrh nabídky<textarea rows={13} maxLength={maxSavedOfferDraftLength} readOnly={saving} value={draft} onChange={event=>setDraft(event.target.value)}/></label>}
   {view==='checklist' && <section className="customer-checklist" aria-label="Kontrolní seznam nabídky">
    <progress max={items.length} value={completed.length} aria-label="Splněné kroky"/>
    {items.map(item=><label key={item.id}><input type="checkbox" disabled={saving} checked={completed.includes(item.id)} onChange={event=>{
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
  <footer className="customer-dialog-actions">
   <OfferDocxDownload draft={draft} reference={report.reference} sourceReport={signedIn?report:undefined}/>
   <button type="button" className="secondary" onClick={downloadDraft} disabled={!draft.trim()}><Download size={17}/> Stáhnout návrh</button>
   <button type="button" className="secondary" onClick={onOrder}>Poptat přípravu <ArrowRight size={17}/></button>
  </footer>
  </div>
 </WorkspaceDialog>;
}

export function SubscriptionDialog({ selection, customer, onClose }: {selection:PurchaseSelection; customer:CustomerAccount|null; onClose:()=>void}) {
 const [requestId]=useState(()=>crypto.randomUUID());
 const [pending,setPending]=useState(false);
 const [receipt,setReceipt]=useState<string>();
 const [error,setError]=useState('');
 const plan=selection.plan==='credit'||selection.plan==='offer'?null:plans[selection.plan];
 const title=plan?.name??(selection.plan==='credit'?'1 kredit na analýzu':'Příprava nabídky');
 const cost=selection.plan==='credit'?formatPrice(analysisCreditPriceMinor)
  : selection.plan==='offer'?formatPrice(singleOfferPriceMinor)
  : plan&&'annualMinor' in plan&&selection.billing==='annual'?`${formatPrice(plan.annualMinor)} ročně`
  : plan&&'monthlyMinor' in plan?`${formatPrice(plan.monthlyMinor)} měsíčně`:undefined;

 async function submit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if(pending||receipt)return;
  const data=new FormData(event.currentTarget);
  setPending(true);
  setError('');
  try {
   const response=await fetch('/api/subscription-requests',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({requestId,selection,email:data.get('email'),company:data.get('company')}),
   });
   const result:unknown=await response.json();
   const success=subscriptionReceiptSchema.safeParse(result);
   if(response.ok&&success.success&&success.data.requestId===requestId){setReceipt(requestId);return;}
   if(result&&typeof result==='object'&&'message' in result&&typeof result.message==='string'){setError(result.message);return;}
   throw new Error('Invalid subscription receipt');
  } catch {
   setError('Poptávku se nepodařilo uložit. Zkuste ji za chvíli odeslat znovu.');
  } finally {
   setPending(false);
  }
 }

 return <WorkspaceDialog open onClose={onClose} title={receipt?'Poptávka uložena':'Poptávka'}>
  <div className="customer-dialog-body">
   {receipt ? <div className="customer-receipt" role="status"><span className="customer-dialog-icon"><Check size={24}/></span><p>Poptávku na <strong>{title}</strong> jsme přijali. Číslo poptávky si můžete uložit.</p><code>{receipt}</code></div> : <>
    <div className="customer-offer-title"><span className="customer-dialog-icon"><Layers3 size={22}/></span><div><h3>{title}</h3>{cost&&<p>{cost}</p>}{selection.plan==='offer'&&<p>{selection.reference}</p>}</div></div>
    <p className="customer-intro">Zanechte e-mail pro domluvu aktivace. Odesláním vznikne poptávka bez platby.</p>
    <form id="subscription-request-form" onSubmit={submit} className="customer-form">
     <label className="customer-field">Pracovní e-mail<input name="email" type="email" required maxLength={254} defaultValue={customer?.email} autoComplete="email" disabled={pending}/></label>
     <label className="customer-field">Firma <span>(nepovinné)</span><input name="company" maxLength={150} autoComplete="organization" disabled={pending}/></label>
     <p className="customer-privacy">E-mail použijeme k vyřízení poptávky.</p>
     <a className="customer-privacy" href={privacyPath} target="_blank" rel="noreferrer">Ochrana osobních údajů <ArrowUpRight size={12}/></a>
     {error&&<p className="error" role="alert">{error}</p>}
    </form>
   </>}
  </div>
  <footer className="customer-dialog-actions">
   <button type="button" className="secondary" onClick={onClose}>{receipt?'Hotovo':'Zpět na ceník'}</button>
   {!receipt&&<button type="submit" form="subscription-request-form" className="primary" disabled={pending}>{pending?'Ukládám poptávku…':'Odeslat poptávku'} <ArrowRight size={16}/></button>}
  </footer>
 </WorkspaceDialog>;
}

export function AccountDialog({ customer, onAccountChange, onClose, onBuyCredit, onSavedOffers, startWithLogin=false }: {
 customer:CustomerAccount|null; onAccountChange:(customer:CustomerAccount|null)=>void; onClose:()=>void; onBuyCredit:()=>void; onSavedOffers:()=>void; startWithLogin?:boolean;
}) {
 const [mode,setMode]=useState<'register'|'login'>(startWithLogin?'login':'register');
 const [pending,setPending]=useState(false);
 const [error,setError]=useState('');
 const [deleting,setDeleting]=useState(false);
 const credited=(credits:number)=>credits===1?'1 kredit':credits>=2&&credits<=4?`${credits} kredity`:`${credits} kreditů`;

 async function accountAction(body:Record<string,FormDataEntryValue|boolean|null>,remove=false) {
  if(pending)return;
  setPending(true);
  setError('');
  try {
   const response=await fetch(remove?'/api/account/privacy':'/api/account',{method:remove?'DELETE':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   const result:unknown=await response.json();
   if(response.ok){onAccountChange(customerAccountSchema.parse(result).customer);setDeleting(false);return;}
   if(result&&typeof result==='object'&&'message' in result&&typeof result.message==='string'){setError(result.message);return;}
   throw new Error('Invalid account response');
  } catch {
   setError('Účet teď nejde načíst. Zkuste to za chvíli znovu.');
  } finally {
   setPending(false);
  }
 }

 return <WorkspaceDialog open onClose={onClose} title={customer?'Můj účet':mode==='register'?'Vytvořit účet':'Přihlásit se'}>
  <div className="customer-dialog-body">
   {customer ? <>
    <div className="customer-credit-total"><span className="customer-dialog-icon"><Coins size={23}/></span><div><strong>{credited(customer.credits)}</strong><p>{customer.email}</p></div></div>
    <p className="customer-intro">Jedna dokončená analýza stojí jeden kredit.</p>
    {deleting ? <form className="customer-form" onSubmit={event=>{event.preventDefault();void accountAction({password:new FormData(event.currentTarget).get('password')},true);}}>
     <p>Smazáním ztratíte přístup, zbývající kredity, propojené poptávky a uložené nabídky.</p>
     <label className="customer-field">Potvrďte heslo<input name="password" type="password" required autoComplete="current-password" disabled={pending}/></label>
     <div className="customer-rights"><button type="button" className="secondary" disabled={pending} onClick={()=>{setDeleting(false);setError('');}}>Zrušit</button><button type="submit" className="customer-remove" disabled={pending}>Smazat účet</button></div>
    </form> : <div className="customer-rights"><button type="button" className="secondary" onClick={onSavedOffers}><Layers3 size={15}/> Moje nabídky</button><a href="/api/account/privacy" download className="secondary"><Download size={15}/> Export osobních údajů</a><button type="button" className="secondary" onClick={()=>setDeleting(true)}>Smazat účet</button></div>}
   </> : <>
    <p className="customer-intro">Po registraci získáte 1 kredit na první analýzu zdarma.</p>
    <div className="customer-view-buttons" role="group" aria-label="Přihlášení a registrace">
     <button type="button" disabled={pending} aria-pressed={mode==='register'} onClick={()=>{setMode('register');setError('');}}>Registrace</button>
     <button type="button" disabled={pending} aria-pressed={mode==='login'} onClick={()=>{setMode('login');setError('');}}>Přihlášení</button>
    </div>
    <form id="customer-account-form" className="customer-form" onSubmit={event=>{
     event.preventDefault();
     const data=new FormData(event.currentTarget);
     const credentials={action:mode,email:data.get('email'),password:data.get('password')};
     void accountAction(mode==='register'?{...credentials,name:data.get('name'),ico:data.get('ico'),phone:data.get('phone'),privacyAccepted:data.get('privacy')==='on',privacyVersion}:credentials);
    }}>
     {mode==='register'&&<>
      <label className="customer-field">Jméno a příjmení<input name="name" required maxLength={120} autoComplete="name" disabled={pending}/></label>
      <div className="customer-form-pair">
       <label className="customer-field">IČO<input name="ico" required inputMode="numeric" pattern="[0-9]{8}" maxLength={8} disabled={pending}/></label>
       <label className="customer-field">Telefon<input name="phone" type="tel" required maxLength={24} autoComplete="tel" disabled={pending}/></label>
      </div>
     </>}
     <label className="customer-field">E-mail<input name="email" type="email" required maxLength={254} autoComplete="username" disabled={pending}/></label>
     <label className="customer-field">Heslo<input name="password" type="password" required minLength={12} maxLength={128} autoComplete={mode==='register'?'new-password':'current-password'} disabled={pending}/></label>
     {mode==='register'&&<><p className="customer-privacy">Heslo musí mít alespoň 12 znaků.</p><label className="customer-consent"><input type="checkbox" name="privacy" required disabled={pending}/><span>Seznámil/a jsem se s <a href={privacyPath} target="_blank" rel="noreferrer">informacemi o ochraně osobních údajů</a>.</span></label></>}
    </form>
   </>}
   {error&&<p className="error" role="alert">{error}</p>}
  </div>
  <footer className="customer-dialog-actions">
   {customer ? <><button type="button" className="secondary" disabled={pending} onClick={()=>void accountAction({action:'logout'})}>Odhlásit se</button><button type="button" className="primary" onClick={onBuyCredit}>Přidat kredit <ArrowRight size={16}/></button></> : <>
    <button type="button" className="secondary" onClick={onClose}>Zpět</button>
    <button type="submit" form="customer-account-form" className="primary" disabled={pending}>{pending?'Zpracovávám…':mode==='register'?'Vytvořit účet':'Přihlásit se'} <ArrowRight size={16}/></button>
   </>}
  </footer>
 </WorkspaceDialog>;
}
