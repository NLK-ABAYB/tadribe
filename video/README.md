# Vidéo de présentation

- `script.json` : texte de la voix off. `film.js` et `film.css` : les scènes, calculées image par image.
- `music.py` : musique originale, composée et synthétisée par ce programme. Aucun droit à payer.
- Voix : modèle Chatterbox (licence MIT), à partir de l'enregistrement « developpeuse-3 » que Kyutai met à disposition sous licence CC0. Une phrase par fichier : `voice/<scène>-<n>.flac`.
- Polices : Bricolage Grotesque et Figtree (licence OFL).

Refaire la vidéo, depuis ce dossier, une fois les voix en place :

    node assets.mjs && node timing.mjs
    python3 music.py long && node render.mjs long
    python3 music.py short && node render.mjs short

Son seul, sans recalculer les images : `node render.mjs long --audio`.

Affiche et aperçu : `node stills.cjs`. Ajouter `60` après `long` ou `short` pour un rendu à 60 images par seconde.

Le minutage suit la durée réelle des voix : changer une phrase ne demande que de la réenregistrer.
