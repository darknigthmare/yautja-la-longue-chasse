# Biomask V5 — impacts au sol et fissures sur la coque

## Objectif

Cette tranche poursuit le cycle physique V1–V4 de la même pièce : mise en
place, déconnexion, retrait, vision native, dépôt, dégâts et récupération.
Elle raccorde les armes réelles des Îles au masque déposé, étend les attaques
matérielles de la chasse Canvas 2D et corrige le dessin des fissures sur les
silhouettes particulières. Les assets natifs existants restent les sources
du compositeur. Aucun nouveau masque ou son de film n'est annoncé.

Les mesures, commandes, captures et limites de validation sont réunies dans
[les preuves V5](../../production/biomask-lifecycle-v5/README.md).

## Une pièce exposée aux véritables attaques

### Dans les Îles

Le compositeur natif fournit une copie séparée du masque au sol. Après une
copie réussie, ses bornes alpha servent à mesurer le volume de contact.
L'échelle reste celle du moteur : une texture de 384 × 512 pixels sur
2,4 × 3,2 mètres, avec le point de prise enregistré à y = 436 pixels.
Une image manquante ou vide ne produit pas de volume de remplacement.

Le sprite se tourne vers la caméra pour son affichage. Son volume de jeu
reste fixe dans le monde : tourner la vue ne déplace ni n'agrandit la cible.
Le volume conserve les décalages de la silhouette autour du point de prise.
Il est volontairement une boîte de jeu mesurée, et non une coque 3D creuse.

Les tirs des PNJ de chasse libre, de Reverse Hunt et des populations des
Îles comparent leur véritable rayon à ce volume. Un corps ou un obstacle
rencontré avant le masque conserve la priorité, y compris à égalité. Un
impact sur la coque ne devient pas un dégât de tête ou de corps.

L'arsenal partagé utilise ses projectiles, rayons d'explosion et arcs de
mêlée existants. La coque partage les règles de portée, obstacles, cadence
et nombre de cibles de l'attaque. Elle n'est pas ajoutée comme un faux PNJ :
la frapper ne donne ni élimination, ni trophée, ni progression. Une arme
traversante qui rencontre la coque puis un mur conserve son dernier point
de contact accepté pour sa récupération ou son retour.

### Dans la chasse Canvas 2D

Le rectangle orienté V4 reprend déjà la silhouette mesurée, le réglage du
biomask et sa pose au sol. V5 l'utilise aussi pour le splash réellement émis
par les projectiles concernés, les volumes de zone matériels, la mêlée du
joueur et les attaques de mêlée effectivement exécutées des PNJ et boss.

Le splash reste celui de l'arme : sa portée, son point d'explosion et sa
réduction par les couverts ne sont pas inventés pour le masque. Le chemin
d'impact direct qui consomme le projectile ne réapplique pas un second
splash à la même pièce. Une frappe utilise le registre et le budget réels
de son action ; plusieurs frames actives ne multiplient pas l'usure.

Le nuage neurospore affecte toujours le vivant selon son comportement
existant. Il ne fait pas perdre d'intégrité à une coque inerte. La purge
terminale déjà définie comme destructrice de tout le sanctuaire conserve
au contraire l'état cassé du masque dans le dernier état de la scène.

## Intégrité, identité et récupération

Le même réducteur d'usure au sol reste l'autorité. Un contact doit désigner
le bon masque au bon point. Les Îles vérifient également le propriétaire
local, le monde, l'élévation et un identifiant éphémère de session. Cet
identifiant n'ajoute pas de nouveau format de sauvegarde ou de réseau.

À zéro, le masque demeure un objet solide et récupérable. Il ne provoque
pas une seconde animation de retrait alors que le visage est déjà découvert.
Les impacts ultérieurs peuvent produire leur bruit matériel, sans répéter
la transition de casse. Le ramassage transfère la même pièce et garde son
intégrité ; il ne répare pas les optiques. Une coque cassée rangée ne peut
pas rétablir les fonctions du biomask en étant simplement rééquipée.

