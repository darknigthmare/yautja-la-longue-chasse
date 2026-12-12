# Biomask V3 — résultats et limites de vérification

Date : **10 décembre 2026**. Suite de la PR **#319**, à partir de
`338ffbe9115c41ee667c5ebb62f08b7e0ca78757`.

Cette tranche raccorde le cycle physique V1/V2 aux impacts humains de The Isles,
à la présentation des pairs et à deux parcours spécialisés de campagne. Elle
contient le code et les preuves de fonctionnement ciblées. **La validation est
partielle : les gates TypeScript et les analyses complètes des deux gros hôtes
n’ont pas abouti dans cet environnement. Aucun build global ni déploiement
réussi de cette révision n’est attesté ici.**

## Ce qui change en jeu

- **Impact réel sur le masque :** les tirs humains de People, Free et Reverse
  déterminent un rayon, sa première intersection corporelle et la couverture
  traversée. Une surface antérieure de tête peut user la coque portée. Le dos du
  crâne, le torse, les jambes, les compagnons et les attaques non localisées ne
  deviennent pas des dégâts de masque. Les règles de défense communes restent
  appliquées avant l’usure.
- **Casse et geste physique :** une intégrité nulle éteint les capteurs et
  déclenche le retrait d’urgence. Le tir déclencheur ne réinterrompt pas ce
  même geste dans le bilan de santé du tick. Un autre impact peut encore
  l’interrompre. La pièce récupérée garde son identité et ses dommages.
- **Présence réseau :** l’observateur reçoit la pièce exacte, son intégrité,
  sa position au sol et les étapes confirmées du geste. L’interpolation reste
  dans un même segment reçu ; une coupure réseau ne termine pas le geste.
  La pause du propriétaire fige sa pièce et le départ du pair libère ses ressources.
- **Objet au sol distinct :** une petite toile privée réutilise les assets du
  propriétaire sans faire avancer le corps, le visage, la voix ou les optiques.
  Le budget conserve neuf peintres de corps — sept pairs et deux compagnons —
  et au plus huit copies de pièces au sol, dont la pièce locale.
- **Sorties des Isles :** une écriture est confirmée par relecture exacte.
  Quota, écriture perdue ou relecture impossible gardent les changements à
  réessayer. Quitter ou rejouer attend la confirmation, sauf choix explicite
  de sortir sans enregistrer. Ce choix ne déclenche pas une écriture tardive
  au démontage de la scène. G reste disponible pour une autre interaction si
  la récupération du masque est refusée.
- **Capture et abordage de route :** le départ, les checkpoints et le retour
  conservent le même contrat de campagne. Le masque et l’archive de la scène
  partagent la transaction du propriétaire. Une ancienne archive contradictoire
  est conservée et refusée avant le montage de la capture ; elle n’est pas
  transformée automatiquement en masque neuf.

La [description du périmètre](../../docs/gameplay/biomask-contact-reseau-v3.md)
renvoie aux dossiers [contacts](../../docs/gameplay/isles-biomask-contacts-v3.md),
[réseau](../../docs/gameplay/isles-biomask-network-v3.md) et
[hôtes spécialisés](../../docs/gameplay/biomask-specialized-hosts-v3.md).

## Tests comportementaux exécutés

| Ensemble | Résultat final | Preuve et portée |
| --- | ---: | --- |
| Producteurs et contacts, six fichiers | **111/111** | [Journal](isles/contact-digests/regression.log), [manifeste](isles/contact-digests/verification.json). Inclut les 17 nouveaux cas géométriques. |
| Combat du masque, profil et commandes réelles du host, deux fichiers | **26/26** | [Journal](logs/root-tests.log), [commande et empreintes](logs/root-tests.json). Inclut la salve mortelle, le second impact du tick, les deux cas G, les pannes de stockage et la sortie sans écriture. |
| Protocole biomask, deux clients WebSocket et deux clients Realtime de production | **9/9** | [Journal](logs/network-tests.log), [métadonnées](logs/network-tests.json), [observations du salon](network/ws-observations.json). |
| Pool de rendu natif | **4/4** | [Journal](logs/native-pool-tests.log), [métadonnées](logs/native-pool-tests.json). Arrivées, départs, échecs de décodage et neuf places de corps. |
| Capture/abordage spécialisés et cinq suites de compatibilité | **89/89** | [Rapport](specialized-hosts/verification.json) : 19 nouveaux contrôles spécialisés, puis 15 + 20 + 13 + 7 + 15 contrôles existants. |

