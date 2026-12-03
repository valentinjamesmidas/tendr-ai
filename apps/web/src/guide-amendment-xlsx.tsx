import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

const variants={
 payer:{ label:'Plátce DPH', number:'3a', href:'https://nen.nipez.cz/file?id=4530579391', cell:'D9', output:'celková hodnocená cena včetně DPH' },
 nonpayer:{ label:'Neplátce DPH', number:'3b', href:'https://nen.nipez.cz/file?id=4530579396', cell:'B9', output:'konečná hodnocená cena neplátce' },
} as const;

export function AmendmentXlsxCard(){
 const [choice,setChoice]=useState<keyof typeof variants|null>(null);
 const selected=choice===null?null:variants[choice];
 return <div className="guide-worksheet amendment-xlsx">
  <dl>
   <div><dt>1 100 h · chyba původní přílohy</dt><dd>Zadavatel popsal chybný násobek v B8 ve <a href="https://nen.nipez.cz/file?id=4530579382#page=1">změně č. 1, str. 1–2</a>. Původní sešit zde neporovnáváme.</dd></div>
   <div><dt>1 600 h · model hodnocení</dt><dd>V obou vydaných náhradních XLSX je B8 hodinová sazba v B7 × 1 600. Nahraďte celý původní soubor nově vydanou přílohou, nestačí přepsat starou buňku. Hodnocenou cenu určuje <a href="https://nen.nipez.cz/file?id=4504101070#page=6">výzva, str. 6, §11.4 a §12</a>.</dd></div>
   <div><dt>Přibližně 1 100 h · dřívější čerpání</dt><dd><a href="https://nen.nipez.cz/file?id=4543692766#page=10">Vysvětlení č. 4, str. 10, bod 16</a>, uvádí historický údaj. Nemění vzorec ani neslibuje budoucí odběr.</dd></div>
  </dl>
  <fieldset>
   <legend>Zvolte modelový status dodavatele</legend>
   {(Object.keys(variants) as Array<keyof typeof variants>).map(key=><label key={key}><input type="radio" name="amendment-xlsx-vat" checked={choice===key} onChange={()=>setChoice(key)}/> {variants[key].label}</label>)}
  </fieldset>
  <div role="status" aria-atomic="true">
   {selected?<p><strong>Příloha {selected.number} · buňka {selected.cell}</strong>: {selected.output}. V tomto historickém případě se vybírala jen jedna varianta.</p>:<p>Vyberte jeden status. Zobrazí se příloha a buňka, kterou měl dodavatel v tomto případě ověřit.</p>}
  </div>
  {selected&&<a className="guide-action-link" href={selected.href}>Originál XLSX {selected.number} · {selected.label.toLowerCase()} <ArrowUpRight size={15} aria-hidden="true"/></a>}
 </div>;
}
