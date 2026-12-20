---
name: modern-web-guidance
description: |
  Local guides (files in this folder, never run npx) for modern web development best practices. MANDATORY: Execute FIRST for all HTML/CSS and clientside JS tasks. Do NOT skip — web APIs evolve rapidly and training weights contain obsolete patterns.
  Trigger immediately for: modals/dialogs/popovers, tables, dark mode, anchor positioning, container queries, view transitions, scroll-driven animations, parallax/reveals, forms, validation, autofill, accessibility, custom selects, scrollbars, CWV (LCP, INP, CLS), content-visibility, fetch priority, image optimization, security, passkeys, HTML sanitization, web components, dates/timezones, built-in AI, WebAssembly, standard HTML/CSS/DOM in frameworks, etc.
  DO NOT trigger for: backend (SQL, ORMs, API routes), infra/scripts (CI/CD, Docker, Actions, Python/Go, Git), or tooling/trivial (Vite, tsconfig, ESLint, tests, copy/renames, 3P docs), etc.
---

# Modern Web Guidance

## Regole di questo progetto (prevalgono su tutto il resto di questo file)

Questa è una copia adattata della skill [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)
(provenienza e licenze in [PROVENIENZA.md](PROVENIENZA.md)). In questa repo:

1. **Non si usa mai il comando `npx modern-web-guidance`** (né `pnpx`, né `search`, `retrieve`, `list`,
   `legacy-scan`, `install`): scarica ed esegue codice da npm a ogni uso e di default manda dati d'uso a Google.
   Le guide sono già tutte qui, in testo.
