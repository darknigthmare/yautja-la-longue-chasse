# Console de guerre — réemploi des ressources du pont de clan

Base inspectée : `d6769303a07b81a4012b6baf1f7ef8f1432f94c7`.
Six WebP déjà présents dans le jeu sont référencés par
`app/game/data/clanWarConsoleArt.json`, sans copie binaire, recoloration,
symétrie, nouvelle animation ou nouveau collider.

| Ressource | Usage admissible dans le menu | Identité source conservée |
| --- | --- | --- |
| Salle du conseil | Arrière-plan discret du poste de commandement | conseil |
| Table stratégique | Illustration du poste de commandement | council-table |
| Terminal des archives | Registres et rapports | archive-terminal |
| Console d’amarrage | Logistique et transferts | berth-console |
| Râtelier d’armurerie | Forces et préparation | armory-rack |
| Couche médicale | Triage et récupération | medical-bed |

Les trois derniers rôles sont disponibles au composant ; leur présence dans le
registre seule ne signifie pas qu’ils sont déjà montés dans chaque sous-menu.
La qualification du lot intégré doit relever les appels réellement rendus.

## Présentation

`ClanWarConsoleArt` produit une seule illustration statique avec rapport
d’image natif. Son wrapper `span` porte `data-clan-console-art` et la classe
fournie par le menu. L’image conserve sa propre URL, son cadrage et sa palette.
Les dimensions intrinsèques évitent un saut de mise en page. L’image est
décodée de façon asynchrone, chargée à la demande et non déplaçable.

La variante décorative est retirée de l’arbre accessible avec un alt vide.
La variante informative expose son identité française, ou une légende visible
sans doubler ce nom. Aucun de ces dessins ne constitue un bouton, une zone
de collision, une traduction Yautja ou un insigne canonique.

## Provenance et état artistique

Les deux manifestes natifs du 4 novembre conservent leurs prompts, fichiers
originaux et état de revue :

- `public/game/clan-ship/manifest.json`
- `public/game/clan-ship/props/manifest.json`
- `art-source/clan-ship-v1/generation.json`
- `art-source/clan-ship-props-v1/generation.json`

Il s’agit d’adaptations originales du jeu inspirées AVP, pas d’une reproduction
certifiée 1:1. Les six dessins ont été inspectés comme images dans cette session.
Aucune approbation artistique humaine n’est ajoutée. Les sources historiques,
leurs empreintes et leurs statuts restent intacts.

Le contrôle préparé compare chaque fichier réel au SHA256 et au blob Git du
registre, puis au manifeste natif. Il décode les WebP pour vérifier dimensions,
alpha réellement utilisable, bornes visibles et absence de pixels visibles
sur les bords des cinq objets indépendants :

    node scripts/audit-clan-war-console-art-20261202.mjs

À la livraison de ce sous-lot, ce contrôle Node n’a pas encore été exécuté :
l’environnement shell est indisponible. Il appartient au lot de qualification
intégré. L’inspection d’une image seule ne qualifie pas la lisibilité du menu,
ses interactions ou son rendu mobile.

## Réserves conservées

La réserve PIT de la PR #246 n’est pas convertie en combattants : son contrat
d’identité, de poses et d’animation reste incomplet pour cet usage. Les vingt
variantes par rôle Homeworld et les affectations existantes ne sont pas
réattribuées au hasard à une nouvelle unité ou à un personnage canonique.

La PR #241 est toujours ouverte à cette base. Ses nouvelles tenues
d’apprentissage et planches de biomask appartiennent à leurs modèles et
raccordements de campagne spécifiques ; elles ne sont pas assimilées à des
sprites de guerre ou à des glyphes de console. Une planche présente dans une
branche non fusionnée n’est pas décrite ici comme intégrée au jeu principal.
