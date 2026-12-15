# Manche (50)

Site : `https://www.archives-manche.fr`. Ni connexion ni CAPTCHA. Vérifié en décembre 2026.

## En ligne
- **État civil et registres paroissiaux, collection du greffe** (cotes `5 Mi`) : toutes les communes, jusqu'en **1892**.
- **Collection communale** (cotes `350 Num` et voisines) : certaines communes seulement, après 1892. Pour savoir si une commune l'a : « Archives de nos communes », fiche de la commune, ligne « Etat civil numérisé ». Chaque année s'y termine par une table alphabétique.
- **Recensements** : la collection de la préfecture a été détruite en 1944. Ne restent que les listes conservées par quelques mairies : « Aides à la recherche », « Retrouver un recensement de population ».
- **Matricules militaires** : classes jusqu'en 1925 environ.

## Trouver un registre
1. Ouvrir `/recherche/registres-paroissiaux-et-detat-civil`. Le champ « Commune ou paroisse » est dans la colonne de droite, plus bas dans la page.
2. Taper la commune **sans son article** (« Haye », pas « La Haye » : le site écrit « Haye (La) »), puis Entrée. Aucune suggestion ne s'affiche ; le tableau se réduit aux communes dont le nom contient ce mot : contrôler la colonne de la commune.
3. Les résultats vont par 25. Dans l'adresse, porter `resultSize` à 100 (au-delà, la valeur est ignorée sans message) et avancer avec `from`. Les lignes sont ajoutées par script : changer l'adresse dans l'onglet, attendre le tableau, puis le lire dans la page.
4. Chaque ligne a un bouton « Visualiser » qui porte un attribut `data-visionneuse-url`. Son JSON donne l'adresse des images. Remplacer « 1853 » par un texte propre à la ligne voulue, cote ou années :

```js
const ligne = [...document.querySelectorAll('tr')].find(t => t.textContent.includes('1853') && t.querySelector('[data-visionneuse-url]'));
const u = ligne.querySelector('[data-visionneuse-url]').dataset.visionneuseUrl.replace(/^#/, '');
const j = await fetch(u).then(r => r.json());
const src = j.medias[0].sources.map(s => s.src), volume = s => s.split('/')[5];
[...ligne.cells].slice(0, 4).map(c => c.textContent.trim().replace(/\s+/g, ' ')).join(' | ') + '\n' + src.length + ' images\n' + src.filter((s, i) => !i || volume(s) !== volume(src[i - 1])).join('\n')
```

Un registre peut tenir en **plusieurs volumes** : le code ci-dessus donne la première image de chacun.

## Aller à une vue
`https://www.archives-manche.fr/_recherche-images/show/<notice>/image/<volume>/<n>`

- `n` se compte **dans le volume**, à partir de 0 (souvent la couverture). Au-delà du volume, « Page introuvable » ou onglet figé.
- L'image 0 de certains microfilms donne les folios par année : le rapport entre folio et image se contrôle une fois, puis sert pour tout le volume.
- Dans une même série, les notices et les volumes voisins se suivent souvent de 1 en 1, sans que ce soit garanti : contrôler la commune et l'année.

## Lire
- Les registres « NMD » mélangent naissances, mariages et décès dans l'ordre des dates, souvent numérotés ensemble ; le nom est en marge. Environ quatre actes par image au milieu du XIXe siècle.
- La table décennale donne la date de l'acte, pas son numéro.
- Les tables décennales vont par lettre, puis par type ; elles sont en tête du registre décennal ou dans un registre à part.
- Les publications de mariage sont souvent reliées en fin de registre.
- Beaucoup de paroisses ont une table annuelle en fin d'année au XVIIIe siècle.

## Pièges
- Doubles prises de vue fréquentes, parfois signalées par un bandeau, parfois non.
- Erreur 502 passagère : attendre une vingtaine de secondes.
- Matricules : l'index en ligne saute des classes ; passer alors par le répertoire alphabétique de la classe. Une image porte deux fiches, et les pages dépliantes sont en double.
- Communes nouvelles : chercher aussi sous le nom de l'ancienne commune.
