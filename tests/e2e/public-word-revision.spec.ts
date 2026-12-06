import { expect,test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { Uint8ArrayReader,TextWriter,ZipReader } from '@zip.js/zip.js';

for(const width of [320,390,1440])test(`public Word: edits invalidate a completed export at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:800});
 const calls:string[]=[];
 await page.route('**/api/**',route=>{
  const r=route.request(),path=new URL(r.url()).pathname;calls.push(r.method()+' '+path);
  return path==='/api/account'&&r.method()==='GET'?route.fulfill({json:{customer:null}}):route.abort();
 });
 await page.goto('/ukazka-nabidky');
 const status=page.getByRole('status');
 const button=page.getByRole('button',{name:'Stáhnout ukázku ve Wordu (.docx)',exact:true});
 const handoff=page.getByRole('complementary',{name:'Co dál po stažení ukázky'});
 const fields=page.getByRole('textbox');
 const initial=await fields.first().inputValue();
 const storage=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const before=await storage();
 await expect(status).toBeEmpty();
 const one='Syntetická první verze: Žďár & Příbram <doklad>.';
 const two='Syntetická druhá verze: Čáslav & Tábor <revize>.';
 const extra='Syntetická úprava dalšího oddílu.';
 async function exportWord(contains:string[],without:string[]=[]){
  const next=page.waitForEvent('download');await button.press('Enter');const doc=await next;
  expect(doc.suggestedFilename()).toBe('ukazkova-pracovni-nabidka-P26V00002347.docx');
  const parts=new ZipReader(new Uint8ArrayReader(await readFile(await doc.path())));
  try{
   const entry=(await parts.getEntries()).find(p=>p.filename==='word/document.xml');
   if(!entry||entry.directory)throw Error('Missing document.xml');
   const xml=await entry.getData(new TextWriter());
   for(const phrase of contains)expect(xml).toContain(phrase);
   for(const phrase of without)expect(xml).not.toContain(phrase);
  }finally{await parts.close();}
  await expect(status).toHaveText('Stažení ukázky bylo vyžádáno.');
  await expect(handoff).toBeVisible();
 }
 await fields.first().fill(one);
 await expect(status).toBeEmpty();
 await exportWord(['Žďár &amp; Příbram &lt;doklad&gt;']);
 await fields.last().fill(extra);
 await expect(status).toHaveText(/Text se změnil. Stáhněte Word znovu/u);
 await expect(handoff).toHaveCount(0);
 await fields.first().fill(two);
 await exportWord(['Čáslav &amp; Tábor &lt;revize&gt;',extra],['Žďár &amp; Příbram']);
 await page.getByRole('button',{name:'Obnovit výchozí text'}).press('Enter');
 await expect(fields.first()).toHaveValue(initial);
 await expect(status).toHaveText(/Text se změnil/u);
 await expect(handoff).toHaveCount(0);
 await exportWord(['Historická ukázka, není určena k podání'],[extra,'Čáslav &amp; Tábor']);
 await page.getByRole('button',{name:'Obnovit výchozí text'}).press('Enter');
 await expect(status).toHaveText('Stažení ukázky bylo vyžádáno.');
 expect(await storage()).toEqual(before);
 expect(calls.every(c=>c==='GET /api/account')).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
});

test('public Word: a changed or abandoned pending snapshot never triggers a download',async({page})=>{
 await page.route('**/api/**',route=>route.fulfill({json:{customer:null}}));
 await page.goto('/ukazka-nabidky');
 const downloads:string[]=[];
 page.on('download',d=>downloads.push(d.suggestedFilename()));
 const button=page.getByRole('button',{name:'Stáhnout ukázku ve Wordu (.docx)',exact:true});
 const first=page.getByRole('textbox').first();
 const status=page.getByRole('status');
 const slowWord=()=>page.evaluate(()=>{
  const native=Response.prototype.blob;
  Response.prototype.blob=async function(){
   Response.prototype.blob=native;
   const body=native.call(this);
   await new Promise<void>(resolve=>{
    document.addEventListener('tendr-test-unblock-word',()=>resolve(),{once:true});
    document.documentElement.dataset.wordInFlight='true';
   });
   return body;
  };
 });
 const parked=async()=>await expect(page.locator('html')).toHaveAttribute('data-word-in-flight','true');
 const resume=()=>page.evaluate(()=>{
  delete document.documentElement.dataset.wordInFlight;
  document.dispatchEvent(new Event('tendr-test-unblock-word'));
 });
 await slowWord();
 await first.fill('Syntetický rozpracovaný export A');
 await button.click();
 await parked();
 await expect(status).toHaveText('Připravuji Word z aktuálního textu.');
 await first.fill('Syntetický rozpracovaný export B');
 await expect(status).toHaveText(/Word nebyl stažen/u);
 await resume();
 await expect(button).toBeEnabled();
 expect(downloads).toEqual([]);
 const next=page.waitForEvent('download');await button.click();await next;
 await expect(status).toHaveText('Stažení ukázky bylo vyžádáno.');
 expect(downloads).toHaveLength(1);
 await slowWord();
 await button.click();
 await parked();
 await page.getByRole('link',{name:'Pracovní nástroje',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Pracovní nástroje',level:1})).toBeVisible();
 await resume();
 await page.getByRole('link',{name:'Prohlédnout ukázkovou pracovní nabídku'}).click();
 await expect(status).toBeEmpty();
 expect(downloads).toHaveLength(1);
});
