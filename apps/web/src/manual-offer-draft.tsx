import {useEffect,useId,useLayoutEffect,useRef,useState,type FormEvent} from 'react';
import {Download, FileText, ShieldCheck, X} from 'lucide-react';
import './manual-offer-draft.css';

const empty={title:'',reference:'',authority:'',body:''};
const filename='rucni-pracovni-nabidka.docx';

function ManualOfferDraft({onClose}:{onClose:()=>void}) {
 const [data,setData]=useState(empty);
 const [prepared,setPrepared]=useState<string|null>(null);
 const [status,setStatus]=useState<'ready'|'busy'|'error'>('ready');
 const [confirmClose,setConfirmClose]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const title=useRef<HTMLHeadingElement>(null);
 const resume=useRef<HTMLButtonElement>(null);
 const download=useRef<HTMLAnchorElement>(null);
 const beforeConfirm=useRef<HTMLElement|null>(null);
 const titleId=useId();
 const noteId=useId();
 const hasDraft=Object.values(data).some(value=>value.trim());
 const valid=Boolean(data.title.trim()&&data.body.trim());
 const busy=status==='busy';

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

 function update(field:keyof typeof empty,value:string){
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

 function close() {
  if(busy)return;
  if(hasDraft){
   if(confirmClose){setConfirmClose(false);return;}
   beforeConfirm.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
   setConfirmClose(true);
   return;
  }
  onClose();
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
   const file=await makeOfferDocx(draft);
   setPrepared(URL.createObjectURL(file));setStatus('ready');
  }catch{setStatus('error');}
 }

 return <dialog ref={dialog} className="customer-dialog customer-dialog-wide manual-offer-dialog" aria-labelledby={titleId} aria-describedby={noteId} onCancel={event=>{event.preventDefault();close();}}>
  <header className="customer-dialog-head"><h2 ref={title} id={titleId} tabIndex={-1}>Ruční pracovní nabídka</h2><button className="customer-dialog-close" type="button" aria-label="Zavřít ruční nabídku" onClick={close} disabled={busy}><X size={21} aria-hidden="true"/></button></header>
  <div className="customer-dialog-body">
   <p className="manual-offer-note" id={noteId}><ShieldCheck size={18} aria-hidden="true"/><span><strong>Jen v této otevřené stránce.</strong> Text se neposílá na server, neukládá se do účtu ani trvale v prohlížeči a nečerpá kredit. Po zavření nebo obnovení stránky se rozpracovaná verze ztratí. Pokud si ji chcete ponechat, stáhněte Word.</span></p>
   {confirmClose&&<section className="manual-offer-confirm" aria-label="Potvrzení zavření">
    <strong>Zavřít ruční nabídku?</strong><p>Údaje z otevřeného návrhu se ztratí. Pokud si je chcete ponechat, ověřte, že jste aktuální Word našli ve Stažených souborech.</p>
    <div><button ref={resume} className="primary" type="button" onClick={()=>setConfirmClose(false)}>Pokračovat v úpravách</button><button className="secondary" type="button" onClick={onClose}>Zavřít a zahodit text</button></div>
   </section>}
   <form className="manual-offer-form" autoComplete="off" onSubmit={event=>void exportDraft(event)}>
    <label>Název zakázky<input value={data.title} required maxLength={200} disabled={busy} onChange={event=>update('title',event.target.value)}/></label>
    <div className="manual-offer-pair">
     <label>Označení zakázky (volitelné)<input value={data.reference} maxLength={100} disabled={busy} onChange={event=>update('reference',event.target.value)}/></label>
     <label>Zadavatel (volitelné)<input value={data.authority} maxLength={200} disabled={busy} onChange={event=>update('authority',event.target.value)}/></label>
    </div>
    <label>Text nabídky<textarea value={data.body} required rows={8} maxLength={50000} disabled={busy}
     placeholder="Popište nabízené plnění, cenu nebo další body podle aktuálního zadání."
     onChange={event=>update('body',event.target.value)}/></label>
    <div className="manual-offer-actions">
     {prepared
      ? <a ref={download} className="primary" href={prepared} download={filename}><Download size={17} aria-hidden="true"/> Stáhnout pracovní návrh ve Wordu</a>
      : <button className="primary" type="submit" disabled={!valid||busy}><Download size={17} aria-hidden="true"/> {busy?'Připravuji Word…':'Připravit Word ke stažení'}</button>}
     <p role="status">{prepared?'Word je připravený. Po stažení ověřte soubor ve Stažených souborech.':hasDraft?'Pracovní text v této stránce není uložený.':''}</p>
    </div>
    {status==='error'&&<p role="alert" className="error">Word se nepodařilo vytvořit. Zkuste to znovu.</p>}
   </form>
  </div>
 </dialog>;
}

export function ManualOfferEntry() {
 const [open,setOpen]=useState(false);
 const heading=useId();
 return <section className="saas-card saas-manual-entry" aria-labelledby={heading}>
  <h2 id={heading}>Máte zakázku mimo NEN?</h2>
  <p>Pro E-ZAK a jiné profily můžete sepsat vlastní návrh bez analýzy a bez kreditu. Návrh můžete stáhnout ve Wordu; do účtu se neukládá.</p>
  <button className="secondary" type="button" onClick={()=>setOpen(true)}><FileText size={17} aria-hidden="true"/> Začít ruční nabídku</button>
  {open&&<ManualOfferDraft onClose={()=>setOpen(false)}/>}
 </section>;
}
