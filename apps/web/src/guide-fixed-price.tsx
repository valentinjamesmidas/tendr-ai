import { useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';

const price=1_000_000;
const budgetUx=350_000;
const otherHours=650;
const uxAvailability=380;
const format=(value:number)=>value.toLocaleString('cs-CZ',{maximumFractionDigits:2});

export function FixedPriceExercise(){
 const [rate,setRate]=useState(1000);
 const uxHours=budgetUx/rate;
 const promised=otherHours+uxHours;
 const costs=uxHours*800+otherHours*650+50000;
 const contribution=(price-costs)/price*100;
 return <div className="guide-worksheet fixed-price-work">
  <fieldset>
   <legend>Fiktivní sazba UX/UI do formuláře</legend>
   {[1000,875].map(value=><label key={value}><input type="radio" name="fixed-price-model-rate" checked={rate===value} onChange={()=>setRate(value)}/> {format(value)} Kč/h</label>)}
  </fieldset>
  <p>Model interně počítá s UX/UI za 800 Kč/h, s ostatními 650 h za 650 Kč/h, s 50 000 Kč dalších přímých nákladů a dostupností 380 hodin UX/UI.</p>
  <div role="status" aria-atomic="true">
   <p><strong>Pevná cena:</strong> {format(price)} Kč bez DPH</p>
   <p><strong>Celkem hodin z formuláře:</strong> {format(promised)} h (UX/UI {format(uxHours)} h)</p>
   <p><strong>Kapacita UX/UI:</strong> {uxHours>uxAvailability?`chybí ${format(uxHours-uxAvailability)} h`:`zbývá ${format(uxAvailability-uxHours)} h`}</p>
   <p><strong>Příspěvek po přímých nákladech:</strong> {format(contribution)} % (přímé náklady {format(costs)} Kč)</p>
  </div>
  <p>Cvičení ukazuje jen dopad na kapacitu a přímé náklady. Není to tržní sazba, skutečný zisk ani predikce bodů. Nic se neukládá ani neodesílá.</p>
 </div>;
}

export function FixedPriceWorksheet(){
 return <a className="secondary guide-template-button fixed-price-download" href="/pruvodce-materialy/nabidka-s-pevnou-cenou.md" download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout pracovní list (Markdown)</a>;
}