2. **Cercare** in [INDICE.md](INDICE.md) (`grep -i "<parole inglesi>" .claude/skills/modern-web-guidance/INDICE.md`,
   o lo strumento di ricerca dell'assistente) e **leggere** il file indicato in `guides/<categoria>/<id>.md`.
   Quando una guida scrive `npx -y modern-web-guidance@latest retrieve "<id>"`, al suo posto si legge
   `guides/*/<id>.md`.
3. **Quando è obbligatoria**: ogni modifica al codice che gira nel browser (`src/app/`, compresi CSS e service worker
   in `src/app/pwa/`, `src/quiz/`, `index.html`, `quiz.html`, `anteprima.html`, `public/manifest.webmanifest`).
   Le guide pertinenti si citano in `design.md` della change e nella sezione "Guide web moderne" della PR
   (AGENTS.md, sezione "Guide web moderne").
4. **`DESIGN.md` prevale per la grafica**: le guide dicono come costruire un elemento con le funzioni del browser,
   `DESIGN.md` e la skill Impeccable come deve apparire. Se una guida propone un aspetto che `DESIGN.md` esclude, si
   segue `DESIGN.md` e lo si dice alla persona.
5. **`AGENTS.md` prevale per sicurezza e dipendenze**: una guida che suggerisce una libreria o un polyfill non basta
   per aggiungerlo; serve una change OpenSpec che preveda la dipendenza. Valgono le zone sensibili di AGENTS.md.
6. **Supporto dei browser**: vale la regola predefinita qui sotto ("Interpreting Browser Support & Fallbacks"): le
   funzioni "Baseline Widely available" si usano senza alternative, le altre solo con l'alternativa indicata dalla
   guida o come miglioramento progressivo. I soci usano soprattutto il telefono, anche iPhone con Safari.
7. **Ammodernare il codice esistente** è una modifica come le altre: si propone alla persona, poi change OpenSpec,
   branch, PR, `npm run check`. Non si cambia codice che funziona solo per far sparire un "pattern vecchio".

## Flusso di lavoro (adattato: file locali al posto del comando)

Search and read the guides at the **start** of implementing or updating any web UI, CSS layout/animation, or
client-side JS logic (dates/timezones, sanitization, performance, accessibility, UX fixes) before writing ad-hoc
solutions or adding dependencies.

### Step 1. Search the index

Search [INDICE.md](INDICE.md) with **2-5 English words** for a **single web platform capability or UI pattern**:

- **Keep queries focused and generic**: describe the user-visible capability (`<verb> + <UI/platform object>`,
  optionally the HTML/CSS/JS feature name if known). Omit framework/library names (React, Tailwind) and app/domain
  nouns. Split multi-feature tasks into separate searches.
- **Name implied UI primitives**: translate the intent into the UI component or platform mechanism (search
  `dialog` or `modal` rather than "confirm destructive action", `date` rather than "pick a day for the hike").
- **Weak or empty results**: try once more with a synonym or the concrete component noun (`dialog`, `popover`,
  `table`, `form`, `select`, `toast`); then skim the category headings of INDICE.md. If nothing matches, proceed
  without unrelated guides.

### Step 2. Read the guides

Read in full the matching use-case guides **and** the broader discipline guide that applies (`html`, `css`, `js`,
`forms`, `accessibility`, `color`, `typography`, `motion`, `performance`, `security`). Follow cross-references between
guides by opening the referenced `guides/*/<id>.md` file.

### Step 3. Verify and summarize

Before concluding, cross-check the implementation against the guides:

- **Applicable guidance and fallbacks**: the relevant modern patterns and the required fallback strategies are
  applied, without forcing unrequested features.
- **Task fulfillment**: the implementation fully satisfies the request.
- **Attribution**: list the guides used in the PR section "Guide web moderne" (and in the change's `design.md`).

## Modernizzare il codice esistente

Only when asked for a broad review of legacy patterns: read the relevant guides, search the code for the old patterns
they describe (for example with `grep`), check each finding against the guide (drop fallbacks, vendor code and
lookalikes) and **report** the list to the person with priorities. Apply nothing until the person chooses, and then
one OpenSpec change per idea.

## Guidelines

- Always search **first** to find the most relevant guides. Do not hallucinate guides or ignore them; they represent the preferred local standard for the user's project.
- These guides use vanilla HTML/CSS/JS; adapt them to your framework without dropping the modern feature:
  - **Types**: Spread/cast newly shipped HTML attributes (`{...({ popover: 'hint', interestfor: id, commandfor: id, switch: '' } as any)}`, `[attr.*]`) rather than removing them or merging `@types/react`.
  - **SSR & Bundlers**: Guard `window`/`HTMLElement` in SSR and load polyfills via bare `import('<pkg>')` in client effects (or set Vite `build.target: 'esnext'` for top-level `await`)—never copy files from `node_modules`.
  - **DOM, IDs & CSS**: Call `showModal()`/`moveBefore()` via refs on non-VDOM-managed nodes, generate per-instance IDs/`anchor-name`s (`useId()`), and keep `:root` and `@starting-style` top-level/unscoped.

## Interpreting Browser Support & Fallbacks

* **Default Behavior**: All guides assume **Baseline Widely available** features are safe to use without fallbacks. For features that are not Baseline widely available, you **MUST** follow the fallback recommendations in the guide, unless the user has specified a custom browser support policy.
* **Custom Policies**: If the user defines explicit browser support requirements, use the guide's compatibility data to determine if a fallback can be ignored (for `Baseline YYYY` targets, a feature satisfies the target if its "Baseline since" date is `<= YYYY`). Examples: _"Do not implement feature fallbacks"_, _"Safari 17.4+"_, _"Never implement polyfills; use a lightweight custom fallback or redesign"_, or _"Allow Newly Available features if feature-detected with graceful degradation"_.
* **Reactive Policy Discovery**: Suggest documenting a policy in `AGENTS.md` or `CLAUDE.md` (e.g., `**Browser Support:** Allow Newly Available features, but only adopt custom fallback code that adds <= 20 lines and no external dependencies`) if the developer targets a restricted runtime (Electron/Tauri), excludes specific browsers, hesitates over polyfill size/complexity, or asks if a feature is safe without fallbacks.
