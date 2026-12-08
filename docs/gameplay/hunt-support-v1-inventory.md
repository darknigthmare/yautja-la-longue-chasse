# Inventaire du lot éclaireurs, molosses et gadgets de terrain V1

État relevé le **8 décembre 2026**. La base comparée est le commit
`bf2f02d3065eff26a3b18f3d08935a9fa339530e` ; l’autre état est le manifeste du
présent lot, après import de ses trois nouvelles fiches. Le périmètre est
`app/game/data/producedArsenal.json`, les définitions de familles dans
`data.ts`, les profils de `systems/weaponModelGameplay.ts`, les nouveaux
systèmes de soutien et le catalogue des compagnons.

Ce document distingue des **fiches de modèles**, des **fichiers d’images** et
des **mécaniques de jeu**. Il ne recense pas toute la franchise. Une adaptation
licenciée en figurine est une référence de représentation ; elle ne prouve pas
à elle seule que chaque accessoire ou articulation apparaît dans le film.

**Complément de reprise V2/V3 du même jour :** les comptes du lot V1 ci-dessous
restent inchangés. Les six images d’installations récupérées et les deux nouvelles
images de mallette appartiennent à leurs propres manifestes ; la mallette est
un poste de préparation avec un stock réel, sans nouvelle fiche d’arme. Le suivi
du §8 est actualisé et la [note de reprise](hunt-support-continuation-v3.md)
décrit les règles et la recette de cette suite.

## 1. Comptes vérifiés dans les fichiers

| Mesure | Base `bf2f02d` | Présent lot | Variation |
| --- | ---: | ---: | ---: |
| Fiches dans `producedArsenal.entries` | 219 | 222 | +3 |
| Enregistrements d’images dans `producedArsenal.assets` | 240 | 243 | +3 |
| Couples distincts `binding.kind` + `binding.id` | 21 | 23 | +2 équipements |
| Fiches renseignant au moins une `sourceUrls` | 98 | 100 | +2 |
| Fiches sans URL externe dans ce champ | 121 | 122 | +1 création originale |
| Fiches déjà présentes puis supprimées | — | 0 | Aucune |
| Fiches déjà présentes dont le JSON a changé | — | 0 | Les extensions de gameplay résident dans les systèmes |

Les **219 anciennes fiches sont conservées**. Leur total comprend des modèles
issus de références de l’utilisateur, des variantes de personnages, des
équipements licenciés et des créations de représentation. Il ne faut donc pas
annoncer « 219 armes canoniques différentes », ni « 222 armes nouvelles ».
Le nombre d’URL renseignées mesure la traçabilité du manifeste, pas une
validation de toutes ces sources ou de tous leurs pixels.

Les 222 fiches portent encore `artStatus: generated-unvalidated` et
`canonicalFidelity: not-certified-1-to-1`. Les nombres ci-dessus n’accordent
aucune certification de fidélité artistique.

## 2. Les trois nouvelles fiches d’arsenal

| Identifiant ajouté | Rattachement | Ajout jouable | Provenance |
| --- | --- | --- | --- |
| `wolf-trace-syringe` | `gear: wolf-trace-syringe` | Prélèvement d’une trace accessible, calibration de sa signature, relevés visibles et datés. Une charge après 1,6 s de contact réussi. | Seringue de Wolf dans le set licencié [Hot Toys / Sideshow MMS443](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/), URL enregistrée dans la fiche. |
| `wolf-cleaner` | `gear: wolf-cleaner` | Dissolution au contact d’une vraie empreinte ou d’un corps autorisé ; une charge après 1,8 s. Les boss, objectifs protégés et trophées non récupérés sont exclus. | Liquide dissolvant dans le même [set Hot Toys / Sideshow](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/), URL enregistrée dans la fiche. |
| `clan-wing-scout-original` | `weapon: recon-drone` | Animal éclaireur : déplacement physique, ordres, reconnaissance visuelle, fatigue et repos sur le porteur. | Création originale du projet, déclarée comme telle ; `sourceUrls: []`. Aucun faucon vivant n’est attribué au Falconer du film. |

