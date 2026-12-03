import { expect, test } from '@playwright/test';

test('public homepage shows the evidence workflow and meaningful next steps on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const story = page.getByRole('region', { name: /Ze zadání k prvnímu návrhu/ });
  await page.getByRole('link', {name:'Jak příprava funguje'}).click();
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
