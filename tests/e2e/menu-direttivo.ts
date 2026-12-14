import type { Page } from '@playwright/test';

// Menu del direttivo a due livelli (change menu-direttivo): per aprire una voce si apre prima il suo gruppo.
const GRUPPO: Record<string, string> = {
  'Uscite e pagine': 'Uscite',
  'Prossima uscita': 'Uscite',
  Richieste: 'Soci',
  Soci: 'Soci',
  'Foglio soci': 'Soci',
  'Pagine del sito': 'Sito',
  'Bacheca e documenti': 'Sito',
  Statistiche: 'Gestione',
  Registro: 'Gestione',
  Consumi: 'Gestione',
};

export async function apriVoceDirettivo(page: Page, voce: string) {
  const gruppo = GRUPPO[voce];
  if (!gruppo) throw new Error(`Voce del direttivo sconosciuta: ${voce}`);
  await page
    .getByRole('navigation', { name: 'Gruppi del direttivo' })
    .getByRole('link', { name: new RegExp(`^${gruppo}`) })
    .click();
  await page
    .locator('.schede')
    .getByRole('link', { name: new RegExp(`^${voce}`) })
    .click();
}
