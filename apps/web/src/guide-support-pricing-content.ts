import metadata from './guides-meta.json';
import type {Guide} from './guides-content';

export const supportPricingSlug='jak-nacenit-it-podporu-a-praci-na-vyzadani';
const original='https://nen.nipez.cz/file?id=4845094352';
const contract='https://nen.nipez.cz/file?id=4845094327';

export const supportPricingGuide:Guide={
 slug:supportPricingSlug,
 title:metadata.pages['/pruvodce/jak-nacenit-it-podporu-a-praci-na-vyzadani'].title,
 summary:metadata.pages['/pruvodce/jak-nacenit-it-podporu-a-praci-na-vyzadani'].description,
 shortTitle:'IT podpora a práce na vyžádání',
 category:'Cena a servis',
 duration:'5 minut',
 intro:'Do nabídky můžete ocenit celý požadovaný rozsah, i když si zákazník později objedná jen část. Oddělte cenu pravidelné podpory, sazbu za práci navíc a kapacitu, kterou musíte umět zajistit.',
 sections:[
  {id:'podpora-rozsah',title:'Oddělte podporu od práce na vyžádání',paragraphs:[
   'Výzva GFŘ N006/26/V00039712 podepsaná 3. prosince 2026 uvádí 36 měsíců technické podpory a služby na vyžádání v předpokládaném maximálním rozsahu 50 člověkodnů (MD). Jde o výukový příklad podle uvedených podkladů, nikoli o sledování aktuálního řízení.',
   'Příloha 2, čl. 2.1–2.2, počítá jeden MD jako osm hodin práce jednoho člověka. Objednatel nemusí vyčerpat všech 50 MD. Dodavatel fakturuje jen skutečně poskytnuté MD.',
  ]},
  {id:'podpora-hodnoceni',title:'Cena pro hodnocení není jistý příjem',paragraphs:[
   'Pro hodnocení v tomto příkladu sečtěte cenu podpory za všech 36 měsíců a ocenění celých 50 MD. Výzva v oddílech VII–VIII uvádí nejnižší celkovou cenu bez DPH; při nejasnostech je rozhodná celková cena vyplněná v NEN. Nezaměňujte ji za roční cenu, cenu včetně DPH ani interní odhad odběru.',
   'Ve vlastním plánu prověřte, zda umíte pravidelnou podporu pokrýt i při nulovém odběru práce na vyžádání. Zároveň propočítejte kapacitu při maximálním čerpání; 400 hodin neznamená automaticky rovnoměrné rozložení v čase.',
  ]},
  {id:'podpora-cerpani',title:'Porovnejte dva scénáře skutečného čerpání',paragraphs:[
   'Změníme jen počet skutečně poskytnutých člověkodnů. Hodnocený rozsah zůstává stejný. Nepoužíváme žádné skutečné ani navrhované sazby.',
  ]},
  {id:'podpora-predani',title:'Přeneste výpočet a zkontrolujte kapacitu',paragraphs:[
   'Zapište jednotky, období, cenu každé části a celkovou cenu. Následně ověřte shodu údajů v předepsaných podkladech. U interního odhadu zaznamenejte rozložení práce, zástupnost a náklady; nepřepisujte odhadem nabídku.',
   'Pracovní list je pomůcka k ceně a kapacitě. Nenahrazuje oficiální formuláře, aktuální zadání ani kontrolu úplnosti nabídky.',
  ]},
 ],
 sources:[
  {label:'NEN: profil GFŘ N006/26/V00039712',href:'https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00039712'},
  {label:'Výzva z 3. 12. 2026, oddíly VII–VIII, str. 6–7 (PDF)',href:original+'#page=6'},
  {label:'Příloha 2: návrh smlouvy, čl. 2.1–2.2 (DOCX)',href:contract},
 ],
};
