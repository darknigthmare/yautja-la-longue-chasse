# Canon City — référence de personnalisation V259

## Correction du suivi

La synthèse V258 annonçait le canon City dédié comme restant à produire. La
revue V259 retrouve le canon complet, son modèle d'arsenal et ses deux pièces
dans le commit de départ : la lacune était sa ligne de référence dans le
catalogue de personnalisation. Le support articulé propre au City reste, lui,
non documenté et non produit.

V259 ajoute `city-plasma-caster-reference` au tiroir **Plasmacaster**. Le raccord
V251 retrouve automatiquement le modèle existant `city-plasma-caster` grâce
à l'identifiant commun au modèle et à son image. Aucune correspondance par
nom approximatif ni aucun remplacement par le canon Jungle n'est utilisé.

Ce changement ajoute une référence au catalogue : 407 références uniques,
48 références reliées à l'arsenal. Les 243 références déjà sans art relié ni
étude ne sont pas déclarées réalisées par cette correction. Les genouillères
Jungle du même lot ont leur propre suivi d'archives distinctes.

## Sources conservées

| Fichier | SHA-256 | Taille |
| --- | --- | ---: |
| `public/assets/produced-arsenal/city-plasma-caster.png` | `001d3efae407cb918fa20507e8386dc2707c4ddf43d85e67e6aa0c59ed98922c` | 1 983 204 octets |
| `public/assets/modular-weapons/city-plasma-caster/housing.png` | `1fe5f07a74b6189269c4f71ed4413cd56ca85c38eb91a5ec1955bb7f4efde534` | 1 421 827 octets |
| `public/assets/modular-weapons/city-plasma-caster/muzzle-section.png` | `960995fac539e8516f8dfb4ef5d4514c11a5c2c5714921b75658ea0b1ebe0ca2` | 354 711 octets |

Le master mesure 1536 × 1024 pixels. Son pivot source `(838, 704)`, sa bouche
`(1478, 510)`, son échelle de travail et les deux joints fixes sont conservés.
Le dossier d'origine reste
`production/modular-weapons-20261207/specs/city-plasma-caster.json`.

La [fiche HCG distribuée par Sideshow](https://www.sideshow.com/collectibles/predator-predator-2-plasmacaster-hollywood-collectibles-group-913348),
consultée le 10 décembre 2026, identifie la réplique comme le plasmacaster du
City Hunter de *Predator 2* et indique une référence à un accessoire utilisé
pour le film. Elle présente aussi un socle d'exposition. Ce socle n'est pas
traité comme un bras d'épaule du personnage. Le catalogue du jeu signale
explicitement cette source de distributeur, sans la qualifier de page fabricant.

Le PNG a été inspecté et son alpha vérifié. Les couleurs de fond existent sous
des pixels transparents ; aucun pixel extérieur aux limites de l'objet
déclarées dans le manifeste ne dépasse un alpha de 127. Les fichiers restent
inchangés et ne reçoivent aucune certification artistique supplémentaire.

## Comportement et limites

Le choix du modèle passe par `applyHunterOfficialVariantV181` puis par le
propriétaire existant `producedArsenalSelections["plasma-caster"]`. Une simple
sélection de référence ne débloque ni n'équipe une arme. Les restrictions
d'acquisition, l'inventaire et le loadout restent contrôlés par les mécanismes
existants. Le profil de dégâts, de cadence et de chaleur n'est pas modifié.

`city-plasmacaster-blast-effect` reste une autre ressource : cet effet de tir
NECA n'est pas le canon HCG. Il ne devient pas sélectionnable en tant qu'arme
par le nouveau raccord. Son adaptation au rendu des flashes reste distincte.

Le master et les deux pièces sont `generated-unvalidated`, avec
`canonicalFidelity: not-certified-1-to-1`. Le montage générique déjà utilisé
par le rendu n'est pas déclaré comme un bras City fidèle au film. La reprise
des images prouve leur identité technique ; elle ne certifie pas le profil,
les dimensions réelles ou les surfaces cachées.

## Vérification

`tests/hunter-city-caster-catalogue-v259.test.mjs` contrôle la ligne réelle du
catalogue, le raccord exact, les trois fichiers d'art, les deux joints fixes,
la sélection puis la sérialisation sur trois morphologies, les refus de
modèles étrangers et le verrou d'acquisition en campagne.

Les tests historiques gardent leurs 44 références d'origine et testent aussi
la couverture globale actualisée. Les anciens reçus V258 restent inchangés.
Une recette navigateur V259 reste nécessaire pour attester la nouvelle
interaction dans le tiroir de personnalisation sur le code final.

## Relecture culturelle

Référence : canon du City Hunter représenté par une réplique HCG et une
illustration existante du projet. Point de vue : le joueur choisit une forme
de canon dans l'atelier. Choix individuel : cette apparence ne définit pas
une race ni un rite. Geste : le rendu conserve la visée et le tir déjà présents.
Conséquence : la sélection cosmétique persiste ; les droits d'acquisition et
les règles de campagne déterminent toujours l'équipement utilisable.
