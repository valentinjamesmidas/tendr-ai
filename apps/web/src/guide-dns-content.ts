import metadata from './guides-meta.json';
import type {Guide} from './guides-content';

export const dnsSlug='jak-pripravit-nabidku-na-software-v-dns';
const archive='https://ezak.karvina.cz/contract_display_1991.html';
export const dnsPdf='https://ezak.karvina.cz/document_12600/ebe33f83b39ca82c233c6e8f2c3c2fd9-vyzva-pdf';
const category='https://ezak.karvina.cz/dnscategory_display_17.html';
export const dnsContrast='https://ezak.karvina.cz/contract_display_2488.html';

export const dnsGuide:Guide={
 slug:dnsSlug,shortTitle:'Softwarová nabídka v DNS',category:'Licence a software',duration:'6 minut',
 title:metadata.pages['/pruvodce/jak-pripravit-nabidku-na-software-v-dns'].title,
 summary:metadata.pages['/pruvodce/jak-pripravit-nabidku-na-software-v-dns'].description,
 intro:'Dynamický nákupní systém (DNS) a konkrétní výzva jsou dvě různé věci. Než naceníte licence nebo obnovu podpory, ověřte přístup k aktuální výzvě, použijte její originální formulář a zjistěte, kdo a jak může nabídku podepsat.',
 sections:[
  {id:'dns-vstup',title:'Ověřte kategorii a přístup ke konkrétní výzvě',paragraphs:[
   'Samotná registrace na profilu ani otevření historického záznamu nepotvrzují zařazení do správné kategorie nebo možnost podat nabídku. Nepoužívejte původní žádost o zařazení místo formulářů nové dílčí zakázky.',
   'U vlastní zakázky zkontrolujte aktuální pozvánku, lhůtu a změny. Najděte originál a určete oprávněnou osobu. Pokud jedná zmocněnec, ověřte, kdy a jak doložit plnou moc.',
  ]},
  {id:'dns-overeni',title:'Tři kontroly před začátkem přípravy',paragraphs:['Vyhodnocení níže přebírá jen vaše odpovědi. Nenahrazuje aktuální výzvu, kontrolu kvalifikace, ceny, úplnosti nebo podpisu.']},
  {id:'dns-archiv',title:'Archivní příklad: licence ESET v Karviné',paragraphs:[
   'P24V00000270 je zadaná zakázka. Lhůta 18. 11. 2024 v 09:00 uplynula. Tabulka slouží jen jako výukový příklad; starou výzvu ani formulář nepoužívejte k novému podání.',
   'Stejná kategorie neznamená stejné plnění. Tato výzva řešila tříleté licence ESET; pozdější historická výzva P26V00000054 řešila jeden rok podpory Veeam. Počet jednotek, období a formulář kontrolujte pokaždé znovu.',
  ]},
  {id:'dns-cena',title:'Odlište roční sazbu od celkové nabídkové ceny',paragraphs:[
   'Pokud výzva hodnotí celkovou cenu bez DPH, nepřenášejte do hodnoceného pole roční sazbu. Předpokládaná hodnota je odhad zadavatele; není to vaše cena ani bez kontroly dokumentace závazný cenový strop.',
   'Smyšlený výpočet: 100 000 Kč ročně × 3 plus 15 000 Kč jednorázově = 315 000 Kč bez DPH. Při zvolené modelové sazbě 21 % je DPH 66 150 Kč a celkem 381 150 Kč. Nejde o cenu, množství ani daňový režim skutečné zakázky nebo dodavatele.',
  ]},
  {id:'dns-soubory',title:'Jak zálohovat ruční nabídku a vrátit se k ní',paragraphs:[
   'Chcete pokračovat jindy, předat text ke kontrole, nebo připravit podání? Pro každý z těchto kroků použijte jiný typ souboru. Nabídka v ručním režimu se v účtu neukládá.',
  ]},
  {id:'dns-word',title:'Přeneste jen ověřené údaje do originálu',paragraphs:[
   'V pracovním prostoru otevřete Nová nabídka a zvolte Začít ruční nabídku. Nevkládejte E-ZAK do pole pro NEN. Vepište vlastní podklady a otevřené dotazy, připravte Word a ověřte jeho stažení. Ruční režim nečerpá kredit a neukládá rozpracovaný text do účtu.',
   'Do originálního formuláře přeneste pouze ověřené údaje. Nepřebírejte podpisy, účty ani osobní údaje z archivních dokumentů. Oddělte doklady k podání od kroků pouze pro vybraného dodavatele nebo pro plnění. Podpis a podání zajistíte v předepsaném nástroji sami.',
  ]},
 ],
 sources:[
  {label:'E-ZAK Karviná: archiv zakázky P24V00000270',href:archive},
  {label:'E-ZAK Karviná: archivní výzva ESET',href:dnsPdf},
  {label:'E-ZAK Karviná: dynamický nákupní systém pro ICT',href:'https://ezak.karvina.cz/dns_display_5.html'},
  {label:'E-ZAK Karviná: kategorie Software',href:category},
  {label:'E-ZAK Karviná: srovnávací archiv P26V00000054 (Veeam)',href:dnsContrast},
 ],
};
