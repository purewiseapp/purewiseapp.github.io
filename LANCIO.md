# Guida al lancio — passo passo

Segui i passi **in ordine**. Tempo totale: circa 1 ora. Non serve saper programmare.

---

## PASSO 1 — Account GitHub (5 min)

1. Vai su **github.com** e clicca **Sign up**.
2. Inserisci email e password, e scegli uno **username**. È importante: diventerà parte dell'indirizzo del sito, es. `purewise` → `https://purewise.github.io/...`
3. Conferma l'email.
4. **Privacy (importante):** clicca la tua foto in alto a destra → **Settings** → **Emails**. Metti la spunta su **«Keep my email addresses private»** e anche su **«Block command line pushes that expose my email»**. Copia l'indirizzo che finisce con **@users.noreply.github.com** (è scritto in quella pagina): ti serve al passo 2.

## PASSO 2 — GitHub Desktop (5 min)

1. Vai su **desktop.github.com**, scarica **GitHub Desktop** e installalo.
2. Aprilo e clicca **Sign in to GitHub.com**: si apre il browser, clicca **Authorize**.
3. Se ti chiede nome ed email: come **nome** scrivi `pure.wise`, come **email** incolla quella **@users.noreply.github.com** del passo 1. Poi clicca **Finish**. Così né il tuo nome né la tua email vera compaiono pubblicamente.
   (Per controllarlo più tardi: menu **File → Options → Git**.)

## PASSO 3 — Caricare il progetto su GitHub (5 min)

1. In GitHub Desktop: menu **File → Add local repository…**
2. Clicca **Choose…** e seleziona la cartella `purewise-handbook` sul Desktop.
3. Comparirà la scritta «this directory does not appear to be a Git repository»: clicca il link blu **create a repository**.
4. **Name:** scrivi `purewise`. Lascia il resto com'è e clicca **Create repository**.
5. In alto clicca **Publish repository**.
6. **Togli la spunta** da «Keep this code private» (GitHub Pages gratuito funziona solo con progetti pubblici). Clicca **Publish repository**.

Le cartelle `private/` (i PDF), `sources/` e `references/` **non** vengono caricate: le ho escluse apposta.

## PASSO 4 — Accendere il sito (3 min)

1. Vai su **github.com/TUO-USERNAME/purewise**.
2. Clicca **Settings** (in alto a destra, l'icona a ingranaggio).
3. Nel menu a sinistra clicca **Pages**.
4. In «Branch» scegli **main** e accanto **/(root)**. Clicca **Save**.
5. Aspetta 1–2 minuti e ricarica la pagina: in alto compare **«Your site is live at https://TUO-USERNAME.github.io/purewise/»**.

I tuoi indirizzi (dopo il passaggio al «user site», dicembre 2026):
- **Home = pagina links (per la bio di TikTok):** `https://purewiseapp.github.io/`
- Pagina di vendita: `https://purewiseapp.github.io/handbook/`
- **App (solo per chi compra):** `https://purewiseapp.github.io/app/`
- Capitolo gratuito: `https://purewiseapp.github.io/free/`
- I vecchi indirizzi con `/purewise/` portano automaticamente a quelli nuovi.

## PASSO 5 — Statistiche GoatCounter (5 min)

1. Vai su **goatcounter.com** e clicca **Sign up**.
2. In **Code** scrivi `purewise` (o un altro nome), poi email e password.
3. Il pannello delle statistiche sarà `https://purewise.goatcounter.com`.

## PASSO 6 — Gumroad: il prodotto a pagamento (20 min)

Tutti i testi da copiare e le immagini sono nella cartella **`private/gumroad/`** (file `TESTI_GUMROAD.md`).

1. Vai su **gumroad.com**, clicca **Start selling** e crea l'account.
2. **Settings → Payments:** inserisci i dati per ricevere i soldi (conto/PayPal). Gumroad gestisce l'IVA europea al posto tuo.
3. **Products → New product** → tipo **Digital product**. Name: `The pure.wise Handbook`. **Price:** il tuo prezzo. Clicca **Next: Customize**.
4. **Cover:** carica `handbook-cover-1280x720.png`. **Thumbnail:** `handbook-thumb-600x600.png`.
5. **Description** e **Summary:** copia i testi da `TESTI_GUMROAD.md`.
6. Cerca l'opzione **«Generate a unique license key per sale»** e attivala.
   - Compare un codice chiamato **product ID**: copialo.
7. Scheda **Content:** carica il file `private/The-pure-wise-Handbook.pdf`. Nel campo di testo incolla il messaggio «Content / messaggio dopo l'acquisto», inserendo il link dell'app e la tua email.
8. **Refund policy:** scegli quella che preferisci (io consiglio 30 giorni).
9. Clicca **Publish**. Copia il **link del prodotto** (es. `https://tuonome.gumroad.com/l/purewise`).

## PASSO 7 — Gumroad: il Free Sample (5 min)

1. **New product → Digital product.** Name: `The pure.wise Handbook — Free Sample`. Price: **0** e attiva **pay what you want**.
2. Cover, thumbnail e testi: quelli «Free Sample» da `TESTI_GUMROAD.md`.
3. Content: carica `private/The-pure-wise-Handbook-Free-Sample.pdf` e il messaggio.
4. **Publish** e copia il link.

## PASSO 8 — Collegare tutto (5 min)

1. Apri `config.js` con il Blocco note e compila:
   ```
   SITE_URL: "https://TUO-USERNAME.github.io/purewise",
   GUMROAD_LINK: "il link del prodotto a pagamento",
   FREE_SAMPLE_LINK: "il link del Free Sample",
   PRICE: "$12",
   GUMROAD_PRODUCT_ID: "il product ID del passo 6",
   CONTACT_EMAIL: "la tua email",
   GOATCOUNTER_CODE: "purewise",
   ```
2. Salva, poi doppio clic su **`AGGIORNA.bat`** e aspetta «FATTO».
3. GitHub Desktop → scrivi `collego gumroad` → **Commit to main** → **Push origin**.
4. Su Gumroad **sostituisci i due PDF** con quelli nuovi della cartella `private/`: ora i pulsanti dentro i PDF portano al link vero.

## PASSO 9 — Prova un acquisto vero (5 min)

1. Su Gumroad, nel prodotto, crea un **Discount / Offer code** del 100% (es. `TEST100`).
2. Apri il link del prodotto **dal telefono**, usa il codice e completa l'acquisto gratis.
3. Controlla l'email: apri il link dell'app, inserisci la license key e aggiungi l'app alla schermata Home.
4. Se funziona, **cancella il codice sconto**.

## PASSO 10 — TikTok

**Link per la bio:** `https://purewiseapp.github.io/`
(TikTok → Modifica profilo → Sito web)

**Bio suggerite** (max 160 caratteri):
- `nothing is yours but your mind. 🏛️ one stoic quote a day. free chapter: what the stoics would do about fake friends ↓` (117)
- `nothing is yours but your mind. 🏛️ one stoic quote a day. something happened? the free chapter is below ↓` (105)

La seconda è più corta e funziona per qualsiasi video. La prima aggancia il tuo tema più virale (i falsi amici).

**Idea per i video:** dopo un video su fake friends o disrespect, nei commenti fissati scrivi «the full lesson on this is free, link in bio».
