# Recettes des sites d'archives

Comment trouver et lire un acte, site par site. Les agents lisent d'abord [METHODE.md](METHODE.md), qui vaut partout, puis la recette du département.

| Département | Recette | Vérifiée |
|---|---|---|
| Calvados | [14-calvados.md](14-calvados.md) | décembre 2026 |
| Eure | [27-eure.md](27-eure.md) | décembre 2026 |
| Eure-et-Loir | [28-eure-et-loir.md](28-eure-et-loir.md) | décembre 2026 |
| Landes | [40-landes.md](40-landes.md) | décembre 2026 |
| Manche | [50-manche.md](50-manche.md) | décembre 2026 |
| Mayenne | [53-mayenne.md](53-mayenne.md) | décembre 2026 |
| Orne | [61-orne.md](61-orne.md) | décembre 2026, site fermé jusqu'en mars 2027 |
| Sarthe | [72-sarthe.md](72-sarthe.md) | décembre 2026 |
| Seine-Maritime | [76-seine-maritime.md](76-seine-maritime.md) | décembre 2026, partielle |
| Tarn | [81-tarn.md](81-tarn.md) | décembre 2026 |

Les sites changent : une recette démentie se corrige, avec la date.

## Votre département n'est pas là ?
Beaucoup de départements partagent quelques logiciels. La forme des adresses dit souvent lequel :

| Dans l'adresse ou la page | Même famille que | Vu aussi |
|---|---|---|
| `/_recherche-images/show/<notice>/image/<volume>/<n>`, bouton avec `data-visionneuse-url` | Manche, Sarthe, Eure-et-Loir, Landes | Yvelines |
| `/ark:/<autorité>/<registre>/<uuid>`, images en `/images/<uuid>.jpg` | Eure, Calvados | |
| `/document/FRAD0xx_…`, `/archives/show/FRAD0xx_…`, `/viewer/series/…` | Tarn | Haute-Marne |
| `/archives-en-ligne/ark:/…/f<vue>`, formulaires `…-search-form.html` | Mayenne | |

Essayer la recette de la même famille, puis noter ce qui diffère.

## Écrire une recette
Un fichier `<code>-<département>.md`, une page au plus, avec :
1. **En ligne** : jusqu'à quelle année, pour quels types d'actes, ce qui manque ; connexion, licence, cookies.
2. **Trouver un registre** : la page de recherche, les champs qui marchent, ceux qui ne marchent pas.
3. **Aller à une vue** et **garder une pièce**.
4. **Pièges**.

Pas de nom de famille, pas d'arbre en ligne cité par son pseudonyme, pas de liste de registres par commune : ce qui sert à un seul arbre va dans `mes-donnees/REGISTRES.md`. Ne pas décrire de moyen de passer outre un refus du site (voir `REGLES.md`).
