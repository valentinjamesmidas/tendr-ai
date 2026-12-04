import {nenAttachmentCandidateLimit,type NenAttachmentCandidate,type SourceDocument} from '../packages/schemas/src/index';

const scanLimit=140_000;
const maxQuote=330;
const lookback=520;
const boundary=/(?<!č\.|např\.|odst\.|kap\.|vč\.|resp\.)(?<=[.!?])\s+(?=\p{Lu})|(?<=[;:])\s+(?=(?:[a-z]\)|\d+[.)]|[o•▪–-]\s|\p{Lu}))|(?<!č\.|odst\.|kap\.|bod\.)\s+(?=\d+(?:[.)]|\.\d{1,2}[.]?)\s+\p{Lu})|\s+(?=[•▪]\s)|[\r\n]+/u;
const submission=/(?<!\p{L})(?:v(?:e své)? nabídce|do(?: své)? nabídky|součást(?:í)? nabídky|s nabídkou|(?:při|k) podání nabídky|k nabídce|nabídka (?:musí obsahovat|obsahuje))(?!\p{L})/iu;
const action=/(?<!\p{L})(?:obsahuje|předlož|předklád|přilož|přiklád|dolož|doklád|musí|uvede|zařadí|vypln|dopln|vloží|součástí nabídky)/iu;
const directArtifact=/(?<!\p{L})(?:příloh|formulář|krycí list|čestné prohlášení|doklad|kopi[ei]|výpis|certifikát|(?:návrh|vzor) smlouvy|položkov[ýé] rozpočet)/iu;
const reject=/(?<!\p{L})(?:není|nemusí|nevyžaduje|nepředklád|nepřiklád|nedoklád|nepředlož|nepožaduje|nepřilož|nedolož|nikoli|nejsou|nepovinn|(?:až|teprve|pouze) po\s|po (?:výběru|uzavření|podpisu|rozhodnutí|výzvě)|před (?:uzavřením|podpisem) smlouvy|vybran[ýé][^\s.,;]*\s+(?:dodavatel|účastník|uchazeč)|na (?:písemnou )?výzvu|může (?:v průběhu .{1,100} )?vyžádat|(?:může|lze)\s+(?:předlož|přilož|dolož))/iu;
const optionalReplacement=/(?<!\p{L})(?:je oprávněn[aio]?|jsou oprávněni|může|mohou|lze)[^.!?]{0,90}nahradit[^.!?]{0,110}(?:doklad|prohlášen)/iu;
const bindingAction=/(?<!\p{L})(?:povinen|povinni|požaduje|musí)(?!\p{L})/iu;
const listMarker=/^(?:[a-z]\)|\d+[.)]|[o•▪–-]\s)\s*/iu;
const mandatoryContents=/(?<!\p{L})(?:povinné (?:součásti|přílohy|doklady|dokumenty) nabídky|nabídka musí obsahovat(?: (?:tyto|následující)(?: povinné)? (?:doklady|dokumenty|formuláře|přílohy|součásti))?|povinnou součástí nabídky jsou(?: (?:tyto|následující)(?: povinné)? (?:doklady|přílohy|dokumenty))?):/iu;
const disallowedSection=/(?<!\p{L})(?:(?:nepovinné|volitelné|doporučené) (?:přílohy|vzory|formuláře|dokumenty)|(?:příklady|ukázky|vzory|volitelné přílohy|pouhé příklady)\s*:|(?:podklady|doklady|přílohy) (?:až |pouze )?po (?:výběru|uzavření|rozhodnutí|podpisu)|(?:prokázání|prokazování) kvalifikace (?:prostřednictvím |pomocí )?jiné osoby|při zastoupení|pouze při podání společné nabídky)/iu;
const exampleHeading=/(?<!\p{L})(?:příklad(?:y| nabídky)?|ukázk[ay](?: nabídky)?|vzorová nabídka)\s*(?::|[–-])/iu;
const removal=/(?<!\p{L})(?:ruší se|se (?:tímto |již )?ruší|se již (?:nepředkládá|nevyžaduje)|se nově (?:nepředkládá|nevyžaduje)|již není povinn|(?:byl[ao]?|je) zrušen)/iu;
const anaphoricRemoval=/^(?:tento dokument|tato příloha|tento formulář)(?!\p{L})/iu;
const coverObject='(?:vyplněný |podepsaný |řádně vyplněný )?krycí list(?: nabídky)?';
const coverAction=new RegExp(String.raw`(?<!\p{L})(?:předlož(?:í|te|it)|přilož(?:í|te|it)|vypln(?:í|il|it)|vyplňte|odevzd(?:á|ejte|at)|přikládá|předkládá|obsahuje|musí obsahovat)\s+(?:(?:do|v) nabíd(?:ky|ce)\s+)?(?:řádně\s+)?(?:přílohu(?: ZD)? č\.\s*\d+[a-z]?\s*[–-]\s*)?${coverObject}(?!\p{L})`,'iu');
const coverBindingTemplate=new RegExp(String.raw`^(?:${coverObject})\s*[–-]\s*(?:dodavatel |účastník )?závazně využije vzor`,'iu');
const coverRequiredSubject=new RegExp(String.raw`^${coverObject}\s+(?:je povinnou (?:součástí nabídky|přílohou)|je součástí nabídky|musí být (?:součástí nabídky|předložen))[.;]?$ `.trim(),'iu');
const terseOnly=/(?<!\p{L})(?:například|např\.|vzor|ukázk|doporuč|nepovinn|voliteln|po (?:výběru|podání)|cena v|kontaktní údaje v)/iu;
const conditional=/(?<!\p{L})(?:pokud|jestliže|v případě|případn[ýé]|poddodavatel|společn[áéou]+ nabíd|jin(?:ou|é) osobou|jiné osoby|při zastoupení|při využití jiné osoby|alternativn|nebo)/iu;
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
 const result:Passage[]=[];
 for(const raw of value.split(boundary)){
  const start=value.indexOf(raw,from);
  from=start+raw.length;
  const quote=raw.trim();
  if(!quote)continue;
  const index=start+raw.indexOf(quote);
  const previous=result.at(-1);
  // Sentence segmentation sees the period in a numbered list marker. Restore
  // such an isolated marker as part of the next contiguous original passage.
  if(previous&&/^\d{1,2}\.$/u.test(previous.quote)){
   result[result.length-1]={index:previous.index,quote:value.slice(previous.index,index+quote.length)};
  }else result.push({quote,index});
 }
 return result;
}

