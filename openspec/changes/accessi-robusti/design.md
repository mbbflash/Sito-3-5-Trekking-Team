# Design

## Valori firmati con scopo
`firma(segreto, scopo, dati, secondi)` aggiunge `_s: scopo` al contenuto firmato; `verifica(segreto, scopo, valore,
{ senzaScopo })` rifiuta un valore con uno scopo diverso e lo toglie dal risultato. `senzaScopo: true` accetta anche
i valori firmati prima di questa change (senza `_s`) e si usa solo dove i valori durano a lungo: link di
cancellazione nelle email (`disdici`, fino al giorno dell'uscita) e cookie del quiz (`quiz`, 24 ore, chiave diversa
per ogni partita). Un valore con uno scopo diverso non passa mai, nemmeno con `senzaScopo`.

## Collegare Google
`/api/auth/google?scopo=collega` usa `sessioneCorrente`, che ora restituisce anche `creata`. Se la sessione è nata da
più di 15 minuti (o non ha la data, sessioni molto vecchie) si torna a `/area/profilo?accesso=riaccedi`; il testo è
in `src/shared/esitiGoogle.ts`. Con `cambio_password = 1` si torna a `/area?accesso=errore`, anche al ritorno da
Google. La rimozione dei collegamenti Google per un account compromesso esiste già nel pannello (Rimuovi Google).

## Login
`contaInvio` (un solo `INSERT ... ON CONFLICT ... RETURNING`) conta il tentativo prima dell'hash su due chiavi:
`<rete>|<email>` (8 in 15 minuti) e `login-email|<email>` (30 in un'ora). La rete è l'IP intero per IPv4 e i primi
64 bit per IPv6 (`chiaveIp`). Un accesso riuscito cancella entrambe le chiavi. Il limite per email può bloccare per
un'ora il login con password di un socio preso di mira; l'accesso con Google resta possibile. `registraFallimento`
(quiz, inviti) diventa anch'esso un solo comando.

## Cookie doppi
`leggiCookie` restituisce null se il nome compare più di una volta: chi ha un cookie impostato da un sottodominio
viene trattato come non collegato invece di entrare in un account non suo. Rinominare i cookie con il prefisso
`__Host-` avrebbe fatto rientrare tutti e cambiato l'informativa; si può fare in seguito.

## CSRF
`stessaOrigine` in `src/worker/comuni.ts` diventa l'unica regola, usata anche dal middleware di `index.ts`: con Origin
deve coincidere con il sito; senza Origin passa solo se `Sec-Fetch-Site` manca, è `same-origin` o `none`.

## Direttivo e unione
Il controllo "non puoi disattivarti" guarda il valore già normalizzato (`b.attivo === 0`). Prima di togliere il
ruolo o disattivare un membro attivo del direttivo si conta quanti altri restano. `unisci()` cancella le sessioni
dell'altra riga e sposta diario, voti alle idee e scheda (`UPDATE OR IGNORE`, vince la riga principale), solleciti e
rinnovi; accetta istruzioni in più per mettere la voce del registro nello stesso batch.

## Registro
Nuova azione `account` in `AzioneRegistro`, nello stesso batch della modifica: "nuova password temporanea",
"collegamento Google tolto", "ruolo Direttivo dato/tolto", "disattivato/riattivato", "unita la riga di ...".
