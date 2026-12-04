import { useState } from 'react';
import { Link } from 'react-router-dom';

export function SecondReviewerExercise(){
 const [replaced,setReplaced]=useState(false);
 return <div className="guide-decision">
  <div className="guide-decision-result" role="status" aria-atomic="true">
   <p><strong>Cenový list:</strong> Ověřený v tomto modelu; je v opravené verzi.</p>
   <p><strong>Návrh smlouvy:</strong> {replaced?'K nové kontrole. V modelu byl vyměněn; druhý člověk ještě musí otevřít předávaný soubor a porovnat ho s originálem.':'Blokováno. Ve složce je stará verze; správný cenový list to nemění.'}</p>
  </div>
  <div className="guide-actions">
   <button className="secondary" type="button" onClick={()=>setReplaced(value=>!value)}>{replaced?'Vrátit model na začátek':'Nasimulovat výměnu smlouvy'}</button>
  </div>
  <ol>
   <li>U obou souborů zapište jejich konkrétní verzi a zdroj. Cenový list ověřte proti <a href="https://nen.nipez.cz/file?id=4530579382#page=1">změně zadavatele z 26. 6. 2026 (str. 1–2)</a>; podrobnosti ukazuje <Link to="/pruvodce/jak-zpracovat-zmeny-zadani-v-nen">návod ke změnám zadání</Link>.</li>
   <li>Návrh smlouvy porovnejte s <a href="https://nen.nipez.cz/file?id=4543692743">přílohou č. 1, návrhem smlouvy (DOCX)</a> z <a href="https://nen.nipez.cz/vestnik/detail-info/4543692719">publikace v NEN z 8. 7. 2026 v 11:14</a>. Nestačí shoda názvu souboru.</li>
   <li>Neuzavřenému bodu přidělte odpovědnou osobu a termín. Po výměně znovu zkontrolujte dotčený soubor, neoznačujte ho za ověřený jen proto, že je novější.</li>
  </ol>
  <p>Jde o cvičení na <a href="https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00017454">archivní zakázce v NEN</a>, ne potvrzení, že je nabídka hotová. Nic se neukládá, nemění ani nepodává.</p>
 </div>;
}
