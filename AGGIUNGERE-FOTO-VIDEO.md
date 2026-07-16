# Come aggiungere nuove foto o video

Guida pratica per aggiungere contenuti al portfolio senza dover ripensare nulla del sito. Riguarda sia la home (`index.html`, con l'esperienza 3D) sia le pagine di categoria semplici (`ritratti.html`, `passion.html`, `boudoir.html`).

## Struttura delle cartelle

```
assets/img/<categoria>/thumb/   anteprime per la griglia (max ~1000px)
assets/img/<categoria>/full/    versione grande per la lightbox (max ~2000px)
```

Le categorie oggi sono `ritratti`, `passion`, `boudoir`. Per aggiungerne una nuova, vedi la sezione dedicata più sotto.

## 1. Aggiungere una foto

### Passo 1 — Ottimizza l'immagine

I file originali della fotocamera (20–60 MB) sono troppo pesanti per il web. Vanno ridotti in due versioni con [ImageMagick](https://imagemagick.org/) (`brew install imagemagick` se non lo hai già):

```bash
# thumb (griglia)
magick input.jpg -auto-orient -resize 1000x1000\> -quality 80 -strip assets/img/ritratti/thumb/ritratti-07.webp

# full (lightbox)
magick input.jpg -auto-orient -resize 2000x2000\> -quality 82 -strip assets/img/ritratti/full/ritratti-07.webp
```

Segui la numerazione progressiva già in uso nella cartella (es. se l'ultima è `ritratti-06.webp`, la nuova è `ritratti-07.webp`).

### Passo 2 — Aggiungila alla home (`index.html`)

Cerca la sezione della categoria giusta (`id="ritratto"`, `id="passion"` o `id="boudoir"`), dentro `<div class="g3d-track">`, e aggiungi una riga sul modello delle altre:

```html
<figure class="g3d-item" data-full="assets/img/ritratti/full/ritratti-07.webp">
  <img src="assets/img/ritratti/thumb/ritratti-07.webp" loading="lazy" alt="Ritratto — Riccardo Moricone 07">
</figure>
```

Non serve toccare nessun file JavaScript: la galleria 3D e la lightbox raccolgono automaticamente ogni `.g3d-item` presente nella pagina al caricamento.

### Passo 3 — Aggiungila anche alla pagina di categoria dedicata

Stesso procedimento su `ritratti.html` (o `passion.html` / `boudoir.html`), dentro `<div class="masonry">`:

```html
<figure class="shot reveal" data-full="assets/img/ritratti/full/ritratti-07.webp">
  <img src="assets/img/ritratti/thumb/ritratti-07.webp" loading="lazy" alt="Ritratto — Riccardo Moricone 07">
</figure>
```

Questa pagina esiste in parallelo alla home per i link diretti e l'indicizzazione sui motori di ricerca — vale la pena tenerla allineata.

### Passo 4 — Aggiorna il conteggio

Il numero di scatti compare in due punti per categoria (es. "06 scatti"): nell'`<span class="eyebrow">` accanto al titolo su `index.html`, e in quello su `ritratti.html`. Aggiornali entrambi al nuovo totale.

## 2. Aggiungere un video

Il sito oggi è predisposto solo per foto — nessun video è ancora presente. Per aggiungerne uno:

### Passo 1 — Ottimizza il video

Usa [ffmpeg](https://ffmpeg.org/) (`brew install ffmpeg`) per un mp4 leggero, silenzioso e pensato per il loop:

```bash
ffmpeg -i input.mov -vf "scale=1080:-2" -an -c:v libx264 -crf 26 -preset slow -movflags +faststart assets/img/passion/full/passion-video-01.mp4
```

`-an` rimuove l'audio (i video in griglia partono muti); se vuoi tenerlo per un player dedicato in futuro, togli quel flag.

### Passo 2 — Aggiungilo alla griglia

Nel `.g3d-track` della categoria giusta, un `<video>` al posto dell'`<img>`, stessa classe `.g3d-item`:

```html
<figure class="g3d-item">
  <video src="assets/img/passion/full/passion-video-01.mp4" muted playsinline loop autoplay preload="metadata"></video>
</figure>
```

**Limite attuale, da sapere:** il layer 3D (`gallery-webgl.js`) e la lightbox oggi sanno gestire solo immagini — un `<video>` verrebbe mostrato nella griglia con lo stile giusto (bianco e nero a riposo via CSS, a colori in hover) ma **senza** l'effetto tilt/acqua WebGL e **senza** apertura in lightbox (per questo il tag sopra non ha `data-full`: cliccandolo non succede nulla, di proposito, invece di aprire una lightbox rotta). Se in futuro aggiungi video sul serio, è una richiesta che vale la pena farmi in una sessione dedicata: estendere la galleria WebGL ai video e dare alla lightbox un vero player è fattibile, ma è lavoro nuovo, non una semplice aggiunta di file.

## 3. Aggiungere una categoria nuova (es. "Eventi")

Più raro, ma se succede:

1. Crea `assets/img/eventi/thumb/` e `assets/img/eventi/full/`, ottimizza le foto come sopra.
2. Su `index.html`, copia un intero blocco `<section class="g3d" id="...">` esistente (es. quello di Passion), rinominalo `id="eventi"`, aggiorna titolo/eyebrow/conteggio e le `<figure>`.
3. Crea `eventi.html` copiando `passion.html` come base.
4. Aggiungi la voce "Eventi" ai menu (header e footer) di `index.html` e di tutte le pagine, con `data-preview` che punta a una foto rappresentativa (solo sul link nella home, per l'anteprima al passaggio del mouse).

## Pubblicare le modifiche

Dopo aver modificato i file in locale:

```bash
git add -A
git commit -m "Aggiungi foto: ritratti-07"
git push
```

Il sito su GitHub Pages si aggiorna da solo 1–2 minuti dopo il push. In alternativa, puoi sempre chiedermi di farlo io in una conversazione futura: basta indicarmi dove sono le nuove foto (o i nuovi video) e mi occupo io di ottimizzazione, inserimento e numerazione.
