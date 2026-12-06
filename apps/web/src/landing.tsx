import {
  ArrowRight, ArrowUpRight, Check, ClipboardCheck, FilePenLine, FileText,
  HeartPulse, ListChecks, TriangleAlert,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { analysisCreditPriceMinor, type NenAnalysis } from '@tendr/schemas';
import { NenIntake } from './nen-analysis';
import { parseNenInput } from './nen-reference';
import { guidesPath } from './guides-route';
import { OfferStory } from './offer-story';
import './landing.css';

interface LandingProps {
  onCreateOffer: (report: NenAnalysis) => void;
  onSelectOffer: (reference: string) => void;
  onOpenExample: () => void;
  onOpenAnalysisExample: (reference: string) => void;
  exampleReport?: NenAnalysis | null;
  exampleError?: string;
  onCloseExample?: () => void;
  onOpenAccount: () => void;
  onBuyCredit: () => void;
  onAnalysisFinished: () => void;
}

const creditPrice = new Intl.NumberFormat('cs-CZ', {style:'currency',currency:'CZK',maximumFractionDigits:0}).format(analysisCreditPriceMinor / 100);

const examples = [
  { reference: 'N006/26/V00015697', title: 'Externí evaluace pro projekt Obec pro všechny', kind: 'Evaluace projektu', icon: ClipboardCheck },
  { reference: 'N006/26/V00034418', title: 'Očkování proti virové hepatitidě A', kind: 'Zdravotní služby', icon: HeartPulse },
];

function ProposalVisual({ onOpenExample }: { onOpenExample: () => void }) {
  return <figure className="proposal-visual" aria-label="Ilustrace pracovního návrhu nabídky">
    <div className="proposal-chrome" aria-hidden="true">
      <span className="proposal-window"><span/><span/><span/></span>
      <span><FilePenLine size={14}/> Příprava nabídky</span><span className="proposal-preview-badge">Ukázka</span>
    </div>
    <div className="proposal-canvas" aria-hidden="true">
      <div className="proposal-paper">
        <span className="proposal-paper-id">N006/26/V00015697</span>
        <strong>Pracovní<br/>nabídka</strong>
        <p>Externí evaluace projektu<br/>Obec pro všechny</p>
        <div className="proposal-paper-line"/>
        <div><b>01</b><span>Údaje dodavatele</span></div>
        <div><b>02</b><span>Rozsah a harmonogram</span></div>
        <div><b>03</b><span>Nabídková cena</span></div>
        <div><b>04</b><span>Doklady a podpis</span></div>
      </div>
      <div className="proposal-evidence">
        <span><ListChecks size={16}/> Podklady</span>
        <div><Check size={15}/><span><b>Citace ze zadání</b><small>Vysvětlení č. 1 · str. 3</small></span></div>
        <div><TriangleAlert size={15}/><span><b>Přílohy k ověření</b><small>Před podáním</small></span></div>
      </div>
    </div>
    <figcaption className="proposal-caption">
      <span>Skutečná zakázka · modelová nabídka</span>
      <button type="button" onClick={onOpenExample} aria-label="Prohlédnout ukázkovou nabídku ze skutečné zakázky">Prohlédnout <ArrowUpRight size={16} aria-hidden="true"/></button>
    </figcaption>
  </figure>;
}

export function Landing({
  onCreateOffer, onSelectOffer, onOpenAnalysisExample, exampleReport, exampleError,
  onCloseExample, onOpenExample, onOpenAccount, onBuyCredit, onAnalysisFinished,
}: LandingProps) {
  const { hash, key: navigationKey } = useLocation();
  const quoteHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (hash === '#pricing') quoteHeading.current?.focus({preventScroll:true});
  }, [hash, navigationKey]);
  const [quoteReference, setQuoteReference] = useState('');
  const [quoteError, setQuoteError] = useState(false);
  function requestQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseNenInput(quoteReference);
    if (!parsed.success) { setQuoteError(true); return; }
    setQuoteError(false);
    onSelectOffer(parsed.data);
  }
  const offerMode = hash !== '#analyza' && !exampleReport;
  return <main className="landing offer-led" id="obsah" tabIndex={-1}>
    <section className="offer-hero site-width" aria-labelledby="offer-hero-title">
      <div className="offer-intro">
        <h1 id="offer-hero-title">Nabídky do veřejných zakázek <em>s pomocí AI</em></h1>
        <p>Z podkladů v NEN připravíte upravitelný návrh nabídky a seznam dokladů. U každého doloženého požadavku vidíte zdroj a víte, co ještě doplnit.</p>
        <div className="offer-hero-actions">
          <Link className="primary" to="/#nabidka">Začít přípravu nabídky <ArrowRight size={18} aria-hidden="true"/></Link>
          <Link className="offer-text-action" to="/ukazka-nabidky">Vyzkoušet Word bez účtu <ArrowRight size={16} aria-hidden="true"/></Link>
        </div>
        <p className="offer-note">Pro české dodavatele. Návrh kontrolujete a podáváte vy.</p>
      </div>
      <ProposalVisual onOpenExample={onOpenExample}/>
    </section>

    <OfferStory/>

    <div className="offer-station">
      <div className="site-width">
        <span className="section-anchor" id="nabidka"/>
        <span className="section-anchor" id="analyza"/>
        <section className="offer-intake-section" aria-labelledby="offer-intake-title">
          <nav className="intake-modes" aria-label="Způsob práce">
            <Link aria-current={offerMode ? 'true' : undefined} to="/#nabidka"><FilePenLine size={17} aria-hidden="true"/> Příprava nabídky</Link>
            <Link aria-current={!offerMode ? 'true' : undefined} to="/#analyza" onClick={onCloseExample}>Samostatná analýza</Link>
          </nav>
          <h2 id="offer-intake-title">{offerMode ? 'Začněte vlastní nabídku' : 'Jen prověřit zakázku?'}</h2>
          <p>{offerMode ? 'Po zpracování veřejných podkladů se otevře pracovní návrh. První rozbor získáte po registraci zdarma.' : 'Získejte přehled požadavků, zdroje, lhůty a seznam toho, co ověřit před podáním.'}</p>
          <NenIntake offerMode={offerMode} onCreateOffer={onCreateOffer} onOpenAccount={onOpenAccount}
            onOpenPricing={onBuyCredit} onAnalysisFinished={onAnalysisFinished} exampleReport={exampleReport} onCloseExample={onCloseExample}/>
        </section>
      </div>
    </div>

    <section className="offer-sample site-width" id="ukazka-nabidky" aria-labelledby="offer-sample-title">
      <div className="offer-sample-cover" aria-hidden="true">
        <div><FileText size={28}/><span>UKÁZKOVÝ DOKUMENT</span></div>
        <strong>Nabídka<br/>k&nbsp;zakázce</strong>
        <span>P26V00002347 · SPÚ</span>
      </div>
      <div>
        <h2 id="offer-sample-title">Upravte ukázku a stáhněte si ji ve Wordu</h2>
        <p>Na skutečné ukončené zakázce Státního pozemkového úřadu uvidíte požadavky, původní zdroje, chybějící údaje a tři části pracovního návrhu. Úpravy nemusíte nikam nahrávat.</p>
        <Link className="primary" to="/ukazka-nabidky">Vyzkoušet ukázku s exportem DOCX <ArrowRight size={17} aria-hidden="true"/></Link>
        <p>Chcete vidět i formát hotového dokumentu? Otevřete odlišnou modelovou ukázku MMR. Dodavatel a ceny v ní jsou smyšlené.</p>
        <button className="secondary" type="button" onClick={onOpenExample}>Otevřít ukázkovou nabídku <ArrowUpRight size={17} aria-hidden="true"/></button>
      </div>
    </section>

    <section className="offer-pricing" id="pricing" aria-labelledby="offer-pricing-title">
      <div className="site-width offer-pricing-inner">
        <div><h2 id="offer-pricing-title" ref={quoteHeading} tabIndex={-1}>Příprava nabídky s asistencí</h2>
          <p>Rozsah a termín přípravy potvrdíme po domluvě. Formulář nezahajuje online platbu.</p>
        </div>
        <div className="price-action">
          <form onSubmit={requestQuote} className="offer-quote-form" noValidate>
            <label htmlFor="offer-quote-reference">Číslo NEN nebo odkaz pro poptávku</label>
            <input id="offer-quote-reference" value={quoteReference} onChange={event => { setQuoteReference(event.target.value); setQuoteError(false); }} placeholder="N006/26/V00015697" required maxLength={256} aria-invalid={quoteError || undefined} aria-describedby={quoteError ? 'offer-quote-next offer-quote-error' : 'offer-quote-next'}/>
            <p className="offer-quote-next" id="offer-quote-next">Teď poptávku ještě neodesíláte. K odeslání potřebujete účet.</p>
            {quoteError && <p id="offer-quote-error" role="alert">Zadejte platné číslo zakázky nebo odkaz z NEN.</p>}
            <button type="submit" className="primary" aria-describedby="offer-quote-next">Pokračovat k poptávce <ArrowRight size={17} aria-hidden="true"/></button>
          </form>
          <Link className="offer-quote-example" to="/ukazka-nabidky">Vyzkoušet upravitelnou ukázku bez účtu <ArrowRight size={16} aria-hidden="true"/></Link>
        </div>
      </div>
    </section>

    <section className="offer-analysis site-width" id="ukazky" aria-labelledby="offer-analysis-title">
      <div><h2 id="offer-analysis-title">Samostatná analýza zakázky</h2><p>Pokud se teprve rozhodujete, začněte rozborem. Po registraci máte jeden kredit zdarma; další za {creditPrice} na poptávku.</p>
        <Link className="offer-text-action" to="/#analyza">Přejít k analýze <ArrowRight size={17} aria-hidden="true"/></Link>
      </div>
      <div>
        {exampleError && <p role="alert" className="error">{exampleError}</p>}
        <ul className="offer-example-list">
          {examples.map(({reference, title, kind, icon: Icon}) => <li key={reference}><button type="button" onClick={() => onOpenAnalysisExample(reference)}>
            <Icon size={20} aria-hidden="true"/><span><small>{kind} · {reference}</small><strong>{title}</strong><span>Otevřít uloženou analýzu</span></span><ArrowUpRight size={17} aria-hidden="true"/>
          </button></li>)}
        </ul>
      </div>
    </section>

    <section className="offer-extras site-width" aria-labelledby="home-guide-title">
      <div><h2 id="home-guide-title">Když řešíte jen jeden krok</h2><p>Pomůcky můžete otevřít samostatně, i když ještě nemáte vlastní návrh.</p></div>
      <ul>
        <li><Link to="/nastroje">Všechny pracovní nástroje <ArrowRight size={17} aria-hidden="true"/></Link></li>
        <li><Link to="/porovnani-zmen">Porovnání změn <ArrowRight size={17} aria-hidden="true"/></Link></li>
        <li><Link to="/mapa-priloh">Sestavit vlastní mapu příloh <ArrowRight size={17} aria-hidden="true"/></Link></li>
        <li><Link to={guidesPath}>Otevřít průvodce <ArrowRight size={17} aria-hidden="true"/></Link></li>
      </ul>
    </section>

    <section className="offer-faq site-width" id="faq" aria-labelledby="offer-faq-title">
      <h2 id="offer-faq-title">Než začnete</h2>
      <div>
        <details><summary>Co dostanu z vlastní zakázky?</summary><p>Upravitelný pracovní návrh, checklist a dostupné zdrojové pasáže. Pracovní text lze upravit a stáhnout. Původní formuláře zadavatele doplníte samostatně; nabídku za vás nepodepíšeme ani nepodáme.</p></details>
        <details><summary>Co když některý soubor chybí nebo je nečitelný?</summary><p>Výstup označí nepřečtené podklady a body k ruční kontrole. Vždy zkontrolujte aktuální znění dokumentace a případná vysvětlení zadavatele.</p></details>
        <details><summary>Můžu si vyzkoušet úpravy bez vlastní zakázky?</summary><p>Ano. <Link to="/ukazka-nabidky">V ukázce z ukončené zakázky</Link> projdete zdroje, upravíte pracovní text a stáhnete DOCX. Změny v ukázce se neodesílají na server.</p></details>
        <details><summary>Jak se vrátím k rozepsané nabídce mimo NEN?</summary><p>V ruční nabídce stáhněte zálohu JSON a příště ji otevřete ve stejném editoru. Word je pro čtení a předání textu, ne pro obnovu. <Link to="/pruvodce/jak-pripravit-nabidku-na-software-v-dns">Projděte postup zálohy a obnovy.</Link></p></details>
        <details><summary>Stačí mi stáhnout návrh a odeslat ho?</summary><p>Ne. Ověřte aktuální verzi zadání, použijte předepsané přílohy a zkontrolujte cenu i podpis. <Link to="/pruvodce/kontrolni-seznam-pred-podanim">Před podáním projděte kontrolní seznam.</Link></p></details>
        <details><summary>Podá tendr.ai nabídku za mě?</summary><p>Ne. Nabídku zkontrolujete, doplníte, podepíšete a podáte předepsaným způsobem vy.</p></details>
      </div>
    </section>
  </main>;
}
