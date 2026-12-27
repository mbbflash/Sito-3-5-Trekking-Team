-- Nomi e spiegazioni dei secret del sito nel database (change spiegazioni-nel-database), prima nel codice del pannello.
-- Riempie la riga avvisi_tecnici e tiene chiavi, date, indirizzi e tutto quello che il direttivo ha già scritto.
-- I due elenchi senza data cambiano nome (prima fisse e impostazioni): il codice di prima non li legge e continua a
-- funzionare finché non arriva quello nuovo. Qui mai valori, date o indirizzi.
INSERT OR IGNORE INTO impostazioni (chiave, valore) VALUES ('avvisi_tecnici', '{"chiavi":[],"destinatari":[]}');

WITH
  partenza AS (
    SELECT key AS ordine, value ->> 'elenco' AS elenco, value ->> 'nome' AS nome, value -> 'testi' AS testi
    FROM json_each('[
    {"elenco":"chiavi","nome":"CLOUDFLARE_API_TOKEN","testi":{"dove":"GitHub, ambiente produzione","senza":"Si fermano i workflow Pubblica in produzione e Copia del database; il sito resta online","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-un-token-cloudflare","serve":"Token di Cloudflare per pubblicare il sito, con le migrazioni e la copia settimanale del database di produzione"}},
    {"elenco":"chiavi","nome":"CLOUDFLARE_API_TOKEN_ANTEPRIMA","testi":{"dove":"GitHub, repository secret","senza":"Si fermano le anteprime","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-un-token-cloudflare","serve":"Token di Cloudflare per pubblicare e cancellare le anteprime delle PR"}},
    {"elenco":"chiavi","nome":"CLOUDFLARE_API_TOKEN_D1","testi":{"dove":"GitHub, ambiente anteprima","senza":"Il job database su main è rosso e l''anteprima di main non si aggiorna","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-un-token-cloudflare","serve":"Token di Cloudflare per le migrazioni e i dati finti del database di anteprima"}},
    {"elenco":"chiavi","nome":"CF_ANALYTICS_TOKEN","testi":{"dove":"Cloudflare, Worker di produzione","senza":"Si fermano la scheda Consumi e il freno automatico su ricevute e foto","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-un-token-cloudflare","serve":"Token di Cloudflare per leggere i consumi; può essere senza scadenza"}},
    {"elenco":"chiavi","nome":"GH_SKILL_TOKEN","testi":{"dove":"GitHub, ambiente skill","senza":"Si ferma il workflow Aggiorna le skill","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-un-token-github","serve":"Token di GitHub per aprire le PR mensili delle skill"}},
    {"elenco":"chiavi","nome":"GH_BILLING_TOKEN","testi":{"dove":"Cloudflare, Worker di produzione","senza":"Si ferma la sezione GitHub Actions della scheda Consumi","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-un-token-github","serve":"Token di GitHub per leggere minuti e spesa di Actions"}},
    {"elenco":"senzaScadenza","nome":"GOOGLE_SA_EMAIL, GOOGLE_SA_KEY","testi":{"dove":"Cloudflare, Worker di produzione","senza":"Si fermano foglio soci, fogli delle uscite, Wrapped, quiz e copie nel Drive; i dati restano nel sito","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-la-chiave-di-un-account-di-servizio-google","serve":"Account di servizio che legge e scrive fogli e Drive"}},
    {"elenco":"senzaScadenza","nome":"GMAIL_SA_EMAIL, GMAIL_SA_KEY","testi":{"dove":"Cloudflare, Worker di produzione","senza":"Non parte nessuna email, restano in coda","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-la-chiave-di-un-account-di-servizio-google","serve":"Account di servizio che spedisce le email"}},
    {"elenco":"senzaScadenza","nome":"GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET","testi":{"dove":"Cloudflare, Worker di produzione","senza":"Si ferma l''accesso con Google; restano le password","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-il-client-secret-di-google","serve":"Pulsante \"Continua con Google\""}},
    {"elenco":"senzaScadenza","nome":"SESSION_SECRET","testi":{"dove":"Cloudflare, Worker di produzione","senza":"Se cambia, scadono i link già spediti nelle email","rinnovo":"Una frase lunga a caso, generata dal gestore password","serve":"Firma di cookie temporanei e link nelle email; senza si usa GOOGLE_CLIENT_SECRET"}},
    {"elenco":"senzaScadenza","nome":"TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY","testi":{"dove":"Cloudflare, Worker di produzione","senza":"Se ne manca una il controllo si spegne; se la secret è sbagliata i moduli rifiutano tutti","rinnovo":"https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md#rinnovare-la-secret-key-di-turnstile","serve":"Controllo anti-robot dei moduli pubblici"}},
    {"elenco":"senzaScadenza","nome":"SETUP_CODE_PRODUZIONE","testi":{"dove":"GitHub, ambiente produzione","senza":"Non succede niente, con il direttivo già creato; la pubblicazione lascia un avviso","rinnovo":"Una frase lunga a caso, poi una pubblicazione","serve":"Codice del primo avvio, copiato nel SETUP_CODE del Worker a ogni pubblicazione"}},
    {"elenco":"senzaScadenza","nome":"SETUP_CODE","testi":{"dove":"Cloudflare, Worker di produzione e, facoltativo, di anteprima","senza":"Non succede niente, con il direttivo già creato","rinnovo":"In produzione lo scrive la pubblicazione","serve":"Codice del primo avvio, letto dal sito"}},
    {"elenco":"impostazioniSegrete","nome":"CLOUDFLARE_ACCOUNT_ID","testi":{"dove":"","senza":"","rinnovo":"","serve":"ID dell''account Cloudflare; sta sia nell''ambiente produzione sia tra i repository secrets, per le anteprime"}},
    {"elenco":"impostazioniSegrete","nome":"CF_ACCOUNT_ID","testi":{"dove":"","senza":"","rinnovo":"","serve":"ID dell''account Cloudflare, per la scheda Consumi"}},
    {"elenco":"impostazioniSegrete","nome":"GH_BILLING_UTENTE","testi":{"dove":"","senza":"","rinnovo":"","serve":"Account GitHub proprietario della repo, per la scheda Consumi"}},
    {"elenco":"impostazioniSegrete","nome":"FOGLIO_SOCI_ID, FOGLIO_SOCI_SCHEDA, FOGLIO_VOLONTARI_SCHEDA","testi":{"dove":"","senza":"","rinnovo":"","serve":"Foglio soci e nomi delle sue schede"}},
    {"elenco":"impostazioniSegrete","nome":"FOGLIO_ISCRIZIONI_ID, FOGLIO_ISCRIZIONI_GID","testi":{"dove":"","senza":"","rinnovo":"","serve":"Foglio delle domande di adesione e la sua scheda"}},
    {"elenco":"impostazioniSegrete","nome":"FOGLIO_STATISTICHE_ID","testi":{"dove":"","senza":"","rinnovo":"","serve":"Foglio \"Tre Quinti Wrapped\", condiviso in modifica con l''account di servizio"}},
    {"elenco":"impostazioniSegrete","nome":"FOGLIO_SCHEDE_ID","testi":{"dove":"","senza":"","rinnovo":"","serve":"Foglio delle schede tecniche, condiviso in sola lettura"}},
    {"elenco":"impostazioniSegrete","nome":"FOGLIO_DIRETTIVO_ID","testi":{"dove":"","senza":"","rinnovo":"","serve":"Foglio della vecchia app del direttivo, condiviso in modifica: copia nelle schede Sito_* e importazione una tantum"}},
    {"elenco":"impostazioniSegrete","nome":"QUIZ_FOGLIO_ID","testi":{"dove":"","senza":"","rinnovo":"","serve":"Foglio delle domande del quiz"}},
    {"elenco":"impostazioniSegrete","nome":"FOGLI_USCITE_CARTELLA","testi":{"dove":"","senza":"","rinnovo":"","serve":"Cartella del Drive condiviso con un foglio degli iscritti per uscita"}},
    {"elenco":"impostazioniSegrete","nome":"BACKUP_CARTELLA","testi":{"dove":"","senza":"","rinnovo":"","serve":"Cartella \"Backup\" del Drive condiviso, per le copie del database e del foglio soci; senza, il sito non scrive nel foglio soci"}},
    {"elenco":"impostazioniSegrete","nome":"GMAIL_UTENTE","testi":{"dove":"","senza":"","rinnovo":"","serve":"Casella da cui partono le email; senza, non ne parte nessuna"}},
    {"elenco":"impostazioniSegrete","nome":"EMAIL_MITTENTE, EMAIL_RISPONDI_A, EMAIL_RIEPILOGO","testi":{"dove":"","senza":"","rinnovo":"","serve":"Facoltativi: mittente, casella delle risposte, destinatari degli avvisi tecnici finché non si scrivono nel pannello"}},
    {"elenco":"impostazioniSegrete","nome":"BETA_PAROLA, BETA_PASSWORD","testi":{"dove":"","senza":"","rinnovo":"","serve":"Vecchi: accendono solo l''avviso \"sito in costruzione\" se la scheda Sito del foglio soci non dice nulla; si possono cancellare"}}
    ]')
  ),
  riga AS (SELECT valore FROM impostazioni WHERE chiave = 'avvisi_tecnici'),
  salvate AS (
    SELECT 'chiavi' AS elenco, v.key AS ordine, v.value AS voce FROM riga, json_each(riga.valore, '$.chiavi') AS v
    UNION ALL
    SELECT 'senzaScadenza', v.key, v.value FROM riga, json_each(riga.valore, '$.fisse.voci') AS v
    UNION ALL
    SELECT 'impostazioniSegrete', v.key, v.value FROM riga, json_each(riga.valore, '$.impostazioni.voci') AS v
  ),
  tolte AS (
    SELECT v.value AS nome FROM riga, json_each(riga.valore, '$.fisse.tolte') AS v
    UNION ALL
    SELECT v.value FROM riga, json_each(riga.valore, '$.impostazioni.tolte') AS v
  ),
  tutte AS (
    -- le voci già salvate, con la spiegazione di partenza solo se il direttivo non ne ha scritta una
    SELECT s.elenco, 0 AS gruppo, s.ordine,
      iif(s.voce -> 'testi' IS NULL AND p.testi IS NOT NULL, json_set(s.voce, '$.testi', json(p.testi)), s.voce) AS voce
    FROM salvate AS s LEFT JOIN partenza AS p ON p.nome = upper(trim(s.voce ->> 'nome'))
    UNION ALL
    -- le voci di partenza dei due elenchi senza data, tranne quelle già salvate e quelle tolte
    SELECT p.elenco, 1, p.ordine, json_object('nome', p.nome, 'testi', json(p.testi))
    FROM partenza AS p
    WHERE p.elenco <> 'chiavi'
      AND p.nome NOT IN (SELECT upper(trim(voce ->> 'nome')) FROM salvate WHERE elenco = p.elenco)
      AND p.nome NOT IN (SELECT upper(trim(nome)) FROM tolte)
    ORDER BY 1, 2, 3
  )
UPDATE impostazioni
SET
  valore = json_set(
    json_remove(valore, '$.fisse', '$.impostazioni'),
    '$.chiavi', json((SELECT json_group_array(json(voce)) FROM tutte WHERE elenco = 'chiavi')),
    '$.senzaScadenza', json((SELECT json_group_array(json(voce)) FROM tutte WHERE elenco = 'senzaScadenza')),
    '$.impostazioniSegrete', json((SELECT json_group_array(json(voce)) FROM tutte WHERE elenco = 'impostazioniSegrete'))
  ),
  aggiornato = datetime('now')
WHERE chiave = 'avvisi_tecnici';
