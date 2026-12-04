import { useState } from 'react';
import { ArrowDownToLine,ListChecks } from 'lucide-react';

export function SupportVolumeExercise(){
 const [delivered,setDelivered]=useState<0|20>(0);
 return <div className="guide-decision">
  <fieldset>
   <legend><ListChecks size={20} aria-hidden="true"/> Model skutečně poskytnutých služeb</legend>
   <div className="guide-decision-check">
    <label htmlFor="support-volume-example">Vyberte čerpání práce na vyžádání</label>
    <select id="support-volume-example" value={delivered} onChange={event=>setDelivered(event.target.value==='20'?20:0)}>
     <option value="0">Bez objednané práce (0 MD)</option>
     <option value="20">Část kapacity (20 MD)</option>
    </select>
   </div>
  </fieldset>
  <div className="guide-decision-result" role="status" aria-atomic="true">
   <p><strong>Pro hodnocení:</strong> podpora za 36 měsíců + cena za 50 MD.</p>
   <p><strong>Skutečně poskytnuto na vyžádání:</strong> {delivered} MD ({delivered*8} hodin).</p>
   <p><strong>K fakturaci navíc:</strong> {delivered===0?'Žádná částka za služby na vyžádání.':'Cena skutečně poskytnutých 20 MD při sjednané sazbě.'} Samostatná podpora se účtuje podle smlouvy.</p>
  </div>
  <p>Jen model v prohlížeči. Volba nic neukládá, neodesílá a nemění hodnocenou cenu.</p>
 </div>;
}

export function SupportPricingWorksheet(){
 return <div className="guide-worksheet"><p>Pracovní list odděluje hodnocenou cenu, interní odhad fakturace a plán kapacity.</p>
  <a className="secondary guide-template-button fixed-price-download" href="/pruvodce-materialy/naceneni-it-podpory.md" download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout pracovní list (Markdown)</a>
 </div>;
}
