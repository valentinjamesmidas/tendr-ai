import {lotsGuide} from './guide-lots-content';
import {ezakGuide} from './guide-ezak-content';
import {referenceReuseGuide} from './guide-reference-reuse-content';
import {supportPricingGuide} from './guide-support-pricing-content';
import {dualGuide} from './guide-dual-content';
import {fixedPriceGuide} from './guide-fixed-price-content';
import metadata from './guides-meta.json';
import {developmentGuide} from './guide-development-content';
import {dnsGuide} from './guide-dns-content';
import { pricingGuide } from './guide-pricing-content';
import { bidDecisionGuide } from './guide-bid-decision-content';

const nenSubmission = 'https://podpora.nipez.cz/cs/dodavatel/latest/podani-nabidky-predbezne-nabidky-zadosti-o-ucast';
const nenFaq = 'https://podpora.nipez.cz/cs/faq/latest/dodavatel';
const mmrGov = 'https://mmr.gov.cz/cs/ostatni/web/novinky/zakazky-gov-nabidky-do-verejnych-zakazek-nyni-poda';
const mmrPortal = 'https://portal-vz.cz/';
const officialLaw = 'https://e-sbirka.gov.cz/sb/2016/134';
const sampleEuropeanRecord = 'https://op.europa.eu/cs/web/public-procurement/procurement-details/-/procurement/57e068dd-5f08-4192-b55f-a8cfb86ffb66';
export const sampleNen = 'https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00015697';

type GuideSection = {
 id:string;
 title:string;
 paragraphs:string[];
 points?:string[];
};
export type Guide = {
 slug:string;
 shortTitle:string;
 title:string;
 summary:string;
 intro?:string;
 category:string;
 duration:string;
 sections:GuideSection[];
 sources:{label:string;href:string}[];
};

