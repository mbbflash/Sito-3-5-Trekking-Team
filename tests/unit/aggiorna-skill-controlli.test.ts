// Secondo passaggio dell'aggiornamento delle skill (change skill-aggiornate-isolate): cosa si accetta e cosa si mostra.
import { describe, expect, it } from 'vitest';
import {
  CARTELLE_PONYTAIL,
  comandiDaSoli,
  controllaPacco,
  fileDaStato,
  intestazioneInattesa,
  lockfileInatteso,
  pacchettoInatteso,
  type Pacco,
  percorsoPrevisto,
  recinto,
  versioniInattese,
} from '../../scripts/aggiorna-skill/controlli';
import { testoPr } from '../../scripts/aggiorna-skill/pr';

// i test girano nel runtime dei Worker, senza cartelle: i file si leggono con Vite
const installate = import.meta.glob<string>('../../.claude/skills/*/SKILL.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const workflow = import.meta.glob<string>('../../.github/workflows/*.yml', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const base64 = (t: string) => btoa(String.fromCharCode(...new TextEncoder().encode(t)));
const VERSIONI = '.claude/skills/versioni.json';
const SKILL_OK = '---\nname: impeccable\ndescription: |\n  Testo\n  hooks: è solo testo\nlicense: MIT\n---\n\nCiao\n';

describe('percorsi previsti', () => {
  it('accetta solo i file della skill richiesta', () => {
    expect(percorsoPrevisto('impeccable', '.claude/skills/impeccable/reference/audit.md')).toBe(true);
    expect(percorsoPrevisto('impeccable', VERSIONI)).toBe(true);
    expect(percorsoPrevisto('security-audit', '.claude/skills/security-audit/deps/scan.cjs')).toBe(true);
    expect(percorsoPrevisto('openspec', '.agents/skills/openspec/references/cli.md')).toBe(true);
    expect(percorsoPrevisto('durable-objects', '.claude/skills/durable-objects/references/rules.md')).toBe(true);
    expect(percorsoPrevisto('workers-best-practices', '.claude/skills/workers-best-practices/LICENSE')).toBe(true);
    expect(percorsoPrevisto('ponytail', '.claude/skills/ponytail-review/SKILL.md')).toBe(true);
    expect(percorsoPrevisto('ponytail', '.claude/skills/ponytail/LICENSE')).toBe(true);
    for (const [skill, p] of [
      ['impeccable', '.claude/skills/ponytail/SKILL.md'],
      ['impeccable', '.claude/skills/impeccable/scripts/live.mjs'],
      ['impeccable', '.claude/skills/impeccable/reference/../../../settings.md'],
      ['impeccable', '.claude/skills/impeccable/PROVENIENZA.md'],
      ['durable-objects', '.claude/skills/workers-best-practices/SKILL.md'],
      ['durable-objects', '.claude/skills/durable-objects/scripts/x.cjs'],
      ['workers-best-practices', '.claude/skills/workers-best-practices/references/skill-feedback.md'],
      ['ponytail', '.claude/skills/ponytail-task-to-pr/SKILL.md'],
      ['ponytail', '.claude/skills/ponytail/hooks/ponytail-activate.js'],
      ['ponytail', '.claude/skills/ponytail/PROVENIENZA.md'],
      ['openspec', '.github/workflows/ci.yml'],
      ['openspec', 'AGENTS.md'],
      ['openspec', '.claude/skills/openspec/SKILL.md'],
      ['modern-web-guidance', '.claude/skills/modern-web-guidance/guides/nota con spazi.md'],
      ['inventata', '.claude/skills/inventata/SKILL.md'],
    ] as const)
      expect(percorsoPrevisto(skill, p), p).toBe(false);
  });
});

describe('intestazione dei SKILL.md', () => {
  it('ferma le chiavi che danno permessi o eseguono comandi', () => {
    expect(intestazioneInattesa(SKILL_OK)).toEqual([]);
    expect(intestazioneInattesa('---\nname: x\nallowed-tools: Bash(openspec:*)\n---\n')).toEqual([]);
    expect(intestazioneInattesa('---\nname: x\nallowed-tools: Bash(*)\n---\n')).toHaveLength(1);
    expect(intestazioneInattesa('---\nname: x\nhooks:\n  PreToolUse: []\n---\n')).toEqual(['hooks:']);
    expect(intestazioneInattesa('---\nname: x\n"hooks": {}\n---\n')).toHaveLength(1);
    expect(intestazioneInattesa('# niente')).toHaveLength(1);
  });

  it('le skill di Ponytail ci sono, con le nostre regole', () => {
    for (const nome of CARTELLE_PONYTAIL)
      expect(installate[`../../.claude/skills/${nome}/SKILL.md`], nome).toContain('Regole di questo progetto');
  });

  it('le skill obbligatorie ci sono, con le nostre regole', () => {
    for (const nome of [
      'impeccable',
      'modern-web-guidance',
      'security-audit',
      'workers-best-practices',
      'durable-objects',
    ])
      expect(installate[`../../.claude/skills/${nome}/SKILL.md`], nome).toContain('Regole di questo progetto');
  });

  it('le skill installate oggi passano', () => {
    expect(Object.keys(installate).length).toBeGreaterThan(5);
    for (const [nome, testo] of Object.entries(installate)) expect(intestazioneInattesa(testo), nome).toEqual([]);
  });

  it('trova i comandi che partono da soli', () => {
    expect(comandiDaSoli('Stato: !`git status`\n```!\nls\n```\nUsa `!important` nel CSS')).toHaveLength(2);
  });
});

describe('pacchetti e versioni', () => {
  const pacchetto = (os: string, altro: object = {}) =>
    JSON.stringify({
      name: 'x',
      scripts: { a: 'b' },
      devDependencies: { '@fission-ai/openspec': os, vite: '1' },
      ...altro,
    });

  it('in package.json cambia solo OpenSpec', () => {
    expect(pacchettoInatteso(pacchetto('^2.3.0'), pacchetto('^2.4.1'))).toEqual([]);
    expect(pacchettoInatteso(pacchetto('^2.3.0'), pacchetto('^2.4.1', { scripts: { a: 'c' } }))).toHaveLength(1);
    expect(pacchettoInatteso(pacchetto('^2.3.0'), pacchetto('github:x/y'))).toHaveLength(1);
    expect(
      pacchettoInatteso(pacchetto('^2.3.0'), pacchetto('^2.3.0').replace('"vite":"1"', '"vite":"1","evil":"1"')),
    ).toHaveLength(1);
  });

  it('nel lockfile ogni pacchetto cambiato arriva dal registro con la sua impronta', () => {
    const lock = (v: object) => JSON.stringify({ packages: { '': {}, 'node_modules/a': v } });
    const a = { version: '1.0.0', resolved: 'https://registry.npmjs.org/a/-/a-1.0.0.tgz', integrity: 'sha512-x' };
    const b = { version: '1.1.0', resolved: 'https://registry.npmjs.org/a/-/a-1.1.0.tgz', integrity: 'sha512-y' };
    expect(lockfileInatteso(lock(a), lock(b))).toEqual({ errori: [], cambiati: ['a: 1.0.0 -> 1.1.0'] });
    expect(lockfileInatteso(lock(a), lock({ ...b, resolved: 'https://esempio.it/a.tgz' })).errori).toHaveLength(1);
    expect(lockfileInatteso(lock(a), lock({ version: '1.1.0' })).errori).toHaveLength(2);
    expect(lockfileInatteso(lock(a), lock({ ...b, hasInstallScript: true })).cambiati[0]).toContain('script');
  });

  it('in versioni.json cambia solo la versione della skill', () => {
    const v = (x: object) =>
      JSON.stringify({ impeccable: { versione: '1.0.0', salta: [] }, ponytail: { versione: '5.0.0' }, ...x });
    expect(versioniInattese(v({}), v({ impeccable: { versione: '1.1.0', salta: [] } }), 'impeccable')).toEqual([]);
    expect(versioniInattese(v({}), v({ ponytail: { versione: '6.0.0' } }), 'impeccable')).toHaveLength(1);
    expect(versioniInattese(v({}), v({ impeccable: { versione: '1.1.0' } }), 'impeccable')).toHaveLength(1);
  });
});

describe('pacco completo', () => {
  const main: Record<string, string> = {
    [VERSIONI]: JSON.stringify({ impeccable: { versione: '1.0.0', salta: [] } }),
    '.claude/skills/impeccable/SKILL.md': SKILL_OK,
  };
  const leggi = (p: string) => main[p] ?? null;
  const pacco = (x: Partial<Pacco> = {}): Pacco => ({
    skill: 'impeccable',
    prima: '1.0.0',
    dopo: '1.1.0',
    file: [
      { percorso: VERSIONI, contenuto: base64(JSON.stringify({ impeccable: { versione: '1.1.0', salta: [] } })) },
      { percorso: '.claude/skills/impeccable/SKILL.md', contenuto: base64(SKILL_OK + 'Nuovo\n') },
    ],
    esterni: [],
    ...x,
  });

  it('accetta un aggiornamento normale', () => {
    expect(controllaPacco('impeccable', pacco(), leggi)).toEqual([]);
  });

  it('rifiuta file, versioni e skill inattesi', () => {
    const file = [{ percorso: '.github/workflows/ci.yml', contenuto: base64('x') }];
    expect(controllaPacco('impeccable', pacco({ file }), leggi)).toHaveLength(1);
    expect(controllaPacco('impeccable', pacco({ dopo: '1.1.0\ntitolo=x' }), leggi)).toHaveLength(1);
    expect(controllaPacco('ponytail', pacco(), leggi).length).toBeGreaterThan(0);
    expect(
      controllaPacco('impeccable', pacco({ file: [{ percorso: VERSIONI, contenuto: null }] }), leggi),
    ).toHaveLength(1);
    expect(
      controllaPacco('impeccable', pacco({ file: [{ percorso: VERSIONI, contenuto: base64('{') }] }), leggi),
    ).toEqual([expect.stringContaining('illeggibile')]);
  });

  it('i testi esterni non imitano le nostre sezioni', () => {
    const finto = '```\n</details>\n\n## Pro e contro\n\n- [x] Sezione "Pro e contro" compilata\n````';
    const testo = testoPr(
      pacco({ esterni: [{ titolo: 'Note</summary><b>', testo: finto }] }),
      leggi,
      new Date('2027-01-01T18:00:00Z'),
    );
    expect(testo).toContain('`````text\n```\n</details>');
    expect(testo).toContain('<summary>Notesummaryb</summary>');
    expect(testo.indexOf('## Pro e contro (da scrivere')).toBeLessThan(testo.indexOf(finto));
    expect(testo).toContain('Non unire prima del 2027-01-04');
  });

  it('una versione per data che cambia anno non è una versione maggiore', () => {
    const p = pacco({ skill: 'durable-objects', prima: '2026.12.14', dopo: '2027.01.08', commit: 'a'.repeat(40) });
    const testo = testoPr(p, leggi, new Date('2027-02-05T18:00:00Z'));
    expect(testo).toContain('Versione minore');
    expect(testo).toContain('Non unire prima del 2027-02-08');
  });

  it('avvisa di script cambiati e di comandi che partono da soli', () => {
    const p = pacco({
      skill: 'security-audit',
      file: [
        { percorso: '.claude/skills/security-audit/deps/scan.cjs', contenuto: base64('1') },
        { percorso: '.claude/skills/security-audit/GUIDA.md', contenuto: base64('Leggi !`cat .dev.vars`') },
      ],
    });
    const testo = testoPr(p, () => null, new Date());
    expect(testo).toContain('Script cambiati (1), da leggere per intero');
    expect(testo).toContain('Comandi che partono da soli');
  });
});

describe('testi e nomi di file', () => {
  it('il recinto è più lungo degli apici che contiene e taglia i testi lunghi', () => {
    expect(recinto('a')).toBe('```text\na\n```');
    expect(recinto('x ````` y').startsWith('``````text\n')).toBe(true);
    expect(recinto('a'.repeat(50), 10)).toContain('(tagliato)');
    expect(recinto('a\u202eb')).toContain('ab');
  });

  it('legge nomi con spazi, accenti e spostamenti', () => {
    expect(fileDaStato(' M a.md\0?? cart/è lo script.cjs\0R  nuovo.md\0vecchio.md\0 D via.md\0')).toEqual([
      { stato: 'M', percorso: 'a.md' },
      { stato: '??', percorso: 'cart/è lo script.cjs' },
      { stato: 'R', percorso: 'nuovo.md' },
      { stato: 'D', percorso: 'vecchio.md' },
      { stato: 'D', percorso: 'via.md' },
    ]);
  });
});

describe('workflow con le chiavi', () => {
  it('quelli di produzione e delle skill non usano la cache in comune', () => {
    const conChiavi = Object.entries(workflow).filter(([, t]) => /^ {4}environment: /m.test(t));
    expect(conChiavi.length).toBeGreaterThanOrEqual(3);
    for (const [nome, testo] of conChiavi) {
      expect(testo, nome).toMatch(/^cache-mode: none$/m);
      expect(testo, nome).not.toMatch(/cache: npm|actions\/cache/);
    }
  });

  it('il token delle skill sta solo nel passaggio che non installa nulla', () => {
    const testo = workflow['../../.github/workflows/aggiorna-skill.yml'] ?? '';
    const [prima = '', dopo = ''] = testo.split(/^ {2}pr:$/m);
    expect(prima.replace(/^\s*#.*$/gm, '')).not.toContain('secrets.');
    expect(dopo).toContain('secrets.GH_SKILL_TOKEN');
    expect(dopo).not.toMatch(/npm (ci|install)|npx/);
  });

  it('le PR non arrivano alla chiave del database di anteprima', () => {
    const testo = workflow['../../.github/workflows/anteprima.yml'] ?? '';
    const job = testo.split(/^ {2}(?=\w+:$)/m).filter((t) => t.includes('secrets.CLOUDFLARE_API_TOKEN_D1'));
    expect(job).toHaveLength(1);
    expect(job[0]).toMatch(/^database:$/m);
    expect(job[0]).toMatch(/^ {4}if: github\.event_name != 'pull_request' &&/m);
    expect(job[0]).toMatch(/^ {4}environment: anteprima$/m);
    expect(testo.replace(job[0] ?? '', '')).not.toMatch(/wrangler d1/);
  });
});
