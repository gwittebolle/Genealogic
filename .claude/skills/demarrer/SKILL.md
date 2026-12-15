---
name: demarrer
description: Ouvre l'arbre de l'utilisateur - crée mes-donnees/ avec la personne de départ, y saisit ce que la famille sait (parents, grands-parents, personnes vivantes), règle les quatre lignées, puis montre les trous et propose la première mission. À utiliser quand l'utilisateur dit « on commence », « je veux faire mon arbre », « /demarrer », ou quand mes-donnees/ n'existe pas encore.
argument-hint: "[Prénoms NOM de la personne de départ]"
---

# Démarrer un arbre

But : à la fin, `mes-donnees/arbre.json` contient tout ce que la famille sait, avec les vivants marqués, `config.json` nomme les quatre lignées, et l'utilisateur sait quelle est la première recherche à lancer. Lire `REGLES.md` et `FORMAT.md` avant de commencer.

## 1. Vérifier qu'il n'y a rien à écraser
Si `mes-donnees/arbre.json` existe déjà, ne rien créer : lancer `node outils/etat.mjs`, résumer l'arbre et demander ce que l'utilisateur veut faire. `outils/demarrer.mjs` refuse de toute façon d'écraser un arbre.

## 2. La personne de départ
Demander (ou reprendre de l'argument) les prénoms et le nom de la personne de départ, le Sosa 1 : l'utilisateur lui-même, ou un enfant si l'arbre est fait pour lui. Date et lieu de naissance facultatifs.

```bash
node outils/demarrer.mjs "Prénoms NOM" [--naissance jj/mm/aaaa] [--lieu Commune] [--dep 75]
```
Le nom vient en premier ; `--lieu` et `--dep` ne comptent qu'avec `--naissance`. Puis, dans `arbre.json`, noter `sexe` (`F` ou `M`) et, si la personne de départ est décédée, retirer `vivant`.

## 3. Ce que la famille sait
Demander, une génération à la fois, ce que l'utilisateur sait sans chercher : parents (2, 3), grands-parents (4 à 7), arrière-grands-parents (8 à 15), plus haut s'il le sait. Pour chacun : prénoms et nom (nom de naissance pour les femmes), dates et lieux de naissance, de mariage et de décès s'il les connaît, métier, **vivant ou non**.

Écrire directement dans `mes-donnees/arbre.json`, au format de `FORMAT.md` :
- `niveau: "fam"` pour tout ce que donne la famille ;
- `vivant: true` pour toute personne vivante, et rien d'autre que ce que l'utilisateur a dit d'elle ;
- un lieu = la commune actuelle, `dep` = le code du département ;
- une date incertaine s'écrit `v. 1930`, une borne `av. 1945`.

**Ne rien chercher en ligne sur une personne vivante**, ni sur une personne trop récente (règle de `REGLES.md`). Si l'utilisateur hésite, ne pas proposer de vérifier : laisser la case vide ou au niveau `fam` avec un `[?]` dans `fiche`.

Si l'utilisateur a un fichier GEDCOM ou un arbre en ligne, ne pas l'importer maintenant : l'inscrire dans `mes-donnees/MISSIONS.md`, « À faire », comme moisson (tout ce qui en vient entre au niveau `ama`).

## 4. Les lignées
- Dans `mes-donnees/config.json`, nommer les quatre lignées `4` à `7` (en général le nom de famille de chaque grand-parent) et remplir `titre` si l'utilisateur a une idée ; les couleurs du modèle conviennent.

## 5. Contrôler et montrer
```bash
node outils/valider.mjs
node outils/etat.mjs
node outils/trous.mjs
```
Corriger toute erreur de `valider`. Montrer à l'utilisateur l'état par génération en quelques lignes.

Puis produire les deux pages et lui donner leur chemin : elles montrent la structure entière, avec « à compléter » là où il manque quelqu'un.
```bash
node outils/site.mjs
node outils/affiche.mjs
```
Si un lieu n'est pas placé sur la carte, corriger son orthographe ou son département. Proposer à l'utilisateur de remplir `conjoint` et `descendants` dans `config.json` si l'arbre est celui d'un parent ou d'un grand-parent.

## 6. Proposer la suite
D'après `trous.mjs`, proposer **une** première recherche : en général le parent manquant le plus proche dont l'enfant a une date et un lieu de naissance connus (un acte de naissance ou de mariage le nommera). Écarter les actes trop récents pour être en ligne (souvent moins de 75 à 100 ans) : proposer d'abord de chercher le livret de famille. L'écrire dans `mes-donnees/MISSIONS.md`, section « À faire », avec son but et son critère d'arrêt. Si l'utilisateur a un GEDCOM ou un arbre en ligne, proposer plutôt de commencer par la moisson. `/mission` la lancera ; il faut l'extension Claude in Chrome. Si le département n'a pas de recette dans `archives/`, le dire : la première mission servira aussi à l'écrire.

Rappeler en une ligne que `mes-donnees/` n'est pas publié (git l'ignore) et que c'est à l'utilisateur de le sauvegarder.
