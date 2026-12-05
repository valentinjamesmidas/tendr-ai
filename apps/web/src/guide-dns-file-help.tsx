import { ChevronDown, Download, FileText, FolderOpen, Send } from 'lucide-react';
import './guide-dns-file-help.css';

export function DnsFileHelp(){
 return <div className="dns-file-help">
  <details name="dns-file-format" open>
   <summary><FolderOpen size={19} aria-hidden="true"/><span><strong>Pokračovat v ručním editoru</strong><small>Lokální záloha JSON</small></span><ChevronDown size={17} aria-hidden="true"/></summary>
   <ol>
    <li>Než ruční nabídku zavřete nebo obnovíte stránku, stiskněte <strong>Stáhnout zálohu JSON</strong> a ověřte stažení. Záloha uchovává název, označení zakázky, zadavatele a text nabídky. Pokud vyplníte i část zakázky, uloží se také. Starší verze Tendru zálohu s částí neotevřou.</li>
    <li>Příště otevřete <strong>Nová nabídka → Začít ruční nabídku → Vybrat zálohu JSON</strong>. Vyberte vlastní soubor. Do prázdného editoru ho načtete tlačítkem <strong>Otevřít návrh ze souboru</strong>.</li>
    <li>Pokud už máte něco rozepsáno, tlačítko <strong>Nahradit návrh ze souboru</strong> <strong>nahradí celý návrh</strong>, nesloučí ho. Záloha bez části vyprázdní i dříve vyplněnou část. Nejdříve stáhněte zálohu stávajícího textu. Pokud si nejste jistí, zvolte <strong>Zrušit načtení</strong>.</li>
   </ol>
   <p><strong>Záloha není šifrovaná.</strong> Obsahuje čitelný text. Chraňte ji stejně jako původní dokument. Tendr ji při obnově neodesílá na server. Pokud soubor nejde otevřít, ověřte, že jde o vlastní nepozměněnou zálohu JSON z Tendru (limit 320 KiB), ne přejmenovaný Word.</p>
  </details>
  <details name="dns-file-format">
   <summary><Download size={19} aria-hidden="true"/><span><strong>Předat pracovní text ke kontrole</strong><small>Export Word (DOCX)</small></span><ChevronDown size={17} aria-hidden="true"/></summary>
   <p>Použijte <strong>Připravit Word ke stažení</strong> a pak <strong>Stáhnout pracovní návrh ve Wordu</strong>. Ověřte stažení. DOCX otevřete ve Wordu, ale do ručního editoru ho nenačtete. Chcete-li pokračovat v Tendru, stáhněte i JSON.</p>
  </details>
  <details name="dns-file-format">
   <summary><FileText size={19} aria-hidden="true"/><span><strong>Najít návrh v účtu</strong><small>Uložení návrhu ze zakázky v NEN</small></span><ChevronDown size={17} aria-hidden="true"/></summary>
   <p>U pracovní nabídky vytvořené z NEN zvolte <strong>Uložit nabídku</strong>. Pak ji najdete v účtu v části <strong>Moje nabídky</strong>. Stažení JSON nebo DOCX z ručního editoru nic do účtu neuloží.</p>
  </details>
  <details name="dns-file-format">
   <summary><Send size={19} aria-hidden="true"/><span><strong>Připravit skutečné podání</strong><small>Originály zadavatele a předepsaný nástroj</small></span><ChevronDown size={17} aria-hidden="true"/></summary>
   <p>Tendr za vás nabídku nepodá. Ověřte poslední výzvu, přeneste schválené údaje do požadovaných originálů a zajistěte podpis a podání předepsaným způsobem. Samotný JSON, pracovní Word ani stav „Uloženo“ v účtu nejsou podaná nabídka.</p>
  </details>
 </div>;
}
