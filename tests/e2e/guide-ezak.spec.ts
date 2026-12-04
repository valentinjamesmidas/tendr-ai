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
