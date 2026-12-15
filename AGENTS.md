# Genealogic : consignes pour tout agent

Cet outil a été écrit avec Claude Code, mais la méthode est en texte, les données en JSON et les outils en Node.js : l'agent de n'importe quel fournisseur peut s'en servir. Ce fichier dit comment.

**Lire d'abord `CLAUDE.md`** : les consignes y valent pour tous les agents. Puis `REGLES.md` avant toute recherche et `FORMAT.md` avant d'écrire dans l'arbre.

## Les commandes
Les commandes à barre oblique sont des procédures écrites. Si votre logiciel ne les connaît pas, lire le fichier et suivre ses étapes :

| L'utilisateur dit | Procédure |
|---|---|
| `/demarrer`, « je veux faire mon arbre » | `.claude/skills/demarrer/SKILL.md` |
| `/mission`, « cherche les parents de X » | `.claude/skills/mission/SKILL.md` |
| `/reporter`, « mets à jour l'arbre » | `.claude/skills/reporter/SKILL.md` |

## Les rôles
`.claude/agents/` décrit trois rôles : `archiviste`, `archiviste-etat-civil`, `remonteur`. L'en-tête de chaque fichier (`tools`, `model`) ne concerne que Claude Code.
- Votre logiciel sait lancer des sous-agents : leur donner le fichier du rôle et la consigne de mission.
- Sinon, tenir le rôle vous-même, une mission à la fois : écrire d'abord le compte rendu dans `mes-donnees/rapports/`, et ne toucher à `arbre.json` qu'ensuite, par `/reporter`.

Un modèle léger suffit pour un acte daté d'après 1800 ; prendre le plus capable pour un registre paroissial. Il doit savoir lire des images.

## Le navigateur
Les recettes nomment les outils de l'extension Claude in Chrome (`tabs_context_mcp`, `javascript_tool`, `computer`…). Prendre leurs équivalents : ouvrir un onglet, naviguer, exécuter du JavaScript dans la page, capturer l'écran. Les règles sur les onglets partagés et les limites de sortie citées dans `archives/METHODE.md` sont propres à cette extension ; celles sur les sites valent toujours.

**Sans navigateur piloté** : dire à l'utilisateur quel registre ouvrir et quelle vue viser, d'après la recette ; il enregistre l'image dans `mes-donnees/actes/`, et vous la lisez. C'est plus lent, la méthode est la même.

## Ce qui ne change jamais
Aucune recherche sur une personne vivante, aucun contournement des protections d'un site, aucun lien « sûr » sans un acte lu, et rien de `mes-donnees/` hors de la machine de l'utilisateur, sinon ce que l'agent lit pour travailler.
