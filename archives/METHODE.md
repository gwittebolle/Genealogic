# Méthode commune à tous les sites

Ce que plusieurs centaines de missions ont appris. À lire avant la recette du département.

## Navigateur
- **Un onglet à soi.** Appeler `tabs_context_mcp` sans `createIfEmpty` ; s'il n'existe aucun groupe, une seule fois avec `createIfEmpty`. Puis créer son onglet avec `tabs_create_mcp` et ne travailler que dedans : un onglet déjà là appartient à un autre agent.
- Ouvrir le nouvel onglet **avant** de fermer l'ancien, dans un appel séparé : Chrome supprime le groupe quand son dernier onglet se ferme, et les onglets des autres agents deviennent orphelins. Si le groupe disparaît, en recréer un, reprendre, et citer dans le résumé les onglets restés ouverts.
- **Bandeau de cookies** : refuser. **Licence, conditions, connexion** : s'arrêter et le dire, l'utilisateur le fait lui-même. Fenêtre d'avertissement ou page anti-robot : ne rien cliquer, quitter, rendre compte.
- Lire au rythme d'un lecteur, en visant juste plutôt que large. Pas de téléchargement d'un registre entier.
- `javascript_tool` : la sortie est bloquée si elle contient une adresse avec paramètres (`?`, `=`, `&`) et coupée vers 1 000 caractères ; l'outil expire à 45 secondes ; les fonctions définies se perdent à chaque navigation.
- Page vide ou visionneuse figée : elle ne se charge souvent qu'au premier plan. Faire une petite capture, attendre, relire.
- Fichiers de travail : préfixer par l'identifiant de la mission, les autres agents écrivent dans le même dossier temporaire.

## Garder une pièce
Dans l'onglet de l'image, après l'avoir ouverte seule :

```js
const b = await fetch(location.pathname).then(r => r.blob());
const a = document.createElement('a');
a.href = URL.createObjectURL(b); a.download = 'M12_acte.jpg';
document.body.appendChild(a); a.click(); b.size + ' octets'
```

- Chrome n'accepte souvent **qu'un téléchargement par onglet** : le deuxième se perd sans message. Contrôler que le fichier est arrivé ; sinon, rouvrir un onglet ou utiliser le bouton du site.
- Le dossier Téléchargements est celui de l'utilisateur : ne toucher qu'au fichier qu'on vient de télécharger, par son nom exact. Jamais de commande sur `*.jpg`.

## Agrandir
L'outil `computer` agrandit une zone de l'écran, pas de l'image d'origine : cela ne suffit pas pour une marge ou une encre pâle. Travailler alors sur l'image téléchargée : si Python et `pymupdf` sont installés, découper et agrandir, puis lire avec Read (`python3` sur Mac). Sinon, afficher l'image seule dans l'onglet, à sa taille réelle, et la faire défiler.

```bash
python -I -c "import pymupdf,sys; p=pymupdf.open(sys.argv[1])[0]; r=p.rect; x0,y0,x1,y1=[float(v) for v in sys.argv[3:7]]; p.get_pixmap(clip=pymupdf.Rect(r.width*x0,r.height*y0,r.width*x1,r.height*y1), matrix=pymupdf.Matrix(3,3)).save(sys.argv[2])" acte.jpg zoom.png 0 0.25 0.5 0.5
```

Les quatre nombres sont des fractions de l'image : gauche, haut, droite, bas. Dans le navigateur, un filtre CSS `contrast(1.8)` relève une encre pâle ou un crayon.

## Viser une vue
1. **Index ou table d'abord** : table décennale, puis table annuelle en fin d'année, puis l'acte.
2. **Règle de trois** : nombre de vues × fraction de la période, puis corriger avec une vue datée. Deux à quatre essais suffisent.
3. **Par les numéros d'actes** : dans un registre numéroté, le numéro lu sur une vue dit de combien avancer ou reculer.
4. **Sans table** : lire seulement les marges, où figurent les noms.
5. Noter les repères (« vue 120 = janvier 1765 ») : la mission suivante ira droit au but.

