import {readFile} from 'node:fs/promises';
import {expect, test} from '@playwright/test';
const title='Jak připravit nabídku do jedné části veřejné zakázky';
const path='/pruvodce/jak-pripravit-nabidku-do-casti-zakazky';

for(const width of [320,390,1440]) test(`archived lot worksheet and scope switch at ${width}px`,async({page,context})=>{
 await page.setViewportSize({width,height:880});
 const unexpected:string[]=[];
 await context.route('**/*',route=>{
  const q=route.request(),u=new URL(q.url());
  if(u.hostname==='127.0.0.1'&&q.method()==='GET'){
   // The pre-existing public header reads guest state; the exercise itself needs no API.
   if(u.pathname==='/api/account')return route.fulfill({json:{customer:null}});
   if(!u.pathname.startsWith('/api/'))return route.continue();
  }
  unexpected.push(`${q.method()} ${u.pathname}`);return route.abort();
 });
 await page.goto('/pruvodce/jak-pripravit-nabidku-v-e-zak');
 await page.getByRole('link',{name:'Rozlišit části jedné zakázky'}).press('Enter');
 await expect(page).toHaveURL(new RegExp(path+'$'));
 await expect(page.getByRole('heading',{name:title,level:1})).toBeVisible();
 await expect(page).toHaveTitle(title+' | tendr.ai');
 const example=page.locator('#cast-zkouska');
 const target=example.getByRole('combobox',{name:'Cílová část zakázky'});
 await expect(target).toHaveValue('C');
 await expect(example.getByRole('status')).toContainText('Zatím nic nevyhodnocujeme');
 const wrong=example.getByRole('radio',{name:'3 dataprojektory'});
 await wrong.press('Space');
 await expect(example.getByRole('status')).toContainText('Řešíte část C, ale vybraný balíček patří k části B');
 await page.keyboard.press('ArrowDown');
 await expect(example.getByRole('radio',{name:'4 notebooky'})).toBeChecked();
 await expect(example.getByRole('status')).toContainText('neověřuje aktuální revizi, cenu, přílohy ani oprávnění k podání');
 await expect(example.getByRole('link',{name:'Otevřít archivní profil části C'})).toHaveAttribute('href',/12989\.html$/);
 await target.focus();await page.keyboard.press('ArrowUp');
 await expect(target).toHaveValue('B');
 await expect(example.getByRole('status')).toContainText('Zatím nic nevyhodnocujeme');
 await expect(example.getByRole('radio',{name:'4 notebooky'})).not.toBeChecked();
 await expect(example.getByRole('link',{name:'Otevřít archivní profil části B'})).toHaveAttribute('href',/12988\.html$/);
 await wrong.press('Space');
 await expect(example.getByRole('status')).toContainText('Modelový rozsah sedí pro část B.');
 await target.selectOption('A');
 await expect(example.getByRole('status')).toContainText('Zatím nic nevyhodnocujeme');
 await expect(example.getByRole('link',{name:'Otevřít archivní profil části A'})).toHaveAttribute('href',/12987\.html$/);
 await example.getByRole('radio',{name:'47 počítačů a 42 monitorů'}).press('Space');
 await expect(example.getByRole('status')).toContainText('Modelový rozsah sedí pro část A.');
 expect(await wrong.locator('..').evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 const link=page.getByRole('link',{name:'Stáhnout pracovní list pro jednu část'});
 expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
 const dl=page.waitForEvent('download'); await link.press('Enter');const file=await dl;
 expect(file.suggestedFilename()).toBe('nabidka-do-casti.md');
 const contents=await readFile(await file.path(),'utf8');
 expect(contents).toContain('Interní předání konkrétní verze druhému člověku není odeslání zadavateli.');
 expect(contents).toContain('Nabídková cena a předepsaný formulář');
 expect(contents).not.toContain('P26V00000576');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(await page.evaluate(()=>[localStorage.length,sessionStorage.length])).toEqual([0,0]);
 await expect(page.getByRole('link',{name:'Otevřít ruční návrh pro svou část'})).toHaveAttribute('href','/app/nova');
 await page.reload();
 await expect(example.getByRole('status')).toContainText('Zatím nic nevyhodnocujeme');
 expect(unexpected).toEqual([]);
});
