import {WordOriginalHelp} from './word-original-help';
import {useEffect,useId,useLayoutEffect,useRef,useState,type FormEvent,type Ref} from 'react';
import {Copy, Download, FileText, FolderOpen, ShieldCheck, X} from 'lucide-react';
import {manualOfferFieldLimits,manualOfferFilename,maxManualOfferFileBytes,parseManualOfferFile,serializeManualOffer,validManualLot,type ManualOfferData} from './manual-offer-file';
import './manual-offer-draft.css';

const empty:ManualOfferData={title:'',reference:'',authority:'',body:'',lot:''};
const starterOutline=[
 '## Technické řešení',
 '[Popište nabízené řešení a přiřaďte ho k požadavkům zadání.]',
 '## Milníky a převzetí',
 '[Doplňte etapy, výstupy a způsob ověření při převzetí.]',
 '## Doložené reference',
 '[Uveďte pouze ověřené reference a související doklady.]',
 '## Obchodní nabídka',
 '[Doplňte schválenou cenu, jednotky a podmínky podle zadání.]',
 '## Podklady k doplnění',
 '[Sepište chybějící údaje a přílohy a určete, kdo je ověří.]',
].join('\n\n');

function ManualOfferDraft({onClose}:{onClose:()=>void}) {
 const [data,setData]=useState(empty);
 const [prepared,setPrepared]=useState<string|null>(null);
 const [status,setStatus]=useState<'ready'|'busy'|'error'>('ready');
 const [confirmClose,setConfirmClose]=useState(false);
 const [picked,setPicked]=useState<ManualOfferData|null>(null);
 const [reading,setReading]=useState(false);
 const [fileError,setFileError]=useState('');
 const [fileNotice,setFileNotice]=useState('');
 const [copyState,setCopyState]=useState<'ready'|'pending'|'copied'|'manual'>('ready');
 const copyRequest=useRef(0);
 const bodyInput=useRef<HTMLTextAreaElement>(null);
 const focusOutline=useRef(false);
 const picker=useRef<HTMLInputElement>(null);
 const openPicker=useRef<HTMLButtonElement>(null);
 const cancelImport=useRef<HTMLButtonElement>(null);
 const restorePicker=useRef(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const title=useRef<HTMLHeadingElement>(null);
 const resume=useRef<HTMLButtonElement>(null);
 const download=useRef<HTMLAnchorElement>(null);
 const beforeConfirm=useRef<HTMLElement|null>(null);
 const titleId=useId();
 const noteId=useId();
 const outlineNoteId=useId();
 const wordOriginalId=useId();
 const lotHelpId=useId();
 const hasDraft=Object.values(data).some(value=>value.trim());
 const lotValid=validManualLot(data.lot);
 const hasLot=!!data.lot.trim();
 const valid=Boolean(data.title.trim()&&data.body.trim()&&lotValid);
 const busy=status==='busy'||reading;

 useLayoutEffect(()=>{
  const element=dialog.current;
  const opener=document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if(!element)return;
  element.showModal();
  title.current?.focus({preventScroll:true});
  return()=>{
   if(element.open)element.close();
   if(opener?.isConnected&&document.activeElement===document.body)opener.focus({preventScroll:true});
  };
 },[]);

 useEffect(()=>{
  if(!hasDraft)return;
  const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true;};
  window.addEventListener('beforeunload',warn);
  return()=>window.removeEventListener('beforeunload',warn);
 },[hasDraft]);

 useLayoutEffect(()=>{if(prepared)download.current?.focus();},[prepared]);
 useEffect(()=>()=>{if(prepared)setTimeout(()=>URL.revokeObjectURL(prepared),1200);},[prepared]);

 function resetCopy(){
  copyRequest.current+=1;
  setCopyState(previous=>previous==='pending'?'pending':'ready');
 }

 async function copyBody(){
  if(!data.body.trim()||busy||copyState==='pending')return;
  const request=++copyRequest.current;
  setCopyState('pending');
  try{
   if(!window.isSecureContext||!navigator.clipboard?.writeText){
    setCopyState('manual');
    return;
   }
   await navigator.clipboard.writeText(data.body);
   setCopyState(copyRequest.current===request?'copied':'ready');
  }catch{
   setCopyState(copyRequest.current===request?'manual':'ready');
  }
 }

 useLayoutEffect(()=>{
  if(!focusOutline.current)return;
  focusOutline.current=false;
  const input=bodyInput.current;
  if(!input||data.body!==starterOutline)return;
  input.focus();
  input.setSelectionRange(0,0);
  input.scrollTop=0;
 },[data.body]);

 function insertOutline(){
  if(data.body!==''||bodyInput.current?.value!==''||busy||picked||confirmClose)return;
  focusOutline.current=true;
  resetCopy();
  setData(previous=>previous.body===''?{...previous,body:starterOutline}:previous);
  setPrepared(null);
  setStatus('ready');
 }

 function selectBody(){
  bodyInput.current?.focus();
  bodyInput.current?.select();
 }

 function update(field:keyof typeof empty,value:string){
  if(field==='body')resetCopy();
  setData(previous=>({...previous,[field]:value}));
  setPrepared(null);
  setStatus('ready');
 }

 useLayoutEffect(()=>{
  if(confirmClose)resume.current?.focus();
  else if(beforeConfirm.current?.isConnected){
   beforeConfirm.current.focus({preventScroll:true});
   beforeConfirm.current=null;
  }
 },[confirmClose]);

 useLayoutEffect(()=>{
  if(picked)cancelImport.current?.focus();
  else if(restorePicker.current){restorePicker.current=false;openPicker.current?.focus();}
 },[picked]);

 function dismissImport(){
  restorePicker.current=true;
  setPicked(null);
 }

 function close() {
  if(busy)return;
  if(picked){dismissImport();return;}
  if(hasDraft){
   if(confirmClose){setConfirmClose(false);return;}
   beforeConfirm.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
   setConfirmClose(true);
   return;
  }
  onClose();
 }

 function downloadPortable(){
  if(!hasDraft||busy||!lotValid)return;
  setFileNotice('');setFileError('');
  try{
   const url=URL.createObjectURL(new Blob([serializeManualOffer(data)],{type:'application/json;charset=utf-8'}));
   const link=document.createElement('a');
   link.href=url;
   link.download=manualOfferFilename('json',data.lot);
   setTimeout(()=>URL.revokeObjectURL(url),1200);
   link.click();
   setFileNotice('Zálohu najdete ve Stažených souborech, pokud ji prohlížeč uložil.');
  }catch{setFileError('Zálohu se nepodařilo připravit. Zkontrolujte délku polí a zkuste to znovu.');}
 }

 async function pickPortable(file:File){
  if(busy)return;
  setPicked(null);setFileError('');setFileNotice('');
  if(file.size>maxManualOfferFileBytes){
   setFileError('Soubor je příliš velký. Limit zálohy JSON je 320 KiB.');return;
  }
  setReading(true);
  try{
   const result=parseManualOfferFile(new Uint8Array(await file.arrayBuffer()));
   if(result.ok)setPicked(result.data);
   else if(result.reason==='unsupported-version')setFileError('Tuto verzi zálohy Tendr neumí otevřít.');
   else if(result.reason==='too-large')setFileError('Soubor je příliš velký. Limit zálohy JSON je 320 KiB.');
   else setFileError('Soubor není platná záloha ručního návrhu nebo překračuje limity polí.');
  }catch{setFileError('Soubor se nepodařilo přečíst. Vyberte vlastní zálohu JSON znovu.');}
  finally{setReading(false);}
 }

 function applyPortable(){
  if(!picked||busy)return;
  resetCopy();
  setData(picked);
  setPrepared(null);
  setStatus('ready');
  restorePicker.current=true;
  setPicked(null);
  setFileNotice('Návrh ze souboru je otevřený jen na této stránce.');
 }

 async function exportDraft(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if(!valid||busy)return;
  setStatus('busy');
  try {
   const {makeOfferDocx}=await import('./offer-docx');
   const identity=[
    data.reference.trim()&&`Označení zakázky: ${data.reference.trim()}`,
    data.authority.trim()&&`Zadavatel: ${data.authority.trim()}`,
   ].filter(Boolean);
   const draft=[
    `# ${data.title.trim()}`,
    'Pracovní ruční návrh. Obsah a přílohy před podáním ověří dodavatel.',
    ...identity,
    '## Text nabídky',
    data.body.trim(),
   ].join('\n\n');
   const file=await makeOfferDocx(draft,undefined,data.lot.trim());
   setPrepared(URL.createObjectURL(file));setStatus('ready');
  }catch{setStatus('error');}
 }

 return <dialog ref={dialog} className="customer-dialog customer-dialog-wide manual-offer-dialog" aria-labelledby={titleId} aria-describedby={noteId} onCancel={event=>{event.preventDefault();close();}}>
  <header className="customer-dialog-head"><h2 ref={title} id={titleId} tabIndex={-1}>Ruční pracovní nabídka</h2><button className="customer-dialog-close" type="button" aria-label="Zavřít ruční nabídku" onClick={close} disabled={busy}><X size={21} aria-hidden="true"/></button></header>
  <div className="customer-dialog-body">
   <p className="manual-offer-note" id={noteId}><ShieldCheck size={18} aria-hidden="true"/><span><strong>Jen v této otevřené stránce.</strong> Text se neposílá na server, neukládá se do účtu ani trvale v prohlížeči a nečerpá kredit. Po zavření nebo obnovení stránky se rozpracovaná verze ztratí. Pro pozdější úpravy si stáhněte zálohu JSON. Hotový pracovní dokument můžete stáhnout ve Wordu.</span></p>
   {confirmClose&&<section className="manual-offer-confirm" aria-label="Potvrzení zavření">
    <strong>Zavřít ruční nabídku?</strong><p>Údaje z otevřeného návrhu se ztratí. Pokud si je chcete ponechat pro další úpravy, zkontrolujte staženou zálohu JSON. Pokud jste stáhli Word, ověřte, že jste aktuální Word našli ve Stažených souborech.</p>
    <div><button ref={resume} className="primary" type="button" onClick={()=>setConfirmClose(false)}>Pokračovat v úpravách</button><button className="secondary" type="button" onClick={onClose}>Zavřít a zahodit text</button></div>
   </section>}
   <section className="manual-offer-portable" aria-label="Místní záloha návrhu">
    <strong>Místní záloha návrhu</strong>
    <p>JSON obsahuje nešifrovaný text všech vyplněných polí. Uchovejte ho na bezpečném místě. Tendr soubor nikam neodesílá.{hasLot&&' Se zapsanou částí vznikne novější formát JSON, který starší verze Tendru neumí otevřít.'}</p>
    <div className="manual-offer-actions">
     <button className="secondary" type="button" disabled={!hasDraft||busy||!lotValid} onClick={downloadPortable}><Download size={17} aria-hidden="true"/> Stáhnout zálohu JSON</button>
     <button ref={openPicker} className="secondary" type="button" disabled={busy||!!picked||confirmClose} onClick={()=>picker.current?.click()}><FolderOpen size={17} aria-hidden="true"/> {reading?'Čtu zálohu…':'Vybrat zálohu JSON'}</button>
     <input ref={picker} type="file" accept=".json,application/json" hidden onChange={event=>{
      const file=event.target.files?.[0];
      event.target.value='';
      if(file)void pickPortable(file);
     }}/>
    </div>
    <p aria-live="polite">{fileNotice}</p>
    {fileError&&<p role="alert" className="error">{fileError} Obsah editoru zůstal beze změny.</p>}
    {picked&&<section className="manual-offer-confirm" aria-label="Potvrzení načtení zálohy">
     <strong>{hasDraft?'Nahradit obsah otevřeného návrhu?':'Načíst vybraný návrh?'}</strong>
     <p>{hasDraft?'Načtením přepíšete všechna pole editoru. Stávající text si předem můžete stáhnout jako zálohu JSON.':'Zkontrolujte, že otevíráte správný soubor. Text zůstane jen v této otevřené stránce.'}</p>
     {picked.lot.trim()&&<p className="manual-offer-import-lot"><strong>Část v záloze:</strong> {picked.lot.trim()}</p>}
     <div><button ref={cancelImport} className="secondary" type="button" onClick={dismissImport}>Zrušit načtení</button><button className="primary" type="button" onClick={applyPortable}>{hasDraft?'Nahradit návrh ze souboru':'Otevřít návrh ze souboru'}</button></div>
    </section>}
   </section>
   <form className="manual-offer-form" autoComplete="off" onSubmit={event=>void exportDraft(event)}>
    <label>Název zakázky<input value={data.title} required maxLength={manualOfferFieldLimits.title} disabled={busy} onChange={event=>update('title',event.target.value)}/></label>
    <div className="manual-offer-pair">
     <label>Označení zakázky (volitelné)<input value={data.reference} maxLength={manualOfferFieldLimits.reference} disabled={busy} onChange={event=>update('reference',event.target.value)}/></label>
     <label>Zadavatel (volitelné)<input value={data.authority} maxLength={manualOfferFieldLimits.authority} disabled={busy} onChange={event=>update('authority',event.target.value)}/></label>
    </div>
    <div className="manual-offer-lot">
     <label>Část zakázky (volitelné)
      <input value={data.lot} maxLength={manualOfferFieldLimits.lot} disabled={busy} aria-invalid={!lotValid||undefined}
       aria-describedby={lotHelpId} onChange={event=>update('lot',event.target.value)}/>
     </label>
     <p id={lotHelpId}>{lotValid?'U dělené zakázky opište označení jedné části z profilu. Ve Wordu bude oddělené od čísla zakázky.':'Použijte viditelné označení z profilu na jednom řádku, bez řídicích znaků.'}</p>
    </div>
    <div className="manual-offer-actions manual-offer-outline">
     <button className="secondary" type="button" disabled={data.body!==''||busy||!!picked||confirmClose} aria-describedby={outlineNoteId} onClick={insertOutline}><FileText size={17} aria-hidden="true"/> Vložit osnovu nabídky</button>
     <p id={outlineNoteId}>Jen do prázdného textu. Osnova je pracovní pomůcka, ne povinný formulář ani úplná nabídka.</p>
    </div>
    <label>Text nabídky<textarea ref={bodyInput} value={data.body} required rows={8} maxLength={manualOfferFieldLimits.body} disabled={busy}
     placeholder="Popište nabízené plnění, cenu nebo další body podle aktuálního zadání."
     onChange={event=>update('body',event.target.value)}/></label>
    <div className="manual-offer-actions manual-offer-word">
     {prepared
      ? <a ref={download} className="primary" href={prepared} download={manualOfferFilename('docx',data.lot)} aria-describedby={wordOriginalId}><Download size={17} aria-hidden="true"/> Stáhnout pracovní návrh ve Wordu</a>
      : <button className="primary" type="submit" disabled={!valid||busy} aria-describedby={wordOriginalId}><Download size={17} aria-hidden="true"/> {status==='busy'?'Připravuji Word…':'Připravit Word ke stažení'}</button>}
     <p role="status">{prepared?'Word je připravený. Po stažení ověřte soubor ve Stažených souborech.':hasDraft?'Pracovní text v této stránce není uložený.':''}</p>
    </div>
    {status==='error'&&<p role="alert" className="error">Word se nepodařilo vytvořit. Zkuste to znovu.</p>}
    <WordOriginalHelp id={wordOriginalId}/>
    <div className="manual-offer-actions manual-offer-copy">
     <button className="secondary" type="button" disabled={!data.body.trim()||busy} aria-disabled={copyState==='pending'||undefined} onClick={()=>void copyBody()}><Copy size={17} aria-hidden="true"/> Zkopírovat jen text nabídky</button>
     {copyState==='manual'&&<button className="secondary" type="button" disabled={busy} onClick={selectBody}>Označit text pro ruční kopírování</button>}
     <p>Jen obsah pole „Text nabídky“. Zkontrolujte ho podle zadání a vložte do příslušného pole oficiálního formuláře. Kopírování nic nepodává. Schránka obsahuje text z okamžiku kopírování, další úpravy ji nemění. Text v ní může být dostupný i jiným aplikacím.</p>
     <p role="status">{copyState==='copied'?'Text nabídky je ve schránce.':copyState==='manual'?'Prohlížeč schránku nezpřístupnil. Označte text a zkopírujte ho klávesami Ctrl+C nebo ⌘C, na telefonu v nabídce výběru.':''}</p>
    </div>
   </form>
  </div>
 </dialog>;
}

export function ManualOfferEntry({startRef}:{startRef?:Ref<HTMLButtonElement>}={}) {
 const [open,setOpen]=useState(false);
 const help=useId();
 return <div className="saas-manual-entry">
  <button ref={startRef} className="secondary" type="button" aria-haspopup="dialog" aria-describedby={help} onClick={()=>setOpen(true)}><FileText size={17} aria-hidden="true"/> Začít ruční nabídku</button>
  <p id={help}>Pro E-ZAK i jiné profily. Bez analýzy a bez kreditu.</p>
  {open&&<ManualOfferDraft onClose={()=>setOpen(false)}/>}
 </div>;
}
