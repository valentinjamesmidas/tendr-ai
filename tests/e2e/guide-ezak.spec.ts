import {expect, test} from '@playwright/test';

const guidePath='/pruvodce/jak-pripravit-nabidku-v-e-zak';

for (const width of [320,1440]) test(`E-ZAK guide to a manual working Word at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:840});
 const writes:string[]=[];
 await page.route('**/api/**',route=>{
  const request=route.request();
  const path=new URL(request.url()).pathname;
  if(request.method()!=='GET'){writes.push(path);return route.abort();}
  if(path==='/api/account')return route.fulfill({json:{customer:{id:'27cd53f6-ec36-4f34-8547-98e716bdf5f0',email:'synthetic@example.test',credits:2}}});
  if(path==='/api/nen/analysis')return route.fulfill({json:{available:true}});
  return route.abort();
 });
 await page.goto('/pruvodce');
 await page.getByRole('link',{name:'Jak připravit nabídku ze zadání v E-ZAK'}).click();
 await expect(page).toHaveURL(new RegExp(guidePath+'$'));
 await expect(page.getByRole('heading',{name:'Jak připravit nabídku ze zadání v E-ZAK',level:1})).toBeVisible();
 await expect(page).toHaveTitle('Jak připravit nabídku ze zadání v E-ZAK | tendr.ai');
 await expect(page.locator('article')).toContainText('Tendr nepřebírá podklady z E-ZAK automaticky.');
 await page.getByRole('radio',{name:/Použít starý ceník/}).focus();
 await page.keyboard.press('Space');
 await expect(page.locator('#ezak-stres').getByRole('status')).toContainText('Starý ceník nenahrazuje novou přílohu.');
 await page.keyboard.press('ArrowDown');
 await expect(page.locator('#ezak-stres').getByRole('status')).toContainText('Cenu schvalte až po ověření nové přílohy.');
 await expect(page.getByRole('link',{name:/oficiální vysvětlení, strany 1/})).toHaveAttribute('href',/document_45779\//);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.getByRole('link',{name:'Otevřít ruční návrh nabídky'}).click();
 await expect(page).toHaveURL(/\/app\/nova$/);
 await page.getByRole('button',{name:'Začít ruční nabídku'}).click();
 const editor=page.getByRole('dialog',{name:'Ruční pracovní nabídka'});
 await editor.getByRole('textbox',{name:'Název zakázky'}).fill('Modelový návrh pro E-ZAK');
 await editor.getByRole('textbox',{name:/Označení zakázky/}).fill('P26V00000118');
 await editor.getByRole('textbox',{name:'Text nabídky'}).fill('Pracovní text. Nová cenová příloha vyžaduje kontrolu.');
 await editor.getByRole('button',{name:'Připravit Word ke stažení'}).click();
 const download=page.waitForEvent('download');
 await editor.getByRole('link',{name:'Stáhnout pracovní návrh ve Wordu'}).click();
 expect((await download).suggestedFilename()).toBe('rucni-pracovni-nabidka.docx');
 expect(writes).toEqual([]);
});

test('historic currency correction leads to a separate editable Word, with no draft carried over',async({page},info)=>{
 await page.setViewportSize({width:320,height:844});
 const denied:string[]=[];
 // Vite dev uses an HMR socket; the separate compiled probe denies all WebSockets.
 await page.route('**/*',route=>{
  const q=route.request(),u=new URL(q.url());
  if(u.origin!==new URL(info.project.use.baseURL!).origin||q.method()!=='GET'){
   denied.push(u.pathname);return route.abort();
  }
  if(u.pathname==='/api/account')return route.fulfill({json:{customer:null}});
  if(u.pathname.startsWith('/api/')){denied.push(u.pathname);return route.abort();}
  return route.continue();
 });
 await page.goto(guidePath);
 const toc=page.getByRole('navigation',{name:'Obsah návodu'});
 await toc.getByRole('link',{name:'Vyměňte krycí list a zkontrolujte měnu i jednotku'}).press('Enter');
 await expect(page).toHaveURL(/#ezak-mena-jednotka$/);
 const card=page.locator('#ezak-mena-jednotka');
 await expect(card).toContainText('EUR bez DPH za jednu jednotku');
 await expect(card).toContainText('Zakázka je zadaná a nelze do ní podávat nabídky.');
 await expect(card.getByRole('link',{name:'Vysvětlení č. 1 a nový editovatelný krycí list'})).toHaveAttribute('href','https://mfcr.ezak.cz/contract_display_inbox_12132.html');
 await expect(card.getByText('Fiktivní příklad:',{exact:false})).toBeHidden();
 await card.locator('summary').press('Enter');
 await expect(card.getByText('Fiktivní příklad:',{exact:false})).toBeVisible();
 await expect(card).toContainText('1 012,50 EUR je až součet');
 await expect(card).toContainText('nic se do něj z tohoto návodu automaticky nepřenese');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await card.getByRole('link',{name:/Nanečisto upravit a stáhnout Word na jiné IT zakázce/}).press('Enter');
 await expect(page).toHaveURL(/\/ukazka-nabidky$/);
 await expect(page.getByRole('heading',{name:'Ukázková pracovní nabídka',level:1})).toBeVisible();
 const draft=page.locator('.example-editor textarea').first();
 expect(await draft.inputValue()).not.toContain('P19V00000059');
 expect(await draft.inputValue()).not.toContain('101,25 EUR');
 await draft.fill('Fiktivní interní poznámka: jednotku a měnu ověří kalkulant.');
 const downloading=page.waitForEvent('download');
 await page.getByRole('button',{name:'Stáhnout ukázku ve Wordu (.docx)'}).press('Enter');
 const download=await downloading;
 expect(download.suggestedFilename()).toMatch(/\.docx$/);
 await download.saveAs(info.outputPath('archival-example-edit.docx'));
 expect(denied).toEqual([]);
});
