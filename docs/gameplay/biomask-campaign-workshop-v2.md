# Biomask — continuité de campagne et atelier V2

État documenté le 10 décembre 2026. Cette évolution prolonge le
[cycle physique V1](biomask-lifecycle-v1.md) : le masque conserve désormais son
identité, ses dommages et sa disponibilité entre les sorties de chasse. Un
atelier permet de consulter les pièces enregistrées et de demander une
intervention payée avec les marques de clan de la campagne.

Les prix et la reconstitution décrits ici sont des règles originales de jeu.
Ils ne sont pas présentés comme des tarifs, des procédés ou des prescriptions
tirés des films.

## Ce que conserve la campagne

Le champ `SaveGame.biomaskCampaignV2` appartient à la campagne identifiée par
`createdAt`. Une entrée contient l’identifiant exact du masque, son intégrité
entre 0 et 100 et sa disponibilité : `carried` ou `lost`. Un même identifiant
n’apparaît qu’une fois dans le registre.

Le résolveur partagé [biomaskIdentityV2.ts](../../app/game/systems/biomaskIdentityV2.ts)
reprend l’identité utilisée par le rendu : une pièce modulaire conserve son
propre identifiant, sans être remplacée par celui d’un modèle voisin. Une
apparence sans masque ne crée pas de masque physique.

| Situation confirmée | Conséquence conservée |
| --- | --- |
| Retour avec un masque porté ou rangé | Même pièce, même intégrité, disponible |
| Retour avec le masque encore au sol | Même identité et mêmes dommages, pièce indisponible |
| Coque brisée récupérée avant le retour | Pièce conservée à 0 ; réparation nécessaire pour la réutiliser |
| Choix d’un autre masque | Les autres entrées gardent leurs dommages et leur disponibilité |
| Nouvelle sortie avec une pièce endommagée | Le départ reprend son intégrité enregistrée |
| Nouvelle sortie avec une pièce perdue | La sélection visuelle reste identifiée, sans copie physique créée pour la sortie |

La sortie lie le masque à un propriétaire, un numéro de sortie, un identifiant
de parcours et une mission. Les checkpoints et le rapport de retour doivent
correspondre à ce lien et à une séquence admissible. Un checkpoint qui augmente
l’intégrité par rapport au dernier état accepté est refusé. La reprise utilise
le checkpoint de la chasse, pas un nouveau masque à partir de la configuration
de départ.

Le nettoyage d’une reprise déjà réglée conserve le reçu terminal, y compris
pour une ancienne sortie V1. Un checkpoint plus ancien et plus sain ne peut
pas réécrire les dommages de fin de chasse. Une seconde sortie legacy
authentique suit en revanche son propre import ; le dernier reçu ne bloque
pas toutes les anciennes reprises suivantes.

Si une chasse doit être clôturée sans checkpoint lisible, le chemin explicite
de clôture reprend le dernier état confirmé dans la campagne. Il n’invente ni
réparation ni dommage supplémentaire. L’import d’un ancien retour V1 s’appuie
sur son état physique validé et sa provenance de sortie.

Ces règles sont dans
[biomaskCampaignV2.ts](../../app/game/systems/biomaskCampaignV2.ts). Le raccord
avec les départs, reprises et retours du jeu est regroupé dans
[biomaskCampaignBridgeV2.ts](../../app/game/biomaskCampaignBridgeV2.ts), puis
consommé par `GameClient` et `HuntCanvas`.

### Portée des raccords

Le registre campagne V2 est relié au départ principal depuis le briefing, à
l’arrivée sur la planète, au checkpoint de la chasse, à sa suspension/reprise
et au rapport de fin ou d’abandon. À la livraison V2, les autres hôtes spécialisés
de `HuntCanvas` conservaient le cycle physique V1. La [suite V3](biomask-specialized-hosts-v3.md)
raccorde désormais l’expédition de capture V2 et l’abordage natif d’un contact
de route à ce contrat ; elle ne l’attribue pas aux autres hôtes spécialisés.
[The Isles](isles-biomask-lifecycle-v1.md) dispose de son propre registre, qui
ne débite pas les marques et ne modifie pas les pièces de la campagne.

