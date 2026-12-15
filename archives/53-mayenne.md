# Mayenne (53)

Site : `https://archives.lamayenne.fr`. Ni connexion ni CAPTCHA. Vérifié en décembre 2026.

## En ligne
- **État civil** de toutes les communes, avec des registres jusque dans les années 1940 selon les communes ; certaines périodes récentes ne se lisent qu'en salle.
- **Tables décennales** par commune jusqu'en 1902, puis par canton.
- **Base nominative des mariages, 1797-1906** : nom, date, commune, cote. Le meilleur point d'entrée, mais elle ne couvre pas tous les cantons.
- **Recensements** 1836-1936, avec une base nominative partielle.

## Trouver un registre ou un acte
- **Mariages** : `/archives-en-ligne/mariage-search-form.html`. Un seul mot par recherche. La base **distingue les accents** : essayer avec et sans. Chercher par le nom le plus rare des deux époux. Le filtre par commune ne marche pas.
- **État civil** : `/archives-en-ligne/etat-civil-search-form.html`, choisir « `<Commune>` (Mayenne, France) » dans la liste. Une commune qui a changé de nom ou de limites y figure plusieurs fois, avec des dates entre parenthèses : essayer chaque libellé.
- **Recensements nominatifs** : `/archives-en-ligne/recensement_nominatif-search-form.html`.

## Aller à une vue
`/archives-en-ligne/ark:/37963/<registre>/f<vue>`

- Le champ « Vue » de la visionneuse est plus sûr que l'adresse pour changer de page.
- `/archives-en-ligne/iiif/ark:/37963/<registre>/manifest.json` donne le nombre de vues.
- Un résultat de la base des mariages ouvre parfois le registre à la vue 1 : reprendre la date et viser.
- La visionneuse ne charge l'image qu'au premier plan. Le serveur d'images refuse les adresses directes et ralentit si on l'appelle trop vite : passer par la visionneuse, une vue à la fois.

## Lire
- Une table décennale est coupée en plusieurs registres : naissances, puis mariages, puis décès.
- Tables annuelles en fin d'année dans la plupart des registres « NMD ».
- De l'an VII à l'an VIII, les mariages sont dans les registres du chef-lieu de canton de l'époque, qui n'est pas toujours celui d'aujourd'hui.

## Pièges
- Des communes du nord sont passées à l'Orne en 1832 : leurs registres peuvent être partagés entre les deux départements.
- Deux communes homonymes existent de part et d'autre de la limite avec la Manche : contrôler le département.
- Quand un seul libellé semble couvrir deux anciennes communes, vérifier sur la page de titre laquelle on lit.