La seringue reste un outil de prélèvement : elle ne lance pas un projectile de
pistage. Le dissolvant réutilise le corps et le registre de rites existants ;
il ne crée pas une seconde réserve de cadavres ni de récompenses. Les valeurs
de portée, durée et charges sont des choix de *La Longue Chasse*, et non des
spécifications mesurées dans *AVP Requiem*.

Référence de scène secondaire, explicitement distinguée du produit licencié :
[AvP Galaxy, section « Collecting Syringe »](https://www.avpgalaxy.net/predator/weapons/).
Le détail du contrat et de ses protections figure dans
[field-gadgets-v1.md](field-gadgets-v1.md).

## 3. Modèles existants dont le gameplay est étendu

| Identité | Présence dans la base | Extension du lot | Source enregistrée ou référence de pose |
| --- | --- | --- | --- |
| `falconer-drone` | Fiche d’arsenal déjà présente, liée à `recon-drone`. | Vol physique non armé, suivre/rester/sonder/patrouiller, rappel et récupération, batterie conservée après retour, relevés qui expirent. Deux vues natives V58 sont réutilisées. | [NECA, Falconer et son accessoire de reconnaissance](https://store.necaonline.com/blogs/news/closer-look-predators-series-7-camo-cloaked-falconer-predator-action-figure), URL du manifeste. |
| `witch-scout-drone-phg` | Fiche d’arsenal déjà présente, liée à `recon-drone`. | Profil jetable séparé : stock de mission, camouflage après déploiement, impulsions temporaires, pas de remboursement au rappel ou au changement d’arme. Image existante réutilisée. | [IllFonic, The Witch Predator has arrived!](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352), annonce officielle présente dans le manifeste. |
| `tracker-hound-2010` | Aucune fiche de compagnon portant cette identité dans le catalogue V56 de la base. | **Nouvelle fiche de compagnon** au chenil, extérieure aux 222 fiches d’arsenal ; poses de repos, deux pas et morsure. | [Hot Toys / Sideshow, Tracker MMS139](https://www.sideshow.com/collectibles/predator-tracker-hot-toys-901303), référence de `huntHoundCatalogueV1.ts` et des images du lot. |
| `user-preddog-2018` | Identité déjà présente dans le catalogue de compagnons V56. | Quatre nouvelles poses utilisent la même identité. La possession, le nom, le lien, les blessures, la mort et la personnalisation existants sont conservés. | [Prime 1 Studio, Predator Hound PMTPR-03](https://www.prime1studio.com/tpr-predator-hound/PMTPR-03.html), référence des nouveaux PNG `assassin-hound-2018-*`. |
| Laisse physique des chiens | Compagnons et ordres de chasse déjà présents. | Choix d’attacher ou détacher une chaîne ; ancrage à la main réelle et au collier, longueur et tension contraintes, obstacles, état persistant. | Le [set Tracker licencié](https://www.sideshow.com/collectibles/predator-tracker-hot-toys-901303) sert de référence de représentation. Le solveur et les règles de chaîne sont une adaptation originale du jeu. |

Les dix compagnons originaux du catalogue V56 conservent leurs dessins.
L’identité 2018 n’est pas dupliquée sous le nom technique de ses PNG. Le chien
2010 et le chien 2018 sont traités comme deux représentations différentes ;
la première n’est pas un remplacement de la seconde.

La source NECA du Falconer décrit notamment des lames amovibles de l’accessoire
de figurine. Ce détail de jouet n’établit pas un drone d’attaque dans le film.
L’annonce IllFonic, elle, décrit explicitement son drone comme jetable et
camouflé après déploiement. Ces références ne justifient pas de fusionner les
deux comportements.

### Décompte des images de soutien

`app/game/data/huntSupportArtV1.json` contient **19 enregistrements** :

| Groupe | Enregistrements | Origine |
| --- | ---: | --- |
| Molosse 2010 | 4 | Nouveaux dessins de poses |
| Chien 2018 | 4 | Nouveaux dessins de poses pour l’identité conservée |
| Animal ailé original | 3 | Nouveau dessin perché et deux dessins en vol |
| Collier, maillon et fermoir | 3 | Nouveaux accessoires de chaîne |
| Seringue et dissolvant | 2 | Nouveaux accessoires de terrain |
| Falconer | 2 | Vues gauche/droite V58 existantes, réutilisées |
| Drone de la Sorcière | 1 | Image d’arsenal existante, réutilisée |

Cela représente **16 images nouvelles et 3 références réutilisées**, pas
19 nouvelles armes ni 19 nouveaux compagnons. Les vues gauches des nouveaux
molosses et de l’animal ailé sont des miroirs d’affichage, pas des dessins
gauche supplémentaires. Les poses de marche sont deux images alternées ;
aucune interpolation n’est comptée comme une image produite. Les fichiers,
empreintes et sources sont détaillés dans
[hunt-support-art-provenance-v1.json](hunt-support-art-provenance-v1.json).

## 4. Exemples déjà couverts avant ce lot : films et représentations licenciées

Toutes les identités de cette section existent dans `bf2f02d`. Les liens sont
des `sourceUrls` du manifeste ; les commentaires de gameplay proviennent du
code du projet. Le présent lot n’ajoute pas ces armes une seconde fois.

| Référence et modèles existants | Famille du jeu et couverture préexistante | URL du manifeste |
| --- | --- | --- |
| Jungle Hunter : `jungle-plasmacaster`, `jungle-wrist-blades` | `plasma-caster` et `wristblades` : canon d’épaule et contact de lames. | [NECA Ultimate Jungle Hunter](https://store.necaonline.com/products/predator-ultimate-jungle-hunter-7-scale-action-figure) |
| City Hunter : `city-combistick`, `city-net-launcher`, `city-smart-disc` | `combistick`, équipement `netgun`, `smart-disc` : lance, filet et disque sont déjà des familles distinctes. | [NECA Ultimate City Hunter](https://store.necaonline.com/products/predator-7-scale-action-figure-ultimate-city-hunter) |
| Wolf : `wolf-chain-whip-avpr` | `whip` : contact, contrainte et traction ajustés au modèle ; le fouet n’est pas la nouvelle laisse du chien. | [Hot Toys / Sideshow MMS443](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/) |
| Wolf : `wolf-combistick-avpr`, `wolf-shuriken-avpr` | `combistick` et `shuriken` : extension/lancer/récupération de lance, lancer balistique et récupération du shuriken. Le shuriken ne reçoit pas le guidage du Smart Disc. | [Hot Toys / Sideshow MMS443](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/) |
| Wolf : `wolf-plasma-caster-avpr`, `wolf-plasma-pistol-avpr`, `wolf-articulated-arm`, `wolf-wrist-blades-avpr` | Canon, arme à énergie tenue en main, stabilisateur séparé et lames disposent déjà de fiches et rattachements propres. | [Hot Toys / Sideshow MMS443](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/) |
| Feral : `feral-combistick`, `feral-spear-gun-neca` | `combistick` et `spear-gun` ; le lance-projectiles possède déjà un profil spécifique. | [NECA Ultimate Feral](https://store.necaonline.com/products/prey-7-action-figure-ultimate-feral-predator) |
| Feral : `feral-wrist-shield`, `feral-wrist-blades` | Bouclier frontal et lames ; les états visuels du bouclier sont déjà enregistrés. | [NECA ULTRAmate Feral](https://store.necaonline.com/collections/latest-drops/products/prey-ultramate-feral-predator-7-inch-scale-action-figure) |
| Assassin 2018 : `assassin-wrist-cannon-neca`, `assassin-wristblade-neca` | `wrist-cannon` et `wristblades` ; modèles distincts du compagnon 2018. | [NECA Armored Assassin](https://store.necaonline.com/products/predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure) |
| AVP : `scar-plasma-caster-avp`, `scar-wrist-blades-avp`, `scar-articulated-arm-avp` | Canon de Scar, longues lames et support indépendant ; Celtic et Chopper possèdent également leurs fiches dans la base. | [NECA, série 14 AVP](https://store.necaonline.com/blogs/behind-the-scenes/172393927-closer-look-predators-series-14-action-figures-final) |
| Dek : `dek-bow-badlands`, `dek-combistick-badlands`, `dek-sword-badlands` | `yautja-bow`, `combistick`, `sword` : représentations de Badlands déjà importées. | [NECA Dek Training Armor](https://store.necaonline.com/products/predator-badlands-ultimate-dek-training-armor-7-inch-scale-action-figure) |
| Kwei : `kwei-shield-badlands` | `wrist-shield` : représentation de bouclier déjà importée. | [NECA Kwei](https://store.necaonline.com/collections/predator/products/predator-badlands-ultimate-kwei-predator-deks-brother-7-inch-scale-action-figure) |

Le catalogue Feral licencié inclut aussi des objets appartenant à d’autres
personnages de *Prey*. Leur présence dans une boîte, par exemple un pistolet à
silex ou un piège à ours, ne les transforme pas automatiquement en inventions
yautjas.

## 5. Exemples déjà couverts avant ce lot : jeux

| Modèles existants | Couverture dans *La Longue Chasse* | URL du manifeste |
| --- | --- | --- |
| `scarface-maul`, `scarface-spear-gun` — *Concrete Jungle* | Mêlée lourde et lance-projectiles ; Scarface a déjà son profil de réarmement. | [NECA Scarface, URL historique](https://necaonline.com/2016/11/closer-look-video-game-appearance-ultimate-scarface-predator/) |
| `samurai-katana-phg` — *Hunting Grounds* | Katana et saignement temporaire de contact, avec limites de cumul propres au jeu. | [PlayStation, DLC Samurai](https://store.playstation.com/en-us/product/UP9000-CUSA15400_00-PHGD02PDLC000000) |
| `anubis-eye-of-ra-phg` | Tir concentré, projectile plus rapide, cadence réduite ; coefficients adaptés au jeu. | [IllFonic, patch 3.2.0](https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078) |
| `jotun-shock-gauntlet-phg` | Gantelet sonique, interruption et recul, avec résistance partielle des boss au déplacement. | [IllFonic, Jotun](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412) |
| `exalted-dual-swords-phg` | Fiche existante et profil de mêlée rapide ; le manifeste indique qu’une seule lame maîtresse est représentée. La seconde lame reste à confirmer visuellement. | [IllFonic, Exalted et Dual Swords](https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265) |
| `cleopatra-ancient-disc-phg` | Variante visuelle du Smart Disc ; guidage et rappel de sa famille conservés, sans pouvoir supplémentaire. | [PlayStation / IllFonic, Cleopatra](https://blog.playstation.com/2021/08/31/become-the-fearsome-cleopatra-with-this-months-new-additions-to-predator-hunting-grounds/) |

La source Scarface a été retrouvée sur le site NECA actuel :
[Closer Look: Video Game Appearance Ultimate Scarface](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-video-game-appearance-ultimate-scarface-predator).
L’URL historique reste celle du manifeste. La source actuelle confirme le jeu
*Concrete Jungle* et les accessoires Maul et Spear Gun.

Ces rattachements ne signifient pas que les statistiques ou toutes les attaques
des jeux d’origine sont reproduites à l’identique. Le champ `balanceSource`
reste `la-longue-chasse-game-design`.

## 6. Exemples déjà couverts avant ce lot : comics et adaptations licenciées

| Modèles existants | Rattachement existant | URL du manifeste et niveau de source |
| --- | --- | --- |
| `ahab-engineer-gun`, `ahab-spear` | `energy-rifle` et `polearm` : deux fiches autonomes. | [NECA Ultimate Ahab, URL historique](https://necaonline.com/2017/05/predator-7-scale-action-figure-ultimate-ahab-predator/) ; présence des accessoires corroborée par la publication NECA actuelle ci-dessous. |
| `ahab-wrist-blades-neca`, `ahab-wrist-blades-three-neca` | Configurations à deux et trois lames. Un contact ne produit pas artificiellement un dégât par lame. | [NECA Ultimate Ahab, annonce](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1) |
| `broken-tusk-double-bladed-spear-neca` | `polearm` : grande arme à lame de Broken Tusk. | [NECA, série 18 Dark Horse](https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1) |
| `broken-tusk-rifle-neca` | `rifle` : modèle de fusil et réarmement préexistants. | [ToyArk, reportage photographique](https://www.toyark.com/2019/01/22/neca-predator-series-18-figures-toyark-photo-shoot-329884), source secondaire enregistrée ; l’existence de l’arme est corroborée par l’annonce NECA de la série 18. |
| `hornhead-champion-sword-neca` | `sword`, avec son fourreau compagnon. Le fourreau ne compte pas comme une seconde arme. | [NECA, série 18 Dark Horse](https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1) |

La publication NECA actuelle sur [Ultimate Ahab](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1)
confirme l’origine comics et les accessoires Engineer Gun, lance et gantelets.
La publication de la série 18 identifie Hornhead, Broken Tusk et Machiko comme
des adaptations des comics Dark Horse. Ce contrôle porte sur les références
licenciées citées ; il ne remplace pas une comparaison planche par planche des
comics.

## 7. Systèmes déjà fonctionnels à ne pas recompter comme ajouts

Le capteur `motion-sensor`, le leurre `audio-decoy`, le `netgun` et le `snare`
possédaient déjà leurs réserves et activation natives. Le leurre alimentait
déjà les événements sonores perçus par les patrouilles et les règles de boss.
Le présent lot utilise cette infrastructure de perception pour le bruit des
gestes de terrain ; il n’introduit pas un second moteur de leurre.

Le Medicomp et le Flaying Tool disposaient déjà de leurs actions et contraintes.
La seringue de Wolf n’est ni un soin de remplacement, ni le nouvel outil de
prélèvement des trophées. De même, le rite `erase` existait avant le dissolvant :
le nouveau consommable l’applique au vrai corps en conservant ses invariants.

### Mine laser de Wolf : préparée, toujours verrouillée

`data.ts` place `laser-mine` dans **`PREPARED_WEAPONS`**, séparément de
l’armurerie jouable. `weaponModelGameplay.ts` possède déjà le profil
`wolf-laser-mine-avpr`, et la simulation de réseau existe. En revanche, cette
identité n’est présente ni dans `producedArsenal.entries`, ni dans ses
`assets`, dans la base comme dans ce lot.

Le lot ne livre pas l’art natif requis et validé pour débloquer cette mine.
**Elle reste indisponible à l’équipement ; aucun déverrouillage n’est annoncé.**
La présence des mines dans le [set Wolf licencié](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/)
atteste la référence, pas l’achèvement de sa production dans le projet.

Le refus de génération de l’art de la mine appartient au chantier antérieur.
La reprise V2/V3 n’a pas renouvelé cette tentative et conserve `PREPARED` ainsi
que le verrou de production ; aucun objet de la mallette ne lui sert d’art de
substitution.

## 8. Suivi des axes identifiés, actualisé à la reprise V3

| Axe | État vérifié dans les fichiers | Suite ou limite restante |
| --- | --- | --- |
| Mine Wolf | Profil et simulation préparés, aucune fiche/image d’arsenal livrée ; verrou conservé. | Production de l’art natif, contrôle visuel et recette du parcours d’équipement avant ouverture. |
| Duo Exalted | Le champ `note` de `exalted-dual-swords-phg` indique une seule lame maîtresse et une seconde identité visuelle à confirmer. | Référence suffisante pour la seconde lame et intégration du duo complet ; ne pas présenter la fiche actuelle comme une reproduction complète des Dual Swords. |
| Mallette de nettoyage Wolf | **Raccordée en V3** au poste de reconnaissance : deux nouvelles images ouverte/fermée, dépôt des deux consommables, ravitaillement à 2/3 marques par dose, emport dans les slots et restitution du reliquat. Les 222 fiches d’arsenal sont inchangées ; aucune fiche autonome de mallette n’est ajoutée. | Recette finale suivie dans [la note V3](hunt-support-continuation-v3.md). Les PNG restent `generated-unvalidated` ; aucune fidélité 1:1 certifiée. |
| Fusil propre à Machiko | L’annonce NECA série 18 atteste un fusil ; aucune entrée de `producedArsenal` ne porte Machiko. Le personnage et des données de combat existent ailleurs, notamment `pitFinishersV80.json`. | Extraire une fiche d’arme autonome pour l’armurerie si souhaité ; ne pas annoncer que Machiko est absente de tout le projet. |
| Autres accessoires Feral | Le [set ULTRAmate](https://store.necaonline.com/collections/latest-drops/products/prey-ultramate-feral-predator-7-inch-scale-action-figure) mentionne notamment sac magnétique, boules-filets, clamps et détonateur. `figuresComicsV195.ts` les cite déjà, mais ils n’ont pas de fiches autonomes dans `producedArsenal`. | Vérifier les usages représentés et décider d’éventuelles interactions dédiées ; les familles génériques de filet ou de soin ne prouvent pas la livraison de chacun de ces objets. |
| Animation et fidélité des compagnons | V4 porte chaque molosse à sept dessins droits : repos, deux foulées, morsure, flair, alerte et posture couchée pour le décès. Les gauches restent des miroirs. | La revue du renderer à l’échelle réelle est faite ; une animation complète et la validation artistique humaine restent ouvertes. Les tests ne certifient pas la fidélité canonique. |
| Revue artistique globale | Les 222 fiches gardent les statuts de génération non validée et de fidélité 1:1 non certifiée. | Validation visuelle humaine des proportions, faces cachées, ancrages et silhouettes. Une compilation ou un test vert n’effectue pas cette validation. |

Ce relevé définit des écarts vérifiables du catalogue et du lot. Il ne permet
pas de conclure que toutes les autres armes des films, jeux et comics sont
déjà couvertes, ni d’attribuer un comportement canonique à un objet à partir
de son seul nom.

## 9. Méthode de contrôle et sources consultées

Les comptes et identités ont été comparés directement, sans déduire un nombre
de modèles du nombre d’images :

```python
import json, subprocess
from pathlib import Path

path = "app/game/data/producedArsenal.json"
base = json.loads(subprocess.check_output(
    ["git", "show", "bf2f02d3065eff26a3b18f3d08935a9fa339530e:" + path], text=True))
current = json.loads(Path(path).read_text())
before = {item["id"]: item for item in base["entries"]}
after = {item["id"]: item for item in current["entries"]}
print(len(before), len(after), len(base["assets"]), len(current["assets"]))
print("ajouts", sorted(after.keys() - before.keys()))
print("retraits", sorted(before.keys() - after.keys()))
print("modifications", [key for key in before.keys() & after.keys()
                        if before[key] != after[key]])
```

Les vérifications web du présent relevé ont recoupé les descriptions officielles
ou licenciées Wolf MMS443, Tracker MMS139, Predator Hound PMTPR-03, Falconer
NECA, Witch/Anubis/Jotun/Exalted IllFonic, Cleopatra sur PlayStation, ainsi que
les annonces NECA Scarface, Ahab, série 18, City Hunter et les accessoires
Feral. Les pages NECA historiques Scarface et Ahab n’étaient pas accessibles
directement par le service de consultation ; leurs publications actuelles
liées ci-dessus ont été utilisées en corroboration. Pour Witch, l’annonce
officielle a été retrouvée dans l’index de recherche après échec d’ouverture
directe. Aucune valeur de combat du projet n’a été attribuée à ces fabricants.

Les documents de détail du lot sont
[scouts-v1-notes.md](scouts-v1-notes.md),
[hound-art-support-v1.md](hound-art-support-v1.md) et
[field-gadgets-v1.md](field-gadgets-v1.md).

La suite utilise les [services V2](hunt-support-facilities-v2.md), les
[doses persistantes V3](field-supply-v3.md) et les
[longueurs de chaîne V3](hound-leash-controls-v3.md). Elle ne remplace pas ce
relevé par une promesse d’arsenal exhaustif.

## 10. Actualisation V4 — 8 décembre 2026

Les comptes d’images des premières sections décrivent le lot V1. La
[continuation V4](hunt-support-continuation-v4.md) ajoute six PNG natifs de molosses
et porte le manifeste de soutien de 19 à 25 ressources, sans ajouter de nouvelle
fiche d’arme ou de compagnon. Le catalogue reste à 222 fiches et 243 ressources.

Pister utilise désormais des empreintes constatées et les relevés Wolf réellement
validés, avec perte de piste et blocage. Les ordres des éclaireurs acceptent un point
choisi dans la scène et une réserve calculée pour le trajet. Le générateur du
catalogue inclut maintenant le handoff des trois objets V1, et leurs miniatures
manquantes sont produites. Les autres écarts du tableau restent ouverts.
