import { readFile } from 'node:fs/promises';
import { expect,test } from '@playwright/test';

test('connects the four public preparation tools and their downloads from one keyboard-accessible hub',async({page})=>{
 await page.route('**/api/nen/analysis',route=>route.fulfill({json:{available:true}}));
 await page.goto('/');
 const nav=page.getByRole('navigation',{name:'Hlavní navigace'});
 const entry=nav.getByRole('link',{name:'Nástroje',exact:true});
 await entry.focus();await expect(entry).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/\/nastroje$/u);
 await expect(page.getByRole('heading',{name:'Pracovní nástroje'})).toBeVisible();

 await page.getByRole('link',{name:'Otevřít porovnání změn'}).click();
 await expect(page).toHaveURL(/\/porovnani-zmen$/u);
 await page.getByRole('button',{name:'Vyzkoušet ukázku'}).click();
 await page.getByRole('button',{name:'Porovnat texty'}).click();
 await expect(page.getByRole('status')).toHaveText('Přidáno 2, odebráno 1, beze změny 3.');
 await page.getByRole('link',{name:'Všechny nástroje'}).click();

 await page.getByRole('link',{name:'Otevřít mapu příloh'}).click();
 await expect(page).toHaveURL(/\/mapa-priloh$/u);
 await page.getByRole('button',{name:'Načíst historickou ukázku T-DOC'}).click();
 const mapDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Stáhnout vybrané CSV'}).click();
 const csv=await mapDownload;
 expect(csv.suggestedFilename()).toBe('mapa-priloh-T-DOC-ukazka.csv');
 expect(await readFile(await csv.path(),'utf8')).toContain('Po výběru');
 await page.getByRole('link',{name:'Všechny nástroje'}).click();

 await page.getByRole('link',{name:'Přejít do průvodce',exact:true}).click();
 await expect(page).toHaveURL(/\/pruvodce$/u);
 await page.getByRole('link',{name:/Jak zpracovat změny zadání v NEN/u}).click();
 const worksheet=page.waitForEvent('download');
 await page.getByRole('link',{name:'Stáhnout evidenci změn (Markdown)'}).click();
 expect((await worksheet).suggestedFilename()).toBe('evidence-zmen-zadani.md');
 await page.getByRole('link',{name:'Porovnat dvě znění',exact:true}).click();
 await expect(page).toHaveURL(/\/porovnani-zmen$/u);
 await page.getByRole('link',{name:'Všechny nástroje'}).click();

 await page.getByRole('link',{name:'Otevřít ukázkovou analýzu'}).click();
 await expect(page).toHaveURL(/\/#ukazky$/u);
 await page.getByRole('button',{name:/Externí evaluace pro projekt Obec pro všechny.*Otevřít uloženou analýzu/u}).click();
 await page.locator('.nen-report .nen-create-offer').click();
 const offer=page.getByRole('dialog',{name:'Pracovní nabídka'});
 const docxDownload=page.waitForEvent('download');
 await offer.getByRole('button',{name:'Stáhnout návrh DOCX'}).click();
 const docx=await docxDownload;
 expect(docx.suggestedFilename()).toBe('pracovni-nabidka-N006-26-V00015697.docx');
 expect((await readFile(await docx.path())).subarray(0,2).toString('ascii')).toBe('PK');
});

test('exposes all hub actions on a 360-pixel viewport without horizontal scrolling',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('/');
 await page.getByRole('contentinfo').getByRole('link',{name:'Nástroje',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Pracovní nástroje'})).toBeVisible();
 const steps=page.getByRole('list',{name:'Kroky při přípravě nabídky'});
 await expect(steps.getByRole('link')).toHaveCount(4);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
 const action=steps.getByRole('link',{name:'Otevřít mapu příloh'});
 await action.focus();await expect(action).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page.getByRole('heading',{name:'Mapa příloh',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});
