import { expect, test } from '@playwright/test';

// Spec privacy, "Caratteri senza servizi terzi" (change privacy-e-statuto): i caratteri arrivano dal sito stesso.
for (const indirizzo of ['/', '/eventi']) {
  test(`${indirizzo} non chiede nulla a Google Fonts e usa Barlow locale`, async ({ page }) => {
    const google: string[] = [];
    page.on('request', (r) => {
      if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) google.push(r.url());
    });
    await page.goto(indirizzo);
    await page.waitForLoadState('networkidle');
    expect(google).toEqual([]);
    const caricati = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`);
    });
    expect(caricati.some((f) => f.includes('Barlow'))).toBe(true);
  });
}
