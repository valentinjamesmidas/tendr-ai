import { referenceSchema,type NenAnalysis } from '@tendr/schemas';

export const maxReviewHandoffBytes=256*1024;
const maxReviewEntries=200;

type ReviewItem={id:string;title:string;task:string;evidence?:NenAnalysis['findings'][number]['evidence']};

export function offerReviewItems(report:NenAnalysis):ReviewItem[]{
 return [
  ...report.findings.map(finding=>({id:finding.id,title:finding.title,task:finding.action,evidence:finding.evidence})),
  {id:'review-documents',title:'Prověřit úplnost podkladů',task:'Projít aktuální dokumentaci, vysvětlení a soubory k ruční kontrole.'},
  {id:'prepare-price',title:'Doplnit údaje a cenu dodavatele',task:'Použít požadované formuláře, vyplnit nabídkovou cenu a připravit podpis.'},
  {id:'submit',title:'Ověřit lhůtu a způsob podání',task:'Zveřejnění v NEN neurčuje, kde ani jak nabídku podat. V aktuálním originálu zadání a jeho změnách ověřte stav řízení, platnou lhůtu a předepsaný kanál podání. Pokud se údaje liší, rozpor vyjasněte se zadavatelem před podáním.'},
 ];
}

export function checklistProgress(items:ReadonlyArray<{id:string}>,completed:readonly string[]) {
 const ids=new Set(items.map(item=>item.id));
 if(ids.size!==items.length)return null;
 const marked=new Set(completed);
 return {total:ids.size,marked:[...ids].filter(id=>marked.has(id)).length};
}

export function sourceReviewOutstanding(report:Pick<NenAnalysis,'files'|'gaps'|'rejectedFindings'>) {
 return !report.files.length||report.files.some(file=>file.status!=='read')||report.gaps.length>0||report.rejectedFindings>0;
}

export function buildOfferReviewHandoff(report:NenAnalysis,completed:readonly string[],generatedAt:string):
 {ok:true;text:string}|{ok:false;reason:'too-large'|'unreliable'} {
 const verifiedReference=referenceSchema.safeParse(report.reference);
 if(!verifiedReference.success||verifiedReference.data.trim()!==verifiedReference.data)return {ok:false,reason:'unreliable'};
 if(report.findings.length+report.files.length+report.gaps.length+report.bibliography.length>maxReviewEntries)return {ok:false,reason:'too-large'};
 const items=offerReviewItems(report);
 const progress=checklistProgress(items,completed);
 if(!progress)return {ok:false,reason:'unreliable'};
 const marked=new Set(completed);
 const open=items.filter(item=>!marked.has(item.id));
 const encoder=new TextEncoder();
 const chunks:string[]=[];
 let bytes=0;
 const tooLarge=Symbol();const unreliable=Symbol();
 function add(...lines:string[]){
  for(const line of lines){
   if(line.length+1>maxReviewHandoffBytes-bytes)throw tooLarge;
   // Refuse to alter a quotation or emit terminal or bidi control sequences in a plain text file.
   for(let index=0;index<line.length;index++){
    const code=line.charCodeAt(index);
    if((code<32&&code!==9&&code!==10&&code!==13)||(code>=127&&code<=159)||code===0x061c||code===0x200e||code===0x200f
     ||(code>=0x202a&&code<=0x202e)||(code>=0x2066&&code<=0x2069))throw unreliable;
   }
   bytes+=encoder.encode(line).byteLength+1;
   if(bytes>maxReviewHandoffBytes)throw tooLarge;
   chunks.push(line);
  }
 }
 function literal(value:string){
  if(value.length>maxReviewHandoffBytes-bytes)throw tooLarge;
  // Retain original characters and line endings, adding visible structure only.
  return value.replace(/\r\n|[\n\r\u2028\u2029]/g,'$&  | ');
 }
 const field=(label:string,value:string)=>add(`${label}: ${literal(value)}`);
 try{
  add('Podklady pro interní kontrolu');
  field('Název zakázky',report.title);
  add(`Zakázka NEN: ${verifiedReference.data}`,
   `Oficiální profil: https://nen.nipez.cz/verejne-zakazky/detail-zakazky/${verifiedReference.data.replaceAll('/','-')}`);
  field('Analýza z (UTC)',report.checkedAt);
  field('Přehled vytvořen (UTC)',generatedAt);
  add('',
   'Interní pracovní přehled, nikoli nabídka k podání ani potvrzení úplnosti či aktuálnosti. Tento přehled nic nepodává.',
   'Stav vychází z otevřeného kontrolního seznamu a může zahrnovat neuložené změny.',
   'Citace a pokračování převzatých polí jsou uvedeny znakem |.',
   'Zaškrtnutí není nezávislé ověření. Před podáním zkontrolujte aktuální originály na profilu.',
   'Text nabídky, vložené přílohy ani přístup k účtu nejsou součástí tohoto souboru. Dokument sdílejte pouze s oprávněným příjemcem.','',
   `Označeno v návrhu: ${progress.marked} z ${progress.total}`,`Otevřené kroky: ${open.length}`,'');
  if(!open.length)add('Žádný nezaškrtnutý krok v tomto seznamu. Nejde o potvrzení připravenosti.');
  for(const item of open){
   field('K ověření',item.title);
   field('Další krok',item.task);
   for(const evidence of item.evidence??[]){
    const matches=report.bibliography.filter(source=>source.id===evidence.documentId&&source.version===evidence.version);
    if(matches.length===1){
     const source=matches[0];
     field('Podklad',source.name);
     field('Identifikátor souboru',source.fileId);
    }else add('Podklad nelze jednoznačně přiřadit k záznamu stejné verze v analýze.');
    field('Identifikátor dokumentu',evidence.documentId);
    field('Verze v analýze',evidence.version);
    field('Umístění',evidence.locator);
    add('Citace zaznamenaná v analýze:',`  | ${literal(evidence.quote)}`);
   }
   add('');
  }
  const incomplete=report.files.filter(file=>file.status!=='read');
  add('Pokrytí podkladů a mezery');
  if(!report.findings.length)add('Analýza nemá zjištění k zobrazení. Neznamená to, že dokumentace je úplná nebo bez požadavků.');
  if(!incomplete.length&&!report.gaps.length)add('V analýze nejsou uvedeny další mezery nebo nedočtené soubory. Úplnost ověřte v originálu.');
  for(const file of incomplete){
   field(file.status==='partial'?'Přečteno částečně':'Nepodařilo se přečíst',file.name);
   field('Identifikátor souboru v přehledu',file.id);
   for(const note of file.notes)field('Poznámka k četbě',note);
  }
  for(const gap of report.gaps)field('Mezera uvedená v analýze',gap);
  return {ok:true,text:chunks.join('\n')+'\n'};
 }catch(reason){
  if(reason===tooLarge)return {ok:false,reason:'too-large'};
  if(reason===unreliable)return {ok:false,reason:'unreliable'};
  throw reason;
 }
}
