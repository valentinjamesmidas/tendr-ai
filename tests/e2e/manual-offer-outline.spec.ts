import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {Uint8ArrayReader,TextWriter,ZipReader} from '@zip.js/zip.js';

for(const width of [320,1440])test(`manual outline requires an explicit action and preserves other fields at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:780});
 await page.route('**/api/account',route=>route.fulfill({json:{customer:{id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'qa@example.test',credits:2}}}));
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.goto('/app/nova');
 await page.waitForLoadState('networkidle');
 const calls:string[]=[];
 page.on('request',request=>{if(new URL(request.url()).pathname.startsWith('/api/'))calls.push(request.method());});
 const stored=()=>page.evaluate(()=>({local:Object.entries(localStorage),session:Object.entries(sessionStorage)}));
 const baseline=await stored();
 await page.getByRole('button',{name:'Začít ruční nabídku',exact:true}).click();
 const editor=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 const title=editor.getByRole('textbox',{name:'Název zakázky',exact:true});
 const reference=editor.getByRole('textbox',{name:'Označení zakázky (volitelné)'});
 const authority=editor.getByRole('textbox',{name:'Zadavatel (volitelné)'});
 const lot=editor.getByRole('textbox',{name:'Část zakázky (volitelné)',exact:true});
 const body=editor.getByRole('textbox',{name:'Text nabídky',exact:true});
 const insert=editor.getByRole('button',{name:'Vložit osnovu nabídky'});
 await title.fill('Vlastní název');
 await reference.fill('E-ZAK QA 12');
 await authority.fill('Modelový zadavatel');
 await expect(body).toHaveValue('');
 await expect(insert).toHaveAccessibleDescription(/ne povinný formulář ani úplná nabídka/);

 await body.fill(' ');
 await expect(insert).toBeDisabled();
 await expect(body).toHaveValue(' ');
 await body.fill('Vlastní text, který musí zůstat.');
 await expect(insert).toBeDisabled();
 await expect(body).toHaveValue('Vlastní text, který musí zůstat.');
 await body.clear();
 await expect(insert).toBeEnabled();
 await authority.focus();
 await page.keyboard.press('Tab');
 await expect(lot).toBeFocused();
 await page.keyboard.press('Tab');
 await expect(insert).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(body).toBeFocused();
 expect(await body.evaluate(input=>(input as HTMLTextAreaElement).selectionStart)).toBe(0);
 await expect(insert).toBeDisabled();

 const outline=await body.inputValue();
 for(const heading of ['Technické řešení','Milníky a převzetí','Doložené reference','Obchodní nabídka','Podklady k doplnění'])expect(outline).toContain('## '+heading);
 await expect(title).toHaveValue('Vlastní název');
 await expect(reference).toHaveValue('E-ZAK QA 12');
 await expect(authority).toHaveValue('Modelový zadavatel');
 await expect(lot).toHaveValue('');

 const edited=outline.replace('[Popište nabízené řešení a přiřaďte ho k požadavkům zadání.]','Upravené znění pro kontrolu.');
 await body.fill(edited);
 await expect(insert).toBeDisabled();
 const jsonPromise=page.waitForEvent('download');
 await editor.getByRole('button',{name:'Stáhnout zálohu JSON'}).click();
 const json=JSON.parse(await readFile(await (await jsonPromise).path(),'utf8'));
 expect(json.draft).toEqual({title:'Vlastní název',reference:'E-ZAK QA 12',authority:'Modelový zadavatel',body:edited});

 await editor.getByRole('button',{name:'Připravit Word ke stažení'}).click();
 const wordPromise=page.waitForEvent('download');
 await editor.getByRole('link',{name:'Stáhnout pracovní návrh ve Wordu'}).click();
 const zip=new ZipReader(new Uint8ArrayReader(await readFile(await (await wordPromise).path())));
 const entry=(await zip.getEntries()).find(item=>item.filename==='word/document.xml');
 if(!entry||entry.directory)throw Error('Missing document.xml');
 const xml=await entry.getData(new TextWriter());
 await zip.close();
 expect(xml).toContain('Upravené znění pro kontrolu.');
 expect(xml).toContain('Milníky a převzetí');
 expect(xml).not.toContain('Popište nabízené řešení');

 expect(await stored()).toEqual(baseline);
 expect(calls).toEqual([]);
 expect(await editor.evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
