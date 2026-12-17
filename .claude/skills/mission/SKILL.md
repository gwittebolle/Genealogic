---
name: mission
description: Prépare et lance une mission d'archives - choisit l'acte le plus utile à chercher, vérifie ce qui est déjà su, écrit la consigne (but, critère d'arrêt, registres), lance l'agent qui convient (archiviste, archiviste-etat-civil, remonteur), puis enchaîne sur le report. À utiliser quand l'utilisateur dit « lance une recherche », « cherche les parents de X », « continue l'arbre », « vérifie cette branche », « remonte la lignée X », « /mission ».
argument-hint: "[personne, Sosa ou question ; vide = la plus utile]"
---

# Lancer une mission

But : un agent part avec une consigne qui tient en dix lignes, sans refaire ce qui est fait, et revient avec un compte rendu que `/reporter` peut lire.

## 1. Choisir le but
Si l'utilisateur n'a rien précisé : la première ligne d'« À faire » dans `mes-donnees/MISSIONS.md` ; si la file est vide, `node outils/trous.mjs`. Prendre alors une case vide ou un lien faible proche de la personne de départ, dont l'enfant a une date et un lieu connus. À distance égale, préférer le lien faible dont la preuve relierait le plus d'ancêtres à la personne de départ : `trous` donne ce nombre, `node outils/etat.mjs` classe les cinq meilleurs, liens probables compris.

Écarter :
- toute personne vivante ou trop récente (règle de `REGLES.md`). Le parent manquant d'un vivant se demande à la famille ;
- un acte trop récent pour être en ligne (voir « En ligne » dans la recette ; souvent moins de 75 à 100 ans pour une naissance ou un mariage) : le demander à la famille, livret de famille d'abord, ou à la mairie ;
- une piste de la section « En sommeil », sauf indice nouveau.

## 2. Vérifier ce qu'on sait
`node outils/deja.mjs <nom> [sosa]` pour chaque personne visée, puis les comptes rendus cités et `mes-donnees/REGISTRES.md`. Si l'acte est déjà lu ou la pièce déjà rangée, il n'y a pas de mission : relire et reporter.

## 3. Choisir l'agent
| situation | agent |
|---|---|
| acte d'après 1800, commune et date connues | `archiviste-etat-civil` |
| registre paroissial, acte sans date, homonymes, branche à moissonner | `archiviste` |
| l'ancêtre le plus ancien d'une lignée | `remonteur` |

Une branche neuve commence par une **moisson**, tout au niveau `ama`, puis se vérifie acte par acte, du bas vers le haut :
- arbre en ligne : `archiviste`, avec l'adresse de l'arbre ou la branche à remplir dans la consigne ;
- fichier GEDCOM : pas d'agent. Le ranger dans `mes-donnees/`, le lire, écrire `mes-donnees/rapports/G1.md` avec un bloc ```faits au niveau `ama`, sans les personnes vivantes ni celles de moins de cent ans, puis `/reporter G1`.

## 4. Vérifier l'accès
Lire la recette du département dans `archives/`. Si le site demande une connexion ou l'acceptation d'une licence, le demander **maintenant** à l'utilisateur : il le fait lui-même dans son Chrome.

**Sans recette** : demander à l'utilisateur l'adresse du site des archives du département et s'il exige un compte ou une licence, puis écrire dans la consigne « Pas de recette : site <adresse> ».

Vérifier que Chrome répond (`tabs_context_mcp`). Sinon, ne pas lancer : demander à l'utilisateur de taper `/chrome`, ou de relancer avec `claude --chrome`. Autre agent que Claude : voir `AGENTS.md`, « Le navigateur ».

## 5. Écrire la consigne
L'inscrire dans `mes-donnees/MISSIONS.md`, « En cours », sous un identifiant neuf (`M1`, `M2`…), puis la passer à l'agent :

```
Mission M12. Compte rendu : mes-donnees/rapports/M12.md
But : le mariage de <X> et <Y>, qui nommera les parents de <X> (Sosa n).
Arrêt : dès que l'acte est lu, ou après <registres et années> sans résultat.
Connu : <dates, lieux, conjoint, enfants, avec leur niveau>
Déjà lu : <registres et comptes rendus>
Où : <commune, département, années> ; recette archives/<dép>.md ; registres <lignes de REGISTRES.md>
Déjà fait par l'utilisateur dans son Chrome : <connexion ouverte, licence acceptée, ou rien>
Téléchargements : <dossier de Chrome, ~/Downloads par défaut>
```

Un but par mission, deux au plus dans un registre paroissial sans table. Les dates venues d'un arbre se donnent comme des fourchettes. Si Chrome demande où enregistrer chaque fichier, faire désactiver cette option avant de lancer.

## 6. Lancer et enchaîner
Quatre agents au plus dans le même Chrome, un seul par site où l'utilisateur a un compte. Chaque mission consomme beaucoup de jetons : annoncer la première à l'utilisateur et convenir avec lui du rythme (une à la fois, ou la file en continu).

Au retour : `/reporter <id>`, puis la suivante selon le rythme convenu. Si l'agent a laissé des onglets ouverts, en donner la liste à l'utilisateur.
