# Pluie et accès aux soins au Mozambique

Site web statique, en français et en anglais. Il n'a besoin d'aucun serveur ni d'aucune installation.

## Le voir sur son ordinateur

Double-cliquez sur `index.html`.

## Le publier sur GitHub Pages

1. Créez un dépôt sur GitHub et déposez-y tout le contenu de ce dossier (pas le dossier lui-même).
2. Dans le dépôt, ouvrez **Settings**, puis **Pages**.
3. Dans **Source**, choisissez **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.
4. Cliquez sur **Save**. L'adresse du site s'affiche au bout d'une minute ou deux.

Gardez le fichier `.nojekyll` : il demande à GitHub de publier les fichiers tels quels.

## Ce que contient le dossier

| Fichier | Rôle |
|---|---|
| `index.html` | La page en français |
| `en/index.html` | La page en anglais |
| `style.css` | Les couleurs et la mise en page |
| `site.js` | Les cartes, les graphiques et les boutons |
| `donnees/` | Les chiffres et les contours des cartes |
| `images/` | Les cartes de pluie et de marche, en clair et en sombre, et celle du NDVI |
| `polices/` | La police Source Sans 3 |
| `preparation/` | Le code Python qui a produit les données et les images |

Pour changer un texte, modifiez-le dans `index.html`, puis dans `en/index.html`.
Le code de `preparation/` a besoin du dossier `TP_Mozambique`, placé à côté de celui-ci. Le site, lui, n'en a pas besoin.

## Sources

CHIRPS v2.0, Malaria Atlas Project, Copernicus Sentinel-2, WorldPop 2020, geoBoundaries et Natural Earth. Le détail et les licences sont en bas du site.
Police Source Sans 3 (Adobe), sous licence SIL Open Font License 1.1 : <https://openfontlicense.org>.
