# The pure.wise Handbook

Questo è il manuale per gestire il progetto: come cambiare prezzo e link, come aggiungere un capitolo e come aggiornare il sito.
Per mettere tutto online la prima volta leggi **[LANCIO.md](LANCIO.md)**.

---

## Cosa c'è in questa cartella

| Cartella / file | Cos'è |
|---|---|
| `index.html` | La pagina di vendita (la home del sito) |
| `free/` | Il capitolo gratuito «Fake friends» |
| `links/` | La pagina per la bio di TikTok |
| `legal/` | Privacy & terms |
| `app/` | L'app privata per chi compra |
| `content/` | **I testi**: tutti i capitoli (`chapters/`) e le biografie (`stoics.json`) |
| `assets/` | Carta, font, icone, ritratti, immagini del sito |
| `config.js` | **Le impostazioni**: link, prezzo, codice d'accesso, email |
| `QUOTES_VERIFICATION.md` | L'elenco di tutte le citazioni con la loro fonte |
| `private/` | I due PDF e i materiali per Gumroad. **Non va online.** |
| `sources/` | I testi originali usati per verificare le citazioni. Non va online. |
| `tools/` | I programmi che generano tutto. Non serve toccarli. |
| `AGGIORNA.bat` | **Doppio clic per rigenerare tutto** dopo una modifica |

---

## Il file delle impostazioni: `config.js`

Aprilo con il Blocco note (tasto destro → *Apri con* → *Blocco note*). Cambia solo il testo **tra le virgolette**.

| Riga | Cosa scrivere |
|---|---|
| `SITE_URL` | L'indirizzo del sito, es. `"https://tuonome.github.io/purewise"` (senza `/` finale) |
| `GUMROAD_LINK` | Il link del prodotto su Gumroad |
| `FREE_SAMPLE_LINK` | Il link del Free Sample su Gumroad (vuoto = pulsante nascosto) |
| `PRICE` | Il prezzo da mostrare sul sito, es. `"$12"` |
| `GUMROAD_PRODUCT_ID` | Il product ID di Gumroad: attiva il **codice personale** per ogni cliente |
| `MAX_DEVICES` | Su quanti dispositivi vale un codice personale (ora 3) |
| `ACCESS_CODE` | Codice unico per tutti, usato **solo** se `GUMROAD_PRODUCT_ID` è vuoto |
| `INSTAGRAM_LINK` | Il tuo Instagram (vuoto = pulsante nascosto) |
| `TIKTOK_LINK` | Il tuo TikTok |
| `CONTACT_EMAIL` | L'email mostrata in Privacy e nell'app |
| `GOATCOUNTER_CODE` | Il nome scelto su GoatCounter, es. `"purewise"` |

Dopo ogni modifica: **doppio clic su `AGGIORNA.bat`**, poi pubblica (vedi sotto).

---

## Pubblicare una modifica

1. Doppio clic su **`AGGIORNA.bat`** e aspetta la scritta «FATTO».
2. Apri **GitHub Desktop**. A sinistra vedi i file cambiati.
3. In basso a sinistra, nel campo «Summary», scrivi due parole (es. `nuovo prezzo`) e clicca **Commit to main**.
4. In alto clicca **Push origin**.
5. Dopo 1–2 minuti il sito è aggiornato. Le app dei clienti si aggiornano da sole alla prossima apertura con internet.

Se hai cambiato i PDF, caricali anche su Gumroad: prodotto → *Content* → sostituisci il file.

---

## Aggiungere un capitolo nuovo

I capitoli sono nei file della cartella `content/chapters/` (scritti in un formato chiamato JSON).
Il modo più sicuro è **chiederlo a Claude**: «aggiungi il capitolo 15 sul tema …». Claude:
1. trova citazioni vere e le verifica parola per parola sui testi originali (cartella `sources/`);
2. scrive il capitolo nello stesso stile;
3. aggiorna `QUOTES_VERIFICATION.md`, l'app, il sito e i PDF.

Se lo fai a mano, copia un capitolo esistente, cambia `id`, `number` e i testi, poi fai doppio clic su `AGGIORNA.bat`. Se una citazione non corrisponde al testo originale, la verifica si ferma e te lo dice.

---

## Cambiare il codice d'accesso

- **Codice personale (consigliato):** non devi fare niente, ogni cliente riceve il suo da Gumroad. Per aiutare un cliente che ha cambiato telefono: Gumroad → *Sales* → trova la vendita → azzera il contatore della license key («reset uses»).
- **Codice unico:** cambia `ACCESS_CODE` in `config.js` e aggiorna anche il messaggio su Gumroad. Chi l'aveva già inserito dovrà inserire quello nuovo.

---

## Quanto è protetto il contenuto (spiegato onestamente)

Il sito è gratuito perché è «statico» su GitHub Pages: senza un server non esiste una protezione perfetta.

**Cosa protegge già**
- Ogni cliente ha un **codice personale**, valido al massimo su 3 dispositivi. Se viene rimborsato, si blocca.
- Il **PDF completo non è sul sito**: arriva solo da Gumroad.
- L'app non è collegata da nessuna pagina pubblica e i motori di ricerca non la indicizzano.

**Il limite**
Su GitHub Pages gratuito il progetto è pubblico. Una persona esperta, che sa dove guardare nei file del sito, può leggere i testi senza codice. Non è pirateria «da un clic»: serve sapere dove cercare, e chi lo fa probabilmente non avrebbe comprato comunque.

**Se un giorno vuoi di più (ancora gratis)**
Si può spostare il sito su **Cloudflare Pages** con il progetto **privato** su GitHub. Così il codice sorgente non è più visibile a tutti, e si può aggiungere un piccolo controllo lato server del codice Gumroad prima di mandare i testi. Sono circa 30 minuti di lavoro guidato. Per ora: **semplicità prima di tutto**.

---

## Comandi (solo se usi il terminale)

```
npm run serve     # anteprima locale su http://localhost:5173
npm run build     # verifica citazioni + sito + app offline
npm run pdf       # rigenera i due PDF (serve il server acceso)
```
