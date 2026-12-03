import metadata from './guides-meta.json';
import type {Guide} from './guides-content';

export const dualSlug='jak-zvladnout-dve-nabidky-ve-stejny-den';
export const dualCases=[
 {label:'A · NEN', buyer:'ÚZSVM', subject:'Rozvoj a aplikační podpora systému Nabídka majetku státu', id:'N006/26/V00017454', time:'09:00', dateTime:'2026-07-30T09:00:00+02:00', href:'https://nen.nipez.cz/verejne-zakazky/detail-zakazky/N006-26-V00017454', locator:'Specifikace podání → Lhůta pro podání nabídek'},
 {label:'B · E-ZAK', buyer:'LF MU', subject:'Návrh a vývoj webových aplikací', id:'P26V00000326', time:'13:00', dateTime:'2026-07-30T13:00:00+02:00', href:'https://zakazky.muni.cz/contract_display_8323.html', locator:'Informace o veřejné zakázce → Nabídku podat do'},
] as const;

export const dualGuide:Guide={
 slug:dualSlug,
 title:metadata.pages['/pruvodce/jak-zvladnout-dve-nabidky-ve-stejny-den'].title,
 summary:metadata.pages['/pruvodce/jak-zvladnout-dve-nabidky-ve-stejny-den'].description,
 shortTitle:'Dvě nabídky ve stejný den',
 category:'Předání nabídky',
 duration:'5 minut',
 intro:'Když mají dvě nabídky lhůtu v jeden den, nesdílejí tím ani schválení, ani rezervu. Připravte dvě samostatné sady příloh a dvě předání, i když na nich pracují stejní lidé.',
 sections:[
  {id:'dve-nabidky-archiv',title:'Stejný den, jiná hodina a jiný kanál',paragraphs:[
   'Tyto ukončené zakázky měly lhůtu 30. července 2026. Časy jsou z oficiálních profilů v místním čase; k těmto zakázkám se nic nepodává.',
   'Rozdíl čtyř hodin není rezerva pro druhou nabídku. Pokud obě potřebují stejného schvalovatele nebo oprávněného odesílatele, rezervujte mu dva samostatné bloky ještě před první lhůtou a ponechte prostor na opravu.',
  ]},
  {id:'dve-nabidky-revize',title:'Ke každé nabídce si založte vlastní kartu revize',paragraphs:[
   'Zapište identifikátor zakázky, část, oficiální odkaz, ověřenou lhůtu s časovým pásmem a čas poslední kontroly profilu. Připojte seznam použitých podkladů s verzemi a seznam souborů ke schválení. Druhou kartu nevytvářejte přepsáním identifikátoru v první.',
   'U archivní zakázky A NEN zveřejnil změny zadávací dokumentace. U zakázky B byl k dispozici chráněný originální formulář. Každý případ má vlastní podklady; schválený pracovní Word není předepsaný originál.',
   'Když přibude změna nebo si verzí nejste jistí, vraťte jen dotčenou kartu do stavu „Ověřit verzi“. Určete dopad na lhůtu, přílohy a již schválené části. Původní schválení nepřenášejte na dotčené soubory nové revize, dokud je odpovědná osoba znovu nezkontroluje.',
  ]},
  {id:'dve-nabidky-predani',title:'Naplánujte dvě schválení a dva kroky podání',paragraphs:[
   'Pro každou kartu určete vlastníka přípravy, schvalujícího a člověka oprávněného podat nabídku v příslušném kanálu. Předem ověřte jeho přístup, dostupnost náhradníka a podpisové podmínky konkrétního zadání.',
   'Domluvte dvě konkrétní interní hranice pro zmrazení souborů, dvě schvalovací okna a čas rezervy pro případ opravy. Když schválení nebo přístup chybí, označte dotčenou kartu jako blokovanou místo spoléhání na pozdější lhůtu.',
   'Po skutečném podání uložte samostatné potvrzení z každého kanálu spolu s identifikátorem zakázky, časem a přesnou odevzdanou sadou. Export do Wordu, snímek rozpracovaného formuláře ani potvrzení z druhé zakázky ho nenahrazují.',
  ]},
  {id:'dve-nabidky-list',title:'Vyzkoušejte změnu revize a stáhněte si pracovní list',paragraphs:[
   'Cvičení ukazuje jedinou závislost: schválení vázané na starší revizi se nepřenáší samo. Pracovní list připraví místo pro dvě skutečná předání bez zadávání údajů na webu.',
  ]},
 ],
 sources:[
  {label:'NEN: N006/26/V00017454 · lhůta a záznamy o změnách',href:dualCases[0].href},
  {label:'E-ZAK MUNI: P26V00000326 · lhůta a zadávací dokumentace',href:dualCases[1].href},
 ],
};
