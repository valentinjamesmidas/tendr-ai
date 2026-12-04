import { useState } from 'react';
import { ListChecks } from 'lucide-react';

const sheets=['Podpora','Produktová skupina A','Produktová skupina B'];
const initial={revision:1,reviewed:[true,false,false]};

export function PriceSheetsExercise(){
 const [{revision,reviewed},setModel]=useState(initial);
 const count=reviewed.filter(Boolean).length;
 return <div className="guide-decision">
  <fieldset>
   <legend><ListChecks size={20} aria-hidden="true"/> Modelový ceník: revize {revision}</legend>
   <p>Zaškrtněte jen listy, které jste v této revizi prošli podle zadání.</p>
   <div className="guide-decision-checks">
    {sheets.map((sheet,index)=><div className="guide-decision-check" key={sheet}>
     <label><input type="checkbox" checked={reviewed[index]} onChange={event=>{
      const checked=event.target.checked;
      setModel(current=>({...current,reviewed:current.reviewed.map((value,i)=>i===index?checked:value)}));
     }}/> {sheet}</label>
    </div>)}
   </div>
  </fieldset>
  <div className="guide-decision-result" role="status" aria-atomic="true">
   <p><strong>Revize {revision}: {count}/3 listů zkontrolováno v modelu.</strong></p>
   <p>{count===3?'Všechny tři listy v této revizi jsou označené. Nejde o kontrolu údajů ani o potvrzení připravenosti nabídky.':'Nezaškrtnuté listy ještě zkontrolujte podle pokynů zadavatele.'}</p>
  </div>
  <div className="guide-actions">
   <button className="secondary" type="button" onClick={()=>setModel(current=>({revision:current.revision+1,reviewed:sheets.map(()=>false)}))}>Nasimulovat novou revizi</button>
  </div>
  <p>Po výměně originálu se značky nepřenášejí, ani když názvy listů zůstaly stejné. Jak zadavatel vyměnil přílohy v reálném řízení, ukazuje <a href="#revize-cenoveho-listu">historický příklad ÚZSVM výše</a>.</p>
  <p>Cvičení neotevírá Excel, neověřuje vzorce a nic neukládá ani neodesílá.</p>
 </div>;
}
