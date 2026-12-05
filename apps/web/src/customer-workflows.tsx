import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, Coins, Download, Layers3 } from 'lucide-react';
import { analysisCreditPriceMinor, customerAccountSchema, maxSavedOffers, plans, savedOfferListSchema, savedOfferSchema, singleOfferPriceMinor, subscriptionReceiptSchema, type CustomerAccount, type PurchaseSelection, type SavedOffer, type SavedOfferSummary } from '@tendr/schemas';
import { SampleOffer } from './sample-offer';
import { privacyPath, privacyVersion } from './privacy';
import { WorkspaceDialog } from './customer-dialog';
import { offerDate, offerRequest, offersPath } from './customer-offer-request';
import './customer-workflows.css';
import './saved-offers.css';

const customerPrice = new Intl.NumberFormat('cs-CZ',{style:'currency',currency:'CZK',maximumFractionDigits:0});
const formatPrice = (minor:number) => customerPrice.format(minor/100);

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
