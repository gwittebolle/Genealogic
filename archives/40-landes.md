# Landes (40)

Site : `https://archives.landes.fr`, état civil à `/faire-une-recherche/archives-numerisees/etat-civil`. Même famille que la Manche (voir [50-manche.md](50-manche.md)). Se lit **dans le navigateur** : une requête faite par un script hors de Chrome reçoit une page de protection (erreur 403), ne pas insister. Vérifié en décembre 2026.

## En ligne
- **État civil** jusqu'en 1944 pour la plupart des communes, parfois jusqu'en 1950. Registres paroissiaux avant 1793.
- **Tables décennales** de 1802 à 1942, lisibles sans compte : elles vont plus loin que les actes ouverts à tous. Avant de laisser un ancêtre du début du XXe siècle sans date, lire la table de sa commune.
- **Recensements** jusqu'en 1946, puis 1954 et 1962. Celui de 1962 donne chaque foyer, avec les prénoms et les années de naissance des enfants ; il nomme aussi des vivants, sur qui rien ne se relève (`REGLES.md`).
- **Compte** : les actes d'après 1926 et les recensements de 1954 et 1962 demandent une connexion par FranceConnect. L'utilisateur la fait lui-même dans son Chrome avant la mission ; elle expire dans la nuit. Une redirection vers `/espace-personnel/login` en cours de mission : s'arrêter et le dire.

## Trouver un registre
- Page de l'état civil, champ de la commune. Une commune disparue est rangée sous la commune actuelle qui l'a absorbée.
- Comme pour la Manche, le bouton de chaque ligne porte `data-visionneuse-url`. Ici, la réponse revient souvent **vide** : l'appeler avec `cache: 'no-store'` et réessayer. Remplacer « 1853 » par un texte propre à la ligne voulue :

```js
const ligne = [...document.querySelectorAll('tr')].find(t => t.textContent.includes('1853') && t.querySelector('[data-visionneuse-url]'));
const u = ligne.querySelector('[data-visionneuse-url]').dataset.visionneuseUrl.replace(/^#/, '');
let src = [];
for (let i = 0; i < 5 && !src.length; i++) {
  const t = await fetch(u, { cache: 'no-store' }).then(r => r.text());
  src = [...new Set([...t.matchAll(/"src":"([^"]+)"/g)].map(m => m[1].replace(/\\\//g, '/')))];
  if (!src.length) await new Promise(r => setTimeout(r, 1500));
}
src.length + ' images ; première : ' + src[0]
```

## Aller à une vue
Les images sont servies en IIIF, par le site lui-même :
- `<src>/full/1500,/0/default.jpg` : la vue entière, sur 1 500 pixels de large ;
- `<src>/pct:50,0,50,50/1500,/0/default.jpg` : un cadrage en pourcentage (gauche, haut, largeur, hauteur). Pour une marge ou une encre pâle, c'est plus net que d'agrandir une capture ;
- `src[n]` est la vue `n + 1` : la « vue N » d'une référence est l'image `N - 1`.

Pour garder une pièce, ouvrir seule `<src>/full/full/0/default.jpg`, puis suivre `METHODE.md`, « Garder une pièce ».

## Lire
- **Tables décennales** : un volume de 1802 à 1892 (deux dans les bourgs), puis un par décennie. Dans chacune, naissances, mariages, décès ; les noms par initiale, puis par date. Elles donnent la date de l'acte, pas les parents.
- **Registres** : par type dans les bourgs. Dans un village, un seul volume par période, rangé par type à l'intérieur : toutes les naissances année par année, puis les publications, les mariages, les décès. Chaque année s'ouvre sur une page imprimée (« Par nous Président du tribunal… »).
- Un acte de mariage commence souvent sur la page de droite et finit sur la vue suivante. Vers 1830-1870, quatre décès par double page.
- Sans table, compter 20 à 30 vues par couple pour lire l'acte.

## Pièges
- Les tables changent un prénom, classent un nom sous une autre initiale (B lu V), et le dernier chiffre de l'année se perd parfois dans la reliure des pages de gauche.
- Un registre titré « A ; B » peut ne contenir que les actes de la commune B.
- Les décès sont souvent déclarés par des voisins : l'âge et les parents du mort y sont parfois faux, ou absents. Ne retenir un décès que si le conjoint concorde.
- Mariage introuvable dans la commune de l'époux : il a souvent eu lieu chez l'épouse. Les publications de mariage de la commune de l'époux nomment les quatre parents et le domicile de l'épouse.
- Image figée ou grise : remettre l'onglet au premier plan, attendre deux secondes, relire.