La récupération invalide immédiatement le contact au sol, même si la
dernière texture n'a pas encore été redessinée. La sauvegarde et la reprise
utilisent les formats existants et leur confirmation d'écriture. La mise
en pause ne fait pas avancer les coups ou les opérations.

## Sons positionnés au point d'impact

Les événements `ground-damage` et `ground-failure` sont désormais admis
par la liste publique des sons mécaniques des Îles. Ils se placent sur
l'objet, avec l'atténuation, le panoramique et le bus effets existants.
Le porteur utilise lui aussi un canal spatial pour ces impacts au sol.
Un casque posé à distance ne sonne donc pas comme une alarme interne.

Les voix locales restent bornées et sont libérées à la pause, à la perte
de visibilité ou à la fermeture de la scène. Un échec de déverrouillage
audio ne conserve pas de bruitage à rejouer plus tard. Le démarrage du HUD
et l'alarme électronique du porteur restent privés. Les profils de modèle
continuent à décider si le retrait produit un souffle de raccord : le
profil Feral ne reçoit pas des durites classiques ajoutées par défaut.

## Des fissures limitées à l'image réelle

Les trois chemins de dessin natifs — masque porté, pièce modulaire et
objet détaché — transmettent maintenant leur véritable image au peintre
de dégâts. Le peintre construit une couche de fissures qui respecte son
alpha, ses vides et son éventuel recadrage. Une source absente ou illisible
ne laisse plus des traits isolés à l'écran.

Trois géométries de fissures sont mises en cache par source et état. La
transparence évolue avec l'intégrité, sans lire les pixels à chaque frame.
La mesure est plafonnée à 512 pixels de côté ; le cache possède des limites
d'entrées et de pixels. Une source canvas mutable doit fournir une révision
explicite. Un changement de source, de taille, de recadrage ou de révision
ne réutilise pas une ancienne silhouette.

Les contours d'optiques déjà enregistrés pour l'URL exacte sont protégés.
Aucune position d'yeux n'est devinée pour un masque inconnu. Le dessin ne
modifie pas l'image d'origine, la condition de la pièce, les horloges
d'animation ou les optiques du personnage. Sa signature spectrale reste
du métal froid. Les défauts du HUD conservent leur chemin distinct.

Le contrôle visuel porte sur Jungle, Feral et Wolf avec les six gabarits
natifs, sans armure ni arme. Il vérifie une variation visible de la coque,
l'absence de nouveaux pixels hors silhouette, les copies indépendantes
et le passage par les véritables filtres de vision. Il ne certifie pas tous
les masques du catalogue ni leur ressemblance artistique à une référence.

## Frontières de cette tranche

| Sujet | Contrat de V5 |
| --- | --- |
| Contact Canvas 2D | Rectangle orienté mesuré ; les trous intérieurs ne sont pas des ouvertures balistiques. |
| Contact des Îles | Boîte stable issue de la copie native ; aucune reconstruction de coque 3D. |
| Mouvement après impact | Pas d'impulsion, rebond, roulis ou déplacement nouveau de l'objet. |
| Explosions et mêlée | Seulement les volumes matériels effectivement émis par les branches raccordées. |
| Capsules et pièges sans blast | Aucun dégât ajouté à partir d'un rayon de bruit ou de déclenchement. |
| Autres producteurs des Îles | Morsures, duel PNJ, coups directs des partenaires et autodestruction sans dose matérielle restent hors de ce raccord. |
| Multijoueur | Les sons publics se transmettent ; cette tranche n'autorise pas un pair à modifier l'inventaire d'un autre. |
| Fissures | Couche procédurale sur les assets existants ; aucune nouvelle variante de masque comptée au catalogue. |
| Fidélité | Réglages, animations procédurales et sons synthétiques du jeu ; aucune validation humaine image et son 1:1 annoncée. |

## Documents techniques

- [Attaques contre la coque dans HuntCanvas](biomask-ground-attacks-v5.md).
- [Contacts et sons du masque au sol dans les Îles](isles-ground-biomask-v5.md).
- [Alpha, cache et dessin des dégâts](biomask-damage-surface-v5.md).
- [Cycle et continuité V4](biomask-lifecycle-v4.md).