function compact(quote:string){
 if(quote.length<=maxQuote)return quote;
 const end=quote.lastIndexOf(' ',maxQuote);
 return end>=70?quote.slice(0,end):'';
}
function contextBefore(content:string,index:number){
 const window=content.slice(Math.max(0,index-lookback),index);
 const matches=[...window.matchAll(new RegExp(listContext.source+'|'+mandatoryContents.source,'giu'))];
 const match=matches.at(-1);
 if(!match)return undefined;
 const start=match.index??0;
 const tail=window.slice(start+match[0].length);
 if(limitContext.test(tail)||disallowedSection.test(tail)||removal.test(tail))return undefined;
 const prefix=window.slice(Math.max(0,start-125),start).split(/[.!?]/).at(-1)??'';
 if(disallowedSection.test(prefix)||conditional.test(prefix)||reject.test(prefix)||removal.test(prefix))return undefined;
 return {quote:match[0],mandatory:mandatoryContents.test(match[0])};
}

function isExample(content:string,index:number,quote:string){
 if(exampleHeading.test(quote))return true;
 const nearby=content.slice(Math.max(0,index-125),index);
 const heading=[...nearby.matchAll(new RegExp(exampleHeading.source,'giu'))].at(-1);
 return Boolean(heading&&!limitContext.test(nearby.slice((heading.index??0)+heading[0].length)));
}