Ce qui trompe :
- une image est souvent une double page, et la même page peut être photographiée deux fois : contrôler la suite des dates avant de conclure à un trou ;
- des années sont reliées dans le désordre, ou à la fin du registre voisin : sonder la fin du volume avant d'écrire « année absente » ;
- une table se trompe de jour ou de mois, change un prénom, classe un nom sous une autre initiale (B lu V), saute des lignes, perd des pages : **une table ne prouve pas une absence**, et l'acte l'emporte sur elle ;
- l'intitulé d'un registre ment parfois (« naissances » qui contient aussi mariages et décès) : ouvrir une vue ;
- publications et actes de mariage sont deux choses ; la publication nomme déjà les parents ;
- les registres d'une commune comprennent souvent ceux d'anciennes communes ou de plusieurs paroisses. Un lieu illisible est souvent une commune disparue voisine.

## Où chercher quand l'acte résiste
- **Décès d'abord** pour quelqu'un mort après 1800 : l'acte donne souvent les parents et la commune de naissance. Un parent âgé meurt souvent chez l'enfant qui l'a recueilli. Mais le décès est déclaré par des proches ou des voisins : l'âge et les parents y sont parfois faux (neuf ans d'écart et d'autres parents, dans un cas vérifié). Ne le retenir que si le conjoint concorde ; un acte de mariage l'emporte sur lui.
- **Mariage avant baptême** : il nomme les quatre parents et souvent la paroisse d'origine. Il se fait d'ordinaire chez l'épouse. Après 1792, il cite la date de décès des parents morts. Introuvable chez l'épouse ? Les publications de mariage de la commune de l'époux nomment aussi les quatre parents, et le domicile de l'épouse.
- **En l'an VII et l'an VIII** (fin 1798 à mi-1800), les mariages sont au chef-lieu de canton, de l'un ou de l'autre époux.
- **Premier enfant connu** : il borne la date du mariage.
- **Mentions en marge de la naissance** : le mariage depuis 1897, le décès depuis 1945. Elles relient une génération du XXe siècle sans chercher le mariage.
- **La famille supplée** : le mariage d'un frère ou d'une sœur nomme les mêmes parents ; parrains et marraines sont souvent grands-parents, oncles ou tantes ; un témoin « frère de l'épouse » remplace un baptême perdu.
- **Remariage** : une femme introuvable sous son nom peut être veuve, et se chercher sous le nom du premier mari.
- **Registres religieux parallèles** (1792-1802, et après) : ils donnent la parenté des témoins et les dispenses, que l'état civil tait.
- **Matricules militaires** : parents, métier, domiciles successifs. Une seule fiche débloque souvent une famille du XXe siècle.
- **Recensements** : le foyer entier, avec âges et lieux de naissance selon les années.

## Lire une date
- « 7bre, 8bre, 9bre, Xbre » : septembre, octobre, novembre, décembre. « jer » : janvier.
- L'acte de décès est souvent dressé le lendemain : chercher « hier » et garder la date de la mort.
- Une date citée dans un autre acte peut être fausse d'un an ou d'un mois ; le jour est souvent juste.
- Un âge au décès est approximatif, surtout après 60 ans.

## Index en ligne
Ils servent à trouver l'acte, jamais à le remplacer.

- **Geneanet** (geneanet.org). L'utilisateur se connecte lui-même. Recherche par nom, prénom et lieu, en essayant les graphies (avec ou sans article, `é`, `s`). Les arbres citent souvent la cote et la vue. Attention : la « vue N » d'un arbre peut être l'image N-1 du site. L'ascendance d'une fiche s'affiche avec les paramètres `m=A` et `v=<générations>` de son adresse. Les dates des arbres sont souvent bonnes, leurs lieux et leurs décès moins. À la main, peu de pages.
- **Fichier des décès de l'INSEE** (depuis 1970), par deces.matchid.io. Les femmes y sont sous leur nom de naissance. Il se pilote par l'adresse, par exemple `https://deces.matchid.io/search?advanced=true&fuzzy=false&view=table&ln=<Nom>&fn=<Prénom>&bd=1900-1925&bdep=<dép. de naissance>`. Sans `fuzzy=false`, les noms voisins noient le résultat.
- **FamilySearch** (familysearch.org) : compte gratuit nécessaire, que l'utilisateur ouvre. Beaucoup de films français restent fermés hors de leurs centres.
- **Sites à abonnement** (Filae et autres) : comme pour Geneanet et FamilySearch, `REGLES.md` demande un seul agent à la fois, à la main. Leur index cite souvent les parents : chercher le **couple** donne les actes de tous les enfants. L'index écorche les noms : essayer les variantes, puis la table du registre. Il n'est pas une pièce lue.
