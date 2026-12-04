import {useState} from 'react';
import {ArrowDownToLine,ListChecks} from 'lucide-react';
import {gfrSource,lfmSource} from './guide-reference-reuse-content';

const cases={
 company:{label:'LF MU: dodavatel',verdict:'Kandidát ke kontrole',detail:'Formulář 1.4, bod 4: jedna zakázka na návrh a vývoj výukové platformy za nejméně 500 000 Kč bez DPH v posledních pěti letech. Modelový projekt odpovídá druhu, hodnotě a období. Ověřte doklad a další požadavky.',href:lfmSource,source:'LF MU: formulář, bod 4 – reference dodavatele'},
 team:{label:'LF MU: konkrétní osoba',verdict:'Chybí doklad o práci osoby',detail:'Bod 4 stanoví samostatnou zkušenost každé osoby s návrhem a vývojem webových aplikací nejméně za 300 000 Kč bez DPH v posledních pěti letech. Pětiletá praxe se dokládá životopisem a platí další odborné podmínky. Hodnota firmy není důkaz o práci osoby.',href:lfmSource,source:'LF MU: formulář, bod 4 – osoby zajišťující plnění'},
 service:{label:'GFŘ: dodavatel servisu',verdict:'Doložená servisní část nesedí',detail:'Výzva, část V, s. 4: alespoň jedna obdobná služba v posledních třech letech před zahájením, nejméně za 200 000 Kč bez DPH. Podpora PHP za 190 000 Kč je pod hranicí. Nepřičítejte vývoj, u něhož v modelu není doložen odpovídající rozsah či technologie. P5 je doporučený vzor, výzva připouští i rovnocenný doklad.',href:gfrSource,source:'GFŘ: Výzva, část V, s. 4'},
};
type Case=keyof typeof cases;
const answers={company:'candidate',team:'missing',service:'no-match'} as const;

export function ReferenceReuseExercise(){
 const [selected,setSelected]=useState<Case|''>('');
 const [guess,setGuess]=useState('');
 const active=selected ? cases[selected] : null;
 const revealed=selected!=='' && guess!=='';
 return <div className="guide-decision">
  <fieldset>
   <legend><ListChecks size={20} aria-hidden="true"/> Posouzení stejné reference</legend>
   <div className="guide-decision-check">
    <label htmlFor="reference-reuse-case">Pro který požadavek kartu kontrolujete?</label>
    <select id="reference-reuse-case" value={selected} onChange={event=>{
     const value=event.currentTarget.value;
     setGuess('');
     setSelected(value==='company'||value==='team'||value==='service'?value:'');
    }}>
     <option value="">Vyberte požadavek</option>
     <option value="company">{cases.company.label}</option>
     <option value="team">{cases.team.label}</option>
     <option value="service">{cases.service.label}</option>
    </select>
   </div>
   {active && <div className="guide-decision-check">
    <label htmlFor="reference-reuse-answer">Váš odhad podle karty</label>
    <select id="reference-reuse-answer" value={guess} onChange={event=>setGuess(event.currentTarget.value)}>
     <option value="">Vyberte závěr</option>
     <option value="candidate">Kandidát ke kontrole</option>
     <option value="missing">Chybí důkaz</option>
     <option value="no-match">Nesedí</option>
    </select>
   </div>}
  </fieldset>
  <div className="guide-decision-result" role="status" aria-atomic="true">
   {active && selected && revealed ? <><p>{guess===answers[selected]?'Váš odhad odpovídá modelu.':'Porovnejte svůj odhad s dokladem:'}</p><p><strong>{active.verdict}</strong></p><p>{active.detail}</p><p><a href={active.href}>{active.source}</a></p></> : <p>{active?'Zvolte závěr a zobrazí se vysvětlení s originálem.':'Vyberte požadavek a porovnejte výsledek s vlastním odhadem.'}</p>}
  </div>
  <p>Fiktivní karta, skutečné veřejné podklady. Volba zůstává na této stránce, nic neukládá ani neodesílá.</p>
 </div>;
}

export function ReferenceReuseWorksheet(){
 return <div className="guide-worksheet"><p>Pracovní list odděluje doložené plnění, doklad a posouzení nové zakázky.</p>
  <a className="secondary guide-template-button fixed-price-download" href="/pruvodce-materialy/karta-firemni-reference.md" download><ArrowDownToLine size={17} aria-hidden="true"/> Stáhnout kartu reference (Markdown)</a>
 </div>;
}
