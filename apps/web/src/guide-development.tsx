import {useState} from 'react';
import {ArrowDownToLine,ListChecks} from 'lucide-react';

const months=['leden','únor','březen','duben','květen','červen','červenec','srpen','září','říjen','listopad','prosinec'];
const defaults=[1,7,6,11];
const fields=['První období od','První období do','Druhé období od','Druhé období do'];

export function MonthOverlap(){
 const [values,setValues]=useState(defaults);
 const [firstStart,firstEnd,secondStart,secondEnd]=values;
 const invalid=firstStart>firstEnd||secondStart>secondEnd;
 const all=months.filter((_,index)=>{
  const month=index+1;
  return (month>=firstStart&&month<=firstEnd)||(month>=secondStart&&month<=secondEnd);
 });
 const summed=firstEnd-firstStart+1+secondEnd-secondStart+1;
 return <div className="guide-decision">
  <fieldset>
   <legend><ListChecks size={20} aria-hidden="true"/> Dvě období v jednom roce</legend>
   <p>Začátek i konec se počítají včetně. Volby zůstávají jen v této stránce a po obnovení se vynulují na ukázkové hodnoty.</p>
   <div className="guide-decision-checks">{fields.map((label,index)=><div className="guide-decision-check" key={label}>
    <label htmlFor={'vyvoj-month-'+index}>{label}</label>
    <select id={'vyvoj-month-'+index} value={values[index]} onChange={event=>{
     const value=Number(event.target.value);
     setValues(previous=>previous.map((entry,i)=>i===index?value:entry));
    }}>{months.map((month,i)=><option key={month} value={i+1}>{month}</option>)}</select>
   </div>)}</div>
  </fieldset>
  <div className="guide-decision-result" role="status" aria-atomic="true">
   <span>Modelový výsledek</span>
   {invalid?<strong>Nelze spočítat: začátek nesmí být po konci.</strong>:<>
    <strong>Jedinečné měsíce: {all.length}</strong>
    <p>Prostý součet: {summed}. Překrývající se měsíce: {summed-all.length}.</p>
    <p>{all.join(', ')}.</p>
   </>}
  </div>
  <button className="secondary" type="button" onClick={()=>setValues(defaults)}>Obnovit modelová období</button>
 </div>;
}
export function DevelopmentWorksheet(){
 return <a className="secondary guide-template-button" href="/pruvodce-materialy/nabidka-vyvoj-softwaru.md" download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout pracovní list</a>;
}

const referenceExamples={
 education:{
  name:'Výuková platforma',
  facts:'Dokončený návrh a vývoj výukové platformy v roce 2024 za 620 000 Kč bez DPH. Bez servisní podpory. Práce konkrétního člena týmu není doložena.',
  faculty:'Kandidát ke kontrole: odpovídá typ, hodnota i období.',
  person:'Neověřeno: firemní zakázka nedokládá vlastní zkušenost osoby, praxi ani životopis.',
  state:'Nesedí: chybí servisní podpora a hodnota nedosahuje 800 000 Kč.',
 },
 support:{
  name:'Servis evidence majetku',
  facts:'Běžící zakázka od roku 2025 s doloženým plněním za 900 000 Kč bez DPH. Zahrnuje podporu systému, nové funkce, operativní aktualizace a opravy i testování. Práce konkrétního člena týmu není doložena.',
  faculty:'Nesedí: nejde o návrh a vývoj výukové webové platformy.',
  person:'Neověřeno: chybí doložená činnost osoby na webových aplikacích, praxe a životopis.',
  state:'Kandidát ke kontrole: doložený rozsah a hodnota už poskytnutých služeb odpovídají modelu. Pouhá hodnota smlouvy by nestačila.',
 },
} as const;

export function ReferenceTransfer(){
 const [choice,setChoice]=useState<keyof typeof referenceExamples>('education');
 const example=referenceExamples[choice];
 return <div className="guide-decision">
  <fieldset>
   <legend><ListChecks size={20} aria-hidden="true"/> Srovnejte stejnou referenci ve dvou zadáních</legend>
   <div className="guide-decision-check">
    <label htmlFor="vyvoj-reference-example">Smyšlený projekt</label>
    <select id="vyvoj-reference-example" value={choice} onChange={event=>setChoice(event.target.value==='support'?'support':'education')}>
     <option value="education">{referenceExamples.education.name}</option>
     <option value="support">{referenceExamples.support.name}</option>
    </select>
   </div>
  </fieldset>
  <div className="guide-decision-result" role="status" aria-atomic="true">
   <p>{example.facts}</p>
   <p><strong>LF MU, firma:</strong> {example.faculty}</p>
   <p><strong>LF MU, osoba:</strong> {example.person}</p>
   <p><strong>ÚZSVM, firma:</strong> {example.state}</p>
  </div>
  <p>Ověřte <a href="https://zakazky.muni.cz/document_154215/ce91b25c19db2fd926f410d2c4491876-1-4-formular-nabidky-docx">formulář LF MU, bod 4 (DOCX)</a> a <a href="https://nen.nipez.cz/file?id=4504101070#page=3">výzvu ÚZSVM, § 6.4, str. 3–4 (PDF)</a>. „Kandidát ke kontrole“ není potvrzení kvalifikace. Volba zůstává jen v prohlížeči a nic nepodává.</p>
 </div>;
}
