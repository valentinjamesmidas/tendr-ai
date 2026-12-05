import { expect, test } from '@playwright/test';

test('archived NEN result and working-offer views share the same visual system on mobile', async ({ page }) => {
 await page.setViewportSize({width:390,height:844});
 await page.route('**/api/nen/analysis', route => route.fulfill({json:{available:true}}));
 await page.route('**/api/account', route => route.fulfill({json:{customer:null}}));
 await page.goto('/#ukazky');
 await page.getByRole('button',{name:/Externí evaluace pro projekt Obec pro všechny.*Otevřít uloženou analýzu/}).click();
 const report=page.locator('.nen-report');
 await expect(report.locator('.nen-report-head h2')).toHaveCSS('color','rgb(245, 248, 255)');
 await expect(report.getByRole('button',{name:'Vytvořit nabídku'})).toHaveCSS('color','rgb(22, 56, 110)');
 expect(await report.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
 await report.getByRole('button',{name:'Vytvořit nabídku'}).click();
 const dialog=page.getByRole('dialog',{name:'Pracovní nabídka'});
 const editor=dialog.getByRole('textbox',{name:'Upravit návrh nabídky'});
 await expect(editor).toBeVisible();
 await expect(editor).toHaveCSS('font-size','16px');
 expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
 await dialog.getByRole('button',{name:/Kontrolní seznam/}).click();
 await expect(dialog.getByRole('progressbar',{name:'Zaškrtnuté kroky'})).toBeVisible();
 await dialog.getByRole('button',{name:'E-mail s přílohami'}).click();
 await expect(dialog.getByRole('button',{name:'Stáhnout zprávu (.eml)'})).toBeVisible();
 await dialog.getByRole('button',{name:'Zavřít',exact:true}).click();
 await expect(dialog).toHaveCount(0);
 await page.getByRole('button',{name:'Přihlásit se',exact:true}).click();
 const accountDialog=page.getByRole('dialog');
 await expect(accountDialog.getByRole('textbox',{name:'E-mail'})).toHaveCSS('font-size','16px');
 expect(await accountDialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
});
