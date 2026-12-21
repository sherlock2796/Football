# Palestra A·B

App installabile (schermata Home) con le due schede a rotazione, il registro delle
serie, il timer di recupero, la sincronizzazione tra dispositivi e le notifiche
delle 16:55. Pubblicata con GitHub Pages: `https://sherlock2796.github.io/Football/palestra/`.

## File

| File | Contenuto |
|---|---|
| `index.html` | Struttura della pagina: barra in alto, contenitore, barra in basso |
| `app.css` | Stile (chiaro e scuro) |
| `data.js` | Programma: esercizi, figure, riscaldamento, rotazione A-B-A / B-A-B, frasi |
| `app.js` | App: sedute, serie, timer, riepilogo, guida, sincronizzazione, notifiche |
| `sw.js` | Offline, avviso "Nuova versione", notifiche push |
| `fonts/` | Barlow Condensed e Source Sans 3 (licenza in `fonts/LICENSE.txt`) |

Per cambiare esercizi, serie, recuperi o carichi di partenza basta modificare `data.js`.

## Pubblicare una modifica

1. Aumenta di uno la versione in **tre** punti, con lo stesso numero:
   - `index.html`: `?v=8` nei tre collegamenti a `app.css`, `data.js`, `app.js`;
   - `sw.js`: `VERSION = "palestra-v8"` e `?v=8` nell'elenco `SHELL`.
2. Fai il merge su `main`. GitHub Pages pubblica in circa un minuto.
3. All'apertura successiva l'app mostra **"Nuova versione dell'app · Aggiorna"**.

Senza il cambio di versione in `sw.js` i telefoni continuano a usare la copia già salvata.

## Dati

- Sedute salvate, bozze e coda di sincronizzazione restano nel `localStorage` del dispositivo
  (`scheda-abc-sessions-v1`, `scheda-abc-draft-v1-<a|b>`, `scheda-abc-sync-v1`).
- Sincronizzazione e notifiche: progetto Supabase di Impegni, vedi `../supabase/LEGGIMI-palestra.md`.
  La libreria di Supabase viene caricata solo se sul dispositivo è stato fatto l'accesso.
