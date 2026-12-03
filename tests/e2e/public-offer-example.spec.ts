import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';

function documentXml(bytes:Buffer) {
 const end=bytes.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));
 if(end<0)throw new Error('Missing ZIP directory');
 const total=bytes.readUInt16LE(end+10);
 let entry=bytes.readUInt32LE(end+16);
 for(let i=0;i<total;i++) {
  if(bytes.readUInt32LE(entry)!==0x02014b50)throw new Error('Invalid ZIP directory entry');
  const nameLength=bytes.readUInt16LE(entry+28), extraLength=bytes.readUInt16LE(entry+30), commentLength=bytes.readUInt16LE(entry+32);
  if(bytes.toString('utf8',entry+46,entry+46+nameLength)==='word/document.xml') {
   const method=bytes.readUInt16LE(entry+10), length=bytes.readUInt32LE(entry+20), local=bytes.readUInt32LE(entry+42);
   const from=local+30+bytes.readUInt16LE(local+26)+bytes.readUInt16LE(local+28);
   const data=bytes.subarray(from,from+length);
   return (method===8?inflateRawSync(data):data).toString('utf8');
  }
  entry+=46+nameLength+extraLength+commentLength;
 }
 throw new Error('Missing word/document.xml');
}

test('historical public sample exports edited content and retains source provenance on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/nastroje');
 await page.getByRole('link',{name:'Prohlédnout ukázkovou pracovní nabídku'}).click();
 await expect(page).toHaveURL(/\/ukazka-nabidky$/);
 await expect(page.getByRole('heading',{name:'Ukázková pracovní nabídka',level:1})).toBeVisible();
 await expect(page.locator('.example-historical')).toContainText('Ukázka není určena k podání.');
 await expect(page.locator('.example-dossier')).toContainText('P26V00002347');
 await expect(page.getByRole('link',{name:'Upravený návrh smlouvy',exact:true}).first()).toHaveAttribute('href',/zakazky\.spucr\.cz\/document_download_322628\.html$/);
 await expect(page.locator('.example-requirements li')).toHaveCount(6);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
 const editor=page.getByRole('textbox',{name:'Předmět plnění'});
 await editor.fill('Vlastní testovací text pouze pro tuto výukovou ukázku.');
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'Stáhnout ukázku ve Wordu (.docx)'}).click();
 const artifact=await download;
 expect(artifact.suggestedFilename()).toBe('ukazkova-pracovni-nabidka-P26V00002347.docx');
 const xml=documentXml(await readFile(await artifact.path()));
 expect(xml).toContain('Vlastní testovací text pouze pro tuto výukovou ukázku.');
 expect(xml).toContain('Historická ukázka, není určena k podání');
 expect(xml).toContain('P26V00002347');
 expect(xml).toContain('zakazky.spucr.cz/contract_display_54707.html');
 await page.getByRole('button',{name:'Obnovit výchozí text'}).click();
 await expect(editor).toHaveValue(/NÁZEV A VERZE ŘEŠENÍ/);
 await page.reload();
 await expect(page.getByRole('heading',{name:'Ukázková pracovní nabídka',level:1})).toBeVisible();
 await expect(page.getByRole('link',{name:'Začít přípravu vlastní nabídky'})).toHaveAttribute('href','/app/nova');
});
