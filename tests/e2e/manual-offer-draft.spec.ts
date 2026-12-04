import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {Uint8ArrayReader,TextWriter,ZipReader} from '@zip.js/zip.js';

const customer={id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'qa@example.test',credits:2};

test('a manual non-NEN offer has no API or storage side effects and exports an actual Word file',async({page})=>{
 await page.setViewportSize({width:320,height:780});
 await page.route('**/api/account',route=>route.fulfill({json:{customer}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.goto('/app/nova');
 const start=page.getByRole('button',{name:'Začít ruční nabídku',exact:true});
 await expect(start).toBeVisible();
 await expect(page.getByRole('textbox',{name:/Číslo veřejné zakázky/})).toHaveValue('');
 await page.waitForLoadState('networkidle');
 const calls:string[]=[];
 page.on('request',request=>{if(new URL(request.url()).pathname.startsWith('/api/'))calls.push(request.method()+' '+request.url());});
 const stored=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const baseline=await stored();
 await start.focus();
 await page.keyboard.press('Enter');
 const editor=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 await expect(editor.getByRole('heading',{name:'Ruční pracovní nabídka'})).toBeFocused();
 await expect(editor).toContainText('nečerpá kredit');
 const title=editor.getByRole('textbox',{name:'Název zakázky',exact:true});
 const body=editor.getByRole('textbox',{name:'Text nabídky',exact:true});
 const prepare=editor.getByRole('button',{name:'Připravit Word ke stažení',exact:true});
 const downloadLink=editor.getByRole('link',{name:'Stáhnout pracovní návrh ve Wordu',exact:true});
 const longTitle='Ruční test zakázky & <ověření> „ČR“ '+ 'X'.repeat(160);
 const longReference='E-ZAK soubor M-428 & <revize> '+ 'R'.repeat(60);
 const longBody='Ručně napsaný vlastní text bez podkladů z NEN. & <kontrola> '+ 'b'.repeat(49700)+' KONEC DLOUHÉHO TEXTU';
 await expect(title).toHaveValue('');
 await expect(body).toHaveValue('');
 await expect(prepare).toBeDisabled();
 await title.fill(longTitle);
 await editor.getByRole('textbox',{name:'Označení zakázky (volitelné)'}).fill(longReference);
 await body.fill(longBody);
 await page.keyboard.press('Escape');
 await expect(editor.getByRole('button',{name:'Pokračovat v úpravách'})).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(body).toBeFocused();
 await expect(body).toHaveValue(longBody);
 expect(await stored()).toEqual(baseline);
 expect(calls).toEqual([]);

 let emitted=0;
 page.on('download',()=>{emitted++;});
 await prepare.click();
 await expect(downloadLink).toBeFocused();
 await expect(downloadLink).toHaveAttribute('href',/^blob:/);
 expect(emitted).toBe(0);
 // Simulate the browser preventing the first click: the file must still be available.
 await downloadLink.evaluate(anchor=>anchor.addEventListener('click',event=>event.preventDefault(),{once:true}));
 await downloadLink.click();
 expect(emitted).toBe(0);
 await expect(downloadLink).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(editor.getByRole('region',{name:'Potvrzení zavření'})).toContainText('ověřte, že jste aktuální Word našli');
 await editor.getByRole('button',{name:'Pokračovat v úpravách'}).click();
 const download=page.waitForEvent('download');
 await downloadLink.click();
 const file=await download;
 expect(emitted).toBe(1);
 expect(file.suggestedFilename()).toBe('rucni-pracovni-nabidka.docx');
 const zip=new ZipReader(new Uint8ArrayReader(await readFile(await file.path())));
 const entries=await zip.getEntries();
 const entry=entries.find(e=>e.filename==='word/document.xml');
 const footer=entries.find(e=>e.filename==='word/footer1.xml');
 if(!entry||entry.directory||!footer||footer.directory)throw Error('Missing Word document or footer XML');
 const xml=await entry.getData(new TextWriter());
 expect(await footer.getData(new TextWriter())).toContain('> PAGE </w:instrText>');
 expect(xml.match(/w:val="Title"/g)).toHaveLength(1);
 expect(xml.match(/w:val="WorkspaceNotice"/g)).toHaveLength(1);
 expect(xml).not.toContain('>Pracovní nabídka</w:t>');
 await zip.close();
 expect(xml).toContain('Ruční test zakázky &amp; &lt;ověření&gt; „ČR“ '+ 'X'.repeat(160));
 expect(xml).toContain('E-ZAK soubor M-428 &amp; &lt;revize&gt; '+ 'R'.repeat(60));
 expect(xml).toContain('Ručně napsaný vlastní text bez podkladů z NEN. &amp; &lt;kontrola&gt;');
 expect(xml).toContain('b'.repeat(49700)+' KONEC DLOUHÉHO TEXTU');
 expect(await page.evaluate(text=>new DOMParser().parseFromString(text,'application/xml').querySelector('parsererror')===null,xml)).toBe(true);
 expect(xml).not.toContain('N006/');
 await expect(editor.getByText('Word je připravený.',{exact:false})).toBeVisible();
 expect(calls).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

 await expect(downloadLink).toBeVisible(); // A second click can download again.
 await editor.getByRole('button',{name:'Zavřít ruční nabídku',exact:true}).click();
 await expect(editor.getByRole('region',{name:'Potvrzení zavření'})).toBeVisible();
 await editor.getByRole('button',{name:'Pokračovat v úpravách'}).click();
 await body.fill('Nová neexportovaná změna.');
 await expect(downloadLink).toHaveCount(0);
 let reloadWarning='';
 page.once('dialog',async alert=>{reloadWarning=alert.type();await alert.accept();});
 await page.reload();
 expect(reloadWarning).toBe('beforeunload');
 await page.getByRole('button',{name:'Začít ruční nabídku'}).click();
 await expect(editor.getByRole('textbox',{name:'Název zakázky',exact:true})).toHaveValue('');
 await expect(editor.getByRole('textbox',{name:'Text nabídky',exact:true})).toHaveValue('');
 await expect(editor.getByRole('textbox',{name:'Označení zakázky (volitelné)'})).toHaveValue('');
 expect(await stored()).toEqual(baseline);
 expect(calls.filter(call=>!call.startsWith('GET '))).toEqual([]);
});

for(const width of [320,1440])test(`local JSON round trip, rejection and explicit replacement at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:780});
 await page.route('**/api/account',route=>route.fulfill({json:{customer}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.goto('/app/nova');
 await page.waitForLoadState('networkidle');
 const allWrites:string[]=[];
 const unexpectedLoads:string[]=[];
 page.on('request',request=>{
  if(!['GET','HEAD'].includes(request.method()))allWrites.push(request.url());
  if(new URL(request.url()).pathname==='/not-an-image')unexpectedLoads.push(request.url());
 });
 const storage=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const baseline=await storage();
 const start=page.getByRole('button',{name:'Začít ruční nabídku',exact:true});
 await start.click();
 const editor=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 const title=editor.getByRole('textbox',{name:'Název zakázky',exact:true});
 const reference=editor.getByRole('textbox',{name:'Označení zakázky (volitelné)'});
 const authority=editor.getByRole('textbox',{name:'Zadavatel (volitelné)'});
 const body=editor.getByRole('textbox',{name:'Text nabídky',exact:true});
 const backup=editor.getByRole('button',{name:'Stáhnout zálohu JSON'});
 const load=editor.getByRole('button',{name:'Vybrat zálohu JSON'});
 const confirm=editor.getByRole('region',{name:'Potvrzení načtení zálohy'});
 const fields={title:'Nabídka „Školní jídelna“',reference:'E-ZAK 026/7',authority:'Příspěvková organizace',
  body:'Příloha: <img src="/not-an-image">\nPodmínky & cena v Kč.'};
 await expect(editor).toContainText('nešifrovaný text');
 await expect(backup).toBeDisabled();
 await title.fill(fields.title);
 await reference.fill(fields.reference);
 await authority.fill(fields.authority);
 await body.fill(fields.body);
 const downloadable=page.waitForEvent('download');
 await backup.click();
 const exported=await downloadable;
 expect(exported.suggestedFilename()).toBe('rucni-pracovni-nabidka.json');
 const bytes=await readFile(await exported.path());
 expect(JSON.parse(bytes.toString('utf8'))).toEqual({format:'tendr-manual-offer',version:1,draft:fields});

 async function choose(buffer:Buffer){
  const next=page.waitForEvent('filechooser');
  await load.click();
  await (await next).setFiles({name:'zkusebni-zaloha.json',mimeType:'application/json',buffer});
 }
 await editor.getByRole('button',{name:'Zavřít ruční nabídku'}).click();
 await editor.getByRole('button',{name:'Zavřít a zahodit text'}).click();
 await start.click();
 await expect(title).toHaveValue('');
 await expect(body).toHaveValue('');
 await choose(bytes);
 await expect(title).toHaveValue('');
 await expect(confirm.getByRole('button',{name:'Zrušit načtení'})).toBeFocused();
 await confirm.getByRole('button',{name:'Otevřít návrh ze souboru'}).click();
 await expect(load).toBeFocused();
 await expect(title).toHaveValue(fields.title);
 await expect(reference).toHaveValue(fields.reference);
 await expect(authority).toHaveValue(fields.authority);
 await expect(body).toHaveValue(fields.body);

 const drafts=[
  {file:Buffer.from('not JSON'),text:'Soubor není platná záloha'},
  {file:Buffer.from(JSON.stringify({...JSON.parse(bytes.toString()),version:2})),text:'Tuto verzi zálohy Tendr neumí otevřít'},
  {file:Buffer.alloc(320*1024+1,0x78),text:'Soubor je příliš velký'},
 ];
 await body.fill('Rozpracovaná nová verze.');
 for(const item of drafts){
  await choose(item.file);
  await expect(editor.getByRole('alert')).toContainText(item.text);
  await expect(body).toHaveValue('Rozpracovaná nová verze.');
  await expect(confirm).toHaveCount(0);
 }
 await choose(bytes);
 await expect(confirm).toContainText('přepíšete všechna pole');
 await expect(body).toHaveValue('Rozpracovaná nová verze.');
 await page.keyboard.press('Escape');
 await expect(confirm).toHaveCount(0);
 await expect(load).toBeFocused();
 await expect(body).toHaveValue('Rozpracovaná nová verze.');
 await choose(bytes);
 await confirm.getByRole('button',{name:'Nahradit návrh ze souboru'}).click();
 await expect(body).toHaveValue(fields.body);
 await expect(editor.locator('img[src="/not-an-image"]')).toHaveCount(0);
 await expect(editor.getByText('Návrh ze souboru je otevřený jen na této stránce.')).toBeVisible();
 expect(await editor.evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(await storage()).toEqual(baseline);
 expect(allWrites).toEqual([]);
 expect(unexpectedLoads).toEqual([]);
});

for(const width of [320,1440])test(`manual draft copies only entered body or offers a keyboard fallback at ${width}px`,async({page,context})=>{
 await page.setViewportSize({width,height:780});
 if(width===1440)await context.grantPermissions(['clipboard-read','clipboard-write']);
 else await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new DOMException('Denied','NotAllowedError'))}});
 });
 await page.route('**/api/account',route=>route.fulfill({json:{customer}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.goto('/app/nova');
 await page.waitForLoadState('networkidle');
 const requests:string[]=[];
 page.on('request',r=>requests.push(r.url()));
 const storage=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const baseline=await storage();
 await page.getByRole('button',{name:'Začít ruční nabídku'}).click();
 const editor=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 const body=editor.getByRole('textbox',{name:'Text nabídky',exact:true});
 const copy=editor.getByRole('button',{name:'Zkopírovat jen text nabídky'});
 const text='  Čerstvá pracovní nabídka\nCena: čtyři tisíce Kč. <p>Neformátovat</p>  ';
 await expect(copy).toBeDisabled();
 await editor.getByRole('textbox',{name:'Název zakázky',exact:true}).fill('Interní název');
 await editor.getByRole('textbox',{name:'Zadavatel (volitelné)'}).fill('Interní zadavatel');
 await expect(copy).toBeDisabled();
 if(width===1440)await page.evaluate(()=>navigator.clipboard.writeText('Původní obsah schránky'));
 await body.fill(text);
 if(width===1440)expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Původní obsah schránky');
 await copy.focus();
 await page.keyboard.press('Enter');
 if(width===1440){
  await expect(editor.getByText('Text nabídky je ve schránce.',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(text);
 }else{
  await expect(editor.getByText(/Prohlížeč schránku nezpřístupnil/)).toBeVisible();
  const fallback=editor.getByRole('button',{name:'Označit text pro ruční kopírování'});
  await page.keyboard.press('Tab');
  await expect(fallback).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(body).toBeFocused();
  expect(await body.evaluate((field:HTMLTextAreaElement)=>field.value.slice(field.selectionStart,field.selectionEnd))).toBe(text);
  await expect(editor).toContainText('Kopírování nic nepodává.');
 }
 await expect(body).toHaveValue(text);
 await body.fill('Upravený text nabídky');
 await expect(editor.getByText(/Text nabídky je ve schránce|Prohlížeč schránku nezpřístupnil/)).toHaveCount(0);
 if(width===1440)expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(text);
 expect(await editor.evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(await storage()).toEqual(baseline);
 expect(requests).toEqual([]);
});

test('editing a pending clipboard snapshot or importing a JSON backup never reports that the current text was copied',async({page})=>{
 await page.addInitScript(()=>{
  let resolveCopy=()=>{};
  const writes:string[]=[];
  Object.defineProperty(navigator,'clipboard',{value:{writeText:(text:string)=>{
   writes.push(text);
   return new Promise<void>(resolve=>{resolveCopy=resolve;});
  }}});
  Object.defineProperty(window,'offerClipboardTest',{value:{writes,complete:()=>resolveCopy()}});
 });
 await page.route('**/api/account',route=>route.fulfill({json:{customer}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.goto('/app/nova');
 await page.getByRole('button',{name:'Začít ruční nabídku'}).click();
 const editor=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 const body=editor.getByRole('textbox',{name:'Text nabídky',exact:true});
 const copy=editor.getByRole('button',{name:'Zkopírovat jen text nabídky'});
 const notice=editor.getByText('Text nabídky je ve schránce.',{exact:true});
 const complete=()=>page.evaluate(()=>{
  const hooks=Reflect.get(window,'offerClipboardTest') as {writes:string[];complete:()=>void};
  hooks.complete();
  return [...hooks.writes];
 });
 await body.fill('První text.');
 await copy.click();
 await expect(copy).toBeDisabled();
 await body.fill('Druhá verze.');
 await expect(copy).toBeDisabled();
 expect(await complete()).toEqual(['První text.']);
 await expect(copy).toBeEnabled();
 await expect(notice).toHaveCount(0);
 await copy.click();
 expect(await complete()).toEqual(['První text.','Druhá verze.']);
 await expect(notice).toBeVisible();

 const picker=page.waitForEvent('filechooser');
 await editor.getByRole('button',{name:'Vybrat zálohu JSON'}).click();
 const backup={format:'tendr-manual-offer',version:1,draft:{title:'',reference:'',authority:'',body:'Třetí text ze zálohy.'}};
 await (await picker).setFiles({name:'zkusebni-zaloha.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await editor.getByRole('button',{name:'Nahradit návrh ze souboru'}).click();
 await expect(body).toHaveValue(backup.draft.body);
 await expect(notice).toHaveCount(0);
 expect(await complete()).toEqual(['První text.','Druhá verze.']);
 await expect(editor).toContainText('další úpravy ji nemění');
});
