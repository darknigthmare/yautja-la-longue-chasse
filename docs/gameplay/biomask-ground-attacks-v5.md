# Biomask V5 — souffle et mêlée contre la coque au sol

## But et continuité

V4 rendait le masque déposé sensible au contact direct des projectiles dans
`HuntCanvas`. V5 raccorde les souffles réellement émis et les frappes de mêlée
au même objet. L’identité, le point de prise et le cycle de récupération V1
restent propriétaires de la pièce ; aucun deuxième inventaire ni nouvel
objet de remplacement n’est créé.

La base de cette tranche est
`37ffd25699eb3b4a29ef3971822e6f19f207a86b`. Les références de développement
consultées sont les guides épinglés `custom-engines` et `game-feel` au commit
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, avec les règles locales du projet.
Le contact déclenche les événements physiques déjà utilisés par le biomask.
Il n’ajoute ni impulsion de l’objet ni mouvement au corps du propriétaire.

## Attaques raccordées

| Chemin réel | Effet sur la coque |
| --- | --- |
| `updateProjectiles`, splash du plasmacaster et du fusil énergétique après leur impact sur une proie | Même rayon et même atténuation par les couverts que le souffle existant. Les structures solides interrompent le contact. |
| `updatePlayerMeleeCombat`, phase active de la hitbox native | Intersection avec la coque visible, même ordre de cibles et même budget de frappes. Une action ne touche la pièce qu’une fois. |
| Télégraphe de mêlée de `updateRegularEnemy` | Une coque plus proche peut recevoir la frappe exécutée. Un corps antérieur ou une égalité conserve la priorité. L’IA continue de choisir sa proie habituelle. |
| Mêlée de `executeBossAttack` | Même enveloppe rapprochée que l’attaque existante, avec obstacle, direction et priorité du corps. |
| Zones physiques de `executeBossAttack` | Même portée horizontale, même hauteur et même atténuation que la zone existante ; seul le contact propre de la pièce est évalué. |
| Événement terminal `purge-detonated` du sanctuaire | L’explosion casse la coque déconnectée avant le chemin mortel existant. Cette purge conserve son contrat de destruction de la zone entière, sans échappatoire derrière un couvert. |

Les neurospores de `hivemind-spores` gardent leur effet sur un corps vivant et
ne détériorent pas la coque. La destruction des capsules reste un événement
de bruit et d’alerte : elle ne possédait pas de dégâts de souffle dans ce
moteur et n’en reçoit pas par cette tranche.

Le raccord du splash se produit dans la branche d’impact déjà existante. Il
ne crée pas une détonation supplémentaire au contact d’un mur ou à
l’expiration d’un projectile. Un tir directement absorbé par le masque
applique **une fois sa dose directe**, puis suit son chemin normal de
consommation ou de récupération ; il ne repasse pas par la branche de
souffle pour endommager une seconde fois la même coque.

## Géométrie, obstacles et ordre

`biomaskGroundAttacksV5.ts` reçoit le collider V4 calculé depuis l’image native,
ses bornes alpha, le réglage de la pièce et la matrice réellement dessinée.
Sans source disponible ou avec une image vide/illisible, le moteur ne crée
pas de cible invisible.

Le contact radial cherche le point le plus proche du rectangle orienté. Le
contact de mêlée découpe ce rectangle par la véritable hitbox et choisit un
point dans leur intersection. Les coins vides de la boîte englobante mondiale
ne deviennent donc pas des surfaces de contact. Un simple contact de bord
sans aire commune reste exclu, comme dans la hitbox de mêlée native.

Le host applique ensuite ses propres barrières structurelles et son calcul
d’occlusion. Les corps gardent leur ordre existant. Une pièce rencontrée
avant une cible utilise un emplacement du même budget de frappe. Le profil
aérien peut toucher deux cibles : deux corps antérieurs épuisent ce budget
avant la coque. Les techniques verrouillées sur un adversaire conservent
leur `lockedTargetId` ; une exécution ou une riposte ne change pas de cible
pour frapper un masque.

La frappe sur la pièce s’enregistre dans `hitTargetIds` avec son identité.
Ce registre fait déjà partie du checkpoint de mêlée. Une restauration
pendant l’action conserve donc le contact consommé ; la pause normale fige
l’action et la commande réelle de reprise ne répète pas les dégâts.

## Usure et récupération

Chaque chemin appelle `damageGroundBiomaskV4` avec l’identité et le point
de prise observés. L’API refuse un contact devenu périmé après déplacement
ou transfert. Les dégâts réduisent l’intégrité sans modifier les PV du
propriétaire, sans retirer un deuxième masque et sans déclencher le souffle
de déconnexion d’un visage déjà nu.

À zéro, la pièce reste physique. Un nouveau contact peut produire son bruit
d’impact et consommer une frappe, sans répéter la panne. La récupération
garde sa chronologie : les dégâts atteignent la coque avant la prise ; après
le transfert, le collider disparaît et les attaques au sol ne suivent pas
l’objet rangé. La coque récupérée reste cassée jusqu’à une réparation déjà
autorisée par les systèmes d’atelier.

## Sources d’image pour les marques de dégâts

Les trois appels de `drawBiomaskDamageV1` dans `HuntCanvas` transmettent
maintenant l’image effectivement utilisée : masque natif porté, pièce
modulaire portée, objet tenu ou déposé. L’absence de source est transmise
explicitement par `null`.

Le chemin modulaire dessine toute sa source dans `part.placement` ; il ne
pratique pas de découpe source supplémentaire. Aucun crop artificiel n’est
donc ajouté. Le module de présentation V5, vérifié séparément, utilise cette
source pour empêcher les marques de déborder des pixels de la coque.

## Preuves

Le dossier
[`production/biomask-lifecycle-v5/ground-attacks/`](../../production/biomask-lifecycle-v5/ground-attacks/)
contient les commandes, journaux et empreintes. Le nouveau fichier compte
**19 cas réussis** ; les **13 cas V4** de contact direct sont aussi repassés.
Ces 32 cas sont distincts dans ce lot ; une agrégation avec d’autres rapports
doit dédupliquer le fichier V4 s’il est exécuté une seconde fois ailleurs.

Les tests décodent le véritable asset Jungle sans le modifier. Son SHA256
est `8200cc50718767c07ec461808688a1f3e7135e8e325a71dc16a172a2e29ae709`.
La façade Canvas sous Node fournit uniquement la lecture de ces pixels.
Le host choisit l’image, calcule sa géométrie, émet les véritables projectiles
et exécute ses attaques, ses entrées, sa pause et son codec de checkpoint.
Les assertions ne remplacent ni les collisions ni les doses de dégâts.

Deux essais initiaux restent conservés : le premier a détecté une lecture
d’asset placée dans un helper sans banque d’images ; le second a révélé une
attente de fixture incorrecte sur le budget aérien, qui vaut deux cibles.
Les corrections ont déplacé la lecture dans le peintre concerné et testé
deux corps antérieurs. Aucun budget de combat n’a été diminué pour satisfaire
le test.

Ces preuves Node sont distinctes des contrôles TypeScript, lint et navigateur
du rapport global V5. Elles ne constituent pas une validation artistique
image et son 1:1, ni un build Next global. Les morsures de chien, les charges
de monture et les frappes de compagnons utilisent d’autres résolveurs et ne
sont pas étendues par ce raccord. La géométrie reste un rectangle orienté
serré sur l’alpha, avec ses trous intérieurs solides ; elle ne simule pas la
déformation ou le déplacement d’une coque en trois dimensions.
