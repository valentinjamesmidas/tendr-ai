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