function isTerseArtifact(quote:string,artifactPattern:RegExp){
 if(!listMarker.test(quote)||quote.length>125||terseOnly.test(quote))return false;
 const item=quote.replace(listMarker,'').replace(/[;.]$/,'').trim();
 // Limit inherited evidence to a nominal item, optionally followed by a specific
 // Annex number. Descriptions of what goes into the file are not file requirements.
 return new RegExp(String.raw`^(?:(?:vyplněný|doplněný|podepsaný)\s+)?(?:${artifactPattern.source})(?: nabídky)?(?:\s+(?:dle|podle) přílohy č\.\s*\d+[a-z]?)?$`,'iu').test(item);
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
  const removals=page.filter(({quote})=>removal.test(quote));
  for(const [offset,{quote:raw,index}] of page.entries()){
   if(raw.length<8||raw.length>620)continue;
   const lookup=raw.replace(signatureWaiver,'');
   if(reject.test(lookup)||removal.test(lookup)||(lookup.endsWith(':')&&mandatoryContents.test(lookup))||isExample(part.content,index,lookup))continue;
   const substitution=optionalReplacement.exec(lookup);
   if(substitution&&!bindingAction.test(lookup.slice(0,substitution.index)))continue;
   const qualified=qualification.test(lookup);
   const scoped=contextBefore(part.content,index);
   const artifact=names.find(([,pattern])=>pattern.test(lookup));
   const name=artifact?.[0];
   const crossReference=professionalCrossReference.test(lookup);
   const id=crossReference?'professional-content':name;
   const isRegistry=id==='register'&&registryCondition.test(lookup);
   const hasCondition=conditional.test(id==='licence'?lookup.replace(/,?\s+nebo obdobné(?=,)/iu,''):lookup);
   if(hasCondition&&!isRegistry)continue;
   const direct=(submission.test(lookup)&&action.test(lookup))||(id==='pricing'&&bindingPriceTable.test(lookup));
   const terse=Boolean(scoped?.mandatory&&artifact&&isTerseArtifact(lookup,artifact[1]));
   if(raw.length<20&&!terse)continue;
   const withoutMarker=lookup.replace(listMarker,'');
   const coverExplicit=coverAction.test(withoutMarker)||coverRequiredSubject.test(withoutMarker);
   const coverTemplate=Boolean(scoped&&coverBindingTemplate.test(withoutMarker));
   if(id==='cover'&&!(coverExplicit||coverTemplate||terse))continue;
   const qualificationList=Boolean(scoped&&/profesní způsobilosti doložením/iu.test(scoped.quote)&&(id==='register'||id==='licence')&&listMarker.test(lookup));
   const isList=Boolean(scoped&&id&&(terse||qualificationList||coverTemplate||action.test(lookup)));
   if(crossReference){
    // This points at a section of a different document; no individual proof is inferred.
   }else if(!((direct&&(id||directArtifact.test(lookup)))||(qualified&&(id==='declaration'||id==='references'))||isList||
     (id==='cover'&&coverRequiredSubject.test(withoutMarker)))){
    continue;
   }
   const next=page[offset+1];
   // Only clear nearby withdrawal evidence is considered, never cross-page or
   // across versions. Ambiguous changes stay with the reviewer.
   if(artifact&&removals.some(other=>Math.abs(other.index-index)<=240&&artifact[1].test(other.quote)))continue;
   if(next&&next.index-index<=240&&anaphoricRemoval.test(next.quote)&&removal.test(next.quote))continue;
   if(!id&&(!direct||raw.length>maxQuote))continue;
   if(isRegistry&&raw.length>maxQuote)continue; // Do not truncate the condition.
   // The named business authorization is the requested proof; long explanatory
   // lists after “zejména” are not independently proposed as required documents.
   const quote=compact(id==='licence'?raw.split(/,\s+zejména/iu,1)[0]:raw);
   if(!quote)continue;
   const format=id==='contract'?formats.find(other=>other.index!==index&&Math.abs(other.index-index)<=600)?.quote:undefined;
   const supportingQuote=terse?scoped?.quote:format??((!direct&&!qualified&&isList)?scoped?.quote:undefined);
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
