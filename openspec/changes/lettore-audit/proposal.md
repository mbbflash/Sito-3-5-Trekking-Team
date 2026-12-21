# Proposal

## Why

L'audit completo della skill `security-audit` affida la lettura del codice a molti agenti. Nelle sessioni cloud gli agenti
già disponibili hanno anche la shell e i connettori della persona, e solo le istruzioni li tengono in sola lettura.

## What Changes

- Nuovo agente `.claude/agents/lettore-audit.md`, che ha soltanto gli strumenti per leggere e cercare nei file.
- La sezione "Regole di questo progetto" di `SKILL.md` e `AGENTS.md` dicono di usare quello per l'audit completo.

Resta fuori: l'esecuzione dell'audit e qualsiasi modifica al sito.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: gli agenti dell'audit completo sono in sola lettura per configurazione.

## Impact

`.claude/agents/lettore-audit.md`, `.claude/skills/security-audit/SKILL.md` (solo la nostra sezione), `AGENTS.md`.
Nessuna dipendenza nuova, nessun cambiamento al sito pubblicato.
