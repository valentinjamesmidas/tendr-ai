import {expect,test} from '@playwright/test';

const route='/pruvodce/jak-znovu-pouzit-firemni-referenci';
const worksheet='/pruvodce-materialy/karta-firemni-reference.md';
for(const width of [320,390,1440]){
 test('reference exercise stays local at '+width+'px',async ({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto(route);
  await expect(page.getByRole('heading',{level:1})).toHaveText('Jak znovu použít firemní referenci, aniž zkopírujete chybu do další nabídky');
  await expect(page).toHaveTitle(/Jak znovu použít firemní referenci/);
  const control=page.getByLabel('Pro který požadavek kartu kontrolujete?');
  const guess=page.getByLabel('Váš odhad podle karty');
  const result=page.locator('#reuse-posouzeni').getByRole('status');
  await expect(result).toContainText('Vyberte požadavek');
  const requests:string[]=[];
  page.on('request',req=>{if(req.method()!=='GET'||new URL(req.url()).pathname.startsWith('/api/'))requests.push(req.method()+' '+req.url());});
  await control.selectOption('company');
  await guess.selectOption('candidate');
  await expect(result).toContainText('Kandidát ke kontrole');
  await expect(result.getByRole('link')).toHaveAttribute('href','https://zakazky.muni.cz/document_154215/ce91b25c19db2fd926f410d2c4491876-1-4-formular-nabidky-docx');
  await control.selectOption('team');
  await expect(result).not.toContainText('Kandidát ke kontrole');
  await guess.selectOption('candidate');
  await expect(result).toContainText('Porovnejte svůj odhad s dokladem');
  await expect(result).toContainText('Chybí doklad o práci osoby');
  await expect(result).toContainText('300 000 Kč');
  await control.selectOption('service');
  await guess.selectOption('no-match');
  await expect(result).toContainText('Doložená servisní část nesedí');
  await expect(result).toContainText('190 000 Kč');
  await expect(result.getByRole('link')).toHaveAttribute('href','https://nen.nipez.cz/file?id=4845094352#page=4');
  await control.selectOption('');
  await expect(result).toContainText('Vyberte požadavek');
  expect(requests).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 });
}
test('guide hub links and downloads the blank Markdown worksheet',async ({page,request})=>{
 await page.goto('/pruvodce');
 const link=page.locator('main a[href="'+route+'"]').first();
 await expect(link).toBeVisible();
 await link.click();
 await expect(page).toHaveURL(new RegExp(route+'$'));
 const response=await request.get(worksheet);
 expect(response.ok()).toBeTruthy();
 const body=await response.text();
 expect(body).toContain('# Karta ověřené reference');
 expect(body).toContain('Rozhodné datum, období a minimální hodnota: ___');
 const download=page.waitForEvent('download');
 await page.getByRole('link',{name:'Stáhnout kartu reference (Markdown)'}).click();
 expect((await download).suggestedFilename()).toBe('karta-firemni-reference.md');
});
