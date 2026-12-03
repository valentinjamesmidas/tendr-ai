import { useState } from 'react';
import { ArrowDownToLine, ArrowUpRight } from 'lucide-react';
import { dualCases } from './guide-dual-content';

export function DualCaseCards(){
 return <ul className="guide-dual-cases" aria-label="Dvě ukončené zakázky">
  {dualCases.map(item=><li key={item.id}>
   <p className="guide-index-label">{item.label} · {item.buyer}</p>
   <h3>{item.subject}</h3>
   <p><time dateTime={item.dateTime}>30. 7. 2026 · <strong>{item.time}</strong></time></p>
   <a className="guide-action-link" href={item.href}>{item.id} <ArrowUpRight size={15} aria-hidden="true"/></a>
   <p>{item.locator}</p>
  </li>)}
 </ul>;
}

export function DualHandoffWorksheet(){
 const [step,setStep]=useState(0);
 const changed=step>0;
 const rechecked=step===2;
 return <div className="guide-worksheet">
  <h3>Model: nová příloha pouze u nabídky A</h3>
  <p>Na začátku jsou v tomto smyšleném příkladu interně zkontrolovány revize obou nabídek.</p>
  <div className="guide-actions">
   <button className="secondary" type="button" onClick={()=>setStep((step+1)%3)}>{rechecked?'Resetovat cvičení':changed?'Znovu zkontrolovat revizi A':'Zveřejnit modelovou změnu A'}</button>
  </div>
  <div role="status" aria-atomic="true">
   <p><strong>A · NEN:</strong> {changed?(rechecked?'Nová revize interně zkontrolována.':'Ověřit verzi. Původní kontrola se na novou přílohu nepřenáší.'):'Původní revize interně zkontrolována.'}</p>
   <p><strong>B · E-ZAK:</strong> Původní revize interně zkontrolována, beze změny.</p>
  </div>
  <p>Jde jen o cvičení v prohlížeči. Neověřuje úplnost, nic neukládá, neodesílá a nezapisuje do kalendáře.</p>
  <a className="secondary guide-template-button" href="/pruvodce-materialy/dve-nabidky-predani.md" download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout pracovní list pro dvě nabídky (Markdown)</a>
 </div>;
}
