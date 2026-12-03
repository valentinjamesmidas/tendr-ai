import type { NenAnalysis } from '@tendr/schemas';

export const maxReviewHandoffBytes=256*1024;
const maxReviewEntries=200;

type ReviewItem={id:string;title:string;task:string;evidence?:NenAnalysis['findings'][number]['evidence']};

export function offerReviewItems(report:NenAnalysis):ReviewItem[]{
 return [
  ...report.findings.map(finding=>({id:finding.id,title:finding.title,task:finding.action,evidence:finding.evidence})),
  {id:'review-documents',title:'Prověřit úplnost podkladů',task:'Projít aktuální dokumentaci, vysvětlení a soubory k ruční kontrole.'},
  {id:'prepare-price',title:'Doplnit údaje a cenu dodavatele',task:'Použít požadované formuláře, vyplnit nabídkovou cenu a připravit podpis.'},
  {id:'submit',title:'Ověřit lhůtu a způsob podání',task:'Porovnat hotový balíček se zadávací dokumentací a podat jej v NEN.'},
 ];
}

export function buildOfferReviewHandoff(report:NenAnalysis,completed:readonly string[],generatedAt:string):
 {ok:true;text:string}|{ok:false;reason:'too-large'|'unreliable'} {
 if(report.findings.length+report.files.length+report.gaps.length+report.bibliography.length>maxReviewEntries)return {ok:false,reason:'too-large'};
 const items=offerReviewItems(report);
 if(new Set(items.map(item=>item.id)).size!==items.length)return {ok:false,reason:'unreliable'};
 const marked=new Set(completed);
 const open=items.filter(item=>!marked.has(item.id));
 const encoder=new TextEncoder();
 const chunks:string[]=[];
 let bytes=0;
 const tooLarge=Symbol();const unreliable=Symbol();
 function add(...lines:string[]){
  for(const line of lines){
   if(line.length+1>maxReviewHandoffBytes-bytes)throw tooLarge;
   // Refuse to alter a quotation or emit terminal/control sequences in a plain text file.
   for(let index=0;index<line.length;index++){
    const code=line.charCodeAt(index);
    if((code<32&&code!==9&&code!==10&&code!==13)||(code>=127&&code<=159))throw unreliable;
   }
   bytes+=encoder.encode(line).byteLength+1;
   if(bytes>maxReviewHandoffBytes)throw tooLarge;
   chunks.push(line);
  }
 }
 try{
  add('Podklady pro interní kontrolu',report.title,`Zakázka NEN: ${report.reference}`,
   `Oficiální profil: https://nen.nipez.cz/verejne-zakazky/detail-zakazky/${report.reference.replaceAll('/','-')}`,
   `Analýza z (UTC): ${report.checkedAt}`,`Přehled vytvořen (UTC): ${generatedAt}`,'',
   'Interní pracovní přehled, nikoli nabídka k podání ani potvrzení úplnosti či aktuálnosti.',
   'Stav vychází z otevřeného kontrolního seznamu a může zahrnovat neuložené změny.',
   'Zaškrtnutí není nezávislé ověření. Před podáním zkontrolujte aktuální originály na profilu.',
   'Text nabídky, vložené přílohy ani přístup k účtu nejsou součástí tohoto souboru. Dokument sdílejte pouze s oprávněným příjemcem.','',
   `Označeno v návrhu: ${items.length-open.length} z ${items.length}`,`Otevřené kroky: ${open.length}`,'');
  if(!open.length)add('Žádný nezaškrtnutý krok v tomto seznamu. Nejde o potvrzení připravenosti.');
  for(const item of open){
   add(`K ověření: ${item.title}`,`Další krok: ${item.task}`);
   for(const evidence of item.evidence??[]){
    const matches=report.bibliography.filter(source=>source.id===evidence.documentId&&source.version===evidence.version);
    if(matches.length===1){
     const source=matches[0];
     add(`Podklad: ${source.name}`,`Identifikátor souboru: ${source.fileId}`);
    }else add('Podklad nelze jednoznačně přiřadit k záznamu stejné verze v analýze.');
    add(`Identifikátor dokumentu: ${evidence.documentId}`,`Verze v analýze: ${evidence.version}`,
     `Umístění: ${evidence.locator}`,'Citace zaznamenaná v analýze:',evidence.quote);
   }
   add('');
  }
  const incomplete=report.files.filter(file=>file.status!=='read');
  add('Pokrytí podkladů a mezery');
  if(!report.findings.length)add('Analýza nemá zjištění k zobrazení. Neznamená to, že dokumentace je úplná nebo bez požadavků.');
  if(!incomplete.length&&!report.gaps.length)add('V analýze nejsou uvedeny další mezery nebo nedočtené soubory. Úplnost ověřte v originálu.');
  for(const file of incomplete){
   add(`${file.status==='partial'?'Přečteno částečně':'Nepodařilo se přečíst'}: ${file.name} (ID: ${file.id})`);
   for(const note of file.notes)add(note);
  }
  for(const gap of report.gaps)add(`Mezera uvedená v analýze: ${gap}`);
  return {ok:true,text:chunks.join('\n')+'\n'};
 }catch(reason){
  if(reason===tooLarge)return {ok:false,reason:'too-large'};
  if(reason===unreliable)return {ok:false,reason:'unreliable'};
  throw reason;
 }
}
