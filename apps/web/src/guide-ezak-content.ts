import type {Guide} from './guides-content';
import metadata from './guides-meta.json';

export const ezakSlug='jak-pripravit-nabidku-v-e-zak';
const page=metadata.pages['/pruvodce/jak-pripravit-nabidku-v-e-zak'];

export const ezakGuide:Guide={
 slug:ezakSlug,
 shortTitle:'Nabídka z E-ZAK',
 title:page.title,
 summary:page.description,
 intro:'Máte zakázku na profilu E-ZAK? Připravte vlastní pracovní Word podle aktuálního zadání. Ukážeme si, jak udržet smlouvu, cenu a termín ve stejné revizi a co dělat, když některý podklad neotevřete.',
 category:'Postup přípravy',
 duration:'5 minut',
 sections:[
  {
   id:'ezak-start',title:'Oddělte profil, kanál podání a pracovní editor',
   paragraphs:[
    'Z detailu si zapište zadavatele, přesné označení zakázky, část, poslední ověřenou lhůtu a odkaz. Z aktuální výzvy a vysvětlení ověřte, kam a jak se nabídka podává. Předem ověřte přístup do určeného nástroje; nespoléhejte na to, že stačí účet v Tendru nebo že u jiného zadavatele je nastavení stejné.',
    'Tendr nepřebírá podklady z E-ZAK automaticky. V účtu otevřete Nová nabídka → Začít ruční nabídku. Označení E-ZAK můžete opsat do volitelného pole ručního návrhu, ne do pole pro analýzu zakázky z NEN. Ruční režim nečerpá kredit.',
   ],
  },
  {
   id:'ezak-verze',title:'Převezměte nejnovější přílohy jako jednu sadu',
   paragraphs:[
    'Otevřete nejen seznam příloh, ale i poslední vysvětlení. Zapište datum nebo jiné označení revize a u každého klíčového dokumentu původní odkaz a místo, z něhož vycházíte. Staré verze odložte mimo pracovní sadu. Stejný název souboru není důkaz stejného obsahu.',
    'V případu P26V00000118 zadavatel 23. 10. 2026 nahradil návrh smlouvy (PDF) i cenovou přílohu (XLSX). Upřesnil místo plnění a opravil požadovaná množství. Lhůta se posunula z 27. 10. na 5. 11. 2026, v obou případech v 9:00. Změnu tedy řeší odpovědný za technické plnění i kalkulant, ne jen člověk hlídající termín.',
   ],
   points:[
    'Technik porovná nové místo plnění s popisem instalace a harmonogramem.',
    'Kalkulant přepočte množství na upravené šabloně. V příkladu se celková cena dopočítává a zadavatel výslovně vyloučil ruční úpravu výsledkového listu.',
    'Koordinátor ověří nový termín a při přejímce zkontroluje verzi obou příloh, nikoli jen jejich názvy.',
   ],
  },
  {
   id:'ezak-mena-jednotka',title:'Vyměňte krycí list a zkontrolujte měnu i jednotku',
   paragraphs:[
    'V archivované zakázce SPCSS P19V00000059 byl v původním krycím listu údaj v Kč bez DPH. Zadávací dokumentace ale už od začátku požadovala EUR bez DPH za jednu jednotku. Vysvětlení z 24. 4. 2019 nahradilo celý krycí list č. 2. Profil pak uváděl lhůtu 3. 5. 2019 v 10:00. Zakázka je zadaná a nelze do ní podávat nabídky.',
    'Převezměte nový originál. Nenechte jen přepsat symbol Kč na EUR: kontrolujte i to, zda jde o cenu za jednu jednotku, nebo za objednaný objem. V tomto případu měl kalkulant potvrdit shodnou jednotkovou cenu v novém krycím listu a návrhu rámcové dohody. Platební podmínky řešily přepočet na Kč zvlášť, nikoli jako měnu hodnocení.',
   ],
  },
  {
   id:'ezak-stres',title:'Co když jedna nová příloha nejde otevřít?',
   paragraphs:[
    'V modelové situaci máte novou smlouvu, ale nová cenová příloha se neotevře. Neznamená to, že je nečitelná i na profilu. Zapište, co se nepodařilo otevřít, kdo se k originálu vrátí a kdy. Rozpracujte nezasažené části, ale cenu zatím neschvalujte.',
   ],
  },
  {
   id:'ezak-termin',title:'Stejná lhůta neznamená stejné nacenění',
   paragraphs:[
    'V řízení P26V00000142 se podle vysvětlení z 26. 11. 2026 lhůta nezměnila. Zadavatel zároveň potvrdil, že legislativní aktualizace nutné pro fungování stávajících podporovaných agend patří do paušálu, nikoli do fondu člověkodnů na práci podle potřeby. Ověřte v kalkulaci, zda jste stejnou práci nezapočítali do obou položek a zda paušál pokrývá očekávaný rozsah.',
   ],
  },
  {
   id:'ezak-word',title:'Sepište text, uložte jeho kopii a zkontrolujte originální formuláře',
   paragraphs:[
    'V ruční nabídce doplňte jen ověřené informace. Neuzavřené věci označte konkrétně, například „Novou verzi přílohy č. 3 musí kalkulant ověřit v originálu“; nenahrazujte je odhadem. Pracovní Word použijte pro text a kontrolu. Povinný krycí list, cenový sešit či smlouva zůstávají v předepsaném formátu zadavatele.',
    'Pokud budete pokračovat později, stáhněte si vlastní zálohu JSON a uložte ji bezpečně. Obsahuje nešifrovaný text. Ruční návrh se do účtu neukládá a po obnovení stránky se rozpracovaný text ztratí.',
    'Před podáním otevřete aktuální profil znovu, zkontrolujte předepsané soubory, případné požadavky na podpis a shodu ceny všude, kde ji uvádíte. Pracovní Word ani jeho stažení nejsou podáním; podání a potvrzení příjmu řešte v nástroji uvedeném v zadání.',
   ],
  },
 ],
 sources:[
  {label:'E-ZAK: profil zakázky P26V00000118 a upravené přílohy',href:'https://mfcr.ezak.cz/contract_display_4218.html'},
  {label:'P26V00000118: oficiální vysvětlení, strany 1–2 (PDF)',href:'https://mfcr.ezak.cz/document_45779/88a519e81913857850151870ac37c9b3-vysvetleni-zadavacich-podminek-i-pdf#page=1'},
  {label:'P26V00000142: oznámení o nezměněné lhůtě',href:'https://mfcr.ezak.cz/contract_display_inbox_29485.html'},
  {label:'P26V00000142: vysvětlení k paušálu, strana 1 (PDF)',href:'https://mfcr.ezak.cz/document_46107/9e675060f54bd299a5566b7539511f91-vysvetleni-zadavacich-podminek-i-_signed-pdf#page=1'},
  {label:'E-ZAK Ministerstva financí: manuály',href:'https://mfcr.ezak.cz/manual.html'},
 ],
};
