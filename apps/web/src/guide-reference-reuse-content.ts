import metadata from './guides-meta.json';
import type {Guide} from './guides-content';

export const lfmSource='https://zakazky.muni.cz/document_154215/ce91b25c19db2fd926f410d2c4491876-1-4-formular-nabidky-docx';
export const gfrSource='https://nen.nipez.cz/file?id=4845094352#page=4';
export const referenceReuseGuide:Guide={
 slug:'jak-znovu-pouzit-firemni-referenci',
 title:metadata.pages['/pruvodce/jak-znovu-pouzit-firemni-referenci'].title,
 summary:metadata.pages['/pruvodce/jak-znovu-pouzit-firemni-referenci'].description,
 shortTitle:'Opětovné použití reference',
 category:'Kvalifikace a doklady',
 duration:'5 minut',
 intro:'Přeneste ověřená fakta o projektu, ne staré prohlášení o splnění. Stejná práce může doložit vývoj platformy, ale ne servis nebo zkušenost konkrétního člověka.',
 sections:[
  {id:'reuse-fakta',title:'Oddělte plnění, doklad a požadavek',paragraphs:[
   'U každé reference uložte, kdo a co skutečně dodal, kdy a za kolik bez DPH. Oddělte relevantní část od celkové hodnoty smlouvy. Zaznamenejte doklad, revizi, přesné místo a vlastníka kontroly.',
   'Při další nabídce založte nové posouzení: aktuální formulář, rozhodné datum, časové okno, minimální hodnotu, druh práce a to, zda se prokazuje zkušenost firmy, nebo osoby. Zkušenost člena týmu evidujte odděleně a podložte jeho vlastní rolí.',
  ]},
  {id:'reuse-posouzeni',title:'Jedna karta, tři odlišné výsledky',paragraphs:[
   'Fiktivní evidence pro cvičení: dodavatel roku 2024 doložil návrh a vývoj výukového LMS za 620 000 Kč bez DPH. Samostatnou technickou podporu PHP doložil za 190 000 Kč bez DPH. Doklady neurčují práci konkrétního člena týmu a u vývoje není doložena odpovídající technologie pro servisní kritérium.',
   'Zakázka LF MU P26V00000326 byla zahájena 17. července 2026. U obou kritérií se pětileté období počítá od zahájení. Výzva GFŘ sleduje tři roky před zahájením. Příklady vycházejí z uvedených verzí podkladů, nikoli z průběžného sledování řízení.',
  ]},
  {id:'reuse-chyby',title:'Tři chyby, které nepřenášejte',paragraphs:[],points:[
   'Sečíst nesouvisející části jen proto, aby vyšla minimální hodnota. Technická podpora pod limitem se nestane způsobilou tím, že k ní přičtete celý vývoj.',
   'Zapsat firemní zakázku jako zkušenost člověka bez doložení jeho skutečné role. Výčet projektů nemění samostatné požadavky na životopis a praxi.',
   'Převzít ze staré nabídky rozhodné datum nebo potvrzený stav. Například samotný rok 2022 spadá do pětiletého okna příkladu LF MU, ale ne do tříletého okna prosincového příkladu GFŘ.',
  ]},
  {id:'reuse-karta',title:'Založte si kartu pro další nabídku',paragraphs:[
   'U chybějícího údaje nechte mezeru, přiřaďte vlastníka a napište další krok. Pracovní karta nenahrazuje formulář zadavatele ani odborné posouzení. Soukromé doklady, CV, kontakty a skutečné hodnoty neukládejte do veřejné ukázky.',
  ]},
 ],
 sources:[
  {label:'E-ZAK MUNI: profil LF MU P26V00000326 a datum zahájení',href:'https://zakazky.muni.cz/contract_display_8323.html'},
  {label:'LF MU: Formulář nabídky 1.4, bod 4 – reference dodavatele a osoby',href:lfmSource},
  {label:'NEN: profil GFŘ N006/26/V00039712',href:'https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00039712'},
  {label:'GFŘ: Výzva, část V, s. 4 – technická kvalifikace',href:gfrSource},
 ],
};
