import metadata from './guides-meta.json';
import type { Guide } from './guides-content';

export const pricingSlug='jak-nacenit-it-nabidku';
export const pricingSources=[
 {label:'NEN: archiv zakázky T-DOC',href:'https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00008919'},
 {label:'NEN: původní zadávací dokumentace T-DOC',href:'https://nen.nipez.cz/file?id=4226343417'},
 {label:'SPÚ: archiv zakázky na software pro řízení rizik',href:'https://zakazky.spucr.cz/contract_display_54707.html'},
 {label:'SPÚ: původní výzva',href:'https://zakazky.spucr.cz/document_download_322625.html'},
 {label:'SPÚ: upravený návrh smlouvy',href:'https://zakazky.spucr.cz/document_download_322628.html'},
 {label:'SPÚ: vysvětlení č. 4, dotaz 8',href:'https://zakazky.spucr.cz/contract_display_inbox_270720.html'},
] as const;

const page=metadata.pages['/pruvodce/jak-nacenit-it-nabidku'];
export const pricingGuide:Guide={
 slug:pricingSlug,shortTitle:'Nacenění IT zakázky',title:page.title,summary:page.description,
 category:'Cena a smlouva',duration:'7 minut',
 intro:'U IT nabídky nestačí spočítat, kolik stojí licence a nasazení. Cenu ovlivní školení, délka podpory, podmínky oprav a případné práce navíc. A i správná kalkulace se dá znehodnotit, když do krycího listu a do smlouvy zapíšete různá čísla. Tady je postup, jak to uhlídat.',
 sections:[
  {id:'hodnocena-cena',title:'Ujasněte si, co se skutečně hodnotí',paragraphs:[
   'Otevřete poslední výzvu, cenový formulář a návrh smlouvy. Zapište, které plnění se počítá do hodnocené ceny, kolik jednotek se má násobit a co je naceněné zvlášť. Nezaměňujte strop z výzvy za svou nabídkovou cenu ani předpokládanou hodnotu za automatický strop. Řiďte se přesným pravidlem konkrétní výzvy.',
   'Jednotky pojmenujte přesně: rok podpory není měsíc podpory a sazba není cena za celý objem. Do jednoho výpočtu nemíchejte částky bez DPH a částky s DPH.',
  ]},
  {id:'naklady-a-servis',title:'Převeďte závazky na konkrétní práci',paragraphs:[
   'Ke každému závazku napište: kdo ho plní, kolik zabere času a ze kterého místa v zadání vychází. Zvlášť naceňte zavedení, předání, licence, opakovaný servis a případný rozvoj.',
   'U podpory rozlišujte první reakci, poskytnutí náhradního řešení a definitivní odstranění vady. Pokud cena předpokládá přístup ke klientským datům, integraci nebo odpovědnost třetí strany, ověřte předpoklad místo toho, abyste neznámou položku nahradili nulou.',
  ]},
  {id:'scenare-ceny',title:'Spočítejte i obtížnější průběh',paragraphs:[
   'Částky níže jsou vymyšlené interní náklady, nikoli nabídka ani ceník skutečné firmy. Příspěvek je rozdíl mezi cenou a přímými náklady. Jeho podíl počítáme dělením cenou; nejde o čistý zisk.',
   'Pokud výsledek neprojde stropem nebo kapacitou, neskrývejte nesoulad mezi položkami: ověřte zadání, upravte skutečný plán plnění nebo rozhodněte, že nabídku nepodáte.',
  ]},
  {id:'shodne-formulare',title:'Přeneste jednu schválenou cenu do všech originálů',paragraphs:[
   'Připravte jeden zdroj čísel, potvrďte ho ve dvojici a teprve poté propisujte do originálních šablon. U každého cílového pole zkontrolujte měnu, DPH, zaokrouhlení a součet. U ceníku zkontrolujte, že hodnocený řádek zahrnuje správný počet jednotek.',
   'Pokud výzva říká, který dokument má v případě rozdílu přednost, není to výjimka ze shody. Je to důvod k další kontrole.',
  ]},
  {id:'historicke-ceny-it',title:'Dva příklady, opačný rozhodný údaj',paragraphs:[
   'U historického T-DOC měla při rozdílu přednost hodnota z přílohy č. 4, u historického případu SPÚ cena ze smlouvy. Nejde o univerzální pravidlo a žádná z těchto zakázek už není otevřená.',
  ]},
  {id:'cenova-sablona',title:'Stáhněte si pracovní šablonu',paragraphs:[
   'Ke každému řádku zaznamenejte množství a jednotku, náklad za jednotku, zahrnutí do hodnocení, zdroj a verzi, cílové pole originálu a kontrolující roli.',
  ],points:[
   'Schvalte náklady i kapacitu pro náročnější scénář.',
   'Při přenosu ověřte správný počet jednotek, režim DPH, desetinnou čárku, měnu a zaokrouhlení.',
   'Dohledatelně označte verzi každého souboru. Neznámá položka je „ověřit“. Nula je výslovně potvrzená hodnota.',
  ]},
 ],
 sources:[...pricingSources],
};