Ces **239 cas distincts sur 16 fichiers** ont passé dans des invocations ciblées
séparées. Aucun de ces résultats finaux ne comporte de test ignoré ou annulé.
Ce total ne représente pas une exécution de toute la suite du dépôt.

Le premier test de règlement V15 de mort native effaçait l’archive avec le seul
patch de route. Le writer V3 a refusé cette écriture incomplète. Le
[journal initial](specialized-hosts/compat-boarding-settlement-initial-failure.log)
est conservé. La fixture utilise maintenant le vrai règlement du biomask,
comme GameClient, conserve l’assertion de refus du patch incomplet, puis vérifie
l’écriture atomique complète avec les mêmes assertions d’équipage et de
prisonnier. Le [fichier final](specialized-hosts/compat-boarding-settlement-final.log)
passe 15/15 sans modification du writer pour contourner ce refus.

Deux preuves antérieures sont volontairement hors de ces 239 cas : les
**12 tests capture/codec** avec 528 profils ouverts, conservés dans le
[rapport spécialisé](specialized-hosts/verification.json), et une passe initiale
de **80 tests réseau associés** observée dans la sortie d’outil, sans journal
fichier conservé. Les 9 + 4 contrôles finaux ci-dessus couvrent les dernières
modifications du réseau et du pool.

## Replays comparés à la base V2

L’[audit déterministe](isles/contact-digests/comparison.json) rejoue quatre
cartes avec les graines 3, 77 et 2026, soit **12 scénarios**, chacun sur
4 800 pas de 0,05 seconde. Il reproduit la base épinglée et deux exécutions
courantes identiques. Six digests sont inchangés et six changent avec la
résolution spatiale du tir. Leur premier écart concerne seulement la santé
du chasseur ; le générateur et les cadences humaines sont identiques à cet
instant. Les anciennes et nouvelles valeurs sont conservées. Ces douze
scénarios ne sont pas ajoutés au nombre de tests.

## Rendu natif et réseau dans Chromium

La [synthèse](network-browser/verification.json) réunit **dix contrôles** :
neuf contrôles fonctionnels entre un propriétaire Node utilisant le véritable
client et adaptateur Isles, et un observateur dans `IslesModeV1` sous Chromium ;
puis une sonde native isolée. Les positions et impacts du propriétaire sont
des entrées QA déclarées. Cette recette ne constitue pas une preuve de combat
ennemi joué ni de déplacement physique complet.

| Recette | Statut brut conservé | Ce qui a été observé |
| --- | --- | --- |
| [Cycle navigateur/Node](network-browser/cycle/verification.json) | **FAIL**, code 1 | Les neuf contrôles fonctionnels passent. Une assertion supplémentaire sur le rendu optique suivant utilisait des lectures Canvas asymétriques et a échoué. Sept captures conservées. |
| [Sonde native isolée](network-browser/native-copy/verification.json) | **PASS**, code 0 | Lectures symétriques : mêmes pixels du corps et des optiques avant/après, intensité de 0,28 conservée, rendu suivant identique au témoin, zéro pixel différent et delta maximal nul. Deux captures conservées. |
| [Deux interfaces Chromium](network-browser/two-ui-partial/verification.json) | **FAIL**, partiel | Deux contrôles passés avant `Target crashed`. Une capture conservée ; une autre a été perdue lors d’une saturation de disque et reste signalée dans le [journal de conservation](network-browser/two-ui-partial/artifact-preservation.json). |

Les **971 sources produit** de chacun des deux premiers rapports correspondent
aux fichiers livrés, y compris le dernier correctif de G. Seuls le runner et
sa fixture de diagnostic ont changé entre les recettes. Le
[contrôle des empreintes](network-browser/current-product-sources.json) reste
joint. Le correctif du contrôle de pixels n’a nécessité aucune modification
supposée du moteur.

**Dix fichiers PNG, huit empreintes distinctes**, sont réellement conservés.
Le masque original et sa copie distante en palette naturelle ont la même
empreinte ; la pièce cassée présente des dommages différents. Les ressources
sont les octets natifs du dépôt, sans image de remplacement. La vérification
conserve 112 assets visuels uniques et 29 ressources audio référencées ; elle
ne certifie pas la lecture d’un enregistrement de film.

Captures consultables : [deux chasseurs](network-browser/cycle/01-observer-two-native-hunters.png),
[déconnexion](network-browser/cycle/02-native-disconnected.png),
[pièce intacte au sol](network-browser/cycle/03-exact-remote-ground-mask.png),
[pièce cassée au sol](network-browser/cycle/08-broken-remote-ground-mask.png).

