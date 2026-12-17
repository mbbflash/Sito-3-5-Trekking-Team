import type { Page } from '@playwright/test';

// Menu del direttivo a due livelli (change direttivo-snello): per aprire una voce si apre prima il suo gruppo.
const GRUPPO: Record<string, [string, string]> = {
  Uscite: ['Uscite', 'Uscite'],
  'Uscite e pagine': ['Uscite', 'Uscite'],
  Richieste: ['Soci', 'Richieste'],
  Soci: ['Soci', 'Soci'],
  Pagine: ['Sito', 'Pagine'],
  'Pagine del sito': ['Sito', 'Pagine'],
  'Bacheca e documenti': ['Sito', 'Bacheca e documenti'],
  Statistiche: ['Gestione', 'Statistiche'],
  Impostazioni: ['Gestione', 'Impostazioni'],
  Registro: ['Gestione', 'Registro'],
  'Foglio soci': ['Gestione', 'Foglio soci'],
  Consumi: ['Gestione', 'Consumi'],
};

export async function apriVoceDirettivo(page: Page, voce: string) {
  const [gruppo, nome] = GRUPPO[voce] ?? [];
  if (!gruppo || !nome) throw new Error(`Voce del direttivo sconosciuta: ${voce}`);
  await page
    .getByRole('navigation', { name: 'Gruppi del direttivo' })
    .getByRole('link', { name: new RegExp(`^${gruppo}`) })
    .click();
  // un gruppo con una sola voce non la ripete sotto (change direttivo-liste-corte)
  if (gruppo === 'Uscite') return;
  await page
    .locator('.schede')
    .getByRole('link', { name: new RegExp(`^${nome}`) })
    .click();
}

/** Apre una riga di Gestione › Impostazioni (le righe sono chiuse di default). */
export async function apriImpostazione(page: Page, titolo: string) {
  await page.goto('/area/direttivo/impostazioni');
  await page.locator('details.impostazione summary', { hasText: titolo }).click();
}
