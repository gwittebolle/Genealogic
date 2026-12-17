# Format des données

Tout ce que l'outil produit (affiche, site) se calcule à partir de deux fichiers du dossier de données : `arbre.json` et `config.json`. Le dossier de données est `mes-donnees/` (exclu de git), ou `exemple/` pour la famille fictive de démonstration, ou tout dossier passé par `--donnees <dossier>`.

## `arbre.json`

```json
{
  "format": "genealogic/1",
  "personnes": {
    "1":  { "nom": "Léa Martel", "niveau": "fam", "vivant": true },
    "26": {
      "nom": "Jacques Martel",
      "naissance": { "date": "17/03/1751", "lieu": "Bayeux", "dep": "14" },
      "mariage":   { "date": "22/01/1778", "lieu": "Trévières", "dep": "14" },
      "deces":     { "date": "av. 1805" },
      "metier": "tonnelier",
      "niveau": "sur",
      "fiche": "texte libre : ce qu'on sait, ce qui reste douteux",
      "sources": [{ "ref": "AD Calvados, Bayeux BMS 1750-1760, vue 12, baptême : « fils de Pierre et de Jeanne »", "rapport": "M12" }],
      "freres": ["Anne (1749-1750)"],
      "pieces": ["actes/Martel/1751_bapteme_sn_Martel_Jacques.jpg"]
    }
  },
  "implexes": { "204": 200 }
}
```

### Numérotation Sosa
La clé de chaque personne est son numéro Sosa : `1` est la personne de départ, le père de `n` est `2n`, la mère `2n + 1`. Les grands-parents `4` à `7` ouvrent les quatre **lignées** que l'affiche et le site colorent (réglées dans `config.json`).

### Niveau de preuve
`niveau` dit la solidité du lien entre la personne et **son enfant dans l'arbre**, pas l'existence de la personne :

| valeur | sens |
|---|---|
| `sur` | un acte lu nomme ce parent pour cet enfant |
| `prob` | faisceau d'indices sans acte direct (âges, lieux, parrains) |
| `ded` | déduit d'un autre acte ou d'un raisonnement, à vérifier |
| `ama` | vu seulement dans un arbre en ligne ou un GEDCOM importé |
| `fam` | donné par la famille (personnes récentes ou vivantes) |

Un lien ne monte qu'avec une pièce lue ; il peut passer directement d'`ama` à `sur`. L'affiche ne montre pas les niveaux (c'est un objet décoratif) ; le site les montre.

