import type { Evidence, NenFinding, SourceDocument } from '../packages/schemas/src/index';

type Fact = Omit<NenFinding,'id'>;
type Deadline = {date:string;clock?:string;historical:boolean;changed:boolean;evidence:Evidence};

const calendarDate = String.raw`(?:\d{1,2}\.\s*(?:\d{1,2}\.|ledna|unora|brezna|dubna|kvetna|cervna|cervence|srpna|zari|rijna|listopadu|prosince)\s*20\d{2}|20\d{2}-\d{2}-\d{2})(?!\d)`;
const clockTime = String.raw`(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?![\d:])`;
const dateAndTime = String.raw`(?<date>${calendarDate})(?:\s*[,;]?\s*(?:(?:v|do)\s+)?(?<clock>${clockTime})(?:\s+(?:hodin|hod\.?|h)\b)?)?`;
const deadlineSubject = String.raw`(?:lhuta\s+(?:pro\s+|k\s+)?(?:podani|predlozeni)\s+nabid(?:ek|ky)|termin\s+(?:pro\s+)?(?:podani|predlozeni)\s+nabid(?:ek|ky))`;
const deadlineChange = String.raw`(?<changed>se\s+(?:prodluzuje|posouva|meni)|byla\s+(?:prodlouzena|posunuta|zmenena))`;
const deadlinePatterns = [
 new RegExp(String.raw`\b(?:(?<historical>puvodni|dosavadni|drivejsi)\s+)?${deadlineSubject}(?:\s*[:–—]\s*|\s+)(?:(?:konci|uplyne|je(?:\s+stanovena)?|(?:proto\s+)?zustava\s+beze\s+zmeny\s*,?\s*tj\.|${deadlineChange})\s+)?(?:(?:nejpozdeji|dne|do|na|ke)\s+){0,3}${dateAndTime}`,'g'),
 new RegExp(String.raw`\b${deadlineSubject}\s+${deadlineChange}\s+(?:z|ze)\s+${calendarDate}(?:\s+(?:v|do)?\s*${clockTime})?\s+na\s+(?:den\s+)?${dateAndTime}`,'g'),
 new RegExp(String.raw`\b(?:nabidk[uy]\s+(?:(?:je\s+treba|je\s+nutne|lze)\s+(?:podat|predlozit)|(?:musi\s+byt)\s+(?:podan[ay]|predlozen[ay]))|podani\s+nabid(?:ek|ky))\s+(?:nejpozdeji\s+)?do\s+(?:dne\s+)?${dateAndTime}`,'g'),
];

const qualificationStart = /\b(?:zadavatel\s+(?:pozaduje|vyzaduje|stanovuje\s+pozadavek\s+na)\s+(?:(?:prokazani|dolozeni)\s+(?:splneni\s*)?)?|dodavatel(?:e)?\s+(?:musi\s+prokazat|prokazuje|prokaze|je\s+povinen\s+prokazat)\s+(?:splneni\s*)?)(?:kvalifikace\s+(?:takto|v\s+nasledujicim\s+rozsahu))?\s*[:–—]?\s*/g;
const qualificationItem = /^(?<name>zakladni\s+zpusobilosti?|profesni\s+zpusobilosti?|ekonomick[ae]\s+kvalifikac[ei]|technick[ae]\s+kvalifikac[ei])\s+(?:dle|podle|ve\s+smyslu|v\s+rozsahu)\s+§\s*(?<section>74|77|78|79)(?!\d)(?:\s+odst\.\s*\d+)?(?:\s+(?:zzvz|zakona(?:\s+c\.\s*134\s*\/\s*2016\s*sb\.)?))?/;
const qualifierNames:Record<string,{title:string;prefix:string}> = {
 '74':{title:'Základní způsobilost',prefix:'zakladni'},
 '77':{title:'Profesní způsobilost',prefix:'profesni'},
 '78':{title:'Ekonomická kvalifikace',prefix:'ekonomick'},
 '79':{title:'Technická kvalifikace',prefix:'technick'},
};

