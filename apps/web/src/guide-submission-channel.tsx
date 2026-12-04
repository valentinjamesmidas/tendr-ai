import { useState } from 'react';
import { ListChecks } from 'lucide-react';

const examples={
 paper:{
  label:'T.S.BOHEMIA · N006/26/V00032057',
  channel:'Listinné podání',
  action:'Pro tento případ ověřte z pokynů podobu obálky, místo a způsob doručení. Předepsaná elektronická kopie na datovém nosiči byla součástí listinné nabídky, ne elektronickým podáním. Samotné zveřejnění v NEN neznamenalo možnost nahrát nabídku do NEN.',
 },
 electronic:{
  label:'GFŘ · N006/26/V00039712',
  channel:'Elektronické podání prostřednictvím NEN',
  action:'Pro tento případ ověřte registraci a oprávnění odesílatele v NEN a připravte soubory v požadovaném formátu. Pracovní export sám o sobě není podání.',
 },
} as const;

export function SubmissionChannelExercise(){
 const [choice,setChoice]=useState<keyof typeof examples>('paper');
 const example=examples[choice];
 return <div className="guide-decision">
  <fieldset>
   <legend><ListChecks size={20} aria-hidden="true"/> Kudy podle dokumentů šla nabídka?</legend>
   <div className="guide-decision-check">
    <label htmlFor="guide-submission-channel">Porovnat zadání</label>
    <select id="guide-submission-channel" value={choice} onChange={event=>setChoice(event.target.value==='electronic'?'electronic':'paper')}>
     <option value="paper">{examples.paper.label}</option>
     <option value="electronic">{examples.electronic.label}</option>
    </select>
   </div>
  </fieldset>
  <div className="guide-decision-result" role="status" aria-atomic="true">
   <p><strong>{example.channel}</strong></p>
   <p>{example.action}</p>
  </div>
  {choice==='paper'
   ? <p>Doklady: <a href="https://nen.nipez.cz/file?id=4774960331#page=3">zadávací dokumentace T.S.BOHEMIA z 1. 10. 2026, čl. 4 na str. 3</a>, <a href="https://nen.nipez.cz/file?id=4774960331#page=5">čl. 10 na str. 5</a> a <a href="https://nen.nipez.cz/file?id=4794206032#page=5">vysvětlení z 19. 10. 2026, odpověď 11 na str. 5</a>.</p>
   : <p>Doklad: <a href="https://nen.nipez.cz/file?id=4845094352#page=8">původní zadávací dokumentace GFŘ z 3. 12. 2026, čl. XI na str. 8</a>.</p>}
  <p>U své zakázky zapište kanál, přesný zdroj a odpovědnou osobu. Pokud se dokumenty rozcházejí, neodvozujte podání z názvu portálu; nejdřív ověřte aktuální pokyny.</p>
 </div>;
}
