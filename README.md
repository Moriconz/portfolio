# Riccardo Moricone — Portfolio

**Live:** https://moriconz.github.io/portfolio/

## Cos'è e perché

Il portfolio fotografico di Riccardo Moricone, ripensato da zero come esperienza web immersiva invece che come galleria statica. L'obiettivo non era solo "mostrare le foto", ma renderle qualcosa da *attraversare*: uno scroll verticale unico che rivela Ritratto, Matrimonio, Passion Projects e Boudoir uno dopo l'altro, con una vera camera 3D (WebGL) che dà profondità reale alle immagini — tilt prospettico, increspature d'acqua al passaggio del mouse, un'onda che si propaga quando clicchi — invece delle solite animazioni CSS che imitano il 3D senza esserlo davvero.

Resta comunque un sito statico, senza framework né build step: la parte "spettacolare" è tutta un miglioramento progressivo sopra un markup semplice, così il sito funziona (e resta veloce) anche su chi non può correre gli effetti pesanti.

## Struttura

```
index.html        Home: hero WebGL + scroll cinematico che rivela Ritratto → Matrimonio → Passion → Boudoir (gated) → Contatti
ritratti.html     Galleria Ritratto (pagina semplice, deep-link/SEO)
matrimonio.html   Galleria Matrimonio (pagina semplice, deep-link/SEO)
passion.html      Galleria Passion Projects (pagina semplice, deep-link/SEO)
boudoir.html      Galleria Boudoir, noindex, con avviso contenuti adulti
info.html         Bio + disponibilità collaborazioni
favicon.svg       Monogramma RMF
assets/
  css/style.css       Tema editoriale scuro + esperienza 3D (galleria, gate, cursore, grana)
  js/main.js          Nav, scroll reveal, lightbox (tutte le pagine)
  js/webgl-hero.js    Hero: shader WebGL (OGL) con fallback automatico a immagine statica
  js/experience.js    Solo index.html: GSAP ScrollTrigger (reveal, gate Boudoir, cursore, anteprima nav) sopra lo scroll nativo del browser
  js/gallery-webgl.js Solo index.html, ogni dispositivo: ogni foto della griglia diventa un piano 3D reale (camera WebGL condivisa) con tilt/acqua al passaggio del mouse (o al centro schermo durante lo scroll su touch) e una "goccia nello stagno" al click/tap
  img/                Immagini ottimizzate (WebP, thumb + full) + og-image
```

## L'esperienza 3D, e perché è costruita così

Ogni pezzo "spettacolare" del sito segue la stessa regola: **il contenuto vero è sempre in HTML normale, gli effetti sono un layer sopra che si attiva solo se può girare bene.**

- **Hero** (`webgl-hero.js`) — la foto di apertura viene distorta con uno shader (parallasse, leggera aberrazione cromatica, grana) che reagisce a scroll e mouse. Sotto, la `<img>` originale resta sempre presente: il canvas sfuma sopra solo dopo il primo frame renderizzato con successo.
- **Galleria 3D** (`gallery-webgl.js`) — una sola camera WebGL condivisa per tutta la pagina posiziona un piano 3D reale sopra ogni foto della griglia (non una `transform` CSS che *sembra* 3D), su ogni dispositivo. Con il mouse il piano si inclina seguendo il cursore e l'acqua increspa l'immagine; su touch, dove non esiste un hover persistente, è la vicinanza al centro schermo durante lo scroll a far "accendere" colore e acqua sulla foto in primo piano. Al click (o al tap) parte un'onda che si propaga con un piccolo ritardo anche alle foto vicine, come se la griglia fosse la superficie di uno stesso stagno. Le `<img>` restano gli elementi reali cliccabili/accessibili — il canvas è solo sopra, a scopo visivo.
- **Boudoir** — sezione sempre visibile con titolo e avviso, ma le foto restano dietro un overlay sfocato finché non clicchi "Continua" (`experience.js`, `setupBoudoirGate`). Scelta valida solo per la sessione del browser.
- **Reveal in scroll** (`experience.js`, GSAP ScrollTrigger sopra lo scroll nativo) — titoli che entrano in scena, anteprima dell'immagine al passaggio sui link del menu. Niente scroll "smoothato" via JS (Lenis, provato e poi rimosso): sovrascrivere lo scroll nativo è esattamente il tipo di cosa che Safari penalizza di più, ed era la causa principale degli scatti osservati lì. Lo scroll nativo del browser è già fluido ed è identico su ogni dispositivo per costruzione.

Perché questa architettura e non "tutto WebGL": è stata scartata almeno una versione più aggressiva (uno scroll orizzontale con pin dell'intera sezione) perché rallentava lo scroll reale e "sembrava comunque 2D". È stato scartato anche un doppio sistema di reveal 3D (CSS `rotateY`/`perspective` via GSAP *insieme* al piano WebGL sulla stessa foto): i due leggevano/scrivevano il layout degli stessi elementi ogni frame, ed era un'altra causa di jank soprattutto su Safari. La versione attuale è quella con il miglior rapporto impatto visivo / rischio prestazionale, verificata a mano più volte in browser (desktop e mobile) prima di essere considerata definitiva.

### Dipendenze (via CDN, nessuna build)

`index.html` carica **GSAP + ScrollTrigger** e **OGL** da jsdelivr come moduli ES. Sono le uniche dipendenze del sito; tutto il resto è vanilla JS. Se jsdelivr è irraggiungibile, l'hero mostra comunque la foto statica e le gallerie restano scrollabili senza gli effetti 3D (nessun contenuto bloccato).

### Come degrada l'esperienza 3D

- `prefers-reduced-motion` o `navigator.connection.saveData` → niente WebGL/tilt su nessun dispositivo, solo la griglia normale con reveal semplice, sempre a 60fps.
- WebGL non disponibile o script CDN falliti → l'hero resta l'immagine statica già presente oggi, e le foto della griglia restano le `<img>` normali (in bianco e nero a riposo, a colori in hover via CSS su desktop — l'effetto WebGL è un miglioramento sopra, non un requisito).
- Il layer 3D delle gallerie non tocca il markup: ogni `<img>` resta il vero elemento cliccabile/accessibile, il canvas WebGL disegna solo sopra alla stessa posizione e la nasconde visivamente solo dopo il primo frame renderizzato con successo. Su schermi senza mouse fine il canvas renderizza a risoluzione più bassa (dpr ridotto) per restare leggero sulla GPU.

## Vedere il sito in locale

Apri `index.html` nel browser, oppure avvia un server locale:

```bash
cd riccardo-portfolio
python3 -m http.server 8000
# poi apri http://localhost:8000
```

## Contatti

- **Email:** riccardo.moriconz@gmail.com
- **Instagram:** [@riccardo_moricone](https://instagram.com/riccardo_moricone)
