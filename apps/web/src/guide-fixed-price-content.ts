import metadata from './guides-meta.json';
import type {Guide} from './guides-content';

export const fixedPriceSlug='jak-pripravit-nabidku-s-pevnou-cenou';
const profile='https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00016514';
const documents=profile+'/zadavaci-dokumentace/p:pzd:page=2';
const pdf='https://nen.nipez.cz/file?id=4459107204';
const report='https://nen.nipez.cz/file?id=4533588860';
export const fixedPriceGuide:Guide={
 slug:fixedPriceSlug,
 shortTitle:'Nabídka s pevnou cenou',
 title:metadata.pages['/pruvodce/jak-pripravit-nabidku-s-pevnou-cenou'].title,
 summary:metadata.pages['/pruvodce/jak-pripravit-nabidku-s-pevnou-cenou'].description,
 intro:'Pevnou cenu neměníte, ale metodiku, testovací scénář a rozsah práce musíte umět obhájit. Historická zakázka na webovou analýzu ukazuje, proč více hodin ve formuláři nemusí znamenat proveditelnou nabídku.',
 category:'Cena a kapacita',
 duration:'6 minut',
 sections:[
  {id:'pevna-cena-archiv',title:'Oddělte pevnou cenu od hodinových sazeb',paragraphs:[
   'Historický příklad MMR se týkal analytiky, uživatelského výzkumu, návrhů a podkladů pro další fázi. Nezahrnoval programování ani provoz webu. Lhůta 19. června 2026 uplynula; nejde o výzvu k podání ani o závěr o výsledku. Stav řízení na profilu a uplynulá lhůta nejsou totéž.',
   'Úřední sdělení uvádí pevnou cenu 1 000 000 Kč bez DPH: dodavatel nesoutěžil její snížením. Zadané hodinové sazby přepočítávaly rozpočty rolí na hodiny; skutečná kapacita a vlastní náklady se kontrolují zvlášť. V případu LF MU v jiném návodu se naopak hodnotila nabízená hodinová sazba s cenovým stropem.',
  ]},
  {id:'pevna-cena-prahy',title:'Nejdřív projděte oběma kvalitativními prahy',paragraphs:[
   'Zadávací dokumentace tohoto případu přidělila metodice váhu 20 % a scénáři uživatelského testování dalších 20 %. V každé části bylo potřeba alespoň 5 bodů. Bez dosažení prahu v kterékoli části se k hodnocení hodin s váhou 60 % nepřistoupilo. Nejde o obecné pravidlo jiných zakázek.',
  ],points:[
   'Metodika (str. 9, nejvýše 10 stran): propojte fáze, použité metody, výsledné dokumenty, role a kontrolu výstupů. Například vysvětlete, jak test změní navigaci ještě před dokončením grafického návrhu.',
   'Scénář (str. 10–11): určete cílovou skupinu, reálný úkol, signál úspěchu a změnu při selhání. Například zástupce obce má dohledat podmínky výzvy a vysvětlit, kde našel termín. Předem určete, co v návrhu upravíte, pokud podmínky nenajde.',
   'Hodiny (str. 11–12): ověřte v původním formuláři sazby, rozpočty rolí a součet. Neměňte jeho vzorce ani pevnou cenu. Vysvětlení č. 2, str. 2, upřesňuje, že sazby mají zahrnovat náklady a zisk.',
  ]},
  {id:'pevna-cena-kapacita',title:'Zkuste si, co udělá nižší sazba s kapacitou',paragraphs:[
   'Původní list rozpočítává pevnou cenu na řízení, analytiku, UX/UI, architekturu a testování (180, 120, 350, 80 a 270 tisíc Kč). Hodiny role jsou její rozpočet dělený zadanou sazbou. V modelu měníme jen fiktivní sazbu UX/UI, nikoli pevnou cenu ani ceny ostatních rolí.',
  ]},
  {id:'pevna-cena-zdroje',title:'Pohlídejte rozdíl v identifikátorech',paragraphs:[
   'Profil NEN a úřední sdělení používají N006/26/V00016514. V PDF připojeném na kartě Dokumenty této zakázky je ale na str. 2 vytištěno N006/26/V00014026. Oba úřední dokumenty používají stejné evidenční číslo VZ/2025/056/1318. Rozdíl zachováváme: při práci na živé nabídce označte nesoulad a ověřte příslušnou verzi a formulář v aktuální úřední sadě.',
   'Sdělení zveřejňuje anonymní údaje o 13 nabídkách. Nepřiřazujeme je konkrétním dodavatelům a nevyvozujeme z nich průchod kvalitativními prahy, pořadí ani vítěze.',
  ]},
  {id:'pevna-cena-list',title:'Přeneste metodiku, scénář a kapacitu do pracovního listu',paragraphs:[
   'Použijte vlastní popis metodiky a jeden ověřitelný testovací scénář. Zkontrolujte obsazení jednotlivých rolí, skutečné náklady a rezervu. Odevzdávané údaje předávejte v originální sadě zadavatele; interní list ji nenahrazuje.',
  ]},
 ],
 sources:[
  {label:'NEN: N006/26/V00016514 · rozsah a lhůta',href:profile},
  {label:'NEN: karta Dokumenty · vydání zadávacích podmínek',href:documents},
  {label:'Zadávací dokumentace · odlišné ID, str. 2',href:pdf+'#page=2'},
  {label:'Zadávací dokumentace · prahy a váhy, str. 9–12',href:pdf+'#page=9'},
  {label:'Zadávací dokumentace · hodiny, str. 11–12',href:pdf+'#page=11'},
  {label:'Původní cenový list XLSX · rozpočty, sazby a součet hodin',href:'https://nen.nipez.cz/file?id=4459107164'},
  {label:'Vysvětlení č. 2 · rozsah sazeb, str. 2',href:'https://nen.nipez.cz/file?id=4498958558#page=2'},
  {label:'Úřední sdělení · anonymní údaje, str. 2',href:report+'#page=2'},
  {label:'Úřední sdělení · pevná cena, str. 3',href:report+'#page=3'},
 ],
};