export const guides:Guide[] = [
 {
  slug:'jak-pripravit-nabidku-v-nen',
  shortTitle:'Příprava nabídky v NEN',
  title:metadata.pages['/pruvodce/jak-pripravit-nabidku-v-nen'].title,
  summary:metadata.pages['/pruvodce/jak-pripravit-nabidku-v-nen'].description,
  category:'Postup přípravy',
  duration:'5 minut',
  sections:[
   {
    id:'zadani',
    title:'Nejdřív si ujasněte, do čeho se hlásíte',
    paragraphs:[
     'Na detailu zakázky ověřte zadavatele, přesné číslo, stav řízení, část zakázky, termín a způsob podání. Titulek nestačí: otevřete vlastní zadávací dokumentaci, výzvu, návrh smlouvy a předepsané přílohy. Zapište si, které soubory jste zkontrolovali a v jaké verzi.',
     'Než začnete psát, ověřte tři věci: zvládnete plnění v daném termínu, umíte doložit požadovanou kvalifikaci a vychází ekonomika při podmínkách smlouvy? Pokud něco zůstává nejasné, určete, kdo to ověří a dokdy. U zásadní nejasnosti zvažte dotaz zadavateli postupem popsaným v konkrétním řízení.',
    ],
   },
   {
    id:'podklady',
    title:'Převeďte zadání na seznam konkrétních výstupů',
    paragraphs:[
     'Ke každému požadavku přiřaďte soubor nebo část nabídky, odpovědnou osobu a zdroj. Nemíchejte formální požadavky, hodnoticí kritéria a budoucí povinnosti ze smlouvy. Každá z těchto skupin ovlivní jinou část práce.',
     'U komerčního výpočtu nejprve potvrďte jednotky, množství a režim DPH. Pokud cena vstupuje do více souborů nebo do formuláře elektronického nástroje, zkontrolujte jejich shodu. U předepsaných šablon používejte aktuální podoby od zadavatele.',
    ],
    points:[
     'Kvalifikace: ke každému bodu přidělte konkrétní doklad nebo označte, že chybí.',
     'Technická nabídka: na hodnoticí kritéria odpovídejte v samostatných, dohledatelných částech.',
     'Přílohy: ověřte formát, verzi a požadovaný podpis u každého souboru zvlášť.',
    ],
   },
   {
    id:'zmeny',
    title:'Před dokončením zkontrolujte změny',
    paragraphs:[
     'Znovu otevřete detail zakázky. Porovnejte poslední vysvětlení a změny s podklady, podle kterých nabídku připravujete. Pokud se změnil formulář, lhůta nebo požadované plnění, označte dotčené části nabídky k nové kontrole.',
     'Nevycházejte jen z uloženého souboru nebo jedné citace v souhrnu. Pokud do zadání nemáte úplný přístup, evidujte to jako otevřený bod. Nečitelné či omezeně přístupné podklady vyžadují ruční dořešení.',
    ],
   },
   {
    id:'kanal-podani',
    title:'Zveřejněno v NEN neznamená podáváno přes NEN',
    paragraphs:[
     'Veřejný profil ukazuje, kde jsou dokumenty. Způsob podání hledejte v konkrétní výzvě, zadávací dokumentaci a následných vysvětleních. Obecné sdělení o rovnocennosti portálů samo neurčuje kanál konkrétní nabídky.',
     'Srovnejte dva doložené příklady. Cvičení popisuje jen uvedená znění dokumentů, nesleduje živý stav ani lhůty a nic nepodává.',
    ],
   },
   {
    id:'podani',
    title:'Podání je samostatný krok. Nechte si rezervu',
    paragraphs:[
     'Pokud se podává elektronicky přes NEN, ověřte, kdo má potřebnou roli a zda konkrétní řízení vyžaduje podpis nebo šifrování. U jiného kanálu postupujte podle platných pokynů zadavatele. Oficiální příručka NEN popisuje kontrolu příloh, vyplnění ceny a různé způsoby podání. Řiďte se stavem a požadavky své zakázky, ne zvyklostí z předchozího tendru.',
     'Těsně před podáním porovnejte seznam přiložených souborů se seznamem finálních výstupů. Po podání ověřte doručení způsobem odpovídajícím kanálu a uložte potvrzení, pokud je k dispozici. Rozpracovaný koncept ani pracovní export z přípravného nástroje nejsou podáním.',
    ],
   },
  ],
  sources:[
   {label:'NIPEZ: příručka dodavatele pro podání nabídky v NEN',href:nenSubmission},
   {label:'NIPEZ: otázky dodavatelů, včetně vysvětlení zadávací dokumentace',href:nenFaq},
   {label:'MMR: podání do vybraných řízení přes portál Zakázky GOV',href:mmrGov},
   {label:'e-Sbírka: zákon o zadávání veřejných zakázek',href:officialLaw},
  ],
 },
 {
  slug:'kontrolni-seznam-pred-podanim',
  shortTitle:'Kontrolní seznam před podáním',
  title:metadata.pages['/pruvodce/kontrolni-seznam-pred-podanim'].title,
  summary:metadata.pages['/pruvodce/kontrolni-seznam-pred-podanim'].description,
  category:'Checklist a šablona',
  duration:'5 minut',
  sections:[
   {
    id:'tabulka',
    title:'Každý řádek musí jít ověřit',
    paragraphs:[
     'Jedno políčko „nabídka je hotová“ vám neřekne, co se změnilo. U každého požadavku udržujte jednu krátkou větu, zdroj, doklad, vlastníka a stav. Zdroj pište tak, aby jej druhý člověk našel bez vyhledávání: název souboru, verze a stránka nebo oddíl.',
     'Rozlišujte „chybí“, „k ověření“ a „ověřeno“. Dokument je ověřený až tehdy, když jej někdo skutečně otevřel, porovnal se zdrojem a zkontroloval, že jde o verzi určenou k podání.',
    ],
   },
   {
    id:'skupiny',
    title:'Rozdělte checklist podle toho, kdo bod řeší',
    paragraphs:['Skupiny pomáhají rozdělit práci, nikoli odhadnout právní význam položek. Potřebujete-li rozhodnout o dopadu nesrovnalosti, vraťte se k zadání a případně zapojte odborníka.'],
    points:[
     'Podání a lhůta: přesný termín, správná část zakázky, určený nástroj a zodpovědná osoba.',
     'Kvalifikace a přílohy: předepsané formuláře, reference, oprávnění k podpisu či další podklady, pokud je zadavatel vyžaduje.',
     'Nabídková cena: shoda krycího listu, rozpisu a formuláře; jednotky a DPH podle pokynů k zakázce.',
     'Technický obsah a smlouva: věcná odpověď na zadání, hodnoticí kritéria a podmínky, které ovlivní plnění.',
    ],
   },
   {
    id:'kontrola',
    title:'Naplánujte dvojí kontrolu finálních souborů',
    paragraphs:[
     'Nechte jednoho člověka porovnat návrh s požadavky a druhého zkontrolovat pouze soubory, které se opravdu budou odesílat. Oba pracují se stejnou složkou finálních dokumentů. Soubor otevřete, nespoléhejte jen na jeho název.',
     'Pokud se cokoliv změní po kontrole, vraťte do otevřeného stavu jen dotčené položky a nechte je znovu potvrdit. Stejný postup použijte u nové verze vysvětlení, upraveného rozpočtu i změny osob v týmu.',
    ],
   },
   {
    id:'druhy-par-oci',
    title:'Druhý pár očí: správný cenový list nestačí',
    paragraphs:[
     'V ukončené zakázce ÚZSVM N006/26/V00017454 zadavatel opravil cenové listy a později zveřejnil nový návrh smlouvy. V tomto smyšleném předání cenový list odpovídá opravě, ale ve složce k podání zůstala stará smlouva.',
    ],
   },
   {
    id:'priklad',
    title:'Příklad: dva různé termíny, které nelze zaměnit',
    paragraphs:[
     'V archivované zakázce „Externí evaluace pro projekt Obec pro všechny“ rozlišuje ukázková analýza lhůtu podání z vysvětlení zadavatele a termín dokončení plnění ze smlouvy. První patří do kontrolního seznamu podání; druhý do harmonogramu práce po uzavření smlouvy.',
     'Ukázka pracuje se skutečnou zakázkou, nikoli s nabídkou skutečného dodavatele. Není to univerzální formulář ani aktuální výzva.',
    ],
   },
  ],
  sources:[
   {label:'NIPEZ: kontrola a odeslání elektronického podání v NEN',href:nenSubmission},
   {label:'MMR: Portál o veřejných zakázkách',href:mmrPortal},
   {label:'Úřad pro publikace EU: evidenční záznam ukázkové zakázky',href:sampleEuropeanRecord},
   {label:'e-Sbírka: zákon o zadávání veřejných zakázek',href:officialLaw},
  ],
 },
 {
  slug:'jak-zpracovat-zmeny-zadani-v-nen',
  shortTitle:'Změny zadání v NEN',
  title:metadata.pages['/pruvodce/jak-zpracovat-zmeny-zadani-v-nen'].title,
  summary:metadata.pages['/pruvodce/jak-zpracovat-zmeny-zadani-v-nen'].description,
  category:'Verze a změny zadání',
  duration:'5 minut',
  intro:'Zadavatel vydal vysvětlení. Změnilo se jen znění odpovědi, nebo i to, co musíte odevzdat? Než začnete přepisovat nabídku, zjistěte, které podklady teď platí. Pak každé důležité změně přiřaďte soubor, člověka a termín kontroly.',
  sections:[
   {
    id:'profil',
    title:'Začněte na profilu zakázky, ne v doručené poště',
    paragraphs:[
     'Podle čísla zakázky otevřete její detail v NEN. Zkontrolujte poslední lhůtu, zadávací dokumentaci, vysvětlení a evidenci uveřejnění. U postupů s omezeným přístupem pracujte i v autorizované části.',
     'E-mail berte jako upozornění. Nespoléhejte na něj jako na úplný seznam podkladů.',
    ],
   },
   {
    id:'verze',
    title:'Porovnejte dvě verze stejné přílohy',
    paragraphs:[
     'Stáhněte nově zveřejněné dokumenty zvlášť. Starou kopii si ponechte pro srovnání, ale vyřaďte ji z pracovní sady. Zapište číslo přílohy, datum zveřejnění a odkaz na originál.',
     'Dvě různá vysvětlení mohou pomoci zrekonstruovat posloupnost událostí; nejsou to ale dvě verze stejného dokumentu. U tabulek kontrolujte také vzorce, měnu, jednotky a listy, u PDF originální znění a umístění změny.',
    ],
   },
   {
    id:'ukoly',
    title:'Přepište úkoly, ne jen soubory',
    paragraphs:[
     'Novou lhůtu promítněte do kalendáře, včetně interní rezervy. Pokud se změnila cenová tabulka, znovu ověřte čísla v nabídce a přiložte správnou verzi.',
     'Pokud se změnil technický požadavek, vyznačte kapitolu nabídky a nechte ji potvrdit odpovědnou osobou. Nejasnost označte k ověření. Pokud je nutná otázka na zadavatele, použijte komunikační kanál stanovený pro danou zakázku.',
    ],
   },
   {
    id:'historicky-priklad',
    title:'Příklad: jedna změna, tři místa ke kontrole',
    paragraphs:[
     'U historické IT zakázky Ministerstva financí N006/26/V00004446 bylo vysvětlení č. 12 zveřejněno 22. května 2026 ve 14:02; dřívější zveřejnění z 13:51 bylo staženo. Dne 28. května následovalo vysvětlení č. 13. Vedle něj byl v samostatném záznamu zveřejněn aktualizovaný text zadávací dokumentace a příloha č. 1.7.',
     'Profil uvádí lhůtu 5. června 2026 v 10:00 a pozdější zrušení zakázky. Kdo by si přečetl jen vysvětlení a nestáhl aktualizované dokumenty, dál by pracoval se starou sadou. Jde o historický příklad, ne o aktivní příležitost.',
    ],
   },
   {
    id:'revize-cenoveho-listu',
    title:'Cvičení: změna v cenovém listu ÚZSVM',
    paragraphs:[
     'Na ukončené zakázce N006/26/V00017454 si vyzkoušejte výběr správné úřední přílohy. Nové sešity 3a a 3b vydal zadavatel se změnou č. 1; starý list nepoužívejte ani z něj netvořte vlastní kopii. Cvičení nic nevyplňuje ani nepodává.',
    ],
   },
   {
    id:'kontrola-listu-ceniku',
    title:'Zkontrolovat všechny požadované listy ceníku',
    paragraphs:[
     'Správná verze souboru ještě neznamená, že jsou zkontrolované všechny požadované listy. Zapište si podle pokynů zadavatele konkrétní revizi a název každého požadovaného listu. Samotná existence listu neříká, že se musí vyplnit.',
     'V tomto smyšleném příkladu má jeden sešit tři požadované listy. Začněte s již zkontrolovanou Podporou a doplňte kontrolu obou produktových skupin.',
    ],
   },
   {
    id:'evidence-zmen',
    title:'Zkopírujte si evidenci změn',
    paragraphs:[
     'Na každý dopad založte jeden řádek. Hotovo znamená, že je změna promítnutá v nabídce, někdo ji nezávisle zkontroloval a stará příloha není v sadě k podání.',
    ],
   },
  ],
  sources:[
   {label:'NIPEZ: záložky zadávacího postupu',href:'https://podpora.nipez.cz/cs/dodavatel/latest/zalozky-zadavaciho-postupu'},
   {label:'NIPEZ: žádost o vysvětlení zadávací dokumentace',href:'https://podpora.nipez.cz/cs/dodavatel/latest/zadost-o-vysvetleni-zadavaci-dokumentace-souteznich-podminek'},
   {label:'NEN: archivovaný profil zakázky Ministerstva financí',href:'https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00004446'},
   {label:'NEN: vysvětlení č. 12',href:'https://nen.nipez.cz/vestnik/detail-info/4435412734'},
   {label:'NEN: vysvětlení č. 13',href:'https://nen.nipez.cz/vestnik/detail-info/4456337614'},
   {label:'NEN: záznam o aktualizovaných dokumentech',href:'https://nen.nipez.cz/vestnik/detail-info/4456383549'},
   {label:'NEN: archiv ÚZSVM N006/26/V00017454',href:'https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00017454'},
  ],
 },
 pricingGuide,
 bidDecisionGuide,
 dnsGuide,
 developmentGuide,
 dualGuide,
 fixedPriceGuide,
 supportPricingGuide,
 referenceReuseGuide,
 ezakGuide,
 lotsGuide,
];