Le statut combiné `PASS_WITH_LIMITATIONS` qualifie ces observations. Il ne
transforme pas les rapports bruts échoués en exécutions réussies.

## Parcours de combat Free non validé dans le navigateur

La recette `scripts/qa-isles-biomask-combat-v3.mjs` prépare un vrai PNJ de Free
et son tir déterministe. Son [rapport final](isles/combat/verification.json)
reste **FAIL avec zéro contrôle validé** : le renderer s’est arrêté avant le
parcours. Les [diagnostics](isles/combat/diagnostics) conservent les tentatives
de compilation, d’initialisation et de rendu, sans capture substituée.

Les tirs du moteur Free et les callbacks réels sont exécutés avec succès par
les tests Node de contacts/combat. Cette réussite n’est pas présentée comme
une validation graphique, de fluidité ou de parcours complet dans Chromium.

## Analyse statique et build

Le [lint standard des fichiers plus petits](logs/small-eslint.json) et le
[lint spécialisé](specialized-hosts/verification.json) couvrent **42 fichiers
distincts**, sans erreur ni avertissement. Le contrôle séparé d’ordre et de
dépendances des hooks de GameClient passe également.

Les tentatives finales suivantes ont été arrêtées avec le **code 137, sans
diagnostic**. Les métadonnées conservent leur commande, plafond mémoire,
empreintes et statut `FAIL` ; un journal vide ne signifie pas une réussite.

- [Lint complet de IslesModeV1](logs/isles-eslint.json).
- [Lint complet de HuntCanvas](logs/hunt-eslint.json).
- [Règles de hooks isolées des deux hôtes](logs/runtime-hooks.json).
- [TypeScript du graphe runtime V3](logs/runtime-typescript.json).
- [TypeScript plus restreint des modèles V3](logs/models-typescript.json).

Ces arrêts se produisent dans l’environnement de validation soumis à une
forte pression mémoire. Ils ne donnent pas de diagnostic de code, mais ils
laissent ces gates **non validées**. Le lint Next/React complet de GameClient,
un build Next global et un déploiement de cette révision ne sont pas attestés.
Les réussites TypeScript V2 restent historiques et ne remplacent pas une
vérification V3. Le contrôle des espaces du diff passe pour les sources et
les documents. Les journaux bruts sont exclus de ce seul contrôle de format :
leurs espaces finaux originaux restent conservés avec leurs empreintes.

## Limites fonctionnelles et artistiques

La tête debout utilise une enveloppe enregistrée au rig natif, pas une surface
exacte pour chaque masque et morphologie. Saut, nage et escalade sans volume
de tête enregistré restent des contacts corporels non localisés. La
probabilité de touche peut évoluer avec la dispersion spatiale. Les morsures,
pièges et dégâts de boss sans émission localisée ne sont pas convertis en
impacts de masque. Les objets déposés n’ont pas de collision projectile propre.

Le profil classique conserve ses raccords et son souffle ; Feral ne reçoit
pas automatiquement de durites. Durées, seuils et sons synthétiques restent
des adaptations de gameplay. Cette tranche réutilise les assets existants et
ne fournit pas une nouvelle planche de sprites pour chaque masque ni une
validation cinématographique image et son 1:1.

Le canal réseau est une présentation du propriétaire, sans transfert,
réparation ou commande de progression d’un autre joueur. Le transport
Realtime conserve son modèle coopératif existant ; aucun serveur de combat
autoritaire ou déploiement Supabase externe n’est certifié. Aucun nouveau son
de biomask distant ni benchmark d’appareil cible n’est livré ici.

La continuité spécialisée couvre la capture V2 et l’abordage natif d’attaque
d’un contact de route. Les autres hôtes restent hors de ce raccord. Les Isles
gardent leur registre indépendant, sans nouvel atelier lié à la campagne.
Les anciennes archives contradictoires sont conservées ; leur réconciliation
automatique reste à traiter. Les sorties contrôlées sont protégées, mais une
fermeture externe du navigateur ou un arrêt du processus ne garantit pas une
écriture durable.

Les dossiers [V1](../biomask-lifecycle-v1/verification.json) et
[V2](../biomask-lifecycle-v2/README.md) restent inchangés. Le
[rapport JSON global](verification.json) rassemble les états, totaux,
empreintes et liens de preuve de cette tranche. L’état de publication et les
contrôles distants courants sont indiqués dans la PR #319.
