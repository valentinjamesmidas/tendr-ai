import { BlobReader, TextWriter, ZipReader } from '@zip.js/zip.js';
import { SaxesParser } from 'saxes';
import { describe,expect,it } from 'vitest';
import { docxMimeType, makeOfferDocx, offerDocxFilename } from '../../apps/web/src/offer-docx';

describe('editable DOCX offer export',()=>{
 it('generates a valid Word package with Czech text, native sections and editable lists',async()=>{
  const text=[
   '',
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
    '[Content_Types].xml','_rels/.rels','word/_rels/document.xml.rels','word/document.xml','word/footer1.xml','word/numbering.xml','word/styles.xml',
   ]);
   const parts=new Map<string,string>();
   for(const entry of entries){
    if(entry.directory) throw new Error('No directory entries expected');
    expect([entry.lastModDate.getFullYear(),entry.lastModDate.getMonth(),entry.lastModDate.getDate()]).toEqual([1980,0,1]);
    const contents=await entry.getData(new TextWriter());
    new SaxesParser({xmlns:true}).write(contents).close();
    parts.set(entry.filename,contents);
   }
   expect(parts.get('[Content_Types].xml')).toContain('application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml');
   expect(parts.get('[Content_Types].xml')).toContain('PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"');
   expect(parts.get('_rels/.rels')).toContain('Target="word/document.xml"');
   expect(parts.get('word/_rels/document.xml.rels')).toContain('Target="numbering.xml"');
   expect(parts.get('word/_rels/document.xml.rels')).not.toContain('External');
   expect(parts.get('word/_rels/document.xml.rels')).toContain('Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"');
   expect(parts.get('word/footer1.xml')).toContain('<w:instrText xml:space="preserve"> PAGE </w:instrText>');
   expect(parts.get('word/footer1.xml')).toContain('w:fldCharType="end"');
   const body=parts.get('word/document.xml');
   expect(body).toContain('Pracovní nabídka – Žďár &amp; Příbram');
   expect(body).toContain('<w:footerReference w:type="default" r:id="rId3"/>');
   expect(body).toContain('w:pStyle w:val="Title"');
   expect(body?.match(/w:val="Title"/g)).toHaveLength(1);
   expect(body?.match(/w:val="WorkspaceNotice"/g)).toHaveLength(1);
   expect(body).not.toContain('>Pracovní nabídka</w:t>');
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

 it.each([
  ['První věta & část.\n# Pozdější nadpis', 'První věta &amp; část.', 'Pozdější nadpis'],
  ['\n  ## Rozpočet\nObyčejný text.', 'Rozpočet', 'Obyčejný text.'],
  ['# ###\nPo prázdném titulku.', '###', 'Po prázdném titulku.'],
  ['    # Odsazený text\n- Předložte doklad.', 'Odsazený text', 'Předložte doklad.'],
 ])('adds one native title and notice before surviving body when there is no proper first H1',async(draft,first,second)=>{
  const zip=new ZipReader(new BlobReader(await makeOfferDocx(draft)));
  try{
   const doc=(await zip.getEntries()).find(entry=>entry.filename==='word/document.xml');
   if(!doc||doc.directory)throw Error('Document missing');
   const xml=await doc.getData(new TextWriter());
   expect(xml.match(/w:val="Title"/g)).toHaveLength(1);
   expect(xml.match(/w:val="WorkspaceNotice"/g)).toHaveLength(1);
   expect(xml).toContain('>Pracovní nabídka</w:t>');
   expect(xml.indexOf('>Pracovní nabídka</w:t>')).toBeLessThan(xml.indexOf('w:val="WorkspaceNotice"'));
   expect(xml.indexOf('w:val="WorkspaceNotice"')).toBeLessThan(xml.indexOf('>'+first+'</w:t>'));
   expect(xml.indexOf('>'+first+'</w:t>')).toBeLessThan(xml.indexOf('>'+second+'</w:t>'));
  }finally{await zip.close();}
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

it('adds an optional separate editable review page without altering the working draft',async()=>{
 async function xml(draft:string,appendix?:string[]){
  const zip=new ZipReader(new BlobReader(await makeOfferDocx(draft,appendix)));
  try{
   const entry=(await zip.getEntries()).find(part=>part.filename==='word/document.xml');
   if(!entry||entry.directory)throw Error('Missing document.xml');
   const value=await entry.getData(new TextWriter());
   new SaxesParser({xmlns:true}).write(value).close();
   return value;
  }finally{await zip.close();}
 }
 const draft='# Pracovní nabídka\nNezměněný text & cena.';
 const plain=await xml(draft);
 const review=await xml(draft,['Interní informace <zdroj> & **bez formátování**']);
 expect(review).toContain(plain.split('<w:sectPr>')[0].trim());
 expect(plain).not.toContain('Interní kontrola zadávacích podkladů');
 expect(review).toContain('<w:pageBreakBefore/>');
 expect(review).toContain('Interní informace &lt;zdroj&gt; &amp; **bez formátování**');
 expect(offerDocxFilename('N006/26/V00034418',true)).toBe('pracovni-nabidka-N006-26-V00034418-interni-kontrola.docx');
});
