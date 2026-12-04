import type { NenAnalysis } from '../../../packages/schemas/src/index';

const limit=64_000;

// Working appendix, not a validation result. Omit quotes, file contents and account data.
export function offerSourceAppendix(report:NenAnalysis):string[] {
 const rows:string[]=[];
 let size=0;
 function add(line:string) {
  size+=line.length+1;
  if(size>limit)throw new Error('Source appendix exceeds size limit');
  rows.push(line);
 }
 add('Interní příloha. Před sdílením rozhodněte, zda ji ponechat. Nejde o potvrzení úplnosti, aktuálnosti ani připravenosti k podání.');
 add('Zakázka: '+report.reference+' · Snímek analýzy (UTC): '+report.checkedAt);
 if(!report.files.length)add('Snímek neobsahuje přehled souborů.');
 for(const file of report.files) {
  const status=file.status==='read'?'Zpracováno':file.status==='partial'?'Částečně zpracováno':'Nezpracováno';
  add(status+': '+file.name+' ['+file.id+']');
 }
 if(!report.gaps.length)add('Snímek neuvádí další mezery; není to kontrola úplnosti.');
 for(const gap of report.gaps)add('K ručnímu ověření: '+gap);
 if(report.rejectedFindings)add('Zjištění vynechaná bez ověřitelného podkladu: '+report.rejectedFindings+'.');
 const byId=new Map<string,NenAnalysis['bibliography'][number]|null>();
 for(const doc of report.bibliography)byId.set(doc.id,byId.has(doc.id)?null:doc);
 if(!report.findings.length)add('Snímek nedokládá žádné zjištění.');
 for(const finding of report.findings) {
  add('Zjištění ['+finding.id+']: '+finding.title);
  for(const evidence of finding.evidence) {
   const doc=byId.get(evidence.documentId);
   if(!doc||doc.version!==evidence.version){
    add('Podklad ['+evidence.documentId+'] nelze jednoznačně spárovat s verzí zjištění; ověřte originál.');
    continue;
   }
   add('Podklad: '+doc.name+' ['+doc.fileId+' / '+doc.id+'] · Verze: '+evidence.version+' · Místo: '+evidence.locator);
  }
 }
 return rows;
}
