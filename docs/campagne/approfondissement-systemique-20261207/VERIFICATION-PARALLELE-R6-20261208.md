# Vérification documentaire — passe parallèle R6

**8 décembre 2026 · SYS-01, SYS-04, SYS-08 et SYS-19 · Conception vérifiée, gameplay non exécuté.**

Parent documentaire : **8b8362a0464cfb83f1721b5906069a2a9aab630c**, livraison R5 dans la [PR #288](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/288). Les sources de jeu inspectées restent celles de **e8ef3b1fafe230ccb0c249ba14b1bea229cba762**. La [PR #286](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/286), qui rassemble R1–R3, est déjà fusionnée ; son merge sur main est **cf62986a1df20a0cca1f86b888f4e3b0ddc1cc1c**. Les statuts de fusion et les révisions d’audit restent distincts.

Ce relevé accompagne le [lot commun R6](LOT-PARALLELE-SYS01-SYS04-SYS08-SYS19-R6-20261208.md). Le [résultat structuré](VERIFICATION-PARALLELE-R6-20261208.json) expose les comptes et les empreintes des **27 fichiers de contenu** ; les deux rapports sont exclus de leurs propres empreintes.

## Résultat et portée

| Ensemble | Contrôle effectué | Résultat documentaire |
| --- | --- | --- |
| Recettes R6 | Schéma, titres, champs, préconditions/actions/attendus/invariants, priorités et IDs | **56 recettes** : 12 pour chacun des quatre systèmes et 8 communes ; toutes non exécutées. |
| Recettes cumulées | IDs R1–R6 distincts et statuts antérieurs conservés | **266 recettes déclaratives**, sans promotion en preuve de gameplay. |
| Chasses SYS-01 | Identité, connaissance, état vital, capture située, prélèvement, retour et règlement | **4 chasses, 56 états, 169 transitions et 13 terminaux**. Arrivée réelle et reprise terminale distinguées. |
| Relations SYS-04 | Recrutement, engagements, présence, consentement, absence, captivité et relève | **4 relations, 61 états, 98 transitions et 16 terminaux**. Les contrats de loyauté déjà livrés restent reconnus. |
| Assemblages SYS-08 | Acquisition, garde, montage, ressources, engagement, réparation et réception | **4 assemblages, 54 états, 79 transitions et 13 terminaux**. Modèles, exemplaires, pièces, coûts et modes gardent leurs contrats. |
| Opérations SYS-19 | Approche, permissions, équipage, objectifs, sortie physique et persistance | **4 opérations, 65 états, 198 transitions et 16 terminaux**. Livraison de coque et retour ou perte du remorqueur sont séparés. |
| Liaisons aux sources | Chemins suivis, symboles présents dans le parent et limites déclarées | **77 références, 66 couples fichier/symbole distincts sur 33 fichiers source**. |
| Production R6 | Comparaison des CSV aux cinq colonnes des tableaux des quatre chapitres | **48 tâches** uniques, avec priorité, dépendances et acceptation ; toutes à implémenter. |
| Production cumulée | Reprise exacte des 180 lignes antérieures puis ajout des 48 lignes R6 | **228 tâches**, **510 dépendances nommées** après développement des plages ; aucun cycle de tâches. |
| Couverture | IDs, fiches, références, suites et limites d’audit | **19 dossiers approfondis sur 19** : trois par passe R1–R5, puis quatre R6 ; aucun taux d’achèvement runtime déduit. |
| Bible principale | Retrait en mémoire du seul nouveau paragraphe R6 puis comparaison binaire au parent | Texte antérieur identique ; missions, décisions et programmes historiques conservés. |
| Livrables propres à R1–R5 | Comparaison binaire avec le parent | **75 fichiers antérieurs inchangés** : 11 R1, puis 16 pour chacune des passes R2 à R5, rapports compris. |
| Liens et chemins | Nouveaux liens des fichiers modifiés et totalité des liens des nouveaux documents, références Markdown incluses | Cibles locales résolues dans l’arbre Git ; fichiers et dossiers hors du checkout partiel pris en compte. Comptes exacts dans le résultat structuré. |
| Périmètre et espaces | Diff de campagne, fichiers attendus et contrôle des espaces | **29 fichiers R6**, dont 19 nouveaux et 10 index/fiches existants ; aucun fichier de runtime ou asset modifié. |

Les catalogues réunissent **236 états de conception, 544 transitions et 58 terminaux**. Tous les états sont accessibles depuis leur entrée ; chaque état peut rejoindre un terminal ; les terminaux n’ont pas de sortie. Cela valide une structure logique. La vérité d’une garde, la qualité d’une animation, la franchissabilité d’un passage et la résistance aux interruptions doivent encore être constatées dans les futures tranches de code.

Les quatre chapitres et le lot commun représentent **18 914 mots selon découpage par espaces**. Chaque chapitre décrit quatre parcours originaux en six phases : seize pour R6, soixante-seize sur les six passes. Ces situations ne sont pas ajoutées au compte des missions historiques. Les **68 missions, L-01 à L-10, les 40 quêtes biomask et le programme des arcs de loyauté** restent conservés.

## Méthode de contrôle

1. Charger les quatre catalogues et les cinq recueils de recettes. Contrôler version, statuts, identifiants, champs non vides et provenance originale. Le dixième JSON R6 contient ce relevé machine.
2. Parcourir chaque graphe depuis son entrée. Vérifier destinations, accessibilité, chemin vers une issue et absence de sortie des terminaux ; relire séparément les conditions matérielles de ces transitions.
3. Contrôler les contrats propres à chaque catalogue : proie/prélèvement/retour ; recrutement/engagement/consentement ; possession/compatibilité/combat ; entrée/objectifs/sortie/persistance.
4. Retrouver les symboles dans les fichiers du parent. Les lectures des appelants distinguent calcul, admission, consommation, écriture confirmée, affichage et passage physique. La présence d’un symbole ne constitue pas un test de comportement.
5. Comparer les tableaux des chapitres aux CSV ; conserver les 180 lignes antérieures et développer les plages de dépendances avant recherche de cycles. Le cumul CSV conserve en plus le fichier R5 complet comme préfixe exact, en-tête compris.
6. Résoudre les liens directs et les définitions de références Markdown contre l’arbre du dépôt. Les liens historiques non modifiés restent hors de cette recertification.
7. Comparer la bible hors nouveau paragraphe, puis les 75 livrables antérieurs. Contrôler le périmètre exact, les espaces Git et les empreintes avant publication. Les espaces historiques de la bible restent conservés avec ses autres octets.
8. Relire les raccords entre les quatre domaines. Un graphe accessible ne suffit pas lorsqu’une transition attribue trop tôt présence, droit, propriété ou clôture.

Les contrôles ont d’abord admis uniquement les deux rapports encore à écrire, puis ont été relancés avec tous les fichiers présents. Le manifeste final ne conserve aucune cible manquante. Les deux rapports sont exclus de leur propre empreinte afin d’éviter une définition récursive ; tous les autres fichiers modifiés sont hachés.

## Relecture croisée et corrections intégrées

Les quatre auteurs ont relu un autre domaine ; le lot commun et ses huit recettes ont également été confrontés aux contrats observés. Les corrections suivantes sont présentes dans les chapitres, catalogues ou recettes concernés.

- **Arrivée du chasseur :** l’acceptation du départ ne crédite plus à elle seule une présence sur le terrain. L’admission du parcours exige l’arrivée native confirmée. L’état de retour décrit le rassemblement et l’approche en cours ; l’embarquement reste à accomplir.
- **Terminal déjà durable :** la reprise reconnaît propriétaire, identité de l’opération et reçu terminal lisible sans exiger la reconstruction d’une ancienne scène désormais incompatible. Les phases physiques conservent leurs conditions de compatibilité.
- **Perte du remorqueur après livraison :** l’opération possède une attente de règlement puis une clôture partielle propres au service. La coque reçue reste livrée, les états individuels sont conservés et les obligations de secours demeurent attribuées ; aucun décès collectif ou second gain n’est déduit.
- **Portée du mot captured :** le résultat spatial de `shipBoardingV1`, l’autorité d’acquisition V89 et la capture vivante de Réserve sont distingués. Le même libellé ne crée ni titre, ni captif, ni recrutement.
- **Coûts des gestes :** activation acceptée du filet, réussite effective du geste Wolf, consommation des tirs et gestes confirmés de prélèvement restent des points d’engagement distincts. Aucune règle uniforme ne rembourse ou débite toutes les actions.
- **Compagnon manquant :** l’option native d’extraire sans lui exige sa situation et le point de départ réel. Affectation, disponibilité, présence, captivité et décès ne deviennent pas des synonymes.
- **Garde avant retrait d’archive :** le futur raccord conserve personnes et biens recevables avant de retirer le checkpoint natif. Une perte pendant un trajet ultérieur ne rejoue pas le règlement du contact spatial.
- **Pickup et restitution :** le futur raccord persistant conserve ensemble l’indisponibilité du pickup et sa restitution proposée jusqu’au reçu ; il ne combine pas une ancienne source disponible et un crédit nouveau.
- **Garanties de sauvegarde :** debrief visible du socle, résultat en attente, gel Réserve V2 et archive offensive V14 restent attribués à leurs vrais propriétaires. Un callback Canvas ou un normaliseur isolé n’obtient aucune garantie universelle par analogie.

## Sources voisines et frontières préservées

Les lectures détaillées sont référencées dans les quatre chapitres et dans le lot commun. Les révisions ci-dessous étaient **ouvertes et non fusionnées au relevé initial R6**. Leurs tests et comptes de réussite ne sont pas repris comme résultats de cette passe.

| Chantier | Révision lue ou observée | Frontière conservée |
| --- | --- | --- |
| [#268, armes](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/268) | bf2f02d3065eff26a3b18f3d08935a9fa339530e | Contacts et supports réels, modèles et pièces ; récupération de sécurité du disque conservée, aucun statut canonique ou artistique général déduit. |
| [#270, abordage](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) | 1b3e33bdbf5eb41005ea03489dae8cef4325253b | Rapports V13/V14 : combat, portage partagé, soins, sortie et archive. Offensive, défense et hôtes historiques gardent leurs garanties propres. |
| [#269, mentor et écosystème](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269) | 9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4 | Le cas V25 suspend sa validation pendant l’opération spatiale sans créer une interdiction générale de lancer celle-ci. |
| [#284, loyauté](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/284) | 83f9fdc2942f3b44ffd5a0e81fd0e04698851519 | Contrats déjà raccordés, récompenses et préflight commun ; quatre exemples R6 ne remplacent pas les programmes individuels. |
| [#285, soins et embarquement](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285) | d9ec4fa3a23149bab47498bc272b4db9bdbc8b55 | Prestations V28 distinctes, préparation V29 vers les commandes réelles d’amarrage ; un soin ne donne pas une alcôve ou un embarquement gratuit. |
| [#279, équipement d’Acolyte](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/279) | 88ca2a3e0a5b97cfd90353a9450bde44624602d1 | Propriétaire individuel, sortie réelle, usure V25 et réparation physique ; pas de prêt universel ni de soin du porteur. |
| [#282, biomasks](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/282) | ed96b2ab1039013e0119c39b58b4b91dc519e3d2 | Identité, source, teinte, peinture et fichier distincts ; manquants et qualification humaine conservés. |
| [#287, soutiens et Wolf](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/287) | 069056e2215eb1cc529bd4b9c7820bfde98aa6d5 | Stock, départ, geste réussi et reliquat natifs ; rencontre stable distincte du bail navigateur. |
| [#289, Réserves](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/289) | 2f659024b833d994e42acabacdb21b84a876d1d2 | Capture vivante, géométrie hybride, groupe et rappel déjà présents sur la branche ; V1/V2 conservés, pas de capture universelle ou de preuve sur tout GameClient. |
| [#278, service H](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278) | 2401e5deb66362e79923b4b6aa7dbf9cf13c3cbc | Nouvelle expédition après E, coque d’intégrité strictement positive, retour du cotre vide ; pas de remorquage, autre passager, fret ou réparation. |

La couverture R6 conserve quatorze lignes antérieures inchangées. Les quatre nouveaux dossiers sont actualisés ; SYS-02 conserve sa photographie R5 E/F2 et ajoute séparément l’observation H. Le rapport H ne réécrit pas les garanties historiques de R5. Les constats de description de PR, comme ceux de #267 sur les visions, restent identifiés comme tels dans SYS-01 ; ils ne sont pas présentés comme une nouvelle inspection de rendu.

Le [guide Game Feel épinglé par le projet](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md) a été lu : les signaux suivent des événements confirmés, demeurent proportionnés et lisibles en options réduites, et la caméra ne déplace pas le corps physique. Les paramètres d’exemple ne sont pas importés comme mesures du jeu. Aucun art n’a été généré ou requalifié.

Les empreintes antérieures restent historiques à leurs livraisons : [R1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d62f7e942cdbf695aafebe0526e5c1bb21a0d176/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R1-20261208.json), [R2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/91fa937784f99a37d298c9b671c59ba928612d41/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R2-20261208.json), [R3](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/1ff90dd377cb79971ffde64bb93fb046b233b470/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R3-20261208.json), [R4](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a4abe6f8e983165910d9eb31dac3daa72a7742df/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R4-20261208.json) et [R5](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/8b8362a0464cfb83f1721b5906069a2a9aab630c/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R5-20261208.json). Les index recevant des liens R6 ne correspondent plus à leurs anciennes empreintes ; les rapports antérieurs ne sont pas réécrits.

**Aucun test runtime, build, parcours navigateur, mesure de performance ou examen artistique exécuté pour cette passe documentaire. Aucun sprite, animation ou son nouveau produit.** Les parcours, adaptateurs et comportements proposés par R6 restent à implémenter et à qualifier dans les PR de code correspondantes.
