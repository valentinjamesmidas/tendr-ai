import {
  ArrowDown, ArrowRight, ArrowUpRight, ClipboardCheck, FileSearch, FileText, HeartPulse, ShieldCheck,
} from 'lucide-react';
import type { NenAnalysis, PlanSelection } from '@tendr/schemas';
import civicBuilding from './assets/civic-building.webp';
import { BenefitsWheel, SpecialistsWheel } from './landing-wheels';
import { NenIntake } from './nen-analysis';
import { PricingSection } from './pricing-section';
import './landing.css';

interface LandingProps {
  price: string;
  onCreateOffer: (report: NenAnalysis) => void;
  onSelectPlan: (selection: PlanSelection) => void;
  onOpenExample: () => void;
  onOpenAnalysisExample: (reference: string) => void;
  exampleReport?: NenAnalysis | null;
  exampleError?: string;
  onCloseExample?: () => void;
  onOpenAccount: () => void;
  onBuyCredit: () => void;
  onAnalysisFinished: () => void;
}

const savedAnalysisExamples = [
  {
    reference: 'N006/26/V00015697',
    title: 'Externí evaluace pro projekt Obec pro všechny',
    kind: 'Evaluace projektu',
    icon: ClipboardCheck,
  },
  {
    reference: 'N006/26/V00034418',
    title: 'Očkování proti virové hepatitidě A',
    kind: 'Zdravotní služby',
    icon: HeartPulse,
  },
];

export function Landing({
  price, onCreateOffer, onSelectPlan, onOpenAnalysisExample, exampleReport, exampleError, onCloseExample,
  onOpenExample, onOpenAccount, onBuyCredit, onAnalysisFinished,
}: LandingProps) {
  return <main className="landing">
    <section className="landing-hero landing-container">
      <div className="landing-intro">
        <p className="landing-kicker">Pro dodavatele veřejných zakázek</p>
        <h1>Nabídka na klíč.<br className="hero-break"/> Stačí číslo NEN.</h1>
        <p>Zadejte číslo veřejné zakázky. Z dostupných podkladů získáte přehled požadavků, rizik a kroků před podáním.</p>
        <div className="hero-actions">
          <a className="primary" href="#analyza">Vytvořit nabídku <ArrowRight size={18}/></a>
          <a className="quiet-link" href="#postup">Jak to funguje <ArrowDown size={15}/></a>
        </div>
        <p className="hero-price"><strong>{price} za nabídku</strong><span>Bez provize z výhry</span></p>
      </div>
      <figure className="hero-visual">
        <img src={civicBuilding} width="1536" height="1024" alt="" fetchPriority="high"/>
        <button type="button" className="hero-package" aria-label="Otevřít ukázkovou nabídku ze skutečné zakázky" onClick={onOpenExample}>
          <span className="hero-package-head">
            <span className="hero-package-icon"><FileText size={21}/></span>
            <span><strong>Ukázka nabídky</strong><span>Skutečná zakázka z NEN</span></span>
            <ArrowUpRight size={20} className="package-arrow"/>
          </span>
          <span className="hero-package-list">
            <span><ClipboardCheck size={17}/> Požadavky a jejich zdroje</span>
            <span><ShieldCheck size={17}/> Rizika podle priority</span>
            <span><FileText size={17}/> Podklady pro pracovní návrh</span>
          </span>
        </button>
      </figure>
    </section>

    <BenefitsWheel/>

    <section className="nen-section landing-container" id="analyza">
      <h2>Analýza podle čísla NEN</h2>
      <p>Zadávejte jen číslo zakázky. Výsledek ukáže, které veřejné přílohy byly dostupné a které bude ještě potřeba ověřit.</p>
      <NenIntake
        onCreateOffer={onCreateOffer} onOpenAccount={onOpenAccount} onOpenPricing={onBuyCredit}
        onAnalysisFinished={onAnalysisFinished} exampleReport={exampleReport} onCloseExample={onCloseExample}
      />
    </section>

    <section className="landing-container real-example" id="ukazka-nabidky" aria-labelledby="real-example-title">
      <div className="real-example-info">
        <span className="real-example-icon"><FileSearch size={24} aria-hidden="true"/></span>
        <div>
          <p className="real-example-kicker">Ukázka na skutečné zakázce</p>
          <h2 id="real-example-title">Externí evaluace pro projekt Obec pro všechny</h2>
          <p className="real-example-meta"><span className="mono">N006/26/V00015697</span><span>Ministerstvo pro místní rozvoj</span></p>
        </div>
      </div>
      <button className="primary" type="button" onClick={onOpenExample}>Otevřít ukázkovou nabídku <ArrowRight size={18} aria-hidden="true"/></button>
    </section>

    <section className="saved-analysis-section landing-container" id="ukazky" aria-labelledby="saved-analysis-title">
      <div className="saved-analysis-heading">
        <h2 id="saved-analysis-title">Analýzy skutečných zakázek</h2>
        <p>Prohlédněte si uložená zjištění a citace z veřejných podkladů NEN.</p>
      </div>
      {exampleError&&<p role="alert" className="error">{exampleError}</p>}
      <div className="saved-analysis-list">
        {savedAnalysisExamples.map(({ reference, title, kind, icon: Icon }) =>
          <button key={reference} type="button" className="saved-analysis-card" onClick={() => onOpenAnalysisExample(reference)}>
            <span className="saved-analysis-card-top">
              <span className="saved-analysis-icon"><Icon size={23} aria-hidden="true"/></span>
              <span>{kind}</span>
              <ArrowUpRight size={21} className="card-arrow" aria-hidden="true"/>
            </span>
            <span className="mono saved-analysis-reference">{reference}</span>
            <strong>{title}</strong>
            <span className="saved-analysis-card-action">Otevřít uloženou analýzu <ArrowRight size={16} aria-hidden="true"/></span>
          </button>,
        )}
      </div>
    </section>

    <SpecialistsWheel/>

    <PricingSection singlePrice={price} onSelectPlan={onSelectPlan} onOpenAccount={onOpenAccount} onBuyCredit={onBuyCredit}/>

    <section className="landing-container landing-faq" id="faq">
      <details>
        <summary>Co když některý soubor chybí nebo je nečitelný?</summary>
        <p>Výsledek označí nezpracované soubory a úseky. Neúplné podklady i rozporné požadavky najdete mezi body k ověření před podáním.</p>
      </details>
      <details>
        <summary>Podá tendr.ai nabídku za mě?</summary>
        <p>V aplikaci připravíte pracovní návrh. Cenu, oprávnění k podpisu a doklady ověříte před odesláním ve veřejném systému.</p>
      </details>
      <details>
        <summary>Jak fungují kredity?</summary>
        <p>Jeden kredit pokryje jednu analýzu zakázky. První kredit získáte registrací. Další můžete dokoupit samostatně nebo je získat v tarifu.</p>
      </details>
    </section>
  </main>;
}
