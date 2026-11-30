import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import {
  ArrowRight, ArrowUpRight, BriefcaseBusiness, Calculator, Check, ClipboardCheck,
  FilePenLine, FileSearch, Flag, Layers3, ListChecks, Scale, UsersRound,
  type LucideIcon,
} from 'lucide-react';
import './landing-wheels.css';

interface WheelItem {
  label: string;
  title: string;
  description: string;
  icon: LucideIcon;
  points?: readonly string[];
  priceExample?: {
    rate: string;
    context: string;
    name: string;
    url: string;
  };
}

const benefits: readonly WheelItem[] = [
  {
    label: 'Podklady', icon: FileSearch, title: 'Podklady vyhledáme podle čísla NEN',
    description: 'Připravte si číslo zakázky. Tendr.ai načte dostupnou zadávací dokumentaci, přílohy a vysvětlení zadavatele.',
    points: ['ZIPy rozbalíme a zobrazíme jednotlivé soubory.', 'Nepřečtené skeny a neúplné podklady označíme k dočtení.'],
  },
  {
    label: 'Priority', icon: Flag, title: 'Včas najdete důvody možného vyřazení',
    description: 'Začněte nejdůležitějšími body. Filtrovat můžete lhůty, doklady ke kvalifikaci, povinné přílohy, hodnocení i smluvní rizika.',
    points: ['U zjištění vidíte dopad i doporučený další krok.', 'Úkoly si odškrtnete v pracovním seznamu analýzy.'],
  },
  {
    label: 'Zdroje', icon: ClipboardCheck, title: 'Závěr si ověříte v původní pasáži',
    description: 'U zjištění otevřete konkrétní citaci s názvem dokumentu a místem v textu. Důležité podmínky tak nemusíte v dokumentaci znovu hledat.',
    points: ['Samostatně vidíte podklady, které vyžadují ruční kontrolu.', 'Výstup můžete sdílet s kolegy ke kontrole.'],
  },
  {
    label: 'Nabídka', icon: FilePenLine, title: 'Z analýzy přejdete do návrhu nabídky',
    description: 'Vytvořte pracovní návrh se zjištěnými požadavky, kontrolním seznamem příloh a upozorněními. Doplňte údaje firmy, cenu a doklady.',
    points: ['Vycházíte z požadavků konkrétní zakázky.', 'Před podáním máte přehled, co ještě doplnit a ověřit.'],
  },
];

const specialists: readonly WheelItem[] = [
  {
    label: 'Rozpočtář', icon: Calculator, title: 'Rozpočtář',
    description: 'Tendr.ai dohledá, který výkaz výměr má být vyplněn, jak se má uvést cena a co je v rozpočtu povinné. Jednotkové ceny a pracnost posoudí rozpočtář.',
    priceExample: {
      rate: '700 Kč/h', context: 'Konzultace a úpravy rozpočtu. Ocenění výkazu výměr podle stejného ceníku od 9 000 Kč pro menší stavby.',
      name: 'Kalkulace Staveb', url: 'https://www.kalkulacestaveb.cz/cenik.html',
    },
  },
  {
    label: 'Advokát', icon: Scale, title: 'Advokát',
    description: 'Dostane přehled citovaných pokut, termínů a dalších podmínek k prověření. Ušetří čas při hledání ustanovení a může se věnovat právnímu posouzení.',
    priceExample: {
      rate: '2 000–3 500 Kč/h', context: 'Hodinová právní práce bez DPH. Kontrola smlouvy v témže ceníku začíná na 3 000 Kč bez DPH.',
      name: 'AK Václav Láska', url: 'https://www.ak-laska.cz/',
    },
  },
  {
    label: 'Administrativa', icon: ListChecks, title: 'Administrátor nabídky',
    description: 'Získá přehled povinných příloh, formulářů a termínů. Připravený seznam může použít při kompletaci podkladů i před závěrečnou kontrolou.',
    priceExample: {
      rate: '750 Kč/h', context: 'Administrativní práce na veřejné zakázce. Jednorázová příprava nabídky za účastníka v témže ceníku stojí 7 000–15 000 Kč.',
      name: 'Petronium', url: 'https://www.petrjakubicek.cz/cenik/',
    },
  },
  {
    label: 'Poradce', icon: UsersRound, title: 'Poradce pro veřejné zakázky',
    description: 'Při prvním posouzení vychází z přehledu kvalifikace, lhůt a kritérií hodnocení. Snáz určí, které podmínky potřebuje probrat s vaším týmem.',
    priceExample: {
      rate: '1 500–1 800 Kč/h', context: 'Poradenství ve veřejných zakázkách bez DPH. Sazba tohoto poskytovatele závisí na členství v SMS ČR.',
      name: 'SMS-služby', url: 'https://www.sms-sluzby.cz/cs/nabidka-sluzeb/verejne-zakazky/',
    },
  },
];

