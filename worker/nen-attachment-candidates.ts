import {nenAttachmentCandidateLimit,type NenAttachmentCandidate,type SourceDocument} from '../packages/schemas/src/index';

const scanLimit=140_000;
const maxQuote=330;
const lookback=520;
const boundary=/(?<!č\.|např\.|odst\.|kap\.|vč\.|resp\.)(?<=[.!?])\s+(?=\p{Lu})|(?<=[;:])\s+(?=(?:[a-z]\)|\d+[.)]|[o•▪]\s|\p{Lu}))|(?<!č\.|odst\.|kap\.|bod\.)\s+(?=\d+(?:[.)]|\.\d{1,2}[.]?)\s+\p{Lu})|[\r\n]+/u;
const submission=/(?<!\p{L})(?:v(?:e své)? nabídce|do(?: své)? nabídky|součást(?:í)? nabídky|s nabídkou|(?:při|k) podání nabídky|k nabídce|nabídka (?:musí obsahovat|obsahuje))(?!\p{L})/iu;
const action=/(?<!\p{L})(?:obsahuje|předlož|předklád|přilož|přiklád|dolož|doklád|musí|uvede|zařadí|vypln|dopln|vloží|součástí nabídky)/iu;
const directArtifact=/(?<!\p{L})(?:příloh|formulář|krycí list|čestné prohlášení|doklad|kopi[ei]|výpis|certifikát|(?:návrh|vzor) smlouvy|položkov[ýé] rozpočet)/iu;
const reject=/(?<!\p{L})(?:není|nemusí|nevyžaduje|nepředklád|nepřiklád|nedoklád|nepředlož|nepožaduje|nepřilož|nedolož|nikoli|nejsou|nepovinn|(?:až|teprve|pouze) po\s|po (?:výběru|uzavření|podpisu|rozhodnutí|výzvě)|před (?:uzavřením|podpisem) smlouvy|vybran[ýé][^\s.,;]*\s+(?:dodavatel|účastník|uchazeč)|na (?:písemnou )?výzvu|může (?:v průběhu .{1,100} )?vyžádat|(?:může|lze)\s+(?:předlož|přilož|dolož))/iu;
const optionalReplacement=/(?<!\p{L})(?:je oprávněn[aio]?|jsou oprávněni|může|mohou|lze)[^.!?]{0,90}nahradit[^.!?]{0,110}(?:doklad|prohlášen)/iu;
const bindingAction=/(?<!\p{L})(?:povinen|povinni|požaduje|musí)(?!\p{L})/iu;
const conditional=/(?<!\p{L})(?:pokud|v případě|případn[ýé]|poddodavatel|společn[áéou]+ nabíd|jin(?:ou|é) osobou|jiné osoby|alternativn|nebo)/iu;
const registryCondition=/pokud (?:jiný )?právní předpis (?:zápis|evidenci)/iu;
const qualification=/(?<!\p{L})(?:prokáže|prokazuje)\s+(?:splnění )?(?:základní způsobilosti|profesní způsobilosti|technickou kvalifikaci)\s+(?:předložením|doložením)/iu;
const listContext=/(?<!\p{L})(?:pořadí dokumentů[^.!?]{1,125}pro zpracování nabídky|nabídka[^.!?]{1,105}následujícím členěním|prokáže splnění profesní způsobilosti doložením|(?:nabídka musí obsahovat|součástí nabídky jsou)[^.!?]{0,80}následující[^.!?]{0,35}):/iu;
const limitContext=/(?:\bDalší požadavky\s*:|(?:^|\s)\d{1,2}\.\s+(?:[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ ]{7,}\s|[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]\p{L}{0,20}[^.!?]{0,40} po (?:podání|výběru|uzavření|podpisu)))/u;
const signatureWaiver=/\(\s*(?:dokument|prohlášení)\s+nemusí být (?:elektronicky )?podepsán[aoy]?\s*\)/giu;
const contractName=/(?:návrh(?:u|em)?|(?:doplněné )?znění|vzor) (?:kupní )?smlouvy/iu;
const bindingPriceTable=/(?<!\p{L})(?:požaduje|povinen)[^.!?]{0,80}vyplni(?:t|l)[^!?]{0,100}příloh[auy][^!?]{0,18}č\./iu;
const docFormat=/formát[ue]?\s+\.?docx?(?:\s*\/\s*\.?docx?)?(?!\p{L})/iu;
const professionalCrossReference=/požadavky na profesní způsobilost[^.!?]{0,160}v krycím listu nabídky/iu;
const names=[
 ['cover',/krycí(?:m|ho)? list/iu],
 ['declaration',/čestn(?:é|ého) prohlášení/iu],
 ['register',/výpis[ue]? z obchodního rejstříku/iu],
 ['licence',/oprávnění k podnikání/iu],
 ['references',/seznam[ue]? významných služeb/iu],
 ['contract',contractName],
 ['pricing',/(?:tabulk[auy] pro stanovení nabídkové ceny|položkov[ýé] rozpočet)/iu],
 ['technical-content',/podrobn[ýé] popis plnění/iu],
] as const;

