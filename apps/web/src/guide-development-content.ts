import metadata from './guides-meta.json';
import type {Guide} from './guides-content';

export const developmentSlug='jak-pripravit-nabidku-na-vyvoj-softwaru';
const pdf='https://zakazky.muni.cz/document_154213/b2cfd8f23cad48b96ec286d7cfd3c873-1-1-zadavaci-dokumentace-pdf';
const form='https://zakazky.muni.cz/document_154215/ce91b25c19db2fd926f410d2c4491876-1-4-formular-nabidky-docx';
const contract='https://zakazky.muni.cz/document_154214/84aed95a9a1df5edc5922034b898490c-1-3-ramcova-smlouva-o-poskytovani-programatorskych-sluzeb-docx';

export const developmentGuide:Guide={
 slug:developmentSlug,shortTitle:'Nabídka na vývoj softwaru',category:'Vývoj a servis',duration:'7 minut',
 title:metadata.pages['/pruvodce/jak-pripravit-nabidku-na-vyvoj-softwaru'].title,
 summary:metadata.pages['/pruvodce/jak-pripravit-nabidku-na-vyvoj-softwaru'].description,
 intro:'Jak oddělit hodinovou sazbu od rámce smlouvy, reference firmy od zkušeností konkrétních lidí a pracovní Word od povinného formuláře. Ukážeme si to na zadané zakázce LF MU P26V00000326 z E-ZAK. Jde o archivní příklad, ne výzvu k podání.',
 sections:[
  {id:'vyvoj-cena',title:'Hodinová sazba není obrat z rámce',paragraphs:[
   'Historická výzva požadovala pevnou sazbu v Kč bez DPH za člověkohodinu. Sazba nad 900 Kč/h nesplnila podmínky a cena tvořila 60 % hodnocení. Limit rámcové smlouvy 1,9 mil. Kč bez DPH není soutěžená jednotka ani garantovaný obrat: plnění vycházelo z objednávek a skutečně poskytnutých služeb.',
   'Před vlastní nabídkou spočítejte náklad včetně kapacity na servis a zastupitelnost. Pokud potřebná sazba přesahuje strop konkrétní výzvy, řešte skutečný plán plnění nebo rozhodněte, že nepodáte. Neschovávejte chybějící náklady za celý rámec.',
  ]},
  {id:'vyvoj-formular',title:'Otevřete původní formulář dřív než Word',paragraphs:[
   'V tomto případě zadání odkazovalo na originální DOCX formulář s omezenými úpravami a vyznačenými poli. Do originálu přenášejte jen schválené údaje. Vlastní DOCX ani export z Tendru jej nenahrazuje.',
   'Historická výzva nevyžadovala přiložit návrh smlouvy k nabídce. Její závazky přesto patří do kontroly ceny a kapacity. U nové výzvy si ověřte, co se skutečně přikládá.',
  ]},
  {id:'vyvoj-reference',title:'Reference firmy, zkušenost osoby a body navíc',paragraphs:[
   'Formulář rozlišoval nejméně jednu odpovídající firemní referenci na vývoj webové aplikace ve vzdělávání za alespoň 500 000 Kč bez DPH a vlastní odpovídající zkušenost každého člena týmu za alespoň 300 000 Kč bez DPH. U obou se kontrolovalo požadované pětileté období; u lidí navíc nejméně pět let praxe v návrhu a vývoji webových aplikací a životopis.',
   'Ke každé uváděné zkušenosti přiřaďte skutečného člověka, jeho roli, období, plnění a ověřitelný podklad. Povinnou kvalifikaci nepleťte s body navíc za doložené specializace. Nepřidávejte nepravdivé údaje ani cizí životopisy.',
  ]},
  {id:'vyvoj-prenos-reference',title:'Můžu stejnou referenci použít u jiného zadavatele?',paragraphs:[
   'Přenést můžete fakta o projektu, ne závěr o kvalifikaci. Podmínky ukazují dvě ukončené zakázky: LF MU P26V00000326 a ÚZSVM N006/26/V00017454. Příklady níže jsou smyšlené a neposuzují žádného skutečného dodavatele ani člena týmu.',
   'LF MU u firmy požadovala návrh a vývoj výukové webové platformy za nejméně 500 000 Kč bez DPH za pět let před zahájením řízení. Zvlášť každý člen týmu dokládal vlastní zkušenost s návrhem a vývojem webových aplikací za nejméně 300 000 Kč bez DPH ve stejném období, alespoň pět let relevantní praxe a životopis; platily i další podmínky formuláře.',
   'ÚZSVM požadoval alespoň jednu referenci za tři roky před zahájením řízení za 800 000 Kč bez DPH nebo více, která společně pokrývala servisní podporu informačního systému, rozvoj nových funkcí, operativní aktualizace systému či zavádění oprav i testování nových funkcí a aktualizací. U běžící smlouvy se v tomto případě posuzoval už dodaný rozsah, nikoli budoucí příslib.',
  ]},
  {id:'vyvoj-mesice',title:'Nepočítejte překrývající se měsíce dvakrát',paragraphs:[
   'U historických specializací se překrývající se měsíce nesčítaly. Níže je jednoduchý model pro jednu smyšlenou osobu a jeden rok. Výsledek neověřuje důkazy, nezapočítává jiné členy týmu a neurčuje body ani šanci na výhru.',
  ]},
  {id:'vyvoj-servis',title:'Rozepište servis na tři samostatné závazky',paragraphs:[
   'Oddělte zaevidování požadavku, řešení kritické chyby a řešení běžné chyby. U každé lhůty zaznamenejte počátek, jednotku, zastupitelnost a skutečné provozní pokrytí. Hodiny nepřevádějte odhadem na pracovní dny.',
   'Podmínky historické výzvy zahrnovaly i evidenci práce, přístup zadavatele ke stavu a výkazům a aktualizaci nejméně týdně. Ověřte konkrétní provozní možnost, ne jen název nástroje.',
  ]},
  {id:'vyvoj-predani',title:'Přeneste ověřené údaje a zkontrolujte přílohy',paragraphs:[
   'V pracovním prostoru Tendru můžete pro zakázku mimo NEN napsat ruční návrh. Místní nešifrovaná záloha JSON slouží k pokračování; Word ke kontrole textu. Tendr zde neimportuje E-ZAK a neověřuje kvalifikaci.',
   'Před podáním zkontrolujte aktuální originál a jeho přílohy. Z historických dokumentů nekopírujte osobní údaje ani podpisy. Nabídku zkontrolujete, podepíšete a podáte předepsaným způsobem sami.',
  ]},
 ],
 sources:[
  {label:'E-ZAK MU: zadaná zakázka P26V00000326',href:'https://zakazky.muni.cz/contract_display_8323.html'},
  {label:'Zadávací dokumentace: cena a struktura nabídky, s. 3–4',href:pdf+'#page=3'},
  {label:'Zadávací dokumentace: hodnocení odborné praxe, s. 4–6',href:pdf+'#page=4'},
  {label:'Zadávací dokumentace: hodnocení servisních lhůt, s. 6–7',href:pdf+'#page=6'},
  {label:'Zadávací dokumentace: evidence práce, kvalifikace a podání, s. 8–9',href:pdf+'#page=8'},
  {label:'Původní chráněný formulář: cena § 3 a kvalifikace § 4 (DOCX)',href:form},
  {label:'Původní návrh rámcové smlouvy (DOCX)',href:contract},
  {label:'NEN ÚZSVM: archivovaná zakázka N006/26/V00017454',href:'https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00017454'},
 ],
};
