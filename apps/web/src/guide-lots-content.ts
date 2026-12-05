import type {Guide} from './guides-content';
import metadata from './guides-meta.json';

export const lotsSlug='jak-pripravit-nabidku-do-casti-zakazky';
export const lotParent='https://zakazky.cenakhk.cz/contract_display_12986.html?open=parts';
const article=metadata.pages['/pruvodce/jak-pripravit-nabidku-do-casti-zakazky'];
export const lotParts = {
 A:{name:'Počítače a monitory na pracoviště',scope:'47 počítačů a 42 monitorů',href:'https://zakazky.cenakhk.cz/contract_display_12987.html'},
 B:{name:'Dataprojektory do učeben',scope:'3 dataprojektory',href:'https://zakazky.cenakhk.cz/contract_display_12988.html'},
 C:{name:'Notebooky pro učitele',scope:'4 notebooky',href:'https://zakazky.cenakhk.cz/contract_display_12989.html'},
} as const;
export type LotId=keyof typeof lotParts;

export function lotFeedback(target:LotId,packet:LotId|null):string{
 if(!packet)return 'Vyberte jeden z modelových pracovních balíčků. Zatím nic nevyhodnocujeme.';
 if(target!==packet)return `Záměna části. Řešíte část ${target}, ale vybraný balíček patří k části ${packet}. Společné číslo zakázky rozdíl neřeší. Vraťte balíček k opravě.`;
 return `Modelový rozsah sedí pro část ${target}. To neověřuje aktuální revizi, cenu, přílohy ani oprávnění k podání.`;
}

export const lotsGuide:Guide = {
 slug:lotsSlug,
 shortTitle:'Nabídka do vybrané části',
 title:article.title,summary:article.description,
 intro:'Stejné číslo zakázky nezaručí, že máte správný soupis nebo že jste otevřeli správnou část. Připravte oddělený pracovní Word a ověřovací list pro každou část, kterou řešíte.',
 category:'Části a přílohy',
 duration:'5 minut',
 sections:[
  {id:'cast-nejdriv',title:'Zapište část dřív, než začnete psát Word',paragraphs:[
   'Na původním profilu otevřete rozpis částí a detail té, o kterou jde. Do pracovní hlavičky uveďte společné číslo zakázky, označení a přesný název části, odkaz a datum poslední kontroly v originálu. Samotné číslo zakázky není dostatečný identifikátor textu.',
   'Zjistěte, do kterých částí lze podle zadání podat nabídku, zda platí zvláštní omezení a kde se každá zvolená část skutečně podává. Nepřenášejte pravidla ze starší zakázky nebo z jiné části.',
  ]},
  {id:'cast-materialy',title:'Rozdělte společné podklady a soubory pro část',paragraphs:[
   'Společný doklad nepoužívejte automaticky všude. Jeden přehled může odkazovat na stejný soubor, ale u každé části zapište, kdo a proti kterému ustanovení jeho použití ověřil.',
  ],points:[
   'Položky a množství kontroluje technik proti soupisu zvolené části, včetně poslední revize.',
   'Cena patří ke stejnému rozsahu a jednotkám jako soupis. Součet v pracovním Wordu nenahrazuje předepsaný cenový formulář.',
   'U každé přílohy vyznačte společná / pouze pro část / k ověření, verzi a odpovědnou osobu. Co neznáte, neoznačujte jako nepoužitelné.',
  ]},
  {id:'cast-zkouska',title:'Cvičení: jeden profil, tři odlišné balíčky',paragraphs:[
   'Archivní zakázka Obchodní akademie Hradec Králové P26V00000576 měla části A, B a C. Množství v cvičení pochází z veřejného profilu. Pracovní balíčky jsou fiktivní, ne skutečné nabídky dodavatelů, formuláře ani aktuální výzva.',
   'Máte-li napsat text pro notebooky, společný spis vás může dovést i k monitorům nebo dataprojektorům. Vyberte cílovou část a balíček, který byste předali kolegovi.',
  ]},
  {id:'cast-predani',title:'Předejte jeden pracovní balíček na část',paragraphs:[
   'Druhý člověk má být schopný z hlavičky najít přesně tutéž část, otevřít stejnou revizi a porovnat aktuální podklady. Při změně nejprve zjistěte, kterých částí se týká; dotčené body vraťte k ověření, nedotčené nepřepisujte.',
   'Lhůtu, místo podání a oprávnění ověřte v originálu pro zvolený rozsah. Pokud se liší hlavička, soupis nebo detail části, nehádejte: zaznamenejte rozpor a určete vlastníka kontroly.',
  ]},
 ],
 sources:[
  {label:'E-ZAK Královéhradeckého kraje: archivní profil P26V00000576 a vymezení A, B, C',href:lotParent},
  {label:'E-ZAK: profil části A',href:lotParts.A.href},{label:'E-ZAK: profil části B',href:lotParts.B.href},{label:'E-ZAK: profil části C',href:lotParts.C.href},
  {label:'NIPEZ: jak otevřít správnou část před podáním v NEN',href:'https://podpora.nipez.cz/cs/dodavatel/latest/podani-nabidky-predbezne-nabidky-zadosti-o-ucast'},
 ],
};
