import { expect,test } from '@playwright/test';

for(const width of [320,390,900,1440]){
 test(`shared public navigation at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:width===320?568:width===390?844:900});
  await page.route('**/api/**',route=>{
   if(route.request().method()!=='GET')return route.abort();
   if(route.request().url().endsWith('/api/account'))return route.fulfill({json:{customer:null}});
   if(route.request().url().endsWith('/api/nen/analysis'))return route.fulfill({json:{available:true}});
   return route.abort();
  });
  await page.goto('/');
  const header=page.locator('.public-header');
  const menu=header.getByRole('button',{name:'Menu'});
  const nav=header.getByRole('navigation',{name:'Hlavní navigace'});
  if(width<=1050){
   await expect(menu).toBeVisible();
   await expect(menu).toHaveAttribute('aria-expanded','false');
   await expect(nav).toBeHidden();
   await menu.focus();
   await page.keyboard.press('Enter');
   await page.keyboard.press('Tab');
   await expect(nav.getByRole('link',{name:'Jak to funguje'})).toBeFocused();
   await page.keyboard.press('Escape');
   await expect(menu).toBeFocused();
   await expect(nav).toBeHidden();
   await page.keyboard.press('Space');
  }else await expect(menu).toBeHidden();
  await nav.getByRole('link',{name:'Nástroje'}).click();
  await expect(page).toHaveURL(/\/nastroje$/);
  for(const path of ['/nastroje','/mapa-priloh','/porovnani-zmen','/ukazka-nabidky','/pruvodce','/pruvodce/jak-pripravit-nabidku-v-nen','/ochrana-osobnich-udaju']){
   await page.goto(path);
   await expect(header).toHaveCount(1);
   await expect(page.locator('.site-footer')).toHaveCount(1);
   const h1=page.getByRole('heading',{level:1});
   await expect(h1).toBeVisible();
   if(path==='/nastroje'||path==='/mapa-priloh'||path==='/porovnani-zmen')await expect(h1).toHaveCSS('color','rgb(23, 36, 58)');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  }
  await page.goto('/app/nova');
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
  await expect(header).toHaveCount(0);
 });
}