const price = /\b(?:(?:(?:jedinym|zakladnim)\s+)?(?:hodnoticim\s+)?kriteriem\s+(?:hodnoceni\s+)?(?:je|bude)\s+nejnizsi\s+(?:celkova\s+)?nabidkova\s+cena|(?:jako\s+)?(?:ekonomicky\s+)?nejvyhodnejsi\s+bude\s+(?:vyhodnocena|hodnocena)\s+nabidka\s+s\s+nejnizsi\s+(?:celkovou\s+)?nabidkovou\s+cenou|nabidky\s+budou\s+hodnoceny\s+podle\s+nejnizsi\s+(?:celkove\s+)?nabidkove\s+ceny)(?:\s+(?:bez|vcetne)\s+dph)?\b/g;
const invoice = /\b(?:(?:lhuta\s+)?splatnost\s+(?:faktury|faktur|danoveho\s+dokladu)\s*(?:cini|je(?:\s+stanovena\s+na)?|bude\s+cinit|:)\s*|(?:faktura|faktury|danovy\s+doklad)\s+(?:je|jsou|bude|budou)\s+splatn[aye]\s+|na\s+zaklade\s+(?:radne\s+)?(?:vystavene\s+)?faktury[^.!?\n]{0,135}?\bse\s+splatnosti\s+)(?:(?:nejmene|nejvyse|minimalne|maximalne|do)\s+)?(?:[1-9]\d{0,2})\s+(?:(?:kalendarnich|pracovnich)\s+)?(?:dnu|dni|dny|den)\b(?:\s+(?:ode\s+dne|od|po)\s+(?:doruceni|obdrzeni|vystaveni|akceptace|prevzeti)(?:\s+(?:faktury|danoveho\s+dokladu))?)?/g;
const attachment = /\b(?:nabidka\s+musi\s+obsahovat|soucasti\s+nabidky\s+musi\s+byt|povinnou\s+prilohou\s+nabidky\s+je|dodavatel\s+(?:musi\s+prilozit|prilozi|musi\s+predlozit|predlozi)\s+(?:v\s+nabidce))\s*:?\s*(?<name>(?:(?:vyplneny|vyplnene|podepsany|podepsane|zavazny)\s+){0,2}(?:kryci\s+list(?:\s+nabidky)?|polozkovy\s+rozpocet|harmonogram\s+plneni|cestne\s+prohlaseni|navrh\s+smlouvy(?:\s+o\s+dilo)?|doklad\s+o\s+(?:slozeni|poskytnuti)\s+jistoty|seznam\s+referenci))(?:\s+(?:podle|dle)\s+prilohy\s+c\.\s*\d+)?\b/g;
const hypothetical = /\b(?:predpokladan[ay]|orientacn[i]|navrhovan[ay]|modelov[ay]|predbezn[ay]|priklad|napr\.)\s*[:,]?\s*$/;
const condition = /^\s*[,;–—]?\s*(?:pokud|jestlize|pouze|pripadne|v\s+pripade|neni-li|s\s+vyjimkou)\b/;
const followingClock = /^\s*[,;]?\s*(?:(?:v|do)\s+)?\d{1,2}:/;

function fold(content:string) {
 const offsets:number[] = [];
 let index = 0;
 let text = '';
 for(const char of content){
  const folded = char.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  text += folded;
  for(let i=0;i<folded.length;i++)offsets.push(index);
  index+=char.length;
 }
 offsets.push(content.length);
 return {text,offsets};
}

function asEvidence(part:SourceDocument,offsets:number[],start:number,end:number):Evidence|undefined {
 const stop = offsets[end];
 const quote = part.content.slice(offsets[start],stop+(part.content[stop]==='.'?1:0)).trim();
 if(!part.locator.trim()||quote.length<12||quote.length>450)return;
 return {documentId:part.id,version:part.version,locator:part.locator,quote};
}

function findCalendarDate(value:string) {
 const months = ['ledna','unora','brezna','dubna','kvetna','cervna','cervence','srpna','zari','rijna','listopadu','prosince'];
 const iso = /^(\d+)-(\d+)-(\d+)$/.exec(value);
 const local = /^(\d+)\.\s*(\d+\.|[a-z]+)\s*(\d+)$/.exec(value);
 const year = Number(iso?.[1]??local?.[3]);
 const month = iso?Number(iso[2]):local?.[2].endsWith('.')?Number.parseInt(local[2],10):months.indexOf(local?.[2]??'')+1;
 const day = Number(iso?.[3]??local?.[1]);
 const date = new Date(Date.UTC(year,month-1,day));
 if(date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day)return date.toISOString().slice(0,10);
}

function normalizeClock(value:string|undefined) {
 if(!value)return;
 const [hour,minute,seconds]=value.split(':');
 return `${hour.padStart(2,'0')}:${minute}${seconds&&seconds!=='00'?`:${seconds}`:''}`;
}

