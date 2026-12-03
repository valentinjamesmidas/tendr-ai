import { ArrowRight, ArrowUpRight, Check, ChevronDown, FilePenLine, FileSearch, ListChecks } from 'lucide-react';
import { Link } from 'react-router-dom';
import { publicOfferReference, publicOfferRequirements, publicOfferSources } from './public-offer-example-content';
import './offer-story.css';

const contractUpdate = publicOfferRequirements[2];
const updateSource = publicOfferSources[3];

export function OfferStory() {
  return <section className="offer-story site-width" id="postup" aria-labelledby="offer-story-title">
    <div className="story-intro">
      <span className="story-kicker">Jak vzniká nabídka</span>
      <h2 id="offer-story-title">Ze zadání k prvnímu návrhu. Bez prázdné stránky.</h2>
      <p>Tendr pomáhá třídit podklady a psát. Váš tým rozhoduje, co nabízí a co může doložit.</p>
    </div>
    <div className="story-flow">
      <div className="story-flow-heading"><span>Historická ukázka</span><strong>Státní pozemkový úřad · {publicOfferReference}</strong><span>Ukončená zakázka, ne k podání</span></div>
      <details name="offer-workflow" open>
        <summary><FileSearch size={20} aria-hidden="true"/><span><small>Krok 01</small><strong>Najděte požadavek ve zdroji</strong></span><ChevronDown size={18} aria-hidden="true"/></summary>
        <div className="story-step"><dl><div><dt>Požadavek</dt><dd>{contractUpdate.title}</dd></div><div><dt>Kde ho ověřit</dt><dd>{contractUpdate.location} · <a href={updateSource.href}>{updateSource.label} na profilu SPÚ <ArrowUpRight size={14} aria-hidden="true"/></a></dd></div></dl></div>
      </details>
      <details name="offer-workflow">
        <summary><FilePenLine size={20} aria-hidden="true"/><span><small>Krok 02</small><strong>Rozepište konkrétní úkol</strong></span><ChevronDown size={18} aria-hidden="true"/></summary>
        <div className="story-step"><dl><div><dt>Co udělat</dt><dd>{contractUpdate.action}</dd></div><div><dt>Co ještě chybí</dt><dd>{contractUpdate.gap}</dd></div></dl></div>
      </details>
      <details name="offer-workflow">
        <summary><ListChecks size={20} aria-hidden="true"/><span><small>Krok 03</small><strong>Zkontrolujte, co zůstává na vás</strong></span><ChevronDown size={18} aria-hidden="true"/></summary>
        <div className="story-step"><p>V ukázce nestačilo přepsat text: dodavatel potřeboval správnou verzi vzoru a schválení oprávněnou osobou. Stejně si zkontrolujte i vlastní nabídku.</p><Link to="/pruvodce/kontrolni-seznam-pred-podanim">Otevřít kontrolní seznam před podáním <ArrowRight size={15} aria-hidden="true"/></Link></div>
      </details>
    </div>
    <div className="story-boundary">
      <article><span><Check size={18} aria-hidden="true"/></span><h3>Co připravuje Tendr</h3><p>Pracovní text nabídky, seznam dokladů, dohledatelné zdroje a body k ověření.</p></article>
      <article><span><FilePenLine size={18} aria-hidden="true"/></span><h3>Co kontrolujete a podáváte vy</h3><p>Potvrdíte cenu, reference a způsobilost, doplníte formuláře zadavatele a nabídku podle pokynů podepíšete a podáte.</p></article>
    </div>
  </section>;
}
