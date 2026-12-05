import {expect,test} from '@playwright/test';

test('public manual backup help separates the four destinations on mobile',async({page})=>{
 await page.setViewportSize({width:320,height:800});
 await page.route('**/api/account',route=>route.fulfill({json:{customer:null}}));
 await page.goto('/');
 const faq=page.getByText('Jak se vrátím k rozepsané nabídce mimo NEN?',{exact:true});
 await faq.focus();
 await page.keyboard.press('Enter');
 await page.getByRole('link',{name:'Projděte postup zálohy a obnovy.'}).click();
 await expect(page).toHaveURL(/jak-pripravit-nabidku-na-software-v-dns$/);
 await page.getByRole('navigation',{name:'Obsah návodu'}).getByRole('link',{name:'Jak zálohovat ruční nabídku a vrátit se k ní'}).click();
 const help=page.locator('.dns-file-help');
 await expect(help.getByText('Záloha není šifrovaná.',{exact:true})).toBeVisible();
 await expect(help.getByText('nahradí celý návrh',{exact:true})).toBeVisible();
 await expect(help.getByText(/Starší verze Tendru zálohu s částí neotevřou/)).toBeVisible();
 await expect(help.getByText(/Záloha bez části vyprázdní i dříve vyplněnou část/)).toBeVisible();
 await expect(help).not.toContainText('čtyři pole');
 await expect(help.getByText('Nahradit návrh ze souboru',{exact:true})).toBeVisible();
 await expect(help.getByText('Otevřít návrh ze souboru',{exact:true})).toBeVisible();
 await expect(help.getByText('Vybrat zálohu JSON',{exact:false})).toBeVisible();
 const reveal=async(label:string)=>{
  await help.locator('summary').filter({hasText:label}).focus();
  await page.keyboard.press('Enter');
 };
 await reveal('Předat pracovní text ke kontrole');
 await expect(help.getByText(/DOCX otevřete ve Wordu, ale do ručního editoru ho nenačtete/)).toBeVisible();
 await expect(help.getByText('Záloha není šifrovaná.',{exact:true})).toBeHidden();
 await reveal('Najít návrh v účtu');
 await expect(help.getByText('Moje nabídky',{exact:true})).toBeVisible();
 await reveal('Připravit skutečné podání');
 await expect(help.getByText(/nejsou podaná nabídka/)).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
