import {useId,useState} from 'react';
import {ArrowDownToLine,ArrowRight} from 'lucide-react';
import {Link} from 'react-router-dom';
import {lotFeedback,lotParts,type LotId} from './guide-lots-content';

const allParts=['A','B','C'] as const;

export function LotPacketExercise(){
 const ref=useId();
 const [target,setTarget]=useState<LotId>('C');
 const [packet,setPacket]=useState<LotId|null>(null);
 return <div className="guide-decision">
  <div className="guide-decision-check">
   <label htmlFor={ref+'-target'}>Cílová část zakázky</label>
   <select id={ref+'-target'} value={target} onChange={event=>{
    const value=event.currentTarget.value;
    if(allParts.some(id=>id===value)){setTarget(value as LotId);setPacket(null);}
   }}>{allParts.map(id=><option key={id} value={id}>{id}: {lotParts[id].name}</option>)}</select>
   <p><a href={lotParts[target].href}>Otevřít archivní profil části {target}</a></p>
  </div>
  <fieldset>
   <legend>Který modelový balíček patří k vybrané části?</legend>
   <div className="guide-decision-checks">
    {allParts.map(id=><label className="guide-lot-packet" key={id}>
     <input type="radio" name={ref+'-packet'} checked={packet===id} onChange={()=>setPacket(id)}/>
     <span>{lotParts[id].scope}</span>
    </label>)}
   </div>
  </fieldset>
  <div className="guide-decision-result" role="status" aria-atomic="true">
   <p>{lotFeedback(target,packet)}</p>
  </div>
 </div>;
}

export function LotPacketWorksheet(){
 return <div className="guide-actions">
  <a className="secondary guide-template-button" href="/pruvodce-materialy/nabidka-do-casti.md" download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout pracovní list pro jednu část</a>
  <Link className="guide-action-link" to="/pruvodce/kontrolni-seznam-pred-podanim">Navázat kontrolním seznamem <ArrowRight size={16} aria-hidden="true"/></Link>
 </div>;
}
