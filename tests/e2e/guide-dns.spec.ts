import {readFile} from 'node:fs/promises';
import {expect,test} from '@playwright/test';

test('DNS guide separates unknown and blocked outcomes and hands off a real worksheet',async({page})=>{
 await page.setViewportSize({width:320,height:800});
 await page.route('**/api/account',route=>route.fulfill({json:{customer:null}}));
 await page.goto('/pruvodce');
 await page.getByRole('link',{name:'Jak připravit nabídku na software v DNS'}).click();
 await expect(page).toHaveURL(/jak-pripravit-nabidku-na-software-v-dns$/);
 await expect(page).toHaveTitle('Jak připravit nabídku na software v DNS | tendr.ai');
 const gate=page.getByRole('status').filter({hasText:'Pracovní výsledek'});
 const access=page.getByRole('combobox',{name:'Přístup k nové výzvě'});
 await page.waitForLoadState('networkidle');
 const urls:string[]=[];
 page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))urls.push(r.url());});
 await expect(gate).toContainText('Čeká na ověření');
 await access.focus();await page.keyboard.press('End');
 await expect(gate).toContainText('Nepodávejte v tomto stavu');
 await page.keyboard.press('Tab');
 await expect(page.getByRole('combobox',{name:'Originální formulář'})).toBeFocused();
 for(const label of ['Přístup k nové výzvě','Originální formulář','Podpis a případná plná moc']){
  await page.getByRole('combobox',{name:label}).selectOption('yes');
 }
 await expect(gate).toContainText('Můžete začít s přípravou');
 await expect(gate).toContainText('Nejde o potvrzení, že nabídku můžete podat.');
 expect(urls).toEqual([]);
 await page.reload();await expect(access).toHaveValue('unknown');
 await expect(page.getByText(/P24V00000270 je zadaná zakázka/)).toBeVisible();
 await expect(page.getByRole('link',{name:'E-ZAK Karviná: archivní výzva ESET'})).toHaveAttribute('href',/12600/);
 await expect(page.getByRole('link',{name:'s. 2, body 6 a 8',exact:true})).toHaveAttribute('href',/#page=2$/);
 await expect(page.getByRole('link',{name:'s. 3, body 9.2 a 11',exact:true})).toHaveAttribute('href',/#page=3$/);
 const download=page.waitForEvent('download');
 await page.getByRole('link',{name:/Stáhnout pracovní list pro DNS/}).click();
 const artifact=await download;
 expect(artifact.suggestedFilename()).toBe('nabidka-software-dns.md');
 expect(await readFile(await artifact.path(),'utf8')).toContain('Oprávněný podpis a forma');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await page.getByRole('link',{name:'Otevřít ruční nabídku v účtu'}).click();
 await expect(page).toHaveURL(/\/app\/nova$/);
 await expect(page.getByRole('heading',{name:'Pracovní prostor',exact:true})).toBeVisible();
});
