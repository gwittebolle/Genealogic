# Eure-et-Loir (28)

Site : `https://archives28.fr`. Même famille que la Manche (voir [50-manche.md](50-manche.md)). Se lit **dans le navigateur** : les requêtes faites par un script hors de Chrome sont refusées, ne pas insister. Vérifié en décembre 2026.

## Trouver un registre
- « Archives et inventaires en ligne », « Histoire des individus, des populations et généalogie », « Les registres paroissiaux et d'état civil », champ « Commune ». `resultSize=100` dans l'adresse affiche tout sur une page.
- Le bouton en forme d'œil porte `data-visionneuse-url` ; son JSON liste les images dans `medias[0].sources`.

## Aller à une vue
`/_recherche-images/show/<A>/image/<B>/<n>`, `n` à partir de 0.
- **`<B>` peut changer en cours de registre** : lire l'adresse dans `sources[k].src` au lieu de la supposer, sinon « Page introuvable ».
- Pour lire sans télécharger : afficher l'image à 2 600 px de large, puis la faire défiler.

## Lire
- Registres rangés par année, puis par type, avec une **table annuelle à la fin de chaque type** : environ 30 vues par an dans une petite commune.
- Tables décennales (cotes `4 E`) : souvent un seul registre de l'an XI à 1902.
- La date de décès est parfois portée en marge de la naissance.

## Pièges
- Une table décennale qui ne cite pas l'acte ne prouve pas son absence.
- La « vue N » d'un arbre en ligne peut venir d'une autre collection : contrôler la cote et le nombre de vues.
