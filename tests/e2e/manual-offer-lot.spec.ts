import {expect,test} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {Uint8ArrayReader,TextWriter,ZipReader} from '@zip.js/zip.js';

const customer={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'qa@example.test',credits:2};
const draft={title:'Fiktivní příprava nabídky',reference:'MODEL-26/57',authority:'Cvičný zadavatel',body:'Rozsah a cenu ověříme samostatně.'};
const first='B – Přístroje & <vzorek> **doslova**';
const second='C – Školení';
const accountRoute='/api/account';
const nenRoute='/api/nen/analysis';

for(const width of [320,390,1440])test(`manual lot is local, separates Word and preserves legacy backups at ${width}px`,async({page,baseURL})=>{
 const origin=new URL(baseURL!).origin;
 const blocked:string[]=[],mocked:string[]=[],errors:string[]=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/*',route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.origin!==origin||request.method()!=='GET'){
   blocked.push(request.method()+' '+url.href);return route.abort();
  }
  if(url.pathname===accountRoute){mocked.push(accountRoute);return route.fulfill({json:{customer}});}
  if(url.pathname===nenRoute){mocked.push(nenRoute);return route.fulfill({json:{available:true}});}
  if(url.pathname.startsWith('/api/')){blocked.push(url.pathname);return route.abort();}
  return route.continue();
 });
 await page.setViewportSize({width,height:width===320?568:844});
 await page.goto('/app/nova');
 const start=page.getByRole('button',{name:'Začít ruční nabídku',exact:true});
 await start.click();
 const editor=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 const title=editor.getByRole('textbox',{name:'Název zakázky',exact:true});
 const notice=editor.getByRole('textbox',{name:'Část zakázky (volitelné)',exact:true});
 const reference=editor.getByRole('textbox',{name:'Označení zakázky (volitelné)',exact:true});
 const buyer=editor.getByRole('textbox',{name:'Zadavatel (volitelné)',exact:true});
 const body=editor.getByRole('textbox',{name:'Text nabídky',exact:true});
 const prepare=editor.getByRole('button',{name:'Připravit Word ke stažení'});
 const word=editor.getByRole('link',{name:'Stáhnout pracovní návrh ve Wordu'});
 const json=editor.getByRole('button',{name:'Stáhnout zálohu JSON'});
 const input=editor.locator('input[type=file]');
 const storage=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const before=await storage();
 const folder=process.env.TENDR_MANUAL_LOT_PROOF;
 let downloads=0;
 page.on('download',()=>downloads++);
 async function saveWord(caseName:string,expectedName:string){
  await prepare.click();
  await expect(word).toBeFocused();
  const event=page.waitForEvent('download');
  await page.keyboard.press('Enter');
  const file=await event;
  expect(file.suggestedFilename()).toBe(expectedName);
  const bytes=await readFile(await file.path());
  if(folder)await writeFile(folder+`/${caseName}-${width}.docx`,bytes);
  const zip=new ZipReader(new Uint8ArrayReader(bytes));
  try{
   const item=(await zip.getEntries()).find(x=>x.filename==='word/document.xml');
   if(!item||item.directory)throw Error('Missing Word document');
   return await item.getData(new TextWriter());
  }finally{await zip.close();}
 }
 await title.fill(draft.title);
 await reference.fill(draft.reference);
 await buyer.fill(draft.authority);
 await body.fill(draft.body);
 await expect(notice).toHaveValue('');
 await expect(notice).toHaveAccessibleDescription(/označení jedné části.*oddělené od čísla zakázky/);
 expect((await notice.boundingBox())!.height).toBeGreaterThanOrEqual(44);
 await buyer.focus();
 await page.keyboard.press('Tab');
 await expect(notice).toBeFocused();
 await notice.fill('\u200B');
 await expect(notice).toHaveAttribute('aria-invalid','true');
 await expect(prepare).toBeDisabled();
 await expect(json).toBeDisabled();
 await notice.fill(first);
 await expect(notice).not.toHaveAttribute('aria-invalid','true');
 if(folder)await editor.locator('.manual-offer-lot').screenshot({path:folder+`/lot-field-${width}.png`});
 await prepare.click();
 await expect(word).toBeFocused();
 expect(downloads).toBe(0);
 await notice.fill(second);
 await expect(word).toHaveCount(0);
 await expect(reference).toHaveValue(draft.reference);
 await expect(body).toHaveValue(draft.body);
 const xmlC=await saveWord('C','rucni-pracovni-nabidka-cast-c-skoleni.docx');
 expect(xmlC).toContain('Část zakázky: C – Školení');
 expect(xmlC).not.toContain('Přístroje');
 await notice.fill(first);
 const xmlB=await saveWord('B','rucni-pracovni-nabidka-cast-b-pristroje-vzorek-doslova.docx');
 expect(xmlB).toContain('Část zakázky: B – Přístroje &amp; &lt;vzorek&gt; **doslova**');
 expect(xmlB.indexOf('Část zakázky:')).toBeLessThan(xmlB.indexOf('Text nabídky'));
 expect(xmlB).toContain('Označení zakázky: MODEL-26/57');
 expect(xmlB).toContain('Zadavatel: Cvičný zadavatel');
 expect(xmlB).not.toContain('Interní kontrola zadávacích podkladů');
 await expect(editor).toContainText('starší verze Tendru neumí otevřít');
 const event=page.waitForEvent('download');
 await json.click();
 const backup=await event;
 const bytes=await readFile(await backup.path());
 expect(backup.suggestedFilename()).toBe('rucni-pracovni-nabidka-cast-b-pristroje-vzorek-doslova.json');
 expect(JSON.parse(bytes.toString())).toEqual({format:'tendr-manual-offer',version:2,draft:{...draft,lot:first}});
 if(folder)await writeFile(folder+`/B-${width}.json`,bytes);
 await notice.fill(second);
 await input.setInputFiles({name:'model.json',mimeType:'application/json',buffer:bytes});
 const confirmation=editor.getByRole('region',{name:'Potvrzení načtení zálohy'});
 await expect(confirmation).toContainText(first);
 await expect(confirmation.getByRole('button',{name:'Zrušit načtení'})).toBeFocused();
 await confirmation.getByRole('button',{name:'Zrušit načtení'}).click();
 await expect(notice).toHaveValue(second);
 await input.setInputFiles({name:'model.json',mimeType:'application/json',buffer:bytes});
 await confirmation.getByRole('button',{name:'Nahradit návrh ze souboru'}).click();
 await expect(notice).toHaveValue(first);
 await expect(word).toHaveCount(0);
 const old=Buffer.from(JSON.stringify({format:'tendr-manual-offer',version:1,draft},null,2)+'\n');
 await input.setInputFiles({name:'starsi.json',mimeType:'application/json',buffer:old});
 await expect(confirmation).not.toContainText('Část v záloze');
 await confirmation.getByRole('button',{name:'Nahradit návrh ze souboru'}).click();
 await expect(notice).toHaveValue('');
 const xmlLegacy=await saveWord('legacy','rucni-pracovni-nabidka.docx');
 expect(xmlLegacy).not.toContain('Část zakázky:');
 const e=page.waitForEvent('download');
 await json.click();
 const legacy=await e;
 expect(legacy.suggestedFilename()).toBe('rucni-pracovni-nabidka.json');
 expect(await readFile(await legacy.path())).toEqual(old);
 if(folder)await writeFile(folder+`/legacy-${width}.json`,old);
 expect(blocked).toEqual([]);
 expect(errors).toEqual([]);
 expect(new Set(mocked)).toEqual(new Set([accountRoute,nenRoute]));
 expect(await storage()).toEqual(before);
 expect(await editor.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(downloads).toBe(5);
});
