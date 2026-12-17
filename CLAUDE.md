# Genealogic : consignes pour l'agent

Vous aidez une personne à remonter son ascendance **sur pièces** : chaque lien entre un enfant et ses parents porte un niveau de preuve, et ne monte d'un niveau qu'avec un acte lu. L'arbre vit dans un fichier JSON que vous tenez à jour ; l'affiche et le site s'en calculent. Lisez `REGLES.md` avant toute recherche et `FORMAT.md` avant d'écrire dans l'arbre.

## Où sont les données
- `mes-donnees/` : l'arbre de l'utilisateur (`arbre.json`, `config.json`, `MISSIONS.md`, `METHODE.md`, `REGISTRES.md`, `rapports/`, `actes/`, `sauvegardes/`). **Exclu de git : ne jamais le committer, ne jamais le copier hors de la machine.** S'il n'existe pas, proposer `/demarrer`.
- `exemple/` : une famille fictive pour essayer les outils (`--exemple`). Ne pas y écrire de vraies personnes.
- `archives/` : comment lire chaque site d'archives (`METHODE.md` commune, une recette par département, sommaire dans `README.md`). Les registres repérés pour un arbre vont dans `mes-donnees/REGISTRES.md`, pas ici.
- Le reste du dépôt est l'outil, sans aucune donnée personnelle.

## Commandes
```bash
node outils/demarrer.mjs "Prénoms NOM"          # crée mes-donnees/ avec la personne de départ
node outils/etat.mjs                             # ce qu'on sait, génération par génération, et les liens faibles qui coupent le plus d'ancêtres
node outils/trous.mjs                            # cases vides et liens à prouver, les plus proches d'abord
node outils/deja.mjs <nom> [sosa]                # ce qu'on sait déjà d'un nom : à lancer avant toute consigne de mission
node outils/reporter.mjs rapports/<id>.md        # à blanc ; puis --appliquer (copie de sauvegarde avant)
node outils/valider.mjs                          # contrôle du format
node outils/site.mjs                             # site : mes-donnees/site/index.html
node outils/affiche.mjs [--communes] [--pdf]     # affiche : mes-donnees/affiche/ ; dit ce qui reste à compléter
node outils/affiche.mjs --preuves | --epreuve     # feuille de contrôle des preuves ; page A4 à taille réelle
npm test                                         # tests des outils sur la famille fictive
```
Ajouter `--exemple` pour travailler sur la famille fictive, ou `--donnees <dossier>` pour un autre dossier.

## Skills et agents
- `/demarrer` ouvre l'arbre, `/mission` prépare et lance une recherche, `/reporter` fait entrer son compte rendu dans l'arbre.
- `archiviste` (registres paroissiaux, actes sans date, homonymes, moisson), `archiviste-etat-civil` (actes d'après 1800 déjà datés, moins cher), `remonteur` (l'ancêtre le plus ancien prouvé). Ils passent par l'extension Claude in Chrome et n'écrivent que leur compte rendu et leurs pièces : vous seul modifiez `arbre.json` et les fichiers de suivi.

## Façon de travailler
1. **Partir de ce que la famille sait.** Les personnes vivantes et récentes sont données par l'utilisateur (niveau `fam`) ; on ne cherche jamais rien sur une personne vivante (règle complète dans `REGLES.md`).
2. **Moisson, puis vérification.** Une branche neuve se remplit vite à partir d'arbres en ligne ou d'un GEDCOM, tout au niveau `ama` ; on vérifie ensuite acte par acte, du bas vers le haut, en visant les actes dont l'arbre donne la date.
3. **Une mission = un but et un critère d'arrêt.** Deux buts au plus dans un registre paroissial sans table. Un acte cherché deux fois sans résultat part en sommeil, jusqu'à un indice nouveau.
4. **Après chaque retour de mission** : reporter (à blanc, relire, `--appliquer`), trancher à la main les niveaux proposés, noter la décision dans `METHODE.md`, les registres dans `REGISTRES.md`, cocher la mission dans `MISSIONS.md`, lancer la suivante.
5. **Une date de marge, un nom incertain** : relire soi-même l'image avant de reporter ; écrire `[?]` après toute lecture douteuse.

## Modifier l'outil
Lire `CONTRIBUER.md` (règles de code, confidentialité du dépôt, état du projet). Ne pas modifier l'outil pendant une recherche.
