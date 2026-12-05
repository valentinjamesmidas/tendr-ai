import {expect,test} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {Uint8ArrayReader,TextWriter,ZipReader} from '@zip.js/zip.js';

const customer={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'qa@example.test',credits:2};

for(const [width,height] of [[320,568],[390,844],[1440,900]])test(`manual offer starts above the fold and prioritizes working Word at ${width}px`,async({page,baseURL})=>{
 const origin=new URL(baseURL!).origin;
 const unexpected:string[]=[];
 const pageErrors:string[]=[];
 page.on('pageerror',error=>pageErrors.push(error.message));
 await page.route('**/*',route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin!==origin||request.method()!=='GET'){
   unexpected.push(request.method()+' '+url.pathname);return route.abort();
  }
  if(url.pathname==='/api/account')return route.fulfill({json:{customer}});
  if(url.pathname==='/api/nen/analysis')return route.fulfill({json:{available:true}});
  if(url.pathname.startsWith('/api/')){unexpected.push(url.pathname);return route.abort();}
  return route.continue();
 });
 await page.setViewportSize({width,height});
 await page.goto('/app/nova');
 const start=page.getByRole('button',{name:'Začít ruční nabídku',exact:true});
 await expect(start).toBeVisible();
 await expect(start).toHaveAccessibleDescription('Pro E-ZAK i jiné profily. Bez analýzy a bez kreditu.');
 await expect(page.getByRole('heading',{name:'Najděte zakázku v NEN'})).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);
 const bounds=await start.boundingBox();
 expect(await page.evaluate(()=>scrollY)).toBe(0);
 expect(bounds?.height).toBeGreaterThanOrEqual(44);
 expect(bounds?.y).toBeGreaterThanOrEqual(0);
 expect((bounds?.y??0)+(bounds?.height??0)).toBeLessThanOrEqual(height);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(await start.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('.saas-intake')!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 const storage=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const baseline=await storage();
 let emitted=0;
 page.on('download',()=>emitted++);
 await start.focus();
 await page.keyboard.press('Enter');
 const editor=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 await expect(editor.getByRole('heading',{name:'Ruční pracovní nabídka'})).toBeFocused();
 await expect(editor.getByText('Jen v této otevřené stránce.',{exact:true})).toBeInViewport();
 await expect(editor).toContainText('nečerpá kredit');
 await expect(editor).toContainText('nešifrovaný text');
 const title=editor.getByRole('textbox',{name:'Název zakázky',exact:true});
 const body=editor.getByRole('textbox',{name:'Text nabídky',exact:true});
 const prepare=editor.getByRole('button',{name:'Připravit Word ke stažení'});
 const word=editor.getByRole('link',{name:'Stáhnout pracovní návrh ve Wordu'});
 await expect(prepare).toBeDisabled();
 await title.fill('Modelová ruční nabídka');
 await body.fill('Pracovní rozsah pro modelový test.');
 await page.keyboard.press('Tab');
 await expect(prepare).toBeFocused();
 await expect(prepare).toBeInViewport();
 expect((await prepare.boundingBox())?.height).toBeGreaterThanOrEqual(44);
 await page.keyboard.press('Enter');
 await expect(word).toBeFocused();
 await expect(word).toBeInViewport();
 expect(emitted).toBe(0);
 {
  await expect(word).toHaveAccessibleDescription(/Word je pracovní text.*Word ji nenahrazuje/);
  const help=editor.locator('.word-original-help');
  const summary=help.locator('summary');
  await expect(help.locator('ol')).toBeHidden();
  await page.keyboard.press('Tab');
  await expect(summary).toBeFocused();
  expect((await summary.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.keyboard.press('Space');
  await expect(help.locator('ol')).toBeVisible();
  await expect(help).toContainText('3 600 Kč bez DPH');
  await expect(help).toContainText('Tendr tabulku neotevírá, nevyplňuje ani neověřuje');
  expect(await help.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  const limit=help.locator('details > p');
  await limit.scrollIntoViewIfNeeded();
  await expect(limit).toBeInViewport({ratio:0.99});
  if(process.env.TENDR_WORD_ORIGINAL_PROOF)await help.screenshot({path:process.env.TENDR_WORD_ORIGINAL_PROOF+'/manual-'+width+'.png'});
  await page.keyboard.press('Space');
  await expect(help.locator('ol')).toBeHidden();
  await expect(title).toHaveValue('Modelová ruční nabídka');
  await expect(body).toHaveValue('Pracovní rozsah pro modelový test.');
  expect(emitted).toBe(0);
  await page.keyboard.press('Shift+Tab');
  await expect(word).toBeFocused();
 }
 const wait=page.waitForEvent('download');
 await page.keyboard.press('Enter');
 const file=await wait;
 expect(file.suggestedFilename()).toBe('rucni-pracovni-nabidka.docx');
 const zip=new ZipReader(new Uint8ArrayReader(await readFile(await file.path())));
 try{
  const part=(await zip.getEntries()).find(entry=>entry.filename==='word/document.xml');
  if(!part||part.directory)throw Error('Missing document.xml');
  const xml=await part.getData(new TextWriter());
  expect(xml).toContain('Pracovní rozsah pro modelový test.');
  expect(xml).not.toContain('Interní kontrola zadávacích podkladů');
  expect(xml).not.toContain('3 600 Kč bez DPH');
  if(process.env.TENDR_WORD_ORIGINAL_PROOF)await writeFile(process.env.TENDR_WORD_ORIGINAL_PROOF+'/manual-'+width+'.xml',xml);
 }finally{await zip.close();}
 expect(emitted).toBe(1);
 await body.fill('Druhá modelová revize.');
 await expect(word).toHaveCount(0);
 await page.keyboard.press('Escape');
 await expect(editor.getByRole('button',{name:'Pokračovat v úpravách'})).toBeFocused();
 await editor.getByRole('button',{name:'Zavřít a zahodit text'}).click();
 await expect(editor).toHaveCount(0);
 await expect(start).toBeFocused();
 expect(await storage()).toEqual(baseline);
 expect(unexpected).toEqual([]);
 expect(pageErrors).toEqual([]);
});
