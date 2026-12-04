import { BlobReader, TextWriter, ZipReader } from '@zip.js/zip.js';
import { readFile } from 'node:fs/promises';
import { expect,test } from '@playwright/test';

test('downloads the edited working draft as a real DOCX without sending it to the server',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const writes:string[]=[];
 page.on('request',request=>{if(request.method()!=='GET')writes.push(request.url());});
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.goto('/#ukazky');
 await page.getByRole('button',{name:/Externí evaluace pro projekt Obec pro všechny.*Otevřít uloženou analýzu/}).click();
 await page.locator('.nen-report .nen-create-offer').click();
 const offer=page.getByRole('dialog',{name:'Pracovní nabídka'});
 await expect(offer.getByRole('checkbox',{name:'Přidat interní přílohu se zdroji a mezerami'})).toHaveCount(0);
 const draft=offer.getByRole('textbox',{name:'Upravit návrh nabídky'});
 await draft.fill(' ');
 await expect(offer.getByRole('button',{name:'Stáhnout návrh DOCX'})).toBeDisabled();
 await draft.fill('# Nabídka – Žďár\n\n## Řešení\nAktuální úprava & rozpočet.\n- Podklad – vzor.pdf');
 const downloading=page.waitForEvent('download');
 await offer.getByRole('button',{name:'Stáhnout návrh DOCX'}).click();
 const download=await downloading;
 expect(download.suggestedFilename()).toBe('pracovni-nabidka-N006-26-V00015697.docx');
 const data=await readFile(await download.path());
 const zip=new ZipReader(new BlobReader(new Blob([data])));
 try{
  const entries=await zip.getEntries();
  const entry=entries.find(part=>part.filename==='word/document.xml');
  const footer=entries.find(part=>part.filename==='word/footer1.xml');
  if(!footer||footer.directory)throw Error('DOCX footer part not found');
  expect(await footer.getData(new TextWriter())).toContain('> PAGE </w:instrText>');
  if(!entry||entry.directory)throw new Error('DOCX document part not found');
  const contents=await entry.getData(new TextWriter());
  expect(contents).toContain('Aktuální úprava &amp; rozpočet.');
  expect(contents).toContain('Podklad – vzor.pdf');
  expect(contents).toContain('Nabídka – Žďár');
  expect(contents).not.toContain('>Pracovní nabídka</w:t>');
 } finally {await zip.close();}
 await draft.fill('Úvod bez vlastního titulku & text.\n# Pozdější nadpis');
 const fallbackDownloading=page.waitForEvent('download');
 await offer.getByRole('button',{name:'Stáhnout návrh DOCX'}).click();
 const fallback=await fallbackDownloading;
 const fallbackZip=new ZipReader(new BlobReader(new Blob([await readFile(await fallback.path())])));
 try{
  const fallbackPart=(await fallbackZip.getEntries()).find(part=>part.filename==='word/document.xml');
  if(!fallbackPart||fallbackPart.directory)throw Error('DOCX document part not found');
  const xml=await fallbackPart.getData(new TextWriter());
  expect(xml).toContain('>Pracovní nabídka</w:t>');
  expect(xml).toContain('Úvod bez vlastního titulku &amp; text.');
  expect(xml).toContain('Pozdější nadpis');
  expect(xml.match(/w:val="Title"/g)).toHaveLength(1);
  expect(xml.match(/w:val="WorkspaceNotice"/g)).toHaveLength(1);
 }finally{await fallbackZip.close();}
 const markdown=page.waitForEvent('download');
 await offer.getByRole('button',{name:'Stáhnout návrh',exact:true}).click();
 expect((await markdown).suggestedFilename()).toBe('nabidka-N006-26-V00015697.md');
 expect(writes).toEqual([]);
 const actionBar=offer.locator('.customer-dialog-actions');
 expect(await actionBar.evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
});
