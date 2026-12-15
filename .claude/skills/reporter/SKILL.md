---
name: reporter
description: Reporte dans l'arbre le compte rendu d'une mission d'archives - lecture à blanc, relecture des changements et des niveaux proposés, écriture avec sauvegarde, décision notée dans METHODE.md, mission cochée, suivante proposée. À utiliser quand une mission revient, ou que l'utilisateur dit « reporte », « mets à jour l'arbre avec le compte rendu », « /reporter <id> ».
argument-hint: "<id du compte rendu, par exemple M12>"
---

# Reporter un compte rendu

But : les faits lus dans les actes entrent dans `mes-donnees/arbre.json` sans rien écraser à l'aveugle, et chaque niveau de preuve qui change a été tranché par quelqu'un qui a relu l'acte.

## 1. Lire le compte rendu
Ouvrir `mes-donnees/rapports/<id>.md` (le plus récent si aucun id n'est donné). Vérifier qu'il finit par un bloc ```faits ; sinon, l'écrire d'après le texte (format dans `FORMAT.md`) avant d'aller plus loin. Mission sans rien de neuf : passer à l'étape 5. Pas de compte rendu du tout : l'écrire d'après le résumé de l'agent. Repérer les lectures marquées `[?]`, les dates lues en marge et les noms incertains : **ouvrir soi-même l'image de la pièce** (`mes-donnees/actes/...`) et la relire avant de reporter ces faits-là.

## 2. À blanc
```bash
node outils/reporter.mjs rapports/<id>.md
```
Rien n'est écrit. Relire chaque ligne de la sortie :
- `remplacé` : l'ancienne valeur était-elle meilleure ? Un arbre en ligne se trompe plus souvent qu'un acte, mais un acte mal lu se trompe aussi.
- `niveau gardé ... le compte rendu propose ...` : c'est la décision à prendre (étape 3).
- `+ Nom [sur]` : une personne nouvelle entre avec le niveau que propose l'agent, sans autre avertissement. La traiter à l'étape 3 comme les autres ; si le niveau est refusé, le corriger dans le bloc ```faits avant d'écrire.
- `personne vivante, ligne ignorée` : normal, rien ne s'écrit sur un vivant. Si l'agent a cherché sur un vivant, le signaler à l'utilisateur.
- `illisible`, `à reporter`, `ignorée` (autre qu'un vivant) : corriger le bloc ```faits du compte rendu et relancer.

## 3. Trancher les niveaux
Un niveau dit la solidité du lien entre la personne et **son enfant dans l'arbre** (voir `FORMAT.md`). Ne monter un lien que si une pièce lue nomme ce parent pour cet enfant ; un même nom dans le même village ne suffit pas. En cas de doute, garder le niveau et dire ce qui manque.

Présenter à l'utilisateur, en une ligne par lien : le lien, le niveau actuel, le niveau proposé, la pièce qui le justifie, votre avis. Il décide. S'il a demandé la file en continu, trancher selon cette même règle, noter chaque décision, et les lui présenter toutes à la fin.

## 4. Écrire
```bash
node outils/reporter.mjs rapports/<id>.md --appliquer             # niveaux existants gardés
node outils/reporter.mjs rapports/<id>.md --appliquer --niveaux   # tous les niveaux proposés acceptés
```
Une copie de l'arbre part dans `mes-donnees/sauvegardes/` avant chaque écriture. Si seuls certains niveaux sont acceptés, appliquer sans `--niveaux`, puis changer ceux-là à la main dans `arbre.json`. Lien accepté : retirer `_candidat` du nom de la pièce et du champ `pieces`. Pour revenir en arrière : recopier la dernière sauvegarde sur `arbre.json`. Ensuite :
```bash
node outils/valider.mjs
```

## 5. Consigner et enchaîner
- `mes-donnees/METHODE.md` : un paragraphe numéroté et daté par décision (niveau monté ou refusé et pourquoi, homonymie tranchée, date d'arbre contredite, piste mise en sommeil).
- `mes-donnees/REGISTRES.md` : une ligne par registre repéré dans le compte rendu.
- Leçons : celle qui vaut pour tout le monde corrige la recette du département dans `archives/`, ou la crée (plan et sommaire dans `archives/README.md`), sans nom de famille ; celle qui ne vaut que pour cet arbre va dans `METHODE.md`.
- `mes-donnees/MISSIONS.md` : passer la mission dans « Faites » ; ajouter dans « À faire » les pistes suivantes du compte rendu. Un acte cherché deux fois sans résultat passe dans « En sommeil ».
- Refaire les pages : `node outils/site.mjs` et `node outils/affiche.mjs`.
- Enchaîner avec `/mission`.
