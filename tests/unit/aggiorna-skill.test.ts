// Aggiornamento settimanale delle skill (change skill-aggiornate): le parti pure di scripts/aggiorna-skill/.
import { describe, expect, it } from 'vitest';
import {
  FINE_REGOLE,
  INIZIO_REGOLE,
  collegamentiNei,
  commitDaElenco,
  commitDaProporre,
  confrontaVersioni,
  fuoriDalleSkillOpenSpec,
  generaIndice,
  innestaRegole,
  nonMarkdown,
  rimandiMancanti,
  smistaFileAudit,
  smistaFileCloudflare,
  ultimaVersione,
  usciteDaiTag,
  versioneDaData,
  versioneDaProporre,
} from '../../scripts/aggiorna-skill/testo';

describe('versioni', () => {
  it('confronta numero per numero, non come testo', () => {
    expect(confrontaVersioni('4.13.19', '4.13.8')).toBeGreaterThan(0);
    expect(confrontaVersioni('1.0.5', '1.0.5')).toBe(0);
    expect(confrontaVersioni('2.3.0', '2.10.0')).toBeLessThan(0);
  });

  it('scarta le anteprime', () => {
    expect(ultimaVersione(['2.4.1', '3.0.0-beta.1', '2.10.0'])).toBe('2.10.0');
    expect(ultimaVersione(['1.0.0-rc.1'])).toBeNull();
  });

  it('propone solo versioni più nuove uscite da almeno 3 giorni', () => {
    const adesso = new Date('2026-12-20T08:00:00Z');
    const uscite = [
      { versione: '4.13.8', data: '2026-12-13T10:00:00Z' },
      { versione: '4.13.18', data: '2026-12-15T10:00:00Z' },
      { versione: '4.13.19', data: '2026-12-19T10:00:00Z' },
    ];
    // la 4.13.19 è uscita ieri: si propone la 4.13.18
    expect(versioneDaProporre(uscite, '4.13.8', adesso)).toBe('4.13.18');
    expect(versioneDaProporre(uscite, '4.13.18', adesso)).toBeNull();
    expect(versioneDaProporre(uscite, '4.13.8', new Date('2026-12-23T08:00:00Z'))).toBe('4.13.19');
  });
});

describe('controlli sui file', () => {
  it('trova i file che non sono markdown', () => {
    expect(nonMarkdown(['ui/dialog.md', 'css/LEGGI.MD', 'js/script.mjs', 'img/x.png'])).toEqual([
      'js/script.mjs',
      'img/x.png',
    ]);
  });

  it('trova i collegamenti simbolici, anche nelle cartelle attraversate', () => {
    const link = new Set(['LICENSE', 'skills/guide']);
    const eCollegamento = (p: string) => link.has(p);
    expect(collegamentiNei(['LICENSE', 'skills/guide/a.md', 'skills/guide/b.md'], eCollegamento)).toEqual([
      'LICENSE',
      'skills/guide',
    ]);
    expect(collegamentiNei(['SKILL.md', 'skills/altro/a.md'], eCollegamento)).toEqual([]);
  });

  it('trova i rimandi a guide senza file', () => {
    const testi = ['Vedi `npx -y modern-web-guidance@latest retrieve "dialog"` e retrieve "manca".'];
    expect(rimandiMancanti(testi, new Set(['dialog']))).toEqual(['manca']);
  });

  it('openspec update può cambiare solo pacchetto, lockfile e skill', () => {
    expect(
      fuoriDalleSkillOpenSpec(['package.json', 'package-lock.json', '.agents/skills/openspec/SKILL.md', 'AGENTS.md']),
    ).toEqual(['AGENTS.md']);
  });
});

describe('indice delle guide', () => {
  const file = { dialog: 'guides/ui-components/dialog.md', 'prompt-api': 'guides/built-in-ai/prompt-api.md' };
  const guide = [{ id: 'dialog', category: 'ui-components', description: 'Use the native\n dialog | element.' }];

  it('una riga per guida, raggruppate per categoria, con le guide senza voce', () => {
    const indice = generaIndice('1.0.5', guide, file, { 'prompt-api': 'Language Model' });
    expect(indice).toContain('1.0.5');
    expect(indice).toContain("## Componenti dell'interfaccia (`ui-components`)");
    expect(indice).toContain(
      '- **dialog** ([guides/ui-components/dialog.md](guides/ui-components/dialog.md)): Use the native dialog \\| element.',
    );
    expect(indice).toContain(
      '- **prompt-api** ([guides/built-in-ai/prompt-api.md](guides/built-in-ai/prompt-api.md)): Language Model.',
    );
    expect(indice.indexOf('built-in-ai')).toBeLessThan(indice.indexOf('ui-components'));
  });

  it('si ferma se una voce non ha il file', () => {
    expect(() =>
      generaIndice('1.0.5', [...guide, { id: 'sparita', category: 'css', description: 'x' }], file, {}),
    ).toThrow('sparita');
  });
});

