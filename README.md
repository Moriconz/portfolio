# Riccardo Moricone — Portfolio

Sito portfolio statico (HTML/CSS/JS, nessuna dipendenza). Veloce, responsive, pronto per GitHub Pages.

## Struttura

```
index.html        Home (hero + portfolio + contatti)
ritratti.html     Galleria Ritratto
passion.html      Galleria Passion Projects
boudoir.html      Galleria Boudoir (noindex)
info.html         Bio + disponibilità collaborazioni
favicon.svg       Monogramma RMF
assets/
  css/style.css   Tema editoriale scuro
  js/main.js      Nav, scroll reveal, lightbox
  img/            Immagini ottimizzate (WebP, thumb + full) + og-image
```

## Vedere il sito in locale

Apri `index.html` nel browser, oppure avvia un server locale:

```bash
cd riccardo-portfolio
python3 -m http.server 8000
# poi apri http://localhost:8000
```

## Pubblicare su GitHub Pages (gratis)

1. Crea un repository su GitHub, es. `portfolio` (pubblico).
2. Dalla cartella del progetto:

   ```bash
   git remote add origin https://github.com/<tuo-utente>/portfolio.git
   git branch -M main
   git push -u origin main
   ```

3. Su GitHub → **Settings → Pages** → *Source: Deploy from a branch* → branch `main`, cartella `/ (root)` → **Save**.
4. Dopo 1–2 minuti il sito è online su `https://<tuo-utente>.github.io/portfolio/`.

### Dominio personalizzato (opzionale)

Se vuoi `riccardomoricone.com`: compralo (Namecheap, Aruba…), poi in Settings → Pages → *Custom domain*. Aggiungo io il file `CNAME` quando hai il dominio.

## Aggiornare le foto

Le immagini sorgente vanno ottimizzate prima di caricarle (gli originali erano 20–60 MB l'uno → troppo lenti). Comando usato:

```bash
# full (lightbox)
magick input.jpg -auto-orient -resize 2000x2000\> -quality 82 -strip output.webp
# thumb (griglia)
magick input.jpg -auto-orient -resize 1000x1000\> -quality 80 -strip output.webp
```

Poi aggiungi una `<figure class="shot">` nella galleria corrispondente.

## Note

- **Email:** riccardo.moriconz@gmail.com
- **Instagram:** [@riccardo_moricone](https://instagram.com/riccardo_moricone)
- Peso totale immagini: ~12 MB (da 250+ MB di originali).
