import { expect, test } from '@playwright/test';

test('public guide navigation, official sources, model example, and template on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 await page.getByRole('link',{name:'Otevřít průvodce'}).click();
 await expect(page).toHaveURL(/\/pruvodce$/);
 await expect(page).toHaveTitle('Průvodce přípravou nabídek | tendr.ai');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
 await page.getByRole('link',{name:'Jak připravit nabídku do veřejné zakázky v NEN'}).click();
 await expect(page.getByRole('heading',{name:'Jak připravit nabídku do veřejné zakázky v NEN',level:1})).toBeVisible();
 await expect(page.locator('meta[name=description]')).toHaveAttribute('content',/dohledání podkladů/);
 await page.getByRole('navigation',{name:'Obsah návodu'}).getByRole('link',{name:'Oficiální zdroje'}).click();
 await expect(page).toHaveURL(/#zdroje$/);
 await expect(page.getByRole('link',{name:/NIPEZ: příručka/})).toHaveAttribute('href',/podpora\.nipez\.cz/);
 await page.getByRole('link',{name:'Další návod'}).click();
 await expect(page.getByRole('heading',{name:'Kontrolní seznam nabídky: co zkontrolovat před podáním',level:1})).toBeVisible();
 await expect(page.getByRole('table')).toContainText('24. 8. 2026 v 10:00');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
 const download=page.waitForEvent('download');
 await page.getByRole('link',{name:'Stáhnout kontrolní seznam (Markdown)'}).click();
 expect((await download).suggestedFilename()).toBe('kontrolni-seznam-nabidky.md');
 await page.reload();
 await expect(page).toHaveTitle('Kontrolní seznam nabídky: co zkontrolovat před podáním | tendr.ai');
 await page.getByRole('link',{name:'Ukázková nabídka',exact:true}).filter({visible:true}).click();
 await expect(page).toHaveURL(/#ukazka-nabidky$/);
 await expect(page).toHaveTitle('tendr.ai | AI příprava nabídek do veřejných zakázek');
 await expect(page.getByRole('button',{name:'Otevřít ukázkovou nabídku',exact:true})).toBeVisible();
});

test('amendment guide links to the archived sources, worksheet, and checklist', async ({page}) => {
 await page.setViewportSize({width:390,height:844});
 await page.goto('/pruvodce');
 await page.getByRole('link',{name:/Jak zpracovat změny zadání v NEN/}).click();
 await expect(page).toHaveURL(/\/pruvodce\/jak-zpracovat-zmeny-zadani-v-nen$/);
 await expect(page).toHaveTitle('Jak zpracovat změny zadání v NEN, aniž byste podali starou nabídku | tendr.ai');
 await expect(page.getByRole('table')).toContainText('Nová verze přílohy 1.7');
 await expect(page.getByRole('link',{name:'NEN: záznam o aktualizovaných dokumentech'})).toHaveAttribute('href',/4456383549$/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
 const download=page.waitForEvent('download');
 await page.getByRole('link',{name:'Stáhnout evidenci změn (Markdown)'}).click();
 expect((await download).suggestedFilename()).toBe('evidence-zmen-zadani.md');
 await expect(page.getByRole('link',{name:'Porovnat dvě verze textu'})).toHaveCount(0);
 await page.getByRole('link',{name:'Projděte kontrolní seznam před podáním'}).click();
 await expect(page.getByRole('heading',{name:'Kontrolní seznam nabídky: co zkontrolovat před podáním',level:1})).toBeVisible();
});
