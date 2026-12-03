import {useState} from 'react';
import {ArrowDownToLine, ListChecks} from 'lucide-react';
import './guide-bid-decision.css';

const checks=[
 {id:'references',label:'Reference a kvalifikace',detail:'Máme odpovídající zkušenost a skutečný doklad, který máme právo použít?'},
 {id:'service',label:'Technické plnění a servis',detail:'Potvrdil garant, že dodržíme rozsah, servisní časy a závazky smlouvy?'},
 {id:'price',label:'Cena a kapacita',detail:'Vycházejí cena, jednotky i kapacita podle aktuálních dokumentů?'},
 {id:'submission',label:'Doklady a podání',detail:'Známe správné verze formulářů a zvládneme přípravu dokladů včas?'},
] as const;
const options=[
 {value:'unknown',label:'Čeká na ověření'},
 {value:'ready',label:'Ověřeno pro přípravu'},
 {value:'stop',label:'Zásadní překážka'},
] as const;
type CheckId=typeof checks[number]['id'];
type Answer=typeof options[number]['value'];
const empty:Record<CheckId,Answer>={references:'unknown',service:'unknown',price:'unknown',submission:'unknown'};

export function BidDecisionTool(){
 const [answers,setAnswers]=useState(empty);
 const missing=checks.filter(check=>answers[check.id]==='unknown');
 const blocked=checks.filter(check=>answers[check.id]==='stop');
 const result=blocked.length?'Nepodáváme':missing.length?'Čeká na ověření':'Připravujeme';
 return <div className="guide-decision">
  <fieldset aria-describedby="bid-local-note">
   <legend><ListChecks size={20} aria-hidden="true"/> Rychlé rozhodnutí o přípravě</legend>
   <p id="bid-local-note">Výsledek se přepočítá podle vašich voleb. Odpovědi se nikam neodesílají ani neukládají. Po obnovení stránky se volby vrátí na výchozí hodnoty.</p>
   <div className="guide-decision-checks">
    {checks.map(check=><div key={check.id} className="guide-decision-check">
     <label htmlFor={'bid-'+check.id}>{check.label}</label>
     <p id={'bid-note-'+check.id}>{check.detail}</p>
     <select id={'bid-'+check.id} aria-describedby={'bid-note-'+check.id} value={answers[check.id]} onChange={event=>setAnswers(previous=>({...previous,[check.id]:event.target.value as Answer}))}>
      {options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
     </select>
    </div>)}
   </div>
  </fieldset>
  <div className="guide-decision-result" role="status" aria-atomic="true">
   <span>Pracovní doporučení</span>
   <strong>{result}</strong>
   <p>{blocked.length
     ? 'Nezačínejte psát, dokud platí potvrzená zásadní překážka: '+blocked.map(check=>check.label).join(', ')+'.'
     : missing.length
      ? 'Přidělte ověření a termín: '+missing.map(check=>check.label).join(', ')+'.'
      : 'Můžete začít s přípravou. Před skutečným podáním ještě ověřte dokumenty a interní schválení.'}</p>
  </div>
  <button className="secondary" type="button" onClick={()=>setAnswers(empty)}>Vrátit volby na začátek</button>
 </div>;
}

export function BidDecisionEvidence(){
 return <div className="guide-table-scroll" role="region" aria-label="Původní požadavky z historické zakázky T-DOC" tabIndex={0}>
  <table className="guide-evidence-table">
   <caption>Co z původní dokumentace T-DOC patřilo do pracovní mapy příloh</caption>
   <thead><tr><th scope="col">Kontrola</th><th scope="col">Co uváděl původní dokument</th><th scope="col">Doklad nebo akce</th></tr></thead>
   <tbody>
    <tr><th scope="row">Reference</th><td>Kap. 10c, str. 5: nejméně dvě významné služby daného typu v předchozích třech letech, každá od 200 000 Kč.</td><td>Podepsaný seznam služeb; příloha č. 5 byla nabídnutým vzorem.</td></tr>
    <tr><th scope="row">Smlouva</th><td>Kap. 6 a 12, str. 3–4 a 7: doplnění smlouvy, kontrola příloh a poddodavatelů.</td><td>Originál přílohy č. 2 a vyžádané přílohy k návrhu.</td></tr>
    <tr><th scope="row">Cena</th><td>Kap. 12, str. 7: vyplnění přílohy č. 4; zkontrolovat soulad cen se zbytkem nabídky.</td><td>Originální cenový formulář a srovnání se smlouvou.</td></tr>
    <tr><th scope="row">Krycí list a způsobilost</th><td>Kap. 12, str. 6–7: krycí list a doklady o kvalifikaci v předepsaném rozsahu.</td><td>Příloha č. 1 a 3, další doklady podle kap. 10.</td></tr>
    <tr><th scope="row">Pojištění</th><td>Kap. 6, bod 7, str. 3: kopie pojistky nebo certifikátu se přikládala až ke smlouvě s vybraným dodavatelem.</td><td>Kontrola před uzavřením smlouvy, ne náhrada příloh do nabídky.</td></tr>
   </tbody>
  </table>
 </div>;
}

export function BidDecisionWorksheet(){
 return <a className="secondary guide-template-button" href="/pruvodce-materialy/rozhodnuti-it-zakazka.md" download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout rozhodovací mapu (Markdown)</a>;
}
