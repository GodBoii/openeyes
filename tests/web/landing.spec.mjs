import { test, expect } from '@playwright/test'; import AxeBuilder from '@axe-core/playwright';
for (const [lang, theme] of [['en', 'dark'], ['he', 'light']]) test(`landing page ${lang} ${theme}`, async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.emulateMedia({ colorScheme: theme }); await page.goto('?lang=' + lang); await expect(page.locator('html')).toHaveAttribute('dir', lang === 'he' ? 'rtl' : 'ltr'); await page.waitForTimeout(500);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); expect(r.violations.map((v) => v.id + ' ' + v.nodes.map((n) => n.target).join(' '))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await expect(page.locator('#apk')).toHaveAttribute('href', /releases\/latest\/download\/openeyes\.apk$/);
  await page.keyboard.press('Tab'); await expect(page.locator('.skip')).toBeFocused();
  await page.waitForFunction(() => navigator.serviceWorker.controller); await page.waitForTimeout(1000); await page.click('[data-pick=letter]'); await expect(page.locator('#heard')).toContainText(lang === 'he' ? 'עיריית חיפה' : 'Riverside Library', { timeout: 120000 }); expect(errors).toEqual([]);
});