La tenue et le réglage de masque effectivement choisis au départ sont figés
avec cette sortie. Un changement de sélection ultérieur ne peut pas transformer
le masque d’une chasse déjà engagée. Les anciennes reprises utilisent l’identité
enregistrée dans leur configuration pour l’import de fin de chasse.

Une récupération de masque refusée n’absorbe plus la touche d’interaction :
un objet hors de portée de la main ou derrière un obstacle laisse les objectifs
et la balise d’extraction recevoir cette même demande. La priorité ne s’applique
que lorsqu’un geste de récupération peut réellement démarrer. Ce correctif
répond au [signalement P2 de la revue](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/319#discussion_r4871758204)
et est exercé par les fonctions originales du moteur dans
[biomask-campaign-hunt-v2.test.mjs](../../tests/biomask-campaign-hunt-v2.test.mjs).

## Accéder à l’établi

Le bouton **Ouvrir l’établi du biomask** est proposé dans les écrans
d’armurerie et de personnalisation de la campagne, hors création d’une nouvelle
partie. Le diagnostic reste consultable à distance. Une intervention exige
la présence physique au service approprié.

| Lieu | Preuve de présence utilisée |
| --- | --- |
| Armurerie du vaisseau | Observation de l’acteur dans `wall-armory`, à portée de l’interaction de service originale |
| Forge du monde natal | Position sauvegardée du bon propriétaire, restaurable dans `deep-forge`, avec `forge-service` comme point d’interaction proche |
| Écran d’équipement ouvert ailleurs | Diagnostic uniquement ; aucune intervention autorisée |

Les résolveurs de
[biomaskWorkshopAccessV2.ts](../../app/game/systems/biomaskWorkshopAccessV2.ts)
réutilisent les interactions et la validation de position du jeu. Le nom de la
pièce ou la présence dans le menu ne suffit pas. À la forge, une position proche
du service mais obstruée par le décor échoue également à la restauration.

À l’ouverture de l’établi, le host peut enregistrer explicitement le masque
réellement sélectionné s’il n’est pas encore suivi et si aucune sortie n’est
engagée. La confirmation passe par la sauvegarde de campagne. Réouvrir une pièce
connue ne la répare pas et ne la duplique pas. Le panneau ne crée aucune entrée
pendant son rendu.

Toutes les pièces déjà enregistrées peuvent ensuite être examinées et traitées
à l’établi. Changer la pièce examinée dans le panneau ne change pas le masque
équipé. Si la sélection d’équipement devient inconnue pendant que le panneau
reste ouvert, un message demande de fermer puis de rouvrir l’établi pour
présenter cette nouvelle pièce.

Le host relit la présence et les blocages lors de la commande. Une chasse
active ou suspendue, une interface suspendue, un accès révoqué ou une sauvegarde
indisponible empêchent l’intervention.

## Diagnostic, devis et paiement

Le panneau montre le solde réel de marques, les pièces utilisables, l’intégrité
de la pièce examinée, sa disponibilité et l’état de ses capteurs. Le devis est
produit par `quoteBiomaskWorkshopV2`, avec la même commande et les mêmes règles
que l’exécution `applyBiomaskWorkshopV2`.

| Intervention | Condition d’entrée | Prix | Résultat |
| --- | --- | --- | --- |
| Réparation | Pièce conservée, intégrité inférieure à 100 | `ceil((100 − intégrité) / 10)` marques | Intégrité 100, pièce conservée |
| Réparation d’une coque brisée | Pièce conservée à 0 | 10 marques | Coque et capteurs remis en état, intégrité 100 |
| Reconstitution d’équipement | Pièce déclarée perdue | 6 marques | Même identité à nouveau disponible, intégrité inchangée |
| Diagnostic ou examen d’une autre pièce | Registre lisible | Aucun paiement | Aucun changement de pièce ou d’équipement |

Une pièce perdue doit d’abord être remise à disposition avant d’être réparée.
Par exemple, une pièce perdue à 32 coûte 6 marques pour redevenir disponible à
32, puis 7 marques pour atteindre 100. Le total est donc 13 marques pour ces
deux interventions distinctes. La première opération ne prétend pas faire
revenir l’objet abandonné depuis le terrain : l’interface la nomme
**reconstitution d’équipement** et conserve les dommages consignés.

Le devis affiche le résultat prévu et le solde restant. En cas de fonds
insuffisants, il garde le coût réel et indique le manque ; le bouton est
désactivé. Un refus antérieur au calcul du tarif, par exemple à distance ou
pour une réparation d’une pièce perdue, affiche son motif et ne présente pas
une intervention gratuite.

Le panneau n’effectue aucune réparation optimiste. Il attend le résultat du
callback de campagne. Le bouton et un verrou local empêchent deux envois
simultanés. La commande porte également la révision du registre et le modèle
pur reconnaît la répétition de la dernière intervention exacte, sans nouveau
débit. Une nouvelle commande devenue obsolète doit obtenir un nouveau devis.

Le champ `lastWorkshop` conserve le dernier reçu : commande, révision, coût,
états avant/après et lieu. Il ne constitue pas un historique complet de toutes
les réparations.

## Confirmation durable et protection des données

La nouvelle intégrité ou disponibilité et le débit des marques sont remis au
writer de campagne dans une même mise à jour. Celui-ci vérifie la succession
du registre et le débit exact correspondant à la nouvelle intervention. Une
simple révision supérieure ne suffit pas à autoriser une pièce réparée,
restaurée ou dupliquée.

La lecture distingue l’absence du champ d’un contenu invalide. Seule l’absence
permet l’initialisation d’un registre neuf. Un champ présent mais mal formé,
d’une version future ou appartenant à une autre campagne n’est pas remplacé
silencieusement par des masques intacts. Le parseur de sauvegarde signale ce
contenu protégé.

Si le stockage refuse la sauvegarde, le host conserve l’état confirmé et
l’interface annonce que l’intervention n’a pas été confirmée. Le contrôle
navigateur décrit ci-dessous provoque réellement une erreur
`QuotaExceededError` dans l’adaptateur de stockage utilisé par le writer
original ; il vérifie l’état affiché et le contenu durable avant de réessayer.

Sources principales : [save.ts](../../app/game/save.ts),
[GameClient.tsx](../../app/game/GameClient.tsx) et les contrôles de transition de
[biomaskCampaignV2.ts](../../app/game/systems/biomaskCampaignV2.ts).

## Présentation et limites de l’aperçu

[BiomaskWorkshopPanelV2.tsx](../../app/game/BiomaskWorkshopPanelV2.tsx) utilise
les conventions de l’atelier de prothèses existant : fond sombre, diagnostic
lisible, coût visible avant action et résultat confirmé par la campagne.
Les états ne reposent pas uniquement sur une couleur ; ils ont un libellé et
un motif de refus. Les pièces peuvent être parcourues au clavier. Le panneau
se replie en une colonne sur petit écran.

[BiomaskWorkshopPreviewV2.tsx](../../app/game/BiomaskWorkshopPreviewV2.tsx)
résout le vrai catalogue et affiche un recadrage statique de la source du
modèle, avec les marques de condition du rendu V1. Il ne charge pas le
compositeur complet du chasseur et n’entretient pas de boucle d’animation.
Les sources d’image ne sont pas retouchées.

Cet aperçu est explicitement une **vue du modèle enregistré**. Il ne reproduit
pas la pose du chasseur, son éclairage de scène, l’ensemble de ses peintures ou
sa personnalisation finale. Pour une pièce perdue, l’image représente le
modèle consigné et le texte indique que l’équipement est absent. Une source
inconnue ou indisponible est signalée ; aucune image d’un autre masque ne la
remplace.

La V2 n’ajoute pas de nouvel enregistrement sonore ni de nouvelle animation
d’artisan. La scène de dépose, la reprise au sol et les raccords du masque
restent le périmètre de la V1. La vérification de cet atelier ne certifie pas
une fidélité cinématographique 1:1.

## Vérification navigateur de l’atelier

La fixture
[biomask-workshop-v2.fixture.tsx](../../tests/browser/biomask-workshop-v2.fixture.tsx)
monte le **panneau de production** avec les vrais réducteurs de cycle physique,
de campagne et d’atelier, les résolveurs de présence et le writer original de
sauvegarde. Le stockage est isolé sous une clé de QA. Les fonds initiaux,
les événements de chasse préalables et les observations de station sont des
données de scénario déclarées dans la fixture.

Exécution finale du 10 décembre 2026 : **25 contrôles réussis, 9 captures,
4 sources d’image originales, 727 fichiers sources empreintés**, aucune erreur
JavaScript, aucune ressource manquante et aucune modification de source durant
l’exécution. Le rapport contient les empreintes des captures, des ressources
et des fichiers impliqués.

| Groupe | Vérifications effectuées |
| --- | --- |
| Accès | Diagnostic distant, refus loin du poste, accès réel au vaisseau et à la forge, refus du point obstrué, propriétaire de position étranger |
| Disponibilité du contexte | Mauvais propriétaire, registre étranger, pause, chasse suspendue, accès révoqué |
| Transaction | Prix exact, fonds insuffisants, double clic sans double débit, reconstitution sans réparation implicite, coque brisée réparée |
| Sauvegarde | Échec de quota sans mutation confirmée, deux rechargements complets conservant états, solde et dernier reçu |
| Autres pièces | Changement d’examen sans équiper ni payer, état de la quatrième pièce inchangé, rang et honneur inchangés |
| Interface | Message de pièce non enregistrée, activation clavier, viewport mobile de 390 pixels sans débordement horizontal |

Le scénario utilise Jungle Hunter à 55, Wolf à 0 récupéré, Feral perdu à 32
et City Hunter à 40. À partir de 30 marques, les opérations confirmées coûtent
5, 10, 6 puis 7 marques. Le solde final vaut 2 ; City Hunter reste à 40, sa
réparation de 6 marques étant refusée pour manque de fonds. Aucun bouton de
crédit gratuit n’est fourni par le panneau.

La séquence contrôle réellement les callbacks du panneau, les devis,
les mutations et les écritures. Elle ne constitue pas un parcours joué dans
`GameClient` entre le pont, la chasse et la forge, ni un essai du détecteur
d’impacts en combat. Le bundling esbuild ne qualifie pas le routage, le rendu
serveur ou l’hydratation d’un build Next de production. Les tests de système
et de raccord de chasse restent des vérifications séparées.

### Preuves consultables

- [Rapport complet](../../production/biomask-lifecycle-v2/workshop-browser/verification.json).
- [Devis de réparation](../../production/biomask-lifecycle-v2/workshop-browser/02-confirmable-repair.png).
- [Échec de confirmation de sauvegarde](../../production/biomask-lifecycle-v2/workshop-browser/03-write-refused.png).
- [Coque brisée conservée](../../production/biomask-lifecycle-v2/workshop-browser/05-broken-shell.png).
- [Modèle perdu et devis de reconstitution](../../production/biomask-lifecycle-v2/workshop-browser/06-unavailable-model.png).
- [Pièce à nouveau disponible, toujours endommagée](../../production/biomask-lifecycle-v2/workshop-browser/07-available-still-damaged.png).
- [Interface sur mobile](../../production/biomask-lifecycle-v2/workshop-browser/09-mobile-workshop.png).

Pour reproduire la vérification à la racine du dépôt :

```bash
node scripts/qa-biomask-workshop-v2.mjs
```

Le script sert les ressources publiques originales identifiées dans `HEAD`,
contrôle leurs empreintes, refuse les ressources absentes et bloque les
requêtes externes du navigateur. La sortie peut être déplacée avec
`BIOMASK_WORKSHOP_QA_OUTPUT`. Le script utilise le Chromium disponible dans
l’environnement de QA ; le chemin peut être fourni par `CHROMIUM_EXECUTABLE`.

### Relecture culturelle de cette création

1. **Référence et choix local** : la variante visuelle vient du catalogue ; la
   comptabilité, les prix et la reconstitution sont des règles de cette campagne.
2. **Point de vue** : l’établi connaît l’état confirmé au retour et le modèle
   enregistré ; il ne prétend pas observer à distance l’objet resté au sol.
3. **Décision** : le joueur choisit quelle pièce préparer et confirme un coût
   explicite à un poste accessible.
4. **Présentation** : la coque et son état restent reconnaissables ; aucun
   cérémonial, geste d’artisan ou son de franchise n’est revendiqué sans création
   correspondante.
5. **Conséquence** : dégâts, perte et dépense persistent. L’entretien n’ajoute
   pas de sanction d’honneur, de changement de rang ou de coutume universelle
   inventée pour les Yautja.