### Champs
- `nom` et `niveau` sont obligatoires. `nom` : prénoms puis nom, en casse ordinaire (`Jacques Martel`).
- `sexe` : `F` ou `M`, pour la personne de départ seulement (« née » ou « né » sur l'affiche) ; les autres le tiennent de leur Sosa.
- `naissance`, `mariage`, `deces` : `{ date, lieu, dep, pays, coord }`, tous facultatifs. `date` s'écrit `jj/mm/aaaa`, `mm/aaaa`, `aaaa`, `v. 1730` (vers), `av. 1805` ou `ap. 1790` (bornes : jamais affichées comme une date de décès). `lieu` est la commune **actuelle** si l'ancienne a fusionné (l'ancienne va dans `fiche`) ; `dep` est le code du département pour la France, `pays` le nom du pays hors de France. `coord: [longitude, latitude]` place sur les cartes un lieu que l'outil ne connaît pas (étranger, commune disparue).
- `metier`, `fiche`, `sources`, `freres`, `pieces` : facultatifs. `pieces` donne des chemins relatifs au dossier de données.
- `vivant: true` : aucune recherche, aucune source, rien de publié sur cette personne.
- `pere_inconnu: true`, `mere_inconnue: true`, `enfant_trouve: true` sur un enfant : la branche est fermée, ce n'est pas un trou.

### Implexes
Quand un même couple apparaît par deux chemins (cousins qui se marient), on ne le saisit qu'une fois : `implexes` associe le Sosa en double au Sosa canonique (le père du couple). Tous les ascendants suivent.

## Bloc `faits` d'un compte rendu de mission

Chaque compte rendu `rapports/<id>.md` finit par un bloc de code `faits`, une ligne JSON par fait. `node outils/reporter.mjs rapports/<id>.md` le lit (à blanc, puis `--appliquer`).

````
```faits
{"sosa": 26, "nom": "Jacques MARTEL", "naissance": {"date": "17/03/1751", "lieu": "Bayeux", "dep": "14"}, "metier": "tonnelier", "niveau": "sur", "source": "AD Calvados, vue 12 : « fils de Pierre et de Jeanne »"}
{"sosa": 26, "frere": "Anne (1749-1750)"}
{"sosa": 26, "piece": "actes/Martel/1751_bapteme_sn_Martel_Jacques.jpg"}
```
````

- Clés lues : `sosa` (obligatoire), `nom`, `naissance`, `mariage`, `deces`, `metier`, `fiche`, `niveau`, `source` ; ou bien `sosa` avec `frere` ou `piece` seul, après la ligne de la personne. Le reste (père inconnu, enfant trouvé, implexe) s'écrit dans le résultat et se reporte à la main.
- Une personne nouvelle entre **avec le niveau proposé** ; sans `niveau`, elle entre à `ded`.
- Pour une personne déjà là, chaque champ donné remplace l'ancien **en entier** : redonner ensemble `date`, `lieu` et `dep`, et toute la `fiche`. Le script montre l'avant et l'après ; la source s'ajoute.
- **Le niveau d'une personne déjà là n'est pas changé** sans l'option `--niveaux` : l'agent qui lit un acte juge mal le lien avec l'enfant ; c'est à vous (ou à la session principale) de trancher.
- Les lignes sur une personne marquée `vivant` sont ignorées.

## Pièces
`actes/<Nom>/<année>_<type>_<n°>_<Nom>_<Prénoms>.jpg` : un dossier par nom de famille, `type` parmi `naissance`, `bapteme`, `mariage`, `deces`, `inhumation`, `matricule`, `recensement`, `table` ; `sn` quand l'acte n'a pas de numéro ; suffixe `_candidat` tant que le lien n'est pas établi. Sans accents ni espaces. Un mariage se range au nom de l'ancêtre cherché.

## `config.json`
Réglages de l'affiche et du site. **Tout est facultatif** : un champ laissé vide est déduit de l'arbre.

| champ | sert à | si vide |
|---|---|---|
| `titre` | titre de l'affiche | « Les ancêtres de … » |
| `lignees.4` à `.7` : `nom`, `couleur`, `couleur_site` | nom et couleur (`#rrggbb`) des quatre lignées, sur l'affiche et sur le site | nom de famille du grand-parent ; couleurs du modèle |
| `lieu_reference` : `commune`, `dep`, `rayon_km` | « 80 % nés à moins de 10 km de … » | la commune qui a le plus de naissances autour d'elle ; si moins de 40 % des ancêtres y sont nés, l'affiche donne le nombre de communes de naissance |
| `ancetre_raconte` : `sosa`, `details`, `texte` | l'ancêtre mis en avant ; `details` remplace « métier à lieu », `texte` est une ou deux phrases tirées d'un acte | le plus ancien dont le lien n'est pas qu'un arbre en ligne ; le texte reste à écrire |
| `conjoint` : `nom`, `annee`, `lien` | sous le centre de l'éventail (`"lien": "son épouse"`) | rien |
| `descendants` : `[{ "nom": "Paul", "annee": 1990, "enfants": [{ "nom": "Zoé", "annee": 2020 }] }]` | enfants et petits-enfants, cinq enfants au plus | rien |
| `affiche` : `format`, `fond_perdu_mm`, `carte.largeur_km` | `50x70`, `40x50`, `30x40`… en cm ; débord pour l'imprimeur (0 pour une impression chez soi) ; largeur de la carte autour du lieu de référence | `50x70`, 3 mm, cadrage automatique |
| `affiche.fond` | `"blanc"` : rien n'est imprimé sous le dessin, le papier fait le fond. Pour une imprimante de bureau, qui laisserait un liseré blanc autour du crème | fond crème |
| `affiche.fil`, `affiche.fil_couleur` | `"pere"` : la lignée du nom, de père en fils, d'une seule couleur du centre au bord ; `"mere"` : celle des mères, de mère en fille. Une ligne de légende s'ajoute sous les lignées | pas de fil ; rouge `#b3261e` |

Sur la carte, une alvéole fait de 2 à 5 mm : à cette taille, deux teintes de même clarté se confondent. Pour les quatre lignées, prendre deux couleurs foncées et deux claires.

## Pages produites
- `node outils/site.mjs` écrit `site/index.html` dans le dossier de données : constellation, territoires, statistiques, fiches et pièces. La page s'ouvre d'un double-clic ; elle lit les images dans `actes/`, à côté d'elle. Les parents, grands-parents et arrière-grands-parents inconnus y figurent en pointillé, « à compléter ».
- `node outils/affiche.mjs` écrit `affiche/affiche.html`. Les encadrés « À compléter » se voient à l'écran et ne s'impriment pas. `--pdf` imprime par le Chrome installé (ou Edge sous Windows) ; `--communes` télécharge une fois les contours des communes quand la carte est assez serrée pour les montrer.
- `--preuves` écrit à la place `affiche/affiche-preuves.html`, une feuille de contrôle : en pâle, les ancêtres qu'une chaîne d'actes lus (niveaux `sur` ou `fam` à chaque génération) ne relie pas à la personne de départ. `--epreuve` écrit `affiche/epreuve-a4.html`, une page A4 découpée dans l'affiche à taille réelle, avec un trait de 10 cm pour contrôler l'échelle.
- Les gabarits sont dans `gabarits/` ; `fonds/` contient les contours des départements et le centre des communes. **Ne pas retoucher les pages produites** : elles sont réécrites à chaque fois.
