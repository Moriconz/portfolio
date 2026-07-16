# Riccardo Moricone — Portfolio

## Cos'è e perché

Il portfolio fotografico di Riccardo Moricone, ripensato da zero come esperienza web immersiva invece che come galleria statica. L'obiettivo non era solo "mostrare le foto", ma renderle qualcosa da *attraversare*: uno scroll verticale unico che rivela Ritratto, Passion Projects e Boudoir uno dopo l'altro, con una vera camera 3D (WebGL) che dà profondità reale alle immagini — tilt prospettico, increspature d'acqua al passaggio del mouse, un'onda che si propaga quando clicchi — invece delle solite animazioni CSS che imitano il 3D senza esserlo davvero.

Resta comunque un sito statico, senza framework né build step: la parte "spettacolare" è tutta un miglioramento progressivo sopra un markup semplice, così il sito funziona (e resta veloce) anche su chi non può correre gli effetti pesanti.

## Struttura

```
index.html        Home: hero WebGL + scroll cinematico che rivela Ritratto → Passion → Boudoir (gated) → Contatti
ritratti.html     Galleria Ritratto (pagina semplice, deep-link/SEO)
passion.html      Galleria Passion Projects (pagina semplice, deep-link/SEO)
boudoir.html      Galleria Boudoir, noindex, con avviso contenuti adulti
info.html         Bio + disponibilità collaborazioni
favicon.svg       Monogramma RMF
assets/
  css/style.css       Tema editoriale scuro + esperienza 3D (galleria, gate, cursore, grana)
  js/main.js          Nav, scroll reveal, lightbox (tutte le pagine)
  js/webgl-hero.js    Hero: shader WebGL (OGL) con fallback automatico a immagine statica
  js/experience.js    Solo index.html: Lenis (smooth scroll desktop) + GSAP ScrollTrigger (reveal, gate Boudoir, cursore, anteprima nav)
  js/gallery-webgl.js Solo index.html, desktop: ogni foto della griglia diventa un piano 3D reale (camera WebGL condivisa) con tilt prospettico, effetto acqua/increspatura al passaggio del mouse e una "goccia nello stagno" che si propaga alle foto vicine al click
  img/                Immagini ottimizzate (WebP, thumb + full) + og-image
AGGIUNGERE-FOTO-VIDEO.md   Guida passo-passo per caricare nuovi contenuti
```

## L'esperienza 3D, e perché è costruita così

Ogni pezzo "spettacolare" del sito segue la stessa regola: **il contenuto vero è sempre in HTML normale, gli effetti sono un layer sopra che si attiva solo se può girare bene.**

- **Hero** (`webgl-hero.js`) — la foto di apertura viene distorta con uno shader (parallasse, leggera aberrazione cromatica, grana) che reagisce a scroll e mouse. Sotto, la `<img>` originale resta sempre presente: il canvas sfuma sopra solo dopo il primo frame renderizzato con successo.
- **Galleria 3D** (`gallery-webgl.js`) — una sola camera WebGL condivisa per tutta la pagina posiziona un piano 3D reale sopra ogni foto della griglia (non una `transform` CSS che *sembra* 3D). Al passaggio del mouse il piano si inclina seguendo il cursore e l'acqua increspa l'immagine; al click parte un'onda che si propaga con un piccolo ritardo anche alle foto vicine, come se la griglia fosse la superficie di uno stesso stagno. Le `<img>` restano gli elementi reali cliccabili/accessibili — il canvas è solo sopra, a scopo visivo.
- **Boudoir** — sezione sempre visibile con titolo e avviso, ma le foto restano dietro un overlay sfocato finché non clicchi "Continua" (`experience.js`, `setupBoudoirGate`). Scelta valida solo per la sessione del browser.
- **Smooth scroll + reveal** (`experience.js`, Lenis + GSAP ScrollTrigger) — scorrimento fluido su desktop, titoli che entrano in scena, anteprima dell'immagine al passaggio sui link del menu.

Perché questa architettura e non "tutto WebGL": è stata scartata almeno una versione più aggressiva (uno scroll orizzontale con pin dell'intera sezione) perché rallentava lo scroll reale e "sembrava comunque 2D". La versione attuale è quella con il miglior rapporto impatto visivo / rischio prestazionale, verificata a mano più volte in browser (desktop e mobile) prima di essere considerata definitiva.

### Dipendenze (via CDN, nessuna build)

`index.html` carica **Lenis**, **GSAP + ScrollTrigger** e **OGL** da jsdelivr come moduli ES. Sono le uniche dipendenze del sito; tutto il resto è vanilla JS. Se jsdelivr è irraggiungibile, l'hero mostra comunque la foto statica e le gallerie restano scrollabili senza gli effetti 3D (nessun contenuto bloccato).

### Come degrada l'esperienza 3D

- `prefers-reduced-motion`, `navigator.connection.saveData`, o dispositivi touch (niente `pointer:fine`) → niente WebGL/Lenis/tilt, solo la griglia normale con reveal semplice, sempre a 60fps.
- WebGL non disponibile o script CDN falliti → l'hero resta l'immagine statica già presente oggi, e le foto della griglia restano le `<img>` normali (in bianco e nero a riposo, a colori in hover via CSS — l'effetto WebGL è un miglioramento sopra, non un requisito).
- Il layer 3D delle gallerie non tocca il markup: ogni `<img>` resta il vero elemento cliccabile/accessibile, il canvas WebGL disegna solo sopra alla stessa posizione e la nasconde visivamente solo dopo il primo frame renderizzato con successo.

## Vedere il sito in locale

Apri `index.html` nel browser, oppure avvia un server locale:

```bash
cd riccardo-portfolio
python3 -m http.server 8000
# poi apri http://localhost:8000
```

## Pubblicare su GitHub Pages

Il repository è già collegato a `https://github.com/Moriconz/portfolio`. Per pubblicare un aggiornamento:

```bash
git add -A
git commit -m "Descrizione della modifica"
git push
```

Se le GitHub Pages non sono ancora attive su questo repo: **Settings → Pages** → *Source: Deploy from a branch* → branch `main`, cartella `/ (root)` → **Save**. Dopo 1–2 minuti il sito è online su `https://moriconz.github.io/portfolio/`.

### Dominio personalizzato (opzionale)

Se vuoi `riccardomoricone.com`: compralo (Namecheap, Aruba…), poi in Settings → Pages → *Custom domain*. Aggiungo io il file `CNAME` quando hai il dominio.

## Aggiungere foto o video

Vedi **[AGGIUNGERE-FOTO-VIDEO.md](AGGIUNGERE-FOTO-VIDEO.md)** — guida passo-passo con i comandi di ottimizzazione e dove inserire i nuovi file, sia sulla home sia sulle pagine di categoria.

## Note

- **Email:** riccardo.moriconz@gmail.com
- **Instagram:** [@riccardo_moricone](https://instagram.com/riccardo_moricone)
- Peso totale immagini: ~12 MB (da 250+ MB di originali).
