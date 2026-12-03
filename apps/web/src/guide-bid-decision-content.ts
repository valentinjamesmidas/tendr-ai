import metadata from './guides-meta.json';
import type {Guide} from './guides-content';

export const bidDecisionSlug='ma-smysl-podat-nabidku-na-it-zakazku';
const procurement='https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00008919';

export const bidDecisionGuide:Guide={
 slug:bidDecisionSlug,shortTitle:'Rozhodnutí, zda podat IT nabídku',
 title:metadata.pages['/pruvodce/ma-smysl-podat-nabidku-na-it-zakazku'].title,
 summary:metadata.pages['/pruvodce/ma-smysl-podat-nabidku-na-it-zakazku'].description,
 intro:'Než začnete psát technický návrh, ověřte, že máte čím doložit kvalifikaci, přijmete podmínky smlouvy a dokážete odevzdat požadované přílohy ve správné verzi. Samotné „tohle umíme“ nemusí stačit, pokud zadavatel potřebuje konkrétní a ověřitelné doklady.',
 category:'Rozhodnutí před přípravou',duration:'6 minut',
 sections:[
  {id:'prvni-kontrola-it',title:'Čtyři kontroly před psaním',paragraphs:[
   'Odlište zkušenost týmu od prokazatelné reference firmy. U kandidátních referencí si poznamenejte předmět, období, hodnotu a dostupný doklad. Pokud zkušenost odpovídá jen částečně, označte ji k ověření, nikoliv jako splněnou.',
   'Ze smlouvy a technické přílohy vyberte závazky, které ovlivní tým a cenu. První reakce mimo pracovní dobu a definitivní odstranění závady jsou různé závazky. Přesné podmínky má posoudit provozní garant.',
   'Založte jednu pracovní kalkulaci a odevzdávejte v originální tabulce, pokud ji zadavatel požaduje. Zkontrolujte soulad se smlouvou, jednotky, období i práce na objednávku. Nevyplňujte neznámou položku odhadem.',
   'Před podáním projděte dokumenty, přílohy smlouvy i nové publikace na profilu. U každého souboru evidujte verzi a kdo jej připraví a zkontroluje. Pracovní Word nenahrazuje závazný formulář zadavatele.',
  ]},
  {id:'rozhodnuti-it',title:'Udělejte první rozhodnutí',paragraphs:[
   'Označte stav každé kontroly. Výsledek vychází jen z vašich odpovědí a slouží k rozhodnutí, zda dát přípravě čas. Není to schválení nabídky ani potvrzení kvalifikace.',
  ]},
  {id:'tdoc-rozhodnuti',title:'Historický příklad: podpora systému T-DOC',paragraphs:[
   'Ústřední vojenská nemocnice vypsala pod číslem N006/26/V00008919 servis, technickou podporu a rozvoj systému T-DOC. Profil uvádí stav Zrušen. Původní dokument byl zveřejněn 31. března 2026.',
   'Příklad ukazuje jen původní znění, ne všechny pozdější změny. Zakázka není otevřená a podmínky níže nejsou univerzální pravidla.',
  ]},
  {id:'rozhodovaci-sablona',title:'Zaznamenejte důkaz, verzi a odpovědnost',paragraphs:[
   'Ke každé podmínce přiřaďte termín doložení, zdroj, verzi původního souboru, firemní doklad, odpovědnou roli a stav. Oddělte doklady do nabídky od těch, které se vyžadují až po výběru.',
   'Neznámý údaj není splněná podmínka. Největší úspora u servisní zakázky může být rozhodnutí, že ji nepodáte, protože tým nemůže bezpečně splnit zásadní závazek.',
  ]},
 ],
 sources:[
  {label:'NEN: profil a stav řízení T-DOC',href:procurement},
  {label:'NEN: seznam dokumentů a příloh T-DOC',href:procurement+'/zadavaci-dokumentace'},
  {label:'NEN: původní zadávací dokumentace T-DOC',href:'https://nen.nipez.cz/file?id=4226343417'},
 ],
};
