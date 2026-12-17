# Genealogic

Remonter son ascendance **sur pièces**, avec un agent IA qui lit les archives en ligne, tient l'arbre et note pour chaque lien le niveau de preuve ; puis en tirer une **affiche** à encadrer et un **site** à explorer (constellation des ancêtres, carte des naissances, statistiques, actes numérisés).

> Première version. Les recettes couvrent dix départements, surtout en Normandie et dans le Maine ; les autres s'ajoutent en suivant [archives/README.md](archives/README.md).

## Ce qu'il faut
- **Genealogic est gratuit**, et il lui suffit de [Node.js](https://nodejs.org), version 20 ou plus, pour fabriquer le site et l'affiche à partir d'un arbre rempli à la main (voir [FORMAT.md](FORMAT.md)).
- Pour chercher dans les archives et tenir l'arbre, il faut en plus **un agent IA** qui travaille dans un dossier de votre ordinateur, de n'importe quel fournisseur :
  - **Claude** : le chemin décrit ci-dessous, celui avec lequel l'outil a été fait. [Claude Code](https://claude.com/claude-code) demande un abonnement (l'offre gratuite n'y donne pas accès) ; pour lire les archives, ajouter Google Chrome et l'extension [Claude in Chrome](https://claude.com/chrome), connectée au même compte.
  - **Un autre agent** : voir [AGENTS.md](AGENTS.md). Rien n'y est propre à Claude, mais ce chemin n'a pas encore été essayé : vos retours sont bienvenus.

## Commencer
1. **Télécharger ce dépôt** : bouton vert « Code », « Download ZIP », puis décompresser (ou le cloner avec git).
2. **Ouvrir un terminal dans ce dossier.** Windows : clic droit dans le dossier, « Ouvrir dans le terminal ». Mac : clic droit sur le dossier, « Services », « Nouveau terminal au dossier ».
3. **Voir avant de s'engager** : `node outils/site.mjs --exemple`, puis ouvrir `exemple/site/index.html`. La famille est inventée.
4. **Ouvrir son arbre** : taper `claude --chrome`, puis `/demarrer` (autre agent : l'ouvrir dans ce dossier et lui dire « lis AGENTS.md, puis fais /demarrer »). Il demande ce que la famille sait déjà et produit les premières pages, où les cases vides sont marquées « à compléter ».
5. **Chercher un acte** : taper `/mission`. L'agent lit les registres dans votre Chrome, sous vos yeux, et écrit un compte rendu.
6. **Le faire entrer dans l'arbre** : taper `/reporter`. Vous décidez de ce qui est prouvé.
7. **Imprimer** : `node outils/affiche.mjs --pdf`, puis voir « Faire imprimer » plus bas.

L'agent demande l'autorisation de lancer des commandes `node outils/…` et d'agir sur le site des archives : c'est normal. Avec Claude Code, si le navigateur ne répond pas, taper `/chrome`.

**À savoir** : une mission dure de cinq minutes, pour un acte daté, à plus d'une heure pour un registre ancien, et pèse sur le quota de l'abonnement. Commencez par une seule. Les actes récents ne sont pas en ligne (souvent moins de 75 à 100 ans pour les naissances) : pour vos grands-parents, le livret de famille ira plus vite.

## Faire imprimer
- **Relire ce qui sera imprimé** : `node outils/affiche.mjs --preuves` montre en pâle les ancêtres qu'aucune chaîne d'actes ne relie à la personne de départ. C'est le moment de décider si on les garde.
- **Juger les petits textes** : `node outils/affiche.mjs --epreuve --pdf` donne une page A4 découpée dans l'affiche, à taille réelle. L'imprimer chez soi à 100 %, vérifier que le trait mesure 10 cm, puis lire les noms du bord à 50 cm.
- **Au labo ou à la repro** : le PDF tel quel, imprimé à 100 % sans ajustement à la page. Papier mat de 200 à 230 g : le brillant reflète sous la vitre, un papier fin gondole dans le cadre. Coupe au massicot : le filet près du bord trahit une coupe de travers.
- **Fond perdu** : par défaut, le PDF déborde de 3 mm de chaque côté (506 × 706 mm pour un 50x70), pour un imprimeur qui coupe après l'impression. Si le labo imprime au format exact, ou pour une impression chez soi, mettre `fond_perdu_mm` à 0, et `"fond": "blanc"` si l'imprimante ne va pas jusqu'au bord (voir [FORMAT.md](FORMAT.md)).
- **Cadre** : un plexiglas d'entrée de gamme reflète beaucoup plus qu'un verre.

## Vos données
Elles vivent dans `mes-donnees/`, que git ignore : rien n'est publié. L'agent les lit pour travailler : elles passent donc par le fournisseur d'IA que vous avez choisi, et les noms cherchés sont tapés sur les sites consultés. **Sauvegardez ce dossier vous-même**, il n'existe nulle part ailleurs.

Lisez [REGLES.md](REGLES.md) : rien sur les personnes vivantes, pas de contournement des protections des sites. Vérifiez aussi les conditions d'utilisation des sites où vous avez un compte.

## Documents
- [FORMAT.md](FORMAT.md) : le fichier de l'arbre, les niveaux de preuve, le compte rendu de mission.
- [REGLES.md](REGLES.md) : personnes vivantes, sites d'archives, preuve.
- [archives/](archives/README.md) : comment lire chaque site d'archives, et comment ajouter un département.
- [CLAUDE.md](CLAUDE.md) : les consignes que lit votre agent ; [AGENTS.md](AGENTS.md) : comment les suivre avec un autre que Claude.
- [CONTRIBUER.md](CONTRIBUER.md) : modifier l'outil.

## Licence
MIT pour le code. Les communes viennent de l'API Découpage administratif (geo.api.gouv.fr), sous Licence Ouverte Etalab ; les contours des départements, de [france-geojson](https://github.com/gregoiredavid/france-geojson), d'après l'IGN.
