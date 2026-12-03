import { useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import { pricingSources as source } from './guide-pricing-content';
import './guide-pricing.css';

const currency=new Intl.NumberFormat('cs-CZ',{style:'currency',currency:'CZK',maximumFractionDigits:0});
const percent=new Intl.NumberFormat('cs-CZ',{style:'percent',maximumFractionDigits:1});
const values={price:'850000',base:'568000',hard:'724000',target:'25'};
const fields=[
 ['price','Modelová nabídková cena'],
 ['base','Přímé náklady: základní scénář'],
 ['hard','Přímé náklady: náročnější scénář'],
 ['target','Cílový podíl příspěvku'],
] as const;
function amount(raw:string,min:number,max:number) {
 const cleaned=raw.trim().replace(/[ \u00a0\u202f]/g,'');
 if(!/^\d{1,12}$/.test(cleaned))return null;
 const n=Number(cleaned);
 return n>=min&&n<=max?n:null;
}

export function PricingScenarios() {
 const [data,setData]=useState(values);
 const price=amount(data.price,1,999_999_999_999);
 const base=amount(data.base,0,999_999_999_999);
 const hard=amount(data.hard,0,999_999_999_999);
 const target=amount(data.target,0,99);
 const parsed={price,base,hard,target};
 return <>
  <div className="guide-table-scroll" role="region" aria-label="Modelová tabulka přímých nákladů" tabIndex={0}>
   <table className="guide-evidence-table">
    <caption>Ilustrační přímé náklady v Kč bez DPH</caption>
    <thead><tr><th scope="col">Položka</th><th scope="col">Základní průběh</th><th scope="col">Náročnější průběh</th></tr></thead>
    <tbody>
     <tr><th scope="row">Implementace a migrace</th><td>96 000 Kč</td><td>96 000 Kč</td></tr>
     <tr><th scope="row">Školení a předání</th><td>24 000 Kč</td><td>24 000 Kč</td></tr>
     <tr><th scope="row">Podpora, 5 let</th><td>5 × 68 000 Kč</td><td>5 × 92 000 Kč</td></tr>
     <tr><th scope="row">Rozvoj, člověkodny</th><td>12 × 9 000 Kč</td><td>16 × 9 000 Kč</td></tr>
     <tr><th scope="row">Součet</th><td><strong>568 000 Kč</strong></td><td><strong>724 000 Kč</strong></td></tr>
    </tbody>
   </table>
  </div>
  <div className="guide-calc">
   <h3>Kalkulačka dvou scénářů</h3>
   <p id="guide-calc-instructions">Částky pište v celých Kč bez DPH, cílový podíl v celých procentech od 0 do 99. Zadání se nikam neodesílá ani neukládá. Výpočet neověřuje strop zakázky, měnu, DPH ani obsah formulářů.</p>
   <fieldset aria-describedby="guide-calc-instructions">
    <legend>Upravitelné modelové hodnoty</legend>
    <div className="guide-calc-fields">{fields.map(([name,label])=><label key={name}>{label} ({name==='target'?'%':'Kč bez DPH'})<input
      type="text" inputMode="numeric" value={data[name]} maxLength={20} aria-invalid={parsed[name]===null || undefined}
      aria-describedby={parsed[name]===null?'guide-calc-error':undefined} onChange={event=>setData({...data,[name]:event.target.value})}/></label>)}</div>
   </fieldset>
   <div role="status" aria-atomic="true" className="guide-calc-results">
    {price===null||base===null||hard===null||target===null
     ?<p id="guide-calc-error">Výsledek nelze ověřit. Vyplňte všechna pole celými nezápornými čísly; nabídková cena musí být vyšší než nula a cílový podíl musí být od 0 do 99 %.</p>
     :<dl>{([['Základní scénář',base],['Náročnější scénář',hard]] as const).map(([label,cost])=><div key={label}>
      <dt>{label}</dt><dd><strong>{currency.format(price-cost)}</strong> · {percent.format((price-cost)/price)}<br/>Cena pro cílový podíl: {currency.format(Math.max(1,Math.ceil(cost*100/(100-target))))}</dd>
     </div>)}</dl>}
   </div>
   <button className="secondary" type="button" onClick={()=>setData(values)}>Obnovit modelové hodnoty</button>
  </div>
  <p>Při modelové ceně 850 000 Kč bez DPH je příspěvek 282 000 Kč (33,2 %) v základním a 126 000 Kč (14,8 %) v náročnějším scénáři. Pokud je cílem interně stanovených 25 %, v náročnějším scénáři vychází alespoň 965 334 Kč bez DPH. Není to doporučená cena ani vzor pro skutečnou zakázku.</p>
 </>;
}

export function PricingCases() {
 return <div className="guide-pricing-cases">
  <article>
   <h3><a href={source[0].href}>Servisní podpora T-DOC</a></h3>
   <p className="guide-index-label">N006/26/V00008919 · zrušený postup</p>
   <p><a href={source[1].href}>Původní zadávací dokumentace</a> (kap. 8, str. 4) pracovala s cenou za 60 měsíců. Při rozdílu měla přednost cena z přílohy č. 4. Kap. 11 na str. 6 požadovala vyplnění žlutých polí. Pozdější znění T-DOC zde neposuzujeme.</p>
   <p><strong>Kontrola:</strong> Porovnejte s návrhem smlouvy právě hodnocenou buňku oficiální tabulky, ne libovolný součet.</p>
  </article>
  <article>
   <h3><a href={source[2].href}>Software pro řízení rizik, SPÚ</a></h3>
   <p className="guide-index-label">P26V00002347 · zakázka zadána</p>
   <p><a href={source[3].href}>Výzva</a> (§ 2.3 a § 5) požadovala cenu v krycím listu i v čl. 9.1 smlouvy. Při rozdílu rozhodovala cena ze smlouvy. V archivu je <a href={source[4].href}>znění upravené po vysvětlení č. 3</a>. <a href={source[5].href}>Vysvětlení č. 4, dotaz 8</a>, připustilo funkční náhradní řešení bez zrušení povinnosti odstranit vadu později.</p>
   <p><strong>Kontrola:</strong> Vedle shody částek ověřte verzi smlouvy a vyhraďte kapacitu na dočasné i definitivní řešení.</p>
  </article>
 </div>;
}

export function PricingWorksheet() {
 return <a className="secondary guide-template-button" href="/pruvodce-materialy/kalkulace-it-nabidky.md" download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout kalkulační šablonu (Markdown)</a>;
}
