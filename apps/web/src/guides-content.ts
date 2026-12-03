export const guidesPath = '/pruvodce';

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
type Guide = {
 slug:string;
 shortTitle:string;
 title:string;
 summary:string;
 category:string;
 duration:string;
 sections:GuideSection[];
 sources:{label:string;href:string}[];
};

export const guides:Guide[] = [
 {
  slug:'jak-pripravit-nabidku-v-nen',
  shortTitle:'Příprava nabídky v NEN',
  title:'Jak připravit nabídku do veřejné zakázky v NEN',
  summary:'Od dohledání podkladů přes sestavení nabídky až po kontrolu elektronického podání. Praktický postup pro dodavatele, kteří se chtějí vyhnout práci na poslední chvíli.',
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
    id:'podani',
    title:'Podání je samostatný krok. Nechte si rezervu',
    paragraphs:[
     'Předem si ověřte, kdo má v NEN roli potřebnou k podání a zda konkrétní řízení vyžaduje podpis či šifrování. Oficiální příručka NEN popisuje kontrolu příloh, vyplnění ceny a různé způsoby podání. Řiďte se stavem a požadavky své zakázky, ne zvyklostí z předchozího tendru.',
     'Těsně před podáním porovnejte seznam přiložených souborů se seznamem finálních výstupů. Po podání zkontrolujte stav v použitém nástroji a uložte potvrzení, pokud je k dispozici. Rozpracovaný koncept ani pracovní export z přípravného nástroje nejsou podáním.',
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
  title:'Kontrolní seznam nabídky: co zkontrolovat před podáním',
  summary:'Naučte se spojit zadávací požadavek s konkrétním dokumentem a osobou odpovědnou za jeho kontrolu. Součástí je kopírovatelná šablona i příklad ze skutečné zakázky.',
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
];
