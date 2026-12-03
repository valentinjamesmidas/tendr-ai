import {readFile} from 'node:fs/promises';
import {expect,test} from '@playwright/test';

test('IT bid decision starts from the guide hub and works with a keyboard on narrow screens',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('/pruvodce');
 await page.getByRole('link',{name:'Má smysl podat nabídku na IT zakázku?'}).click();
 const route='/pruvodce/ma-smysl-podat-nabidku-na-it-zakazku';
 await expect(page).toHaveURL(new RegExp(route+'$'));
 await expect(page).toHaveTitle('Má smysl podat nabídku na IT zakázku? | tendr.ai');
 const result=page.getByRole('status').filter({hasText:'Pracovní doporučení'});
 await expect(result).toContainText('Čeká na ověření');
 const references=page.getByRole('combobox',{name:'Reference a kvalifikace'});
 await references.focus();
 await page.keyboard.press('End');
 await expect(references).toHaveValue('stop');
 await expect(result).toContainText('Nepodáváme');
 await expect(result).toContainText('Reference a kvalifikace');
 await page.keyboard.press('Tab');
 await expect(page.getByRole('combobox',{name:'Technické plnění a servis'})).toBeFocused();
 for(const label of ['Reference a kvalifikace','Technické plnění a servis','Cena a kapacita','Doklady a podání']){
  await page.getByRole('combobox',{name:label}).selectOption('ready');
 }
 await expect(result).toContainText('Připravujeme');
 await page.getByRole('button',{name:'Vrátit volby na začátek'}).click();
 await expect(result).toContainText('Čeká na ověření');
 await references.selectOption('stop');
 await page.reload();
 await expect(result).toContainText('Čeká na ověření');
 await expect(references).toHaveValue('unknown');
 await expect(page.getByText(/Profil uvádí stav Zrušen/)).toBeVisible();
 await expect(page.getByRole('link',{name:'NEN: původní zadávací dokumentace T-DOC'})).toHaveAttribute('href',/4226343417$/);
 const download=page.waitForEvent('download');
 await page.getByRole('link',{name:'Stáhnout rozhodovací mapu (Markdown)'}).click();
 const artifact=await download;
 expect(artifact.suggestedFilename()).toBe('rozhodnuti-it-zakazka.md');
 expect(await readFile(await artifact.path(),'utf8')).toContain('Originální soubor a verze');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
 await page.getByRole('link',{name:'Začít přípravu nabídky',exact:true}).click();
 await expect(page).toHaveURL(/#nabidka$/);
 await expect(page.getByRole('heading',{name:'Začněte vlastní nabídku'})).toBeVisible();
});
