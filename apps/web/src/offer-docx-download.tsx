import {WordOriginalHelp} from './word-original-help';
import { useId, useState } from 'react';
import { Download } from 'lucide-react';
import type { NenAnalysis } from '../../../packages/schemas/src/index';

export function OfferDocxDownload({draft,reference,sourceReport}:{draft:string;reference:string;sourceReport?:NenAnalysis}) {
 const [pending,setPending]=useState(false);
 const [failure,setFailure]=useState('');
 const [includeSources,setIncludeSources]=useState(false);
 const sourceHelp=useId();
 const wordOriginalId=useId();

 async function download() {
  if(pending||!draft.trim())return;
  setPending(true);setFailure('');
  const withSources=includeSources&&Boolean(sourceReport);
  try {
   // Load packaging code only upon export. All draft contents remain in the browser.
   const {makeOfferDocx,offerDocxFilename}=await import('./offer-docx');
   let appendix:string[]|undefined;
   if(withSources&&sourceReport){
    try{
     const {offerSourceAppendix}=await import('./offer-source-appendix');
     appendix=offerSourceAppendix(sourceReport);
    }catch{
     setFailure('Interní přílohu nelze vytvořit celou. Žádný soubor se nestáhl. Zkuste stáhnout návrh bez přílohy.');
     return;
    }
   }
   const file=await makeOfferDocx(draft,appendix);
   const url=URL.createObjectURL(file);
   const link=document.createElement('a');
   link.href=url;
   link.download=offerDocxFilename(reference,withSources);
   document.body.append(link);
   link.click();
   link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),5000);
  } catch {
   setFailure('DOCX se nepodařilo vytvořit. Zkuste to znovu nebo stáhněte Markdown.');
  } finally {
   if(withSources)setIncludeSources(false);
   setPending(false);
  }
 }

 return <div className="offer-docx-download">
  {sourceReport&&<>
   <label className="offer-docx-source-choice">
    <input type="checkbox" checked={includeSources} disabled={pending} aria-describedby={sourceHelp}
     onChange={event=>{setIncludeSources(event.target.checked);setFailure('');}}/>
    <span>Přidat interní přílohu se zdroji a mezerami</span>
   </label>
   <p className="customer-privacy" id={sourceHelp}>Platí pro jedno stažení. Příloha je pro interní kontrolu, ne k podání.</p>
  </>}
  <button type="button" className="secondary" disabled={pending||!draft.trim()}
   aria-describedby={sourceReport&&includeSources?`${sourceHelp} ${wordOriginalId}`:wordOriginalId} onClick={()=>void download()}>
   <Download size={17} aria-hidden="true"/> {pending?'Připravuji DOCX…':'Stáhnout návrh DOCX'}
  </button>
  {failure&&<p role="alert" className="customer-privacy">{failure}</p>}
  <WordOriginalHelp id={wordOriginalId}/>
 </div>;
}
