# Proposal

## Why

Le guide della repo (README, AGENTS.md, CONTRIBUTING.md, CLAUDE.md, PREREQUISITI.md) fanno partire ogni lavoro
direttamente da `/openspec-propose`, che scrive subito proposta, design, task e delta spec. Così la change nasce
prima di aver capito bene il problema, letto il codice coinvolto e confrontato le alternative, e capita di doverla
riscrivere. Matteo ha chiesto che ogni change parta sempre da explore.

## What Changes

- **Explore come primo passo obbligatorio** del flusso OpenSpec: `/openspec-explore "idea"` (skill già presente in
  `.claude/skills/` e `.agents/skills/`) per ragionare sull'idea, leggere il codice e le spec coinvolte, confrontare
  le alternative e chiarire i dubbi con la persona, senza creare file né scrivere codice. Solo dopo si passa a
  `/openspec-propose`.
- **README.md** (sezione "Come si lavora"), **AGENTS.md** (flusso, regola OpenSpec, regole per gli assistenti AI),
  **CONTRIBUTING.md** (passi e prompt pronti), **CLAUDE.md** e **PREREQUISITI.md**: explore aggiunto come primo
  passo e passi rinumerati.
- **Spec `flusso-contributi`**: nuovo requisito "Explore prima di ogni change" e requisito sulla proposta allineato.

Fuori da questa change: nessun controllo automatico in CI (explore non lascia file da verificare), nessuna modifica
alle skill OpenSpec installate, nessun cambio per le modifiche esenti (refusi, dipendenze, bugfix verso le spec),
che non aprono una change e quindi non passano da explore.

## Impact

- Solo documenti e spec. Nessun cambio a codice, workflow, dati personali (GDPR) o sicurezza.