function Wheel({ items, label, center, centerIcon: CenterIcon }: {
  items: readonly WheelItem[];
  label: string;
  center: string;
  centerIcon: LucideIcon;
}) {
  const id = useId();
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const step = 360 / items.length;

  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown': next = (index + 1) % items.length; break;
      case 'ArrowLeft':
      case 'ArrowUp': next = (index + items.length - 1) % items.length; break;
      case 'Home': next = 0; break;
      case 'End': next = items.length - 1; break;
      default: return;
    }
    event.preventDefault();
    tabs.current[next]?.focus();
  }

  function selectSegment(event: MouseEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    if (Math.hypot(x, y) < bounds.width * .2) return;
    const angle = (Math.atan2(x, -y) * 180 / Math.PI + 360 + step / 2) % 360;
    setActive(Math.floor(angle / step));
  }

  return <div className="wheel-layout">
    <div className="wheel-dial" style={{ '--wheel-angle': `${active * step - step / 2}deg`, '--wheel-segment': `${step}deg` } as CSSProperties}>
      <div
        className="wheel-ring" aria-hidden="true" onClick={selectSegment}
        onPointerMove={(event) => { if (event.pointerType === 'mouse') selectSegment(event); }}
      />
      <div className="wheel-center" aria-hidden="true"><CenterIcon size={26}/><span>{center}</span></div>
      <div className="wheel-tabs" role="tablist" aria-label={label}>
        {items.map(({ label: tabLabel, icon: Icon }, index) => {
          const radians = index * step * Math.PI / 180;
          const position = { left: `${50 + 35 * Math.sin(radians)}%`, top: `${50 - 35 * Math.cos(radians)}%` };
          return <button
            key={tabLabel}
            ref={(element) => { tabs.current[index] = element; }}
            type="button"
            role="tab"
            className="wheel-tab"
            id={`${id}-tab-${index}`}
            style={position}
            aria-controls={`${id}-panel-${index}`}
            aria-selected={active === index}
            tabIndex={active === index ? 0 : -1}
            onPointerEnter={(event) => { if (event.pointerType === 'mouse') setActive(index); }}
            onFocus={() => setActive(index)}
            onClick={() => setActive(index)}
            onKeyDown={(event) => handleKey(event, index)}
          ><Icon size={23} aria-hidden="true"/><span>{tabLabel}</span></button>;
        })}
      </div>
    </div>
    <div className="wheel-panels">
      {items.map(({ label: tabLabel, icon: Icon, title, description, points, priceExample }, index) => <div
        className="wheel-detail"
        key={tabLabel}
        role="tabpanel"
        tabIndex={active === index ? 0 : -1}
        id={`${id}-panel-${index}`}
        aria-labelledby={`${id}-tab-${index}`}
        hidden={active !== index}
      >
        <span className="wheel-detail-icon"><Icon size={27} aria-hidden="true"/></span>
        <h3>{title}</h3>
        <p>{description}</p>
        {points && <ul className="wheel-points">
          {points.map((point) => <li key={point}><Check size={16} aria-hidden="true"/>{point}</li>)}
        </ul>}
        {priceExample && <div className="wheel-rate">
          <strong>{priceExample.rate}</strong>
          <p>{priceExample.context}</p>
          <a href={priceExample.url} target="_blank" rel="noreferrer">Zobrazit ceník · {priceExample.name} <ArrowUpRight size={15} aria-hidden="true"/></a>
        </div>}
      </div>)}
    </div>
  </div>;
}

export function BenefitsWheel() {
  return <section className="landing-wheel-section landing-wheel-dark" id="postup" aria-labelledby="benefits-title">
    <div className="landing-container">
      <div className="wheel-heading">
        <div><h2 id="benefits-title">Co vám tendr.ai usnadní</h2><p>Vyberte si oblast na kole.</p></div>
        <a className="wheel-heading-link" href="#analyza">Zanalyzovat zakázku <ArrowRight size={17} aria-hidden="true"/></a>
      </div>
      <Wheel items={benefits} label="Přínosy tendr.ai" center="Od NEN k nabídce" centerIcon={Layers3}/>
    </div>
  </section>;
}

export function SpecialistsWheel() {
  return <section className="landing-container landing-wheel-section landing-wheel-light" id="naklady" aria-labelledby="specialists-title">
    <div className="wheel-heading">
      <div><h2 id="specialists-title">Čí práci ušetříte</h2><p>Vyberte roli a porovnejte, co připraví tendr.ai a kolik stojí práce specialisty.</p></div>
    </div>
    <Wheel items={specialists} label="Role při přípravě nabídky" center="Příprava nabídky" centerIcon={BriefcaseBusiness}/>
    <p className="wheel-market-note">Příklady z českých veřejných ceníků ověřené v listopadu 2026. Cena i možná úspora času závisí na zadání a rozsahu práce.</p>
  </section>;
}
