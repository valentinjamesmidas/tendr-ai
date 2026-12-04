import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {Uint8ArrayReader,TextWriter,ZipReader} from '@zip.js/zip.js';

for(const viewport of [{width:320,height:568},{width:1440,height:900}])test(`public example keyboard start focuses the first field next to the real Word download at ${viewport.width}px`,async({page})=>{
 await page.setViewportSize(viewport);
 const calls:string[]=[];
 const writes:string[]=[];
 page.on('request',request=>{if(!['GET','HEAD'].includes(request.method()))writes.push(request.url());});
 await page.route('**/api/**',route=>{
  const request=route.request();
  const path=new URL(request.url()).pathname;
  calls.push(request.method()+' '+path);
  if(request.method()!=='GET')return route.abort();
  if(path==='/api/account')return route.fulfill({json:{customer:null}});
  if(path==='/api/nen/analysis')return route.fulfill({json:{available:true}});
  return route.abort();
 });
 await page.goto('/');
 const demo=page.getByRole('link',{name:'Vyzkoušet Word bez účtu',exact:true});
 await demo.focus();
 await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/\/ukazka-nabidky$/);
 await expect(page.getByRole('heading',{name:'Ukázková pracovní nabídka',level:1})).toBeVisible();
 await page.waitForLoadState('networkidle');
 const expectedReads=[...calls];
 const store=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const stored=await store();
 const start=page.getByRole('link',{name:'Začít upravovat ukázku',exact:true});
 const field=page.getByRole('textbox',{name:'Předmět plnění'});
 const word=page.getByRole('button',{name:'Stáhnout ukázku ve Wordu (.docx)',exact:true});
 await expect(word).toHaveCount(1);
 await start.focus();
 await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/\/ukazka-nabidky#pracovni-text$/);
 await expect(field).toBeFocused();
 await expect(field).toBeInViewport({ratio:1});
 await expect(word).toBeInViewport({ratio:1});
 const edited='Klávesnicí zadaný text ukázky: Žďár & Příbram <doklad>.';
 await page.keyboard.press('ControlOrMeta+a');
 await page.keyboard.insertText(edited);
 await expect(field).toHaveValue(edited);
 await page.keyboard.press('Tab');
 await expect(word).toBeFocused();
 const pending=page.waitForEvent('download');
 await page.keyboard.press('Enter');
 const artifact=await pending;
 expect(artifact.suggestedFilename()).toBe('ukazkova-pracovni-nabidka-P26V00002347.docx');
 const parts=new ZipReader(new Uint8ArrayReader(await readFile(await artifact.path())));
 try{
  const doc=(await parts.getEntries()).find(p=>p.filename==='word/document.xml');
  if(!doc||doc.directory)throw Error('Missing native Word document part');
  const xml=await doc.getData(new TextWriter());
  expect(xml).toContain('Klávesnicí zadaný text ukázky: Žďár &amp; Příbram &lt;doklad&gt;.');
  expect(xml).toContain('Historická ukázka, není určena k podání');
  expect(xml).toContain('<w:body>');
 }finally{await parts.close();}
 expect(await store()).toEqual(stored);
 expect(calls).toEqual(expectedReads);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);

 await page.getByRole('link',{name:'Začít přípravu vlastní nabídky',exact:true}).click();
 await expect(page).toHaveURL(/\/app\/nova$/);
 await expect(page.getByRole('button',{name:'Přihlásit se',exact:true})).toBeVisible();
 await expect(page.getByText('Text ani údaje z veřejné ukázky se nepřenášejí.',{exact:false})).toBeVisible();
 expect(calls.every(call=>['GET /api/account','GET /api/nen/analysis'].includes(call))).toBe(true);
 expect(writes).toEqual([]);
 expect(await store()).toEqual(stored);
});
