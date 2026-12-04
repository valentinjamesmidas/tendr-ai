import { expect, test } from '@playwright/test';

test('public homepage shows the evidence workflow and meaningful next steps on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#postup');
  const story = page.getByRole('region', { name: /Ze zadání k prvnímu návrhu/ });
  await expect(page).toHaveURL(/#postup$/);
  await expect(story.getByText('Aktuální návrh smlouvy')).toBeVisible();
  await expect(story.getByRole('link',{name:/Vysvětlení č. 3/})).toHaveAttribute('href',/contract_display_inbox_270415/);
  const step = story.getByText('Rozepište konkrétní úkol', {exact:true});
  await step.locator('xpath=ancestor::summary').focus();
  await page.keyboard.press('Enter');
  await expect(story.getByText('Chybí schválený originál v sadě dodavatele.')).toBeVisible();
  await expect(story.getByText('Aktuální návrh smlouvy')).toBeHidden();
  await expect(story.getByRole('heading', {name:'Co kontrolujete a podáváte vy'})).toBeVisible();
  await page.getByText('Můžu si vyzkoušet úpravy bez vlastní zakázky?').click();
  await expect(page.getByRole('link',{name:'V ukázce z ukončené zakázky'})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('link',{name:'Všechny pracovní nástroje'}).click();
  await expect(page).toHaveURL(/\/nastroje$/);
  await page.goBack();
  await page.getByRole('link',{name:'Vyzkoušet ukázku s exportem DOCX'}).click();
  await expect(page).toHaveURL(/\/ukazka-nabidky$/);
});

for (const viewport of [{ width: 320, height: 568 }, { width: 1440, height: 900 }]) {
  test(`homepage exposes the account-free editable Word example at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const writes: string[] = [];
    page.on('request', request => {
      if (!['GET', 'HEAD'].includes(request.method())) writes.push(request.url());
    });
    await page.route('**/api/account', route => route.fulfill({ json: { customer: null } }));
    await page.route('**/api/nen/analysis', route => route.fulfill({ json: { available: true } }));
    await page.goto('/');
    const hero = page.getByRole('region', { name: /Nabídky do veřejných zakázek/ });
    const main = hero.getByRole('link', { name: 'Začít přípravu nabídky', exact: true });
    const demo = hero.getByRole('link', { name: 'Vyzkoušet Word bez účtu', exact: true });
    await expect(main).toHaveAttribute('href', '/#nabidka');
    await expect(demo).toHaveAttribute('href', '/ukazka-nabidky');
    for (const action of [main, demo]) {
      await expect(action).toBeInViewport({ ratio: 1 });
      expect(await action.evaluate(link => {
        const label = document.createRange();
        label.selectNodeContents(link.firstChild!);
        return label.getClientRects().length;
      })).toBe(1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await main.focus();
    await page.keyboard.press('Tab');
    await expect(demo).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/ukazka-nabidky$/);
    await expect(page.getByRole('heading', { name: 'Ukázková pracovní nabídka', level: 1 })).toBeVisible();
    await expect(page.getByText('Ukázka není určena k podání.', { exact: false }).first()).toBeVisible();
    const editor = page.getByRole('textbox', { name: 'Předmět plnění' });
    await editor.fill('Úprava ukázky bez účtu.');
    await expect(editor).toHaveValue('Úprava ukázky bez účtu.');
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Stáhnout ukázku ve Wordu (.docx)' }).click();
    expect((await download).suggestedFilename()).toBe('ukazkova-pracovni-nabidka-P26V00002347.docx');
    await page.getByRole('link', { name: 'Začít přípravu vlastní nabídky' }).click();
    await expect(page).toHaveURL(/\/app\/nova$/);
    await expect(page.getByRole('heading', { name: 'Pracovní prostor', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Přihlásit se', exact: true })).toBeVisible();
    expect(writes).toEqual([]);
  });
}
