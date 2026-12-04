export const maxComparisonCharacters=24_000;
export const maxComparisonLines=400;

export type DiffKind='unchanged'|'removed'|'added';
export interface DiffLine {
 kind:DiffKind;
 text:string;
 originalLine:number|null;
 revisedLine:number|null;
}
export interface LineComparison {
 lines:DiffLine[];
 added:number;
 removed:number;
 unchanged:number;
}

/** Normalize transport line endings. A single terminal newline is not an extra text line. */
function splitLines(text:string) {
 const normalized=text.replace(/\r\n?/gu,'\n');
 if(!normalized)return [];
 const lines=normalized.split('\n');
 if(normalized.endsWith('\n'))lines.pop();
 return lines;
}

export function countComparisonLines(text:string) {
 return splitLines(text).length;
}

export function comparisonIssue(text:string): 'characters'|'lines'|null {
 if(text.length>maxComparisonCharacters)return 'characters';
 return countComparisonLines(text)>maxComparisonLines?'lines':null;
}

/** An exact line-level LCS; input caps bound the table to 160,801 entries. */
export function compareTenderLines(original:string,revised:string):LineComparison {
 if(comparisonIssue(original)||comparisonIssue(revised))throw new RangeError('Tender comparison limit exceeded');
 const before=splitLines(original),after=splitLines(revised);
 const width=after.length+1;
 const lcs=new Uint16Array((before.length+1)*width);
 for(let a=before.length-1;a>=0;a--){
  const row=a*width,next=(a+1)*width;
  for(let b=after.length-1;b>=0;b--){
   lcs[row+b]=before[a]===after[b] ? 1+lcs[next+b+1] : Math.max(lcs[next+b],lcs[row+b+1]);
  }
 }
 const result:LineComparison={lines:[],added:0,removed:0,unchanged:0};
 let a=0,b=0;
 while(a<before.length||b<after.length){
  if(a<before.length&&b<after.length&&before[a]===after[b]){
   result.lines.push({kind:'unchanged',text:before[a],originalLine:++a,revisedLine:++b});
   result.unchanged++;
  }else if(a<before.length&&(b===after.length||lcs[(a+1)*width+b]>=lcs[a*width+b+1])){
   result.lines.push({kind:'removed',text:before[a],originalLine:++a,revisedLine:null});
   result.removed++;
  }else{
   result.lines.push({kind:'added',text:after[b],originalLine:null,revisedLine:++b});
   result.added++;
  }
 }
 return result;
}

/** Plain-text handoff of the displayed snapshot; never reuses or stores input separately. */
export function buildTenderChangeNote(result:LineComparison) {
 const changed=result.lines.filter(line=>line.kind!=='unchanged');
 const summary=[
  'Tendr | Porovnání změn v zadání',
  'Interní pracovní přehled pouze vloženého prostého textu. Čísla označují řádky vložených verzí, ne stránky zadavatele.',
  'Před úpravou nabídky ověřte závazné znění, přílohy a dopad změny v originálu. Přehled nic nepotvrzuje ani nepodává.',
  '',
  'Přidáno '+result.added+' · Odebráno '+result.removed+' · Beze změny '+result.unchanged,
  '',
 ];
 if(!changed.length)summary.push('Ve vložených textech nebyly nalezeny rozdílné řádky. To nepotvrzuje shodu úplných podkladů.');
 else for(const line of changed){
  const prefix=line.kind==='added'?'[+ nový ř. '+line.revisedLine+'] ':'[− původní ř. '+line.originalLine+'] ';
  summary.push(prefix+(line.text||'(prázdný řádek)'));
 }
 summary.push('', 'DALŠÍ KROK', 'Zdroj a verze v originálu: ', 'Dopad na nabídku a přílohy: ', 'Kdo a do kdy ověří: ', '');
 return summary.join('\n');
}