type CandidateSource=SourceDocument & {kind?:'documentation'|'clarification'|'amendment'|'other'};
type Passage={quote:string;index:number};
type Ranked={candidate:NenAttachmentCandidate;score:number};
function passages(value:string):Passage[]{
 let from=0;
 return value.split(boundary).flatMap(raw=>{
  const index=value.indexOf(raw,from);
  from=index+raw.length;
  const quote=raw.trim();
  return quote?[{quote,index:index+raw.indexOf(quote)}]:[];
 });
}
function compact(quote:string){
 if(quote.length<=maxQuote)return quote;
 const end=quote.lastIndexOf(' ',maxQuote);
 return end>=70?quote.slice(0,end):'';
}
function contextBefore(content:string,index:number){
 const window=content.slice(Math.max(0,index-lookback),index);
 const matches=[...window.matchAll(new RegExp(listContext.source,'giu'))];
 const match=matches.at(-1);
 if(!match||limitContext.test(window.slice((match.index??0)+match[0].length)))return undefined;
 return match[0];
}

export function findAttachmentCandidates(parts:readonly CandidateSource[]):NenAttachmentCandidate[]{
 const ranked=new Map<string,Ranked>();
 let remaining=scanLimit;
 for(const part of parts){
  if(part.content.length>remaining)break;
  remaining-=part.content.length;
  // Clarifications need explicit version reconciliation; do not generate a second
  // supposedly-current contract (or convert a follow-up service obligation).
  if(part.kind==='amendment'||part.kind==='clarification')continue;
  const page=passages(part.content);
  const formats=page.filter(({quote})=>quote.length<=maxQuote&&contractName.test(quote)&&docFormat.test(quote)&&submission.test(quote)&&!reject.test(quote));
  for(const {quote:raw,index} of page){
   if(raw.length<20||raw.length>620)continue;
   const lookup=raw.replace(signatureWaiver,'');
   if(reject.test(lookup))continue;
   const substitution=optionalReplacement.exec(lookup);
   if(substitution&&!bindingAction.test(lookup.slice(0,substitution.index)))continue;
   const qualified=qualification.test(lookup);
   const scoped=contextBefore(part.content,index);
   const name=names.find(([,pattern])=>pattern.test(lookup))?.[0];
   const crossReference=professionalCrossReference.test(lookup);
   const id=crossReference?'professional-content':name;
   const isRegistry=id==='register'&&registryCondition.test(lookup);
   const hasCondition=conditional.test(id==='licence'?lookup.replace(/,?\s+nebo obdobné(?=,)/iu,''):lookup);
   if(hasCondition&&!isRegistry)continue;
   const direct=(submission.test(lookup)&&action.test(lookup))||(id==='pricing'&&bindingPriceTable.test(lookup));
   const isList=Boolean(scoped&&id&&(/^(?:[a-z]\)|\d+[.)]|[o•▪]\s)/iu.test(lookup)||action.test(lookup)));
   if(crossReference){
    // This points at a section of a different document; no individual proof is inferred.
   }else if(!((direct&&(id||directArtifact.test(lookup)))||(qualified&&(id==='declaration'||id==='references'))||isList)){
    continue;
   }
   if(!id&&(!direct||raw.length>maxQuote))continue;
   if(isRegistry&&raw.length>maxQuote)continue; // Do not truncate the condition.
   // The named business authorization is the requested proof; long explanatory
   // lists after “zejména” are not independently proposed as required documents.
   const quote=compact(id==='licence'?raw.split(/,\s+zejména/iu,1)[0]:raw);
   if(!quote)continue;
   const format=id==='contract'?formats.find(other=>other.index!==index&&Math.abs(other.index-index)<=600)?.quote:undefined;
   const supportingQuote=format??((!direct&&!qualified&&isList)?scoped:undefined);
   const score=(direct?5:0)+(qualified?4:0)+(action.test(lookup)?2:0)+(format?6:0)+(docFormat.test(lookup)?3:0)+(/(?:vypln|podepsan|Příloh[aue] (?:ZD )?č\.)/iu.test(lookup)?2:0);
   const key=id??`${part.version}\n${quote}`;
   const candidate:NenAttachmentCandidate={documentId:part.id,version:part.version,locator:part.locator,quote,
    ...(id==='technical-content'||id==='professional-content'||id==='declaration'&&/v (?:krycím listu|Příloze č\. 1 této výzvy)/iu.test(lookup)?{kind:'content' as const}:{}),
    ...(isRegistry?{condition:'conditional' as const}:{}),...(supportingQuote?{supportingQuote}:{}),
   };
   const previous=ranked.get(key);
   if(!id&&!previous&&ranked.size>=2*nenAttachmentCandidateLimit)continue;
   if(!previous||score>previous.score)ranked.set(key,{candidate,score});
  }
 }
 return [...ranked.values()].sort((a,b)=>b.score-a.score).slice(0,nenAttachmentCandidateLimit).map(entry=>entry.candidate);
}
