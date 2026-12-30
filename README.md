# Pluie et accès aux soins au Mozambique

Où pleut-il au Mozambique ? Et combien de temps faut-il marcher pour se faire soigner ? Ce site répond avec des cartes et des graphiques, district par district.

**[Voir le site](https://jo-david14.github.io/Le-Mozambique-/)** | **[English version](https://jo-david14.github.io/Le-Mozambique-/en/)**

[![Page d'accueil du site : la carte de la pluie et celle du temps de marche jusqu'aux soins](images/apercu.webp)](https://jo-david14.github.io/Le-Mozambique-/)

## Ce qu'on a trouvé

- **Le sud est plus sec que le nord.** Quand on découpe le pays en six bandes, la pluie saute d'environ 720 à 1 090 mm par an entre la deuxième et la troisième.
- **Un habitant marche en moyenne 86 minutes** pour rejoindre la structure de santé la plus proche.
- **L'enclavement est fort dans 103 districts sur 158.** Au moins la moitié des habitants y vivent à plus d'une heure de marche des soins.
- **Les districts où le trajet est long sont souvent voisins**, surtout dans la province de Tete. L'accès est plus facile au sud, autour de Maputo et de Gaza.
- **Là où il y a du monde, on marche moins.** Quand la densité double, le temps de marche baisse d'environ 17 %, à pluie égale.

## Ce qu'on peut faire sur le site

- choisir un district et le voir sur les deux cartes ;
- passer sur une carte ou un graphique pour lire les valeurs ;
- chercher et trier les 158 districts dans un tableau, ou [télécharger la table](donnees/districts.csv) ;
- passer du français à l'anglais, et du mode clair au mode sombre.

## Comment on a travaillé

| Question | Méthode | Outil |
|---|---|---|
| Combien de temps marche-t-on ? | Moyenne qui tient compte de la population, histogramme | R |
| Dans quel sens change la pluie ? | Driftmap et angleplot | R |
| Où la végétation est-elle dense ? | NDVI médian, de janvier à mars 2023 | Google Earth Engine, Python |
| Les districts voisins se ressemblent-ils ? | Indice de Moran | R |
| Où sont les groupes de districts semblables ? | Moran local (LISA), avec correction de Benjamini-Hochberg | Python |
| Qu'est-ce qui va avec un long trajet ? | Régression sur la densité et la pluie, puis étude des résidus | Python |

### Ce qu'il faut garder en tête

- Les temps de marche viennent d'un modèle. Ce sont des estimations, pas des mesures sur le terrain.
- La régression montre des liens, pas des causes. La densité et la pluie expliquent 53 % des différences de temps de marche.
- Ses erreurs se regroupent encore dans l'espace (indice de Moran de 0,43). Il faudrait ajouter le relief, les routes et la répartition des centres de santé.
- Le découpage compte : le lien entre densité et temps de marche est plus fort par district (−0,69) que par province (−0,49).

## Les données

| Donnée | Source |
|---|---|
| Pluie, moyenne 1991-2020 | [CHIRPS v2.0](https://www.chc.ucsb.edu/data/chirps) |
| Temps d'accès aux soins et paludisme | [Malaria Atlas Project](https://data.malariaatlas.org) |
| Population en 2020 | [WorldPop](https://hub.worldpop.org) |
| Images satellites pour le NDVI | [Copernicus Sentinel-2](https://dataspace.copernicus.eu) |
| Limites des provinces et des districts | [geoBoundaries](https://www.geoboundaries.org) |
| Pays d'Afrique | [Natural Earth](https://www.naturalearthdata.com) |

Les références complètes et les licences des données sont [en bas du site](https://jo-david14.github.io/Le-Mozambique-/#donnees).

## Regarder le code

Le site est fait en HTML, CSS et JavaScript, sans bibliothèque extérieure. Pour l'ouvrir chez vous, téléchargez le dépôt et double-cliquez sur `index.html`. Il n'y a rien à installer.

| Fichier | Rôle |
|---|---|
| [`index.html`](index.html) et [`en/index.html`](en/index.html) | Les pages en français et en anglais |
| [`site.js`](site.js) | Les cartes, les graphiques et les boutons |
| [`style.css`](style.css) | Les couleurs et la mise en page |
| [`donnees/`](donnees) | Les chiffres et les contours des cartes |
| [`images/`](images) | Les cartes de la pluie, du temps de marche et du NDVI |
| [`preparation/`](preparation) | Le code Python qui a préparé les données et les images |

Le code de `preparation/` lit les données de départ, qui ne sont pas dans ce dépôt. Le site n'en a pas besoin pour marcher.

## À propos

Travail réalisé pour le cours de statistique exploratoire spatiale, ENSAE Pierre Ndiaye, ISEP3.

Police : Source Sans 3 (Adobe), sous licence [SIL Open Font License 1.1](https://openfontlicense.org).
