# Vidéo de présentation

- `script.json` : texte de la voix off. `film.js` et `film.css` : les scènes, calculées image par image.
- `music.py` : musique originale, composée et synthétisée par ce programme. Aucun droit à payer.
- Voix : enregistrée par l'éditeur d'après `docs/script-voix-off.md`. Une phrase par fichier : `voice/<scène>-<n>.flac`.
- Polices : Bricolage Grotesque et Figtree (licence OFL).

Refaire la vidéo, depuis ce dossier, une fois les voix en place :

    node assets.mjs && node timing.mjs
    python3 music.py site && node render.mjs site 60
    python3 music.py site-court && node render.mjs site-court 60

`site` et `site-court` vont dans `public/video/`, sans les scènes listées dans `pending` (`script.json`). `long` et `short` sont les versions complètes, écrites dans `build/`.

Son seul, sans recalculer les images : `node render.mjs site --audio`.

Affiche et aperçu : `node stills.cjs`. Ajouter `60` après le nom de la version pour un rendu à 60 images par seconde.

Le minutage suit la durée réelle des voix : changer une phrase ne demande que de la réenregistrer.
