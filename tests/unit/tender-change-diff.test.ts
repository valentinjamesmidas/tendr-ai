import { describe,expect,it } from 'vitest';
import { buildTenderChangeNote, compareTenderLines, comparisonIssue, countComparisonLines, maxComparisonCharacters, maxComparisonLines } from '../../apps/web/src/tender-change-diff';

describe('exact pasted tender line comparison',()=>{
 it('marks modified lines as replacement, adds missing lines, and locates both versions',()=>{
  const result=compareTenderLines('Část A\nDvě reference.\nČást B','Část A\nTři reference.\nHarmonogram.\nČást B');
  expect(result).toEqual({removed:1,added:2,unchanged:2,lines:[
   {kind:'unchanged',text:'Část A',originalLine:1,revisedLine:1},
   {kind:'removed',text:'Dvě reference.',originalLine:2,revisedLine:null},
   {kind:'added',text:'Tři reference.',originalLine:null,revisedLine:2},
   {kind:'added',text:'Harmonogram.',originalLine:null,revisedLine:3},
   {kind:'unchanged',text:'Část B',originalLine:3,revisedLine:4},
  ]});
 });

 it('normalizes LF/CRLF and preserves interior blanks, tabs, whitespace and diacritics',()=>{
  expect(compareTenderLines('Příloha\r\n\r\n\tÚdaje\r\n','Příloha\n\n\tÚdaje').unchanged).toBe(3);
  const changed=compareTenderLines('Příloha \nPožadavek','Příloha\nPozadavek');
  expect(changed).toMatchObject({unchanged:0,added:2,removed:2});
  expect(changed.lines.some(line=>line.kind==='removed'&&line.text==='Příloha ')).toBe(true);
  expect(countComparisonLines('')).toBe(0);
  expect(countComparisonLines('\n')).toBe(1);
  expect(countComparisonLines('a\n\n')).toBe(2);
 });

 it('reconstructs both original sequences around moved or repeated lines',()=>{
  const before=['A','opakování','B','opakování','C'];
  const after=['A','B','opakování','C','opakování'];
  const result=compareTenderLines(before.join('\n'),after.join('\n'));
  expect(result.unchanged).toBe(4);
  expect(result.lines.filter(line=>line.kind!=='added').map(line=>line.text)).toEqual(before);
  expect(result.lines.filter(line=>line.kind!=='removed').map(line=>line.text)).toEqual(after);
  expect(compareTenderLines('','doplnit').lines).toEqual([{kind:'added',text:'doplnit',originalLine:null,revisedLine:1}]);
  expect(compareTenderLines('smazat','').lines).toEqual([{kind:'removed',text:'smazat',originalLine:1,revisedLine:null}]);
 });

 it('enforces explicit limits rather than silently truncating',()=>{
  const maxText='a'.repeat(maxComparisonCharacters);
  expect(comparisonIssue(maxText)).toBeNull();
  expect(comparisonIssue(maxText+'a')).toBe('characters');
  const maxLines=Array.from({length:maxComparisonLines},(_,index)=>'A'+index).join('\n');
  expect(comparisonIssue(maxLines+'\n')).toBeNull();
  expect(comparisonIssue(maxLines+'\nDalší')).toBe('lines');
  expect(()=>compareTenderLines(maxLines+'\nDalší','')).toThrow(RangeError);
  const result=compareTenderLines(maxLines,maxLines.replace(/A/gu,'B'));
  expect(result).toMatchObject({added:400,removed:400,unchanged:0});
 });
});

describe('downloadable internal change note',()=>{
 it('copies changed text and exact line locations, omits unchanged text and leaves validation to people',()=>{
  const text=buildTenderChangeNote(compareTenderLines('Beze změny – interní\nDvě reference.\n\nKonec','Beze změny – interní\nTři reference.\nPřiložte harmonogram.\nKonec'));
  expect(text).toContain('[− původní ř. 2] Dvě reference.');
  expect(text).toContain('[− původní ř. 3] (prázdný řádek)');
  expect(text).toContain('[+ nový ř. 2] Tři reference.');
  expect(text).toContain('[+ nový ř. 3] Přiložte harmonogram.');
  expect(text).not.toContain('Beze změny – interní');
  expect(text).toContain('Zdroj a verze v originálu: ');
  expect(text).toContain('ne stránky zadavatele');
 });
 it('does not imply completeness when the submitted text is identical',()=>{
  const text=buildTenderChangeNote(compareTenderLines('Stejný text','Stejný text'));
  expect(text).toContain('nebyly nalezeny rozdílné řádky');
  expect(text).toContain('nepotvrzuje shodu úplných podkladů');
  expect(text).not.toContain('Stejný text');
 });
 it('never truncates the bounded export; long text and text-like markup stay verbatim',()=>{
  const line='<img src="local"> =nevyhodnocovat\t ';
  const raw='Ž'.repeat(maxComparisonCharacters-line.length)+line;
  expect(buildTenderChangeNote(compareTenderLines('',raw))).toContain('[+ nový ř. 1] '+raw);
 });
});
