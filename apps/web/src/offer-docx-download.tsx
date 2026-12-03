import { useState } from 'react';
import { Download } from 'lucide-react';

export function OfferDocxDownload({draft,reference}:{draft:string;reference:string}) {
 const [pending,setPending]=useState(false);
 const [failed,setFailed]=useState(false);

 async function download() {
  if(pending||!draft.trim())return;
  setPending(true);setFailed(false);
  try {
   // Load packaging code only upon export. All draft contents remain in the browser.
   const {makeOfferDocx,offerDocxFilename}=await import('./offer-docx');
   const file=await makeOfferDocx(draft);
   const url=URL.createObjectURL(file);
   const link=document.createElement('a');
   link.href=url;
   link.download=offerDocxFilename(reference);
   document.body.append(link);
   link.click();
   link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),5000);
  } catch {
   setFailed(true);
  } finally {setPending(false);}
 }

 return <div className="offer-docx-download">
  <button type="button" className="secondary" disabled={pending||!draft.trim()} onClick={()=>void download()}>
   <Download size={17} aria-hidden="true"/> {pending?'Připravuji DOCX…':'Stáhnout návrh DOCX'}
  </button>
  {failed&&<p role="alert" className="customer-privacy">DOCX se nepodařilo vytvořit. Zkuste to znovu nebo stáhněte Markdown.</p>}
 </div>;
}
