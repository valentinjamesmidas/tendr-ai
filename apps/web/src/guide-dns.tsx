import {useState} from 'react';
import {ArrowDownToLine,ListChecks} from 'lucide-react';
import {dnsPdf} from './guide-dns-content';
import './guide-dns.css';

const checks=[
 ['Přístup k nové výzvě','Máme doložené zařazení v relevantní kategorii a přístup ke konkrétní aktuální výzvě?'],
 ['Originální formulář','Máme poslední oficiální přílohu a víme, která pole se mají doplnit?'],
 ['Podpis a případná plná moc','Je ověřena osoba, požadovaná forma podpisu a plná moc, pokud se uplatní?'],
] as const;
type Answer='unknown'|'yes'|'no';
const initial:Answer[]=['unknown','unknown','unknown'];

export function DnsGate(){
 const [answers,setAnswers]=useState(initial);
 const missing=checks.filter((_,i)=>answers[i]==='unknown');
 const blocked=checks.filter((_,i)=>answers[i]==='no');
 return <div className="guide-decision">
  <fieldset>
   <legend><ListChecks size={20} aria-hidden="true"/> Pracovní kontrola přístupu</legend>
   <p>Neověřený stav není totéž co překážka, kterou už máte potvrzenou. Odpovědi se neukládají ani neodesílají.</p>
   <div className="guide-decision-checks">
    {checks.map(([label,detail],i)=><div key={label} className="guide-decision-check">
     <label htmlFor={'dns-state-'+i}>{label}</label><p id={'dns-detail-'+i}>{detail}</p>
     <select id={'dns-state-'+i} aria-describedby={'dns-detail-'+i} value={answers[i]} onChange={event=>{
      const answer=event.target.value as Answer;
      setAnswers(previous=>previous.map((value,index)=>index===i?answer:value));
     }}>
      <option value="unknown">Neověřeno</option><option value="yes">Doloženo</option><option value="no">Potvrzená překážka</option>
     </select>
    </div>)}
   </div>
  </fieldset>
  <div className="guide-decision-result" role="status" aria-atomic="true">
   <span>Pracovní výsledek</span>
   <strong>{blocked.length?'Nepodávejte v tomto stavu':missing.length?'Čeká na ověření':'Můžete začít s přípravou'}</strong>
   <p>{blocked.length?'Nejdřív vyřešte potvrzenou překážku: '+blocked.map(x=>x[0]).join(', ')+'.':missing.length?'Ověřte: '+missing.map(x=>x[0]).join(', ')+'.':'Tři vstupní kontroly jsou doložené. Nejde o potvrzení, že nabídku můžete podat.'}</p>
  </div>
  <button className="secondary" type="button" onClick={()=>setAnswers(initial)}>Vrátit volby na začátek</button>
 </div>;
}

const rows=[
 ['Před přípravou','Přístup ke konkrétní výzvě a správná kategorie','s. 2, bod 1',2],
 ['S nabídkou: cena a plnění','Ověřit strukturu ceny a uvést skutečný stav poddodavatelů, včetně jejich části plnění.','s. 2, body 6 a 8',2],
 ['S nabídkou: formulář a podpis','Použít originální přílohu a zkontrolovat rozsah ceny, jazyk, oprávněný podpis a případnou plnou moc.','s. 3, body 9.2 a 11',3],
 ['Jen vybraný dodavatel','Případné originály či ověřené kopie dokladů oddělit od prvního podání.','s. 3, bod 12',3],
] as const;
export function DnsArchive(){
 return <div className="guide-table-scroll" role="region" aria-label="Kontrolní mapa archivní výzvy Karviná" tabIndex={0}><table className="guide-evidence-table">
  <caption>Co ověřovat v jednotlivých fázích</caption>
  <thead><tr><th scope="col">Fáze</th><th scope="col">Pracovní kontrola</th><th scope="col">Archivní zdroj</th></tr></thead>
  <tbody>{rows.map(([stage,action,locator,page])=><tr key={stage}><th scope="row">{stage}</th><td>{action}</td><td><a href={dnsPdf+'#page='+page}>{locator}</a></td></tr>)}</tbody>
 </table></div>;
}
export function DnsWorksheet(){
 return <a className="secondary guide-template-button" href="/pruvodce-materialy/nabidka-software-dns.md" download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout pracovní list pro DNS</a>;
}
