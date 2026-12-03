import { BlobReader, TextWriter, ZipReader } from '@zip.js/zip.js';
import { SaxesParser } from 'saxes';
import { describe,expect,it } from 'vitest';
import { docxMimeType, makeOfferDocx, offerDocxFilename } from '../../apps/web/src/offer-docx';

describe('editable DOCX offer export',()=>{
 it('generates a valid Word package with Czech text, native sections and editable lists',async()=>{
  const text=[
   '# Pracovní nabídka – Žďár & Příbram',
   'Číslo zakázky NEN N006/26/V00015697',
   '## Údaje dodavatele',
   'Alžběta Šťastná\tIČO 12345678',
   '### Předpoklady',
   '## Podklady k dopracování',
   '3. **Lhůta**',
   '   - Podklad – zadávací-podmínky.pdf, s. 7',
   '     > „Předložte prohlášení <30 dní>.“',
   '4. Kvalifikace',
   '- Doplňte potvrzení.',
   'Poznámka: https://example.test/odkaz (prostý text).',
  ].join('\r\n');
  const docx=await makeOfferDocx(text);
  expect(docx.type).toBe(docxMimeType);
  const zip=new ZipReader(new BlobReader(docx));
  try{
   const entries=await zip.getEntries();
   expect(entries.map(entry=>entry.filename).sort()).toEqual([
    '[Content_Types].xml','_rels/.rels','word/_rels/document.xml.rels','word/document.xml','word/numbering.xml','word/styles.xml',
   ]);
   const parts=new Map<string,string>();
   for(const entry of entries){
    if(entry.directory) throw new Error('No directory entries expected');
    const contents=await entry.getData(new TextWriter());
    new SaxesParser({xmlns:true}).write(contents).close();
    parts.set(entry.filename,contents);
   }
   expect(parts.get('[Content_Types].xml')).toContain('application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml');
   expect(parts.get('_rels/.rels')).toContain('Target="word/document.xml"');
   expect(parts.get('word/_rels/document.xml.rels')).toContain('Target="numbering.xml"');
   expect(parts.get('word/_rels/document.xml.rels')).not.toContain('External');
   const body=parts.get('word/document.xml');
   expect(body).toContain('Pracovní nabídka – Žďár &amp; Příbram');
   expect(body).toContain('w:pStyle w:val="Title"');
   expect(body).toContain('w:pStyle w:val="Heading1"');
   expect(body).toContain('w:pStyle w:val="Heading2"');
   expect(body).toContain('w:pStyle w:val="SourceQuote"');
   expect(body).toContain('Podklad – zadávací-podmínky.pdf, s. 7');
   expect(body).toContain('„Předložte prohlášení &lt;30 dní&gt;.“');
   expect(body).toContain('w:ilvl w:val="1"');
   expect(body).toContain('w:tab');
   expect(body).toContain('Před podáním ověřte aktuální zadávací podklady');
   expect(body).toContain('https://example.test/odkaz');
   expect(body).not.toContain('<w:hyperlink');
   expect(parts.get('word/styles.xml')).toContain('w:lang w:val="cs-CZ"');
   expect(parts.get('word/numbering.xml')).toContain('w:startOverride w:val="3"');
   expect((body??'').match(/w:numId w:val="2"/g)).toHaveLength(2);
  } finally {await zip.close();}
 });

 it('treats text as data, and never emits XML controls, markup or active links from the draft',async()=>{
  const draft=['### Rozpočet', 'h'+String.fromCharCode(0)+'odnota '+String.fromCharCode(0xd800),
   '</w:t><w:hyperlink r:id="malicious">Odkaz</w:hyperlink>', "Citát & 'uvozovky'"].join('\n');
  const zip=new ZipReader(new BlobReader(await makeOfferDocx(draft)));
  try{
   const doc=(await zip.getEntries()).find(entry=>entry.filename==='word/document.xml');
   if(!doc||doc.directory)throw new Error('Document missing');
   const xml=await doc.getData(new TextWriter());
   new SaxesParser({xmlns:true}).write(xml).close();
   expect(xml).not.toContain(String.fromCharCode(0));
   expect(xml).not.toContain('�');
   expect(xml).not.toContain('<w:hyperlink');
   expect(xml).toContain('&lt;/w:t&gt;&lt;w:hyperlink');
   expect(xml).toContain('Citát &amp; &apos;uvozovky&apos;');
  } finally {await zip.close();}
 });

 it('rejects empty or oversized content and builds a safe file name',async()=>{
  await expect(makeOfferDocx('   ')).rejects.toThrow('Empty working draft');
  await expect(makeOfferDocx('a'.repeat(1_000_001))).rejects.toThrow('exceeds size limit');
  expect(offerDocxFilename('N006/26/V00015697')).toBe('pracovni-nabidka-N006-26-V00015697.docx');
  expect(offerDocxFilename('../../unsafe<script>')).toBe('pracovni-nabidka-UNSAFE-SCRIPT.docx');
 });
});
