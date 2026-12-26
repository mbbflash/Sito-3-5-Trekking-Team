// Versioni x.y.z e changelog (change versioni-semantiche): le parti pure di scripts/versione/ e i file veri della repo.
import { describe, expect, it } from 'vitest';
import {
  type Versione,
  aggiornaReadme,
  autoreDellaPr,
  autori,
  commitOrigine,
  leggi,
  noteRelease,
  problemi,
  prossimoNumero,
  scrivi,
  soloDocumenti,
  voceDaPr,
} from '../../scripts/versione/regole';
import changelog from '../../CHANGELOG.md?raw';
import readme from '../../README.md?raw';

const voce = (pr: number, autore = 'tizio') => voceDaPr({ numero: pr, titolo: `Modifica ${pr}`, autore });
const versione = (numero: string | null, gruppi: Record<string, string[]>): Versione => ({
  numero,
  data: '9 gennaio 2027',
  riassunto: 'Riassunto.',
  origine: '',
  gruppi: new Map(Object.entries(gruppi)),
});
const prima = versione('1.18.3', { 'Correzioni e miglioramenti': [voce(1)] });

describe('numero della versione', () => {
  it('sale il terzo con le sole correzioni, il secondo con una novità, il primo solo a richiesta', () => {
    expect(prossimoNumero('1.18.3', false)).toBe('1.18.4');
    expect(prossimoNumero('1.18.3', true)).toBe('1.19.0');
    expect(prossimoNumero('1.18.3', true, true)).toBe('2.0.0');
  });
  it('un numero che non segue la regola viene segnalato', () => {
    const novita = { Novità: [voce(2)] };
    expect(problemi([versione('1.19.0', novita), prima])).toEqual([]);
    expect(problemi([versione('2.0.0', novita), prima])).toEqual([]);
    expect(problemi([versione('1.18.4', novita), prima])).toHaveLength(1);
    expect(problemi([versione('1.19.0', { 'Dietro le quinte': [voce(2)] }), prima])).toHaveLength(1);
  });
});

describe('voci del changelog', () => {
  it("l'autore è quello dell'attribuzione, altrimenti chi ha aperto la PR", () => {
    const corpo = '<!-- claude-projects-attribution: {"github_login":"caio"} -->\n## Cosa cambia';
    expect(autoreDellaPr('tizio', corpo)).toBe('caio');
    expect(autoreDellaPr('tizio', null)).toBe('tizio');
  });
  it('titolo ripulito, niente chiocciole né nomi inventati per i bot', () => {
    const riga = voceDaPr({
      numero: 7,
      titolo: 'Novità per @tizio <b> (change prova) (#7)',
      autore: 'dependabot[bot]',
    });
    expect(riga).toMatch(/^Novità per tizio b \(\[#7\]\(https:\S+\/pull\/7\)\) · automatico$/);
  });
  it('voci da ordinare, senza autore o ripetute vengono segnalate', () => {
    expect(problemi([versione('1.18.4', { 'Da ordinare': [voce(2)] }), prima])).toHaveLength(1);
    expect(problemi([versione('1.18.4', { 'Dietro le quinte': ['Senza link'] }), prima])).toHaveLength(1);
    expect(problemi([versione('1.18.4', { 'Dietro le quinte': [voce(1)] }), prima])).toHaveLength(1);
    expect(problemi([versione(null, { Novità: [voce(2)] }), prima])).toHaveLength(1);
  });
  it('solo i documenti non richiedono una versione', () => {
    expect(soloDocumenti(['README.md', 'docs/api.md', 'openspec/x/.openspec.yaml'])).toBe(true);
    expect(soloDocumenti(['README.md', 'src/app/main.tsx'])).toBe(false);
  });
  it('la release ha voci, commit e link agli autori citati', () => {
    const note = noteRelease(versione('1.19.0', { Novità: [voce(2, 'caio')] }), 'a1b2c3d');
    expect(note).toContain('### Novità');
    expect(note).toContain('Commit pubblicato: a1b2c3d');
    expect(note).toContain('[caio]: https://github.com/caio');
    expect(note).not.toContain('## 1.19.0');
  });
});

describe('file della repo', () => {
  const { testa, versioni } = leggi(changelog);
  it('il changelog segue le regole e si riscrive identico', () => {
    expect(problemi(versioni)).toEqual([]);
    expect(scrivi(testa, versioni)).toBe(changelog);
  });
  it('le versioni ricostruite partono dalla 0.1.0 e hanno il commit di allora', () => {
    const vecchie = versioni.slice(versioni.findIndex((v) => v.numero === '1.18.3'));
    expect(vecchie).toHaveLength(53);
    expect(vecchie.at(-1)?.numero).toBe('0.1.0');
    expect(vecchie.every((v) => commitOrigine(v) && autori(v).length)).toBe(true);
  });
  it('il README ha le ultime versioni del changelog', () => {
    expect(aggiornaReadme(readme, versioni)).toBe(readme);
  });
});
