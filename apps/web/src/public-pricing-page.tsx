import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { analysisCreditPriceMinor, singleOfferPriceMinor } from '@tendr/schemas';
import './public-pricing-page.css';

const money = new Intl.NumberFormat('cs-CZ', {
  style: 'currency', currency: 'CZK', maximumFractionDigits: 0,
});
const creditPrice = money.format(analysisCreditPriceMinor / 100);
const assistedPrice = money.format(singleOfferPriceMinor / 100);

const questions = [
  ['Co je zdarma a co potřebuje účet?', 'Historickou ukázku můžete upravit a stáhnout ve Wordu bez účtu. Po přihlášení můžete vlastní nabídku rozepsat ručně a stáhnout ji ve Wordu nebo JSON bez kreditu. Ruční rozpracování se samo neukládá. Registrací získáte jeden kredit na analýzu.'],
  ['Co když některé podklady v NEN chybí?', 'Analýza vychází z podkladů, které jsou z NEN dostupné. Úplnost podkladů není zaručena. Chybějící přílohy a pozdější změny si ověřte u zadavatele; výsledek je pracovní podklad.'],
  ['Strhne se mi po odeslání poptávky platba?', 'Ne. Poptávka není online platba. Odesláním se vám částka nestrhne a kredit ani asistovaná služba se automaticky neaktivují. Rozsah a termín asistence potvrdíme po domluvě.'],
  ['Kdo nabídku zkontroluje a podá?', 'Nabídku, ceny, přílohy a aktuální pokyny zadavatele před podáním zkontrolujete vy. Tendr.ai nabídku automaticky neodesílá.'],
] as const;

export function PublicPricingPage() {
  return <main className="tendr-public-pricing" id="obsah" tabIndex={-1}>
    <header className="tendr-public-pricing__intro">
      <p className="tendr-public-pricing__label">Tendr.ai · Ceník</p>
      <h1>Ceník přípravy nabídky</h1>
      <p>Začněte ukázkou bez účtu. Pro vlastní zakázku můžete pracovat ručně, využít kredit na analýzu podkladů z NEN nebo poptat přípravu s asistencí.</p>
    </header>

    <section aria-labelledby="public-pricing-options">
      <h2 id="public-pricing-options">Co můžete využít</h2>
      <div className="tendr-public-pricing__options">
        <article className="tendr-public-pricing__card">
          <h3>Historická ukázka</h3>
          <p className="tendr-public-pricing__price">Zdarma</p>
          <p>Bez účtu. Upravíte pracovní návrh a stáhnete upravitelný Word. Ukázka není určena k podání.</p>
          <Link className="tendr-public-pricing__action" to="/ukazka-nabidky">Upravit ukázku a stáhnout Word <ArrowRight size={17} aria-hidden="true" /></Link>
        </article>
        <article className="tendr-public-pricing__card">
          <h3>Vlastní nabídka</h3>
          <p className="tendr-public-pricing__price">Ručně bez kreditu</p>
          <p>Po přihlášení můžete návrh rozepsat ručně a stáhnout ve Wordu nebo JSON. Ruční rozpracování se samo neukládá.</p>
          <Link className="tendr-public-pricing__action" to="/app/nova">Začít vlastní nabídku <ArrowRight size={17} aria-hidden="true" /></Link>
        </article>
        <article className="tendr-public-pricing__card">
          <h3>Analýza podkladů z NEN</h3>
          <p className="tendr-public-pricing__price">{creditPrice}<small> / další kredit</small></p>
          <p>Jeden kredit dostanete při registraci zdarma. Jeden kredit je na jednu analýzu dostupných podkladů. Další kredit můžete poptat po přihlášení, bez online platby.</p>
          <Link className="tendr-public-pricing__action" to="/#analyza">Prohlédnout analýzu z NEN <ArrowRight size={17} aria-hidden="true" /></Link>
        </article>
        <article className="tendr-public-pricing__card tendr-public-pricing__card--assisted">
          <h3>Příprava s asistencí</h3>
          <p className="tendr-public-pricing__price">{assistedPrice}<small> jednorázově</small></p>
          <p>Pro jednu vlastní zakázku. Rozsah a termín přípravy potvrdíme po domluvě.</p>
          <Link className="tendr-public-pricing__action tendr-public-pricing__action--primary" to="/#pricing" aria-describedby="public-pricing-inquiry-note">Pokračovat k poptávce <ArrowRight size={17} aria-hidden="true" /></Link>
          <p className="tendr-public-pricing__note" id="public-pricing-inquiry-note">Teď nic neodesíláte. Odesláním vznikne poptávka bez platby.</p>
        </article>
      </div>
    </section>

    <section className="tendr-public-pricing__faq" aria-labelledby="public-pricing-faq">
      <h2 id="public-pricing-faq">Časté dotazy</h2>
      {questions.map(([question, answer]) => <details key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}
    </section>
  </main>;
}