function deadlineFact(deadlines:Deadline[]):Fact|undefined {
 const selected = new Map<string,Deadline>();
 const datedClocks = new Set(deadlines.filter(item=>item.clock).map(item=>item.date));
 for(const item of deadlines){
  if(!item.clock&&datedClocks.has(item.date))continue;
  const key = `${item.date} ${item.clock??''}`;
  const previous = selected.get(key);
  if(!previous||(previous.historical&&!item.historical)||(!previous.changed&&item.changed))selected.set(key,item);
 }
 const distinct = [...selected.values()];
 const first = distinct[0];
 if(!first)return;
 const differences = distinct.length>1;
 return {
  category:'submission',severity:'critical',
  title:differences?'Různá znění lhůty pro podání nabídek':first.historical?'Původní lhůta pro podání nabídek':first.changed?'Změněná lhůta pro podání nabídek':'Lhůta pro podání nabídek',
  requirement:differences?'Načtené podklady uvádějí různé lhůty pro podání nabídek. Porovnejte citovaná znění.':first.evidence.quote,
  impact:'Lhůta určuje, do kdy je potřeba nabídku podat.',
  action:differences||first.historical||first.changed?'Porovnejte původní znění, poslední změny dokumentace a aktuální lhůtu v NEN.':'Ověřte aktuální lhůtu v NEN a naplánujte podání s předstihem.',
  evidence:distinct.slice(0,4).map(item=>item.evidence),
 };
}

export function findSourceFacts(parts:SourceDocument[]):Fact[] {
 const deadlines:Deadline[] = [];
 const findings = new Map<string,Fact>();
 const counts = {evaluation:0,contract:0,attachments:0};
 for(const part of parts){
  const {text,offsets}=fold(part.content);
  for(const pattern of deadlinePatterns){
   for(const match of text.matchAll(pattern)){
    const end=match.index+match[0].length;
    const tail=text.slice(end,end+45);
    if(hypothetical.test(text.slice(Math.max(0,match.index-45),match.index))||condition.test(tail)||followingClock.test(tail))continue;
    const date=findCalendarDate(match.groups!.date);
    const evidence=asEvidence(part,offsets,match.index,end);
    if(!date||!evidence)continue;
    const clock=normalizeClock(match.groups!.clock);
    deadlines.push({date,clock,evidence,historical:Boolean(match.groups!.historical),changed:Boolean(match.groups!.changed)});
   }
  }
  for(const anchor of text.matchAll(qualificationStart)){
   if(hypothetical.test(text.slice(Math.max(0,anchor.index-45),anchor.index)))continue;
   let position=anchor.index+anchor[0].length;
   const sections=new Set<string>();
   while(sections.size<4){
    const separator=/^\s*(?:(?:[,;•–—-]|\ba\b)\s*)?/.exec(text.slice(position,position+20))![0];
    const start=position+separator.length;
    const clause=qualificationItem.exec(text.slice(start,start+235));
    const section=clause?.groups?.section;
    const qualifier=section&&qualifierNames[section];
    if(!clause||!section||!qualifier||sections.has(section)||!clause.groups!.name.startsWith(qualifier.prefix))break;
    sections.add(section);
    position=start+clause[0].length;
   }
   const evidence=asEvidence(part,offsets,anchor.index,position);
   if(!evidence||condition.test(text.slice(position,position+45)))continue;
   for(const section of sections){
    const title=qualifierNames[section].title;
    if(!findings.has(`qualification-${section}`))findings.set(`qualification-${section}`,{
     title:`${title} podle § ${section}`,category:'qualification',severity:'high',requirement:evidence.quote,
     impact:'Citovaný požadavek určuje rozsah prokazované kvalifikace.',
     action:`Připravte doklady z části zadávací dokumentace „${title}“.`,evidence:[evidence],
    });
   }
  }
  for(const {pattern,category,limit,title,impact,action} of [
   {pattern:price,category:'evaluation',limit:1,title:'Hodnocení podle nejnižší nabídkové ceny',impact:'Cenu zadavatel používá při hodnocení nabídek.',action:'Ověřte výpočet hodnocené ceny a předepsaný režim DPH.'},
   {pattern:invoice,category:'contract',limit:4,title:'Splatnost faktury',impact:'Platební lhůta ovlivňuje plán financování plnění.',action:'Zohledněte lhůtu od rozhodné události podle návrhu smlouvy.'},
   {pattern:attachment,category:'attachments',limit:8,title:'Povinná součást nabídky',impact:'Citovaný podklad patří mezi požadavky na obsah nabídky.',action:'Připravte citovanou přílohu a zkontrolujte předepsanou podobu.'},
  ] as const){
   for(const match of text.matchAll(pattern)){
    if(counts[category]>=limit)break;
    const end=match.index+match[0].length;
    const key=category==='attachments'?`${category}-${match.groups!.name}`:category==='contract'?`${category}-${match[0].replace(/\s+/g,' ')}`:category;
    if(findings.has(key)||condition.test(text.slice(end,end+45))||hypothetical.test(text.slice(Math.max(0,match.index-45),match.index)))continue;
    const evidence=asEvidence(part,offsets,match.index,end);
    if(evidence){
     findings.set(key,{title,category,severity:'high',requirement:evidence.quote,impact,action,evidence:[evidence]});
     counts[category]++;
    }
   }
  }
 }
 const deadline=deadlineFact(deadlines);
 return [...(deadline?[deadline]:[]),...findings.values()];
}
