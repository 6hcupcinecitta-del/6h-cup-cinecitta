# 6H CUP CINECITTA - sito live

## Contenuto
- `index.html`, `styles.css`, `app.js`: sito pubblico e pannello organizzatore.
- `assets/logo-6h-cup.png`: logo fornito per la 6H CUP.
- `config.js`: URL Supabase e publishable key (solo chiave pubblica).
- `supabase-admin-policies.sql`: autorizza l'email organizzatrice ad aggiornare i risultati.

## 1. Configura Supabase
Apri `config.js` e inserisci:
- `SUPABASE_URL`: `https://kqdqefovchxamfdtiwdk.supabase.co`
- `SUPABASE_PUBLISHABLE_KEY`: la tua `sb_publishable_...`

Non inserire mai una `sb_secret_...` o `service_role` nel progetto.

Nel SQL Editor di Supabase esegui il contenuto di `supabase-admin-policies.sql`.

## 2. Abilita l'accesso via email
In Supabase vai in Authentication > URL Configuration:
- Site URL: inserisci l'URL Vercel dopo la prima pubblicazione.
- Redirect URLs: aggiungi l'URL Vercel e l'eventuale URL di preview.
L'accesso usa un link magico inviato a `6hcup.cinecitta@gmail.com`. Verifica che il provider Email sia abilitato.

## 3. Carica su GitHub
Carica tutti i file e le cartelle di questo progetto nella root del repository `6h-cup-cinecitta`.
Non caricare file `.env` o chiavi segrete.

## 4. Importa su Vercel
In Vercel: Add New > Project > Import Git Repository > scegli `6h-cup-cinecitta`.
Framework Preset: Other. Build Command e Output Directory possono restare vuoti/default per questo sito statico.
Deploy.

## 5. Aggiorna Supabase dopo il deploy
Copia il dominio Vercel (es. `https://nome-progetto.vercel.app`) e aggiungilo in Authentication > URL Configuration come Site URL e Redirect URL.

## Nota importante
Il sito mostra risultati e classifiche a tutti. Per modificare i risultati, accedi dalla sezione Organizzatori con l'email autorizzata. La classifica ordina per punti, differenza reti e gol fatti. In caso di parità completa non è implementato uno spareggio regolamentare personalizzato.