describe('innesto delle regole nel SKILL.md di Impeccable', () => {
  const regole = `${INIZIO_REGOLE}\n## Regole di questo progetto\n\n- DESIGN.md vince.\n${FINE_REGOLE}`;
  const attuale = `---\nname: impeccable\nversion: 4.13.8\n---\n\n${regole}\n\nTesto vecchio.\n`;

  it('rimette la nostra sezione subito dopo la nuova intestazione', () => {
    const nuovo = innestaRegole('---\nname: impeccable\nversion: 4.13.19\n---\n\nTesto nuovo.\n', attuale);
    expect(nuovo).toBe(`---\nname: impeccable\nversion: 4.13.19\n---\n\n${regole}\n\nTesto nuovo.\n`);
  });

  it('applicato alla stessa versione ridà il file di partenza', () => {
    expect(innestaRegole('---\nname: impeccable\nversion: 4.13.8\n---\n\nTesto vecchio.\n', attuale)).toBe(attuale);
  });

  it("si ferma se mancano le marcature o l'intestazione", () => {
    expect(() => innestaRegole('---\na: 1\n---\nx', 'senza marcature')).toThrow('Marcature');
    expect(() => innestaRegole('senza intestazione', attuale)).toThrow('intestazione');
  });
});

describe('tag delle repo GitHub', () => {
  const elenco =
    'skill-v4.13.19 2026-12-16T10:00:00+01:00\nv5.0.0 2026-12-13T01:48:25-06:00\nv5.1.0-beta.1 2026-12-14T10:00:00Z\nvecchio 2026-01-01T00:00:00Z\n';

  it('legge solo i tag con il prefisso della skill e scarta le anteprime', () => {
    expect(usciteDaiTag(elenco, 'v')).toEqual([{ versione: '5.0.0', data: '2026-12-13T01:48:25-06:00' }]);
    expect(usciteDaiTag(elenco, 'skill-v')).toEqual([{ versione: '4.13.19', data: '2026-12-16T10:00:00+01:00' }]);
  });
});

describe('skill senza tag, versione per data del commit', () => {
  const [d, c, b, a] = ['d', 'c', 'b', 'a'].map((x) => x.repeat(40)) as [string, string, string, string];
  const commit = commitDaElenco(
    [
      `${d} 2026-12-19T10:00:00+00:00 Uscito ieri`,
      `${c} 2026-12-16T10:00:00+00:00 Corregge il pacchetto (#12)`,
      `${b} 2026-12-15T01:00:00+02:00 Nuovo script`,
      `${a} 2026-12-10T10:00:00+00:00 Versione installata`,
      '',
    ].join('\n'),
  );
  const adesso = new Date('2026-12-20T12:00:00Z');

  it('legge i commit e ne ricava la versione in UTC', () => {
    expect(commit).toHaveLength(4);
    expect(commit[1]).toEqual({ hash: c, data: '2026-12-16T10:00:00+00:00', titolo: 'Corregge il pacchetto (#12)' });
    expect(versioneDaData(commit[2]?.data ?? '')).toBe('2026.12.14');
  });

  it('propone il più recente fuori quarantena, con i commit nuovi', () => {
    const proposta = commitDaProporre(commit, a, [], adesso);
    expect(proposta?.scelto.hash).toBe(c);
    expect(proposta?.nuovi.map((x) => x.hash)).toEqual([c, b]);
    expect(commitDaProporre(commit, c, [], adesso)).toBeNull();
  });

  it('salta le versioni indicate', () => {
    expect(commitDaProporre(commit, a, ['2026.12.16'], adesso)?.scelto.hash).toBe(b);
  });

  it('si ferma se il commit installato non è più nella storia', () => {
    expect(() => commitDaProporre(commit, 'f'.repeat(40), [], adesso)).toThrow('non è nella storia');
  });
});

describe('elenco chiuso dei file di security-audit', () => {
  it('copia guide, script e schemi, lascia fuori test, esempi e lettore per Oh My Pi', () => {
    const esito = smistaFileAudit([
      'SKILL.md',
      'unit-review/plan-units.cjs',
      'unit-review/plan-units.test.cjs',
      'report-schema.json',
      'diff-review/review-schema.json',
      'diff-review/examples/github-actions.yml',
      'examples/sparse-checkout/create-fixture.sh',
      'delegate/omp-source.py',
      'delegate/omp-audit-reader.md',
    ]);
    expect(esito.copia).toEqual([
      'SKILL.md',
      'unit-review/plan-units.cjs',
      'report-schema.json',
      'diff-review/review-schema.json',
    ]);
    expect(esito.esclusi).toHaveLength(5);
    expect(esito.imprevisti).toEqual([]);
  });

  it('segnala ogni altro tipo di file', () => {
    expect(smistaFileAudit(['install.sh', 'deps/scan.py', 'altro.json', 'bin/tool']).imprevisti).toHaveLength(4);
  });
});

describe('elenco chiuso dei file delle skill di Cloudflare', () => {
  it('copia SKILL.md e le guide, lascia fuori le segnalazioni pubbliche e segnala il resto', () => {
    const esito = smistaFileCloudflare([
      'SKILL.md',
      'references/rules.md',
      'references/skill-feedback.md',
      'references/altro/nota.md',
      'scripts/prova.sh',
      'README.md',
    ]);
    expect(esito.copia).toEqual(['SKILL.md', 'references/rules.md']);
    expect(esito.esclusi).toEqual(['references/skill-feedback.md']);
    expect(esito.imprevisti).toEqual(['references/altro/nota.md', 'scripts/prova.sh', 'README.md']);
  });
});
