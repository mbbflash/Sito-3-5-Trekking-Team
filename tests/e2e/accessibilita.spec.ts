import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Accessibilità di base del frontend React (change migrazione-stack, task 3.8): contrasto, etichette, focus,
// ruoli. Regole WCAG 2.1 livello A e AA controllate con axe-core.
const PAGINE = [
  '/',
  '/eventi',
  '/eventi?vista=archivio',
  '/associazione',
  '/convenzioni',
  '/faq',
  '/contatti',
  '/area',
];

// Nelle pagine con il blocco in alto il menu è trasparente sopra il bordeaux e diventa pieno quando si scorre.
// axe, per controllare il contrasto, fa scorrere la pagina: per un attimo il menu trasparente finisce sopra il
// bianco del contenuto, prima che la transizione lo riempia, e il controllo segnala un falso problema.
// Lì il menu si esclude; lo stesso menu su sfondo pieno è controllato nell'area soci, l'unica senza blocco in alto
// (con la change fasce-fotografiche anche Uscite, Convenzioni, FAQ e Contatti hanno il blocco con foto).
const CON_HERO = new Set(PAGINE.filter((p) => p !== '/area'));

for (const indirizzo of PAGINE)
  test(`nessun problema di accessibilità in ${indirizzo}`, async ({ page }) => {
    await page.goto(indirizzo);
    await expect(page.locator('main')).not.toContainText('Caricamento');
    let axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
    if (CON_HERO.has(indirizzo)) axe = axe.exclude('header');
    const r = await axe.analyze();
    const problemi = r.violations.map(
      (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
    );
    expect(problemi).toEqual([]);
  });

// Stesse regole con il tema scuro (change strumenti-direttivo), contrasto compreso
for (const indirizzo of PAGINE)
  test(`nessun problema di accessibilità in ${indirizzo} con il tema scuro`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('tq-tema', 'scuro'));
    await page.goto(indirizzo);
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'scuro');
    await expect(page.locator('main')).not.toContainText('Caricamento');
    let axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
    if (CON_HERO.has(indirizzo)) axe = axe.exclude('header');
    const r = await axe.analyze();
    const problemi = r.violations.map(
      (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
    );
    expect(problemi).toEqual([]);
  });

// Salto al contenuto, focus dopo la navigazione e titolo della scheda (change anteprima-link-e-ricerca, spec
// interfaccia "Salto al contenuto e focus dopo la navigazione" e "Titolo della scheda per ogni pagina").
test('Tab mostra "Vai al contenuto", che porta il focus al contenuto saltando il menu', async ({ page }) => {
  await page.goto('/eventi');
  await expect(page.locator('main')).not.toContainText('Caricamento');
  await page.keyboard.press('Tab');
  const salta = page.getByRole('link', { name: 'Vai al contenuto' });
  await expect(salta).toBeFocused();
  await expect(salta).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#app')).toBeFocused();
  await expect(page).toHaveURL(/\/eventi$/);
});

test('cambiando pagina dal menu il focus va al contenuto e la scheda prende il nome della pagina', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Tre Quinti Trekking | Escursioni e trekking in compagnia');
  // da telefono FAQ sta nel pannello Altro della barra in basso (change menu-telefono)
  if (isMobile) {
    await page.locator('.barra-sotto').getByRole('button', { name: 'Altro' }).click();
    await page.locator('.pannello-altro').getByRole('link', { name: 'FAQ' }).click();
  } else await page.locator('nav#menu').getByRole('link', { name: 'FAQ' }).click();
  await expect(page).toHaveURL(/\/faq$/);
  await expect(page).toHaveTitle('Domande frequenti | Tre Quinti Trekking');
  await expect(page.locator('main#app')).toBeFocused();
  await page.goto('/pagina-che-non-esiste');
  await expect(page).toHaveTitle('Pagina non trovata | Tre Quinti Trekking');
});
