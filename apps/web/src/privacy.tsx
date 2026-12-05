import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import './privacy.css';

export const privacyVersion = '2026-12-03';
export const privacyPath = '/ochrana-osobnich-udaju';
const businessRegistry = 'https://ares.gov.cz/ekonomicke-subjekty/res/17856361';

export function BillingDetails() {
 return <address className="billing-details" aria-label="Fakturační údaje">
  <strong>ALBET servis s.r.o.</strong>
  <span>Sadová 2447, 269 01 Rakovník</span>
  <a href={businessRegistry} target="_blank" rel="noreferrer">IČO 17856361 <ExternalLink size={12}/></a>
  <span>Městský soud v Praze, C 377899</span>
 </address>;
}

export function PrivacyNotice() {
 return <main className="privacy-page" id="obsah" tabIndex={-1}>
  <Link to="/" className="privacy-back"><ArrowLeft size={17}/> Zpět na tendr.ai</Link>
  <header><span className="privacy-icon"><ShieldCheck size={24}/></span><h1>Ochrana osobních údajů</h1><p>Aktualizováno 3. prosince 2026</p></header>
  <section><h2>Kdo údaje zpracovává</h2><p>Správcem služby tendr.ai je ALBET servis s.r.o. Práva a dotazy k údajům můžete uplatnit písemně na adrese správce.</p><BillingDetails/></section>
  <section><h2>Účet, analýzy a poptávky</h2>
   <p>Pro založení účtu a vyřízení objednávek zpracováváme jméno, e-mail, IČO a telefon. Součástí účtu jsou také záznamy o přihlášení, potvrzení seznámení s těmito informacemi a stav kreditů. Heslo ukládáme v podobě zabezpečeného otisku.</p>
   <p>Údaje používáme k poskytování služby a k vyřízení vaší poptávky. Pro zabezpečení přihlášení a omezení zneužívání služby používáme v nezbytném rozsahu technické údaje na základě oprávněného zájmu. Pokud jednáte za firmu, používáme vaše pracovní kontaktní údaje k jednání s touto firmou.</p>
   <p>Dokumenty veřejných zakázek zpracováváme při vyžádané analýze. Výsledný report a lokální pracovní návrh jsou dostupné v prohlížeči. Záznam o odečtu kreditu ukládáme k účtu.</p>
  </section>
  <section><h2>Kdo má k údajům přístup</h2><p>K údajům mají přístup pověření lidé provozovatele a poskytovatelé technické infrastruktury podle rozsahu jejich úlohy. Web, účty a analýzu provozuje infrastruktura Cloudflare. Databáze zákazníků je nastavena na jurisdikci EU.</p><p>Při aktivním propojení pošty údaje o odesílané zprávě a její přílohy předáváme vámi vybranému poskytovateli Google nebo Microsoft. Propojení můžete odpojit.</p></section>
  <section><h2>Uložené pracovní nabídky</h2><p>Pokud návrh výslovně uložíte, k vašemu účtu uložíme pracovní text, snímek analýzy a stav kontrolního seznamu. Údaje slouží k pokračování v přípravě nabídky. Uložený návrh můžete samostatně odstranit a je součástí exportu vašeho účtu. Nezadávejte hesla ani jiné údaje, které návrh nepotřebuje.</p></section>
  <section><h2>Uchování a cookies</h2><p>Účet, údaje o jeho využití a propojené poptávky uchováváme po dobu vedení účtu. Po potvrzeném smazání odstraníme účet, jeho přihlášení a propojené poptávky i uložené návrhy z aktivní databáze. Technické zálohy se řídí cyklem obnovy provozovatele infrastruktury. U samostatné poptávky slouží kontakt k jejímu vyřízení.</p><p>Pro přihlášení používáme nezbytnou relační cookie. Relace vyprší po sedmi dnech. Web nepoužívá reklamní ani analytické cookies.</p></section>
  <section><h2>Vaše práva</h2><p>V účtu si můžete stáhnout osobní údaje nebo účet smazat. O opravu, doplnění, omezení zpracování či vyřízení námitky můžete požádat správce na uvedené adrese. Můžete se také obrátit na Úřad pro ochranu osobních údajů.</p><a href="https://uoou.gov.cz/" target="_blank" rel="noreferrer">Úřad pro ochranu osobních údajů <ExternalLink size={14}/></a></section>
 </main>;
}
