# SPEE V10.8 — Plan de validation en jeu

**65 scénarios préparés, aucun exécuté pour SPEE.** Les 150 critères des annexes V9.1 à V10.0 et les 45 contrôles de non-régression, de diagnostic et de lancement ont chacun au moins un scénario associé. Ils restent ouverts. La [référence historique](SPEE_Baseline_Historique.md) décrit séparément les contrôles déjà effectués sur le jeu existant.

Le [registre des scénarios](scenarios.csv) contient les mêmes 65 fiches en UTF-8. La colonne `criteres` contient uniquement les identifiants V9.1 à V10.0, séparés par des espaces. La dernière section du présent guide fournit les correspondances complémentaires V8.7, V8.8 et V9.0. Plusieurs essais peuvent être nécessaires pour un même critère.

## Premier passage à préparer

1. **Référence et isolation.** Relever les révisions et exécuter QA-001 à QA-006, QA-008 à QA-010 et QA-012. Réserver QA-007 au lot d’import autorisé sur copie. Ne jamais utiliser un profil réel. Rejouer QA-011 après chaque extension concernée.
2. **P0 sans combat.** Jouer QA-013 à QA-020 en continu puis avec reprises. Inclure le masque et le camouflage de QA-026 à QA-035 pour le profil Jungle Hunter disponible. Vérifier la protection des personnes et la clôture du rapport avec QA-061 à QA-063. Les gabarits et références absents restent ouverts séparément.
3. **Preuves.** Rejouer QA-022 à QA-024 par appareil. Terminer chaque lot par QA-025. Les essais de combat de QA-023 et les autres variantes visuelles de QA-024 sont distincts du passage P0.
4. **Extensions.** Réserver QA-021 au lot d’événements. Appliquer QA-036 à QA-060 puis QA-064 et QA-065 selon les modules disponibles. P1 couvre en priorité la rencontre admissible, le dépôt, le compagnon V56, les soins et la reconnaissance. Montures, variantes et audiences détaillées peuvent venir ensuite selon V10.0.

### Trajet et points de reprise

La formulation « Clan Ship V21/V22 » des annexes antérieures demande une vérification d’identité. Pour cet essai, le navire de clan `avp-clan-mothership` sert de port d’attache. L’appareil personnel identifié et autorisé assure le trajet. Confirmer ce choix et le quai en D01. Si le pilote, la coque ou les accès ne sont pas établis, consigner le blocage. Les huit espaces personnels et les neuf salles du clan gardent leurs propres repères.

| Frontière | État à conserver avant et après | Contre-essai |
|---|---|---|
| Clan Ship → appareil | Quai, propriétaire, coque personnelle, manifeste et position du pilote | Tentative depuis le mauvais quai |
| Siège → vol | Occupant, état des attaches et autorité de pilotage | Départ avant désamarrage |
| Orbite → atmosphère | Corps, référentiel, pose, vitesse et énergie | Déplacement d’origine pendant la reprise |
| Approche → sol | Monde, tuile, support, train et pose de la coque | Visuel prêt avant collision |
| Sas → terrain | Pression, état du sas, avatar et inventaire | Fermeture pendant l’égalisation |
| Sol → branche → bâtiment | Appui, perspective, équipement et temps de simulation | Changement de détail sur l’appui |
| Observation → renoncement | Indice daté, source, niveau de certitude et identité observée | Perte de ligne de vue |
| Terrain → même appareil | Coque, porte, équipement et soute | Seconde coque de même modèle |
| Décollage → orbite → quai initial | Pilote, position du navire de clan, quai et manifeste | Double demande d’amarrage |
| Rapport → retour au menu | Identifiant du rapport, effets autorisés et révision SPEE | Accusé perdu puis second envoi |

Créer un point de reprise de chaque côté de **chaque flèche**. Comparer à l’exécution continue à tick égal. En cas d’arrêt au milieu d’un transfert, accepter uniquement le dernier état validé dans sa totalité. Le nouvel état doit être intégralement présent une fois sa validation enregistrée. Conserver les écarts d’arrondi avec leurs unités. Un changement d’identité, une disparition ou un double crédit constituent un échec.

**Repère de Verdant.** Indiquer le mode, la carte, sa version, sa graine et ses unités sur chaque preuve. Verdant libre (`isles-verdant-free-v1`, graine 20261128), la carte inversée (`isles-verdant-reverse-v1`, graine 7) et l’île 9 de l’archipel sont distincts. Dans l’archipel, le point 9.1 sert de contrôle local à x = 32 052 m et z = 43 216 m. Il ne donne ni l’altitude ni une aire d’atterrissage validée. En l’absence d’ancrage terrestre approuvé, les essais locaux restent possibles et le raccord orbital reste à confirmer.

## Protocole commun

- **Préparer le témoin.** Épingler les révisions du jeu et de Base, le verrou de dépendances, la version de Node, les options et les fichiers de test. Utiliser des copies de travail jetables. Relever les scripts actifs dans `package.json`, notamment `qa:release`, `qa:production`, `qa:desktop`, `qa:pit:v34`, `qa:menu-controls:v94`, `test:space:v14` et `test:space-map:v14`. Consigner les dépendances manquantes. Toute génération de fichiers reste isolée.
- **Protéger la sauvegarde.** Mesurer les octets après l’arrêt normal du moteur historique, avant SPEE, puis après SPEE et avant toute réouverture historique. Inclure notamment `yautja-long-hunt.save` et `yautja.isles.profile.v1`. Une nouvelle session historique peut écrire légitimement. Comparer alors son comportement à celui du témoin.
- **Mesurer sur matériel.** Consigner modèle, système, navigateur, GPU, alimentation, résolution, fréquence d’écran, qualité, nombre d’acteurs et durée par segment. Réinitialiser le cache des ressources pour chaque essai à froid. Rejouer le même trajet sans purge pour chaque essai à chaud. Séparer chargement, jeu et reprise. Trier les temps de trame en millisecondes par essai et prendre les rangs arrondis au supérieur pour p50, p95 et p99. Conserver les traces même en cas d’échec. Les cibles exploratoires de 60 images/s sur PC et 30 sur mobile représentent environ 16,7 et 33,3 ms par image. Aucun seuil d’acceptation statistique n’est fixé ici.
- **Documenter le rendu.** Associer aux fichiers réels le moteur, le point de vue, la pose, le champ de vision, la distance, la lumière, l’échelle, le temps actif, la graine et les empreintes des modèles. Séparer les vues orthographiques de contrôle, le rendu réellement joué en première et troisième personne et les illustrations. Comparer les contacts à vitesse normale puis au ralenti, y compris les décalages audio. Distinguer une source, une adaptation et une zone inconnue. Aucune certification 1:1 sans références comparables et revue humaine.
- **Isoler les diagnostics.** Pour éprouver la proposition V8.8 à 2 Hz et 600 valeurs par métrique, dépasser cinq minutes de temps actif et confirmer le remplacement des plus anciens points. Si la configuration change, recalculer la durée. Comparer à une session sans instrumentation. Une mesure non prise en charge demeure indisponible.

### Fiche de résultat à produire par exécution

| Rubrique | Valeurs à conserver |
|---|---|
| Identification | Scénario, variante, essai, date, révisions, environnement, graine et version du profil fictif |
| Déroulement | Préparation effective, entrées ordonnées, point de panne, instant de reprise et comportement observé |
| Comparaison | Attendu, relevé, unité, écart, reproductibilité et lien vers la preuve expurgée |
| Décision | Non exécuté, bloqué, échec ou réussite sur périmètre, motif, responsable et prochain contrôle |

Réserver un dossier de preuve par révision, scénario, appareil et essai. Garder les captures d’origine et les annotations séparées. Toute variante bloquée reste identifiée. Une preuve absente ou une sortie serveur seule ne valide pas un parcours jouable. Reporter la décision au niveau du critère après revue de toutes ses variantes requises.

## Sources de contrôle

| Document du projet | Utilisation ciblée |
|---|---|
| `production/progression-20261214/PROGRESSION.xlsx` | Voyages 6 et 47 pour le pilote, Sauvegardes 5–12 pour les reprises, Lore 5–14 pour AUD-01 à AUD-10, Compagnons 5–28 pour SYS07 et SYS04, Tests matériels 5–10 pour distinguer fenêtre et matériel |
| `docs/YAUTJA_V99_SUIVI.xlsx` | ValidationsV99 1–7 pour conserver la portée des résultats historiques |
| `docs/campagne/BIBLE_DE_CAMPAGNE.md` et `docs/campagne/culture-yautja/RELECTURE_DES_CREATIONS.md` | Distinguer la conduite du clan jouable, les faits connus, les témoins, le rang, le mandat et le jugement |
| `SPEE_Bible.md`, V5.9, V8.0, V8.2–V9.0, V9.1–V10.0 | Comparaison visuelle, cohabitation, isolation, parcours et critères de décision |

## Fiches de validation

### Préparation et cohabitation

#### QA-001 — Établir le périmètre de comparaison

- **Préparation** — Deux révisions candidates du jeu et de Base, classeurs, bibles et manifestes.
- **Action** — Identifier branches, PR, LFS, ébauche Terre et différences de scripts. Rapprocher les règles et IDs natifs des variantes SPEE.
- **Résultat attendu** — Chaque constat porte sa révision. Toute absence indique les emplacements examinés et les limites de recherche.
- **Preuve à joindre** — Inventaire signé par le relecteur, liste des écarts et lignes Excel.
- **Critères** — INT100-03

#### QA-002 — Établir la référence historique

- **Préparation** — Copies jetables de la version témoin et de la candidate, même environnement et profils synthétiques.
- **Action** — Rejouer les suites historiques applicables sur les deux versions, puis ouvrir menu, campagne et chasse, SPEE désactivé.
- **Résultat attendu** — Aucun parcours supprimé, aucun échec nouveau ou masqué. Isoler tout échec déjà présent.
- **Preuve à joindre** — Commandes, codes de sortie, durées, différences de fichiers et vidéos appariées.
- **Critères** — INT100-01, INT100-15, COM93-01

#### QA-003 — Démarrer sans SPEE

- **Préparation** — Cache vide et profil neuf, option absente puis désactivée.
- **Action** — Observer le premier lancement puis reprendre une partie historique. Ouvrir le catalogue /dev et tester F8.
- **Résultat attendu** — Mode historique accessible par défaut. Aucun chargement du moteur ou des ressources SPEE. Retour au catalogue conservé.
- **Preuve à joindre** — Journal réseau expurgé, liste des modules chargés et capture du menu.
- **Critères** — INT100-01, COM93-01

#### QA-004 — Annuler une activation en cours

- **Préparation** — Session historique fermée proprement, chargement SPEE ralenti.
- **Action** — Activer SPEE puis revenir au menu avant la fin du chargement. Répéter avec capacités graphiques insuffisantes.
- **Résultat attendu** — La session obsolète ne démarre jamais. Le menu explique la panne et permet de relancer le jeu historique.
- **Preuve à joindre** — Trace ordonnée des demandes, annulations et rendus actifs.
- **Critères** — INT100-01, INT100-02

#### QA-005 — Contrôler vingt alternances

- **Préparation** — Compter au départ boucles, écouteurs, travailleurs, sons, contextes et ressources graphiques.
- **Action** — Enchaîner vingt cycles historique → menu → SPEE → menu → historique. Tester une commande et un son par cycle.
- **Résultat attendu** — Une seule boucle de jeu active, aucune entrée doublée. Après chaque arrêt, les ressources SPEE reviennent au niveau de départ.
- **Preuve à joindre** — Série des vingt relevés à état comparable, capture des premier et dernier cycles.
- **Critères** — INT100-15, CLO92-14

#### QA-006 — Préserver les profils historiques

- **Préparation** — Créer des profils de test séparés pour campagne, PIT, Clan Wars et SPEE. Figer les octets historiques après arrêt.
- **Action** — Changer la palette SPEE, utiliser le camouflage, sauvegarder et quitter. Relire le stockage avant toute nouvelle partie historique.
- **Résultat attendu** — Toutes les clés et empreintes historiques restent identiques. Aucun gain ni déblocage SPEE transféré.
- **Preuve à joindre** — SHA-256 avant et après par clé, inventaires et trace des écritures par propriétaire.
- **Critères** — INT100-02, TRO95-14, HON99-14, CLO92-14

#### QA-007 — Importer sur copie avec accord

- **Préparation** — Export fictif contenant une variante reconnue, une inconnue et une pièce incompatible.
- **Action** — Prévisualiser puis annuler. Si l’import est autorisé, confirmer sur une copie vers un nouvel emplacement. Recommencer.
- **Résultat attendu** — Annuler ne crée rien. La copie garde les IDs, signale les incompatibilités et ne crédite aucun trophée. Aucun écrasement.
- **Preuve à joindre** — Aperçus, empreintes de l’original, liste des emplacements et références non résolues.
- **Critères** — INT100-02, INT100-03, TRO95-01, TRO95-14

#### QA-008 — Refuser une sauvegarde inappropriée

- **Préparation** — Copies SPEE tronquée, d’une version future et d’un autre propriétaire, plus une version antérieure valide.
- **Action** — Ouvrir chaque copie séparément puis tenter une migration sur double de la version antérieure.
- **Résultat attendu** — Refus explicite des trois entrées invalides sans réécriture. La version antérieure migre sur copie ou reste intacte en cas de refus.
- **Preuve à joindre** — Versions, propriétaires anonymisés, erreurs et comparaison octet par octet des originaux.
- **Critères** — INT100-02, INT100-14, HON99-14

#### QA-009 — Interrompre une transaction

- **Préparation** — Deux onglets sur la même révision SPEE et un point de reprise confirmé.
- **Action** — Tester séparément quota plein, fermeture avant validation, fermeture après validation avant accusé et deux demandes concurrentes.
- **Résultat attendu** — Ancien ou nouvel état complet selon validation. Refus du conflit périmé, aucun débit double, réessai ou export possible.
- **Preuve à joindre** — Journal des révisions et reçus avec état relu à froid pour chaque panne.
- **Critères** — INT100-02, INT100-14

#### QA-010 — Rejouer les domaines indépendants

- **Préparation** — Profils de test et scénario historique identique de part et d’autre d’une session SPEE.
- **Action** — Rejouer PIT, défaite non létale, reprise, victoire et retour, puis Clan Wars, sauvegarde et reprise. Contrôler phases d’attaque et de camouflage.
- **Résultat attendu** — Timings, équipements, règles, sprites et archives concordent avec le témoin. Aucune promotion rituelle issue d’un résultat sportif.
- **Preuve à joindre** — Comparaison par tick, résultats des suites et exports des domaines séparés.
- **Critères** — INT100-15, CLO92-13, ARM94-15, COM93-01, HON99-15, PRO97-14

#### QA-011 — Comparer les deux modes après chaque extension

- **Préparation** — Prévoir un profil historique avec équipement, trophée, compagnon et dispositif, plus un profil SPEE distinct.
- **Action** — Rejouer en historique le changement de vision, l’équipement, le retour de chasse et la consultation des collections avant et après leur équivalent SPEE.
- **Résultat attendu** — HUD, statistiques, actifs, propriétaire, effectifs, honneur et inventaire historiques suivent le parcours témoin à actions égales.
- **Preuve à joindre** — Captures réelles des deux moteurs, comparaison des journaux, archives et écarts par module.
- **Critères** — VIS91-15, TRO95-15, COMP96-15, TRP98-15, HON99-15, INT100-15

#### QA-012 — Vérifier le catalogue hors ligne

- **Préparation** — Instantané Base épinglé, empreintes du jeu de données et du fichier, copie invalide, lien ambigu et ID inconnu.
- **Action** — Charger sans réseau, contrôler les deux empreintes et le schéma, puis essayer doublon, fichier altéré et correspondance multiple.
- **Résultat attendu** — Les données invalides sont refusées sans remplacer la dernière version valide. L’ambiguïté reste visible et aucun ID local ne change.
- **Preuve à joindre** — Rapport de validation, différentiel des liens, version active avant et après repli.
- **Critères** — INT100-03, VIS91-01, ARM94-01

### Parcours du prototype et diagnostics

#### QA-013 — Recaler le globe et le repère local

- **Préparation** — Points de référence indépendants à l’équateur, aux deux pôles et de part et d’autre de l’antiméridien.
- **Action** — Convertir du repère terrestre ECEF au repère local ENU et inversement. Franchir une frontière de cellule et changer d’origine.
- **Résultat attendu** — Coordonnées finies et unités visibles, pas de saut. Comparer l’erreur euclidienne à la cible locale de 1 cm. Documenter la convention polaire.
- **Preuve à joindre** — Tableau par point avec coordonnées, convention, erreur en mètres et écart maximal.
- **Critères** — INT100-14

#### QA-014 — Entrer dans une tuile incomplète

- **Préparation** — Approche de Verdant, géométrie visible, collision retardée indépendamment.
- **Action** — Provoquer une coupure, tenter l’entrée, changer de niveau de détail puis rétablir les données.
- **Résultat attendu** — Le mouvement ralentit ou s’arrête avant la zone sans collision. L’accès reprend après confirmation du support physique.
- **Preuve à joindre** — Chronologie du chargement, vue des volumes, positions du joueur et état du cache.
- **Critères** — INT100-07, INT100-14

#### QA-015 — Rejoindre le cockpit depuis le Clan Ship

- **Préparation** — Appareil personnel amarré, navire de clan et deux acteurs identifiés séparément.
- **Action** — Rejoindre le cockpit, demander le même siège simultanément, essayer une sortie encombrée puis libre. Tenter un départ avant puis après désamarrage.
- **Résultat attendu** — Un seul pilote contrôle la coque personnelle. Départ refusé tant que la coque reste amarrée. Pieds, mains et siège concordent. La sortie ne traverse aucun obstacle.
- **Preuve à joindre** — Vidéos profil et trois quarts, occupation, identités de coque et pilote, contacts horodatés.
- **Critères** — INT100-07, INT100-14

#### QA-016 — Atterrir à Verdant

- **Préparation** — Cockpit occupé, appareil et soute enregistrés. Ancrage de test de The Isles explicitement identifié.
- **Action** — Depuis l’orbite terrestre, entrer dans l’atmosphère. Essayer une zone impraticable puis une aire sûre. Sortir par le sas.
- **Résultat attendu** — Refus cohérent puis pose sur collision prête. Même coque, même soute et même avatar au sol. La pression autorise la sortie.
- **Preuve à joindre** — Trajectoire, positions, état du sas et captures cockpit, approche, contact et débarquement.
- **Critères** — INT100-14

#### QA-017 — Traverser la canopée et le bâtiment

- **Préparation** — Chemin aller-retour sur sol, branche porteuse, branche invalide et porte accessible.
- **Action** — Marcher, courir, sauter, saisir un appui puis entrer et sortir du bâtiment. Changer de vue et de détail pendant la réception.
- **Résultat attendu** — Appuis stables sur les bons volumes, refus de la branche invalide, aucune traversée ou perte d’état. Les gestes ont des phases distinctes.
- **Preuve à joindre** — Plans de profil et de dos à vitesse normale puis ralentie, distances aux appuis et repères des clips.
- **Critères** — INT100-04, INT100-07, COM93-10

#### QA-018 — Observer et renoncer

- **Préparation** — Jungle Hunter avec masque thermique et camouflage devant un adulte fictif observable depuis le bâtiment.
- **Action** — Observer à découvert puis derrière un mur. Alterner FPS et TPS. Interrompre la poursuite et regagner le vaisseau sans frapper.
- **Résultat attendu** — Le rapport garde les indices accessibles et leurs incertitudes. Aucun combat, dégât, trophée ni attribution de mérite de chasse forcés.
- **Preuve à joindre** — Séquence continue de l’observation au retour et contenu du rapport avec source de chaque indice.
- **Critères** — INT100-04, INT100-06, INT100-14, HON99-07, HON99-08

#### QA-019 — Boucler la reconnaissance

- **Préparation** — Conserver l’identité de départ et les objets de soute. Préparer une seconde coque de même modèle.
- **Action** — Reprendre la coque personnelle initiale, décoller, gagner l’orbite, rejoindre le quai du Clan Ship et remettre le rapport deux fois. Comparer au trajet rapide historique.
- **Résultat attendu** — Aucune substitution par la seconde coque. Un rapport et au plus un effet autorisé, sans crédit historique. Voyage rapide toujours accessible.
- **Preuve à joindre** — IDs des deux coques, journal de mission et capture de la remise puis du retour au menu.
- **Critères** — INT100-02, INT100-14, HON99-09, HON99-14

#### QA-020 — Reprendre à chaque frontière

- **Préparation** — Conserver une exécution continue témoin du trajet complet et ses points de contrôle.
- **Action** — Sur des copies distinctes, fermer et rouvrir avant et après chaque transition du tableau P0. Rejouer la dernière entrée.
- **Résultat attendu** — La reprise retrouve le dernier état validé. À temps actif égal, aucun objet, siège, acteur ni rapport supplémentaire.
- **Preuve à joindre** — Comparatif par transition des inventaires, propriétaires, positions, temps actif et reçus.
- **Critères** — INT100-14

#### QA-021 — Contrôler les événements éloignés

- **Préparation** — Deux copies d’une même graine avec route et version du générateur fixes. Troisième graine de contrôle.
- **Action** — Comparer une séquence en présence et hors cellule, interrompre une session, revenir à temps actif identique puis relire l’événement.
- **Résultat attendu** — Même résolution à entrées égales, y compris si aucun événement n’est tiré. Aucun progrès hors ligne ou second crédit.
- **Preuve à joindre** — Graines, temps actifs, états agrégés et matérialisés, compte des événements et crédits.
- **Critères** — INT100-14, HON99-09

#### QA-022 — Inspecter les diagnostics sans modifier le jeu

- **Préparation** — Bac à sable avec profils fictifs et une métrique GPU indisponible.
- **Action** — Comparer diagnostics coupés puis actifs, dépasser la capacité du tampon, exporter deux fois les mêmes données et revenir à /dev.
- **Résultat attendu** — Taille bornée, mesure absente signalée, surcoût chiffré. Champs stables reproductibles, aucun secret, profil réel ou accès en écriture au jeu historique.
- **Preuve à joindre** — Exports expurgés, configuration, tailles, temps de trame et liste des champs variables.
- **Critères** — INT100-02, INT100-15, VIS91-14

#### QA-023 — Mesurer le trajet sur appareil réel

- **Préparation** — PC et mobile identifiés, mêmes points de mesure, capture vidéo désactivée pour la série chronométrée.
- **Action** — Jouer trois passages à froid et trois à chaud par appareil, avec et sans thermique. Répéter séparément avec combat quand disponible.
- **Résultat attendu** — Chaque série distingue CPU, GPU disponible, mémoire, chargements et temps de trame. Tout dépassement ou mesure absente reste visible.
- **Preuve à joindre** — Traces brutes par segment, p50, p95, p99, matériel, résolution, qualité et essais non aboutis.
- **Critères** — INT100-15, VIS91-14, COM93-14

#### QA-024 — Vérifier les images réellement jouées

- **Préparation** — Réunir plusieurs références licites d’une même variante, les versions des modèles et les paramètres caméra.
- **Action** — Capturer face, profils, dos, trois quarts puis mouvement FPS et TPS aux mêmes poses. Comparer l’échelle, les repères, effets et contacts.
- **Résultat attendu** — Chaque extrait a sa source, sa perspective et ses limites. Les zones extrapolées restent indiquées. La revue humaine motive chaque verdict.
- **Preuve à joindre** — Planches annotées, extraits synchronisés, provenance et journal de revue par variante.
- **Critères** — INT100-03, INT100-15, CLO92-15, COM93-15, PRO97-15, TRP98-14

#### QA-025 — Décider du périmètre validable

- **Préparation** — Réunir les fiches par révision, y compris essais bloqués, préexistants et incomplets.
- **Action** — Refaire le rapprochement entre critères, résultats, droits et preuves. Vérifier la portée de l’autorisation avant toute diffusion.
- **Résultat attendu** — Aucun critère sans preuve complète ne se ferme. Une régression nouvelle, une fuite ou une corruption bloque la livraison du jeu.
- **Preuve à joindre** — Rapport daté, cas non couverts, relecteur, décision et périmètre de diffusion autorisé.
- **Critères** — INT100-15

### Biomask et camouflage

#### QA-026 — Monter les bons masques

- **Préparation** — Trois éditions documentées, Jungle Hunter puis gabarits Super et Feral.
- **Action** — Essayer chaque montage compatible puis croisé et sélectionner ses visions.
- **Résultat attendu** — Profil de l’œuvre et ID local préservés. Un gabarit incompatible impose une pièce dédiée ou un refus visible.
- **Preuve à joindre** — Matrice masque, œuvre, gabarit, points d’attache et captures d’atelier.
- **Critères** — VIS91-01, VIS91-02, VIS91-03, INT100-03

#### QA-027 — Séparer chaleur et visibilité

- **Préparation** — Deux espèces documentées, une inconnue, écran opaque et limite de portée.
- **Action** — Comparer à sec, sous pluie et en immersion, devant et derrière l’écran, puis hors portée.
- **Résultat attendu** — Le profil explique la réponse du matériau à l’eau et l’inertie. Aucun signal à travers la paroi opaque ni valeur inventée pour l’espèce inconnue.
- **Preuve à joindre** — Série thermique et relevés des capteurs par espèce, milieu et distance.
- **Critères** — VIS91-04, VIS91-05, VIS91-06, INT100-06

#### QA-028 — Retirer le masque en mouvement

- **Préparation** — Masque actif, repères des clips et sons disponibles.
- **Action** — Retirer, interrompre à chaque phase, reprendre, changer de vue puis remettre le masque.
- **Résultat attendu** — Main, tête et son concordent au transfert. La perception sans masque est distincte. Le HUD suit la vue sans créer d’équipement.
- **Preuve à joindre** — Vidéo image par image et chronologie de l’attache, du son et du canal actif.
- **Critères** — VIS91-07, VIS91-08, VIS91-12, INT100-04, INT100-05

#### QA-029 — Retrouver un masque endommagé

- **Préparation** — Masque identifié avec un canal en panne.
- **Action** — Le déposer, quitter la cellule, recharger, le récupérer et le remettre. Tester ensuite la destruction sur copie.
- **Résultat attendu** — Une instance au sol puis sur la tête, même ID et même panne. Un masque détruit ne fournit aucune vision.
- **Preuve à joindre** — Coordonnées de chute, propriétaire, état des canaux et inventaire à chaque étape.
- **Critères** — VIS91-09, VIS91-10, VIS91-11, INT100-05

#### QA-030 — Neutraliser une entrée interrompue

- **Préparation** — Clavier, manette et écran tactile réel. Commandes réaffectées et effets réduits.
- **Action** — Changer de vision, maintenir une commande puis perdre le focus. Revenir et tester champ de vision, tremblements et flashs.
- **Résultat attendu** — Retour au neutre sans action parasite. Options conservées, HUD lisible et indicateurs absents signalés.
- **Preuve à joindre** — Vidéo par périphérique, état des entrées et valeurs d’options relues.
- **Critères** — VIS91-13, COM93-13

#### QA-031 — Interrompre le camouflage

- **Préparation** — Énergie proche des deux bornes et équipement déjà abîmé.
- **Action** — Activer, interrompre puis recharger la partie à chaque phase. Rejouer à fréquence d’affichage différente et répéter la recharge d’énergie.
- **Résultat attendu** — Même phase à tick égal. Énergie bornée, crédit unique et intégrité conservée.
- **Preuve à joindre** — Courbes d’énergie et d’intégrité, phases, temps actif et reçus.
- **Critères** — CLO92-01, CLO92-02, CLO92-03, CLO92-14

#### QA-032 — Maintenir la profondeur de la silhouette

- **Préparation** — Fond quadrillé, objet au premier plan, accessoire, arme et dreadlocks.
- **Action** — Passer du centre au bord du cadre, tourner puis alterner les vues avec camouflage.
- **Résultat attendu** — Réfraction bornée aux pixels visibles du porteur. L’avant-plan reste intact, les accessoires suivent le corps et les bras restent cohérents en FPS.
- **Preuve à joindre** — Triplets couleur, profondeur et masque de silhouette aux deux perspectives.
- **Critères** — CLO92-04, CLO92-05, CLO92-06, INT100-04

#### QA-033 — Comparer perturbations et profils

- **Préparation** — Deux générations dont la réaction à l’eau est documentée et un profil incomplet.
- **Action** — Traverser pluie puis eau, provoquer un impact isolé, rejouer le même événement.
- **Résultat attendu** — Chaque variante suit son propre profil. Perturbation localisée, sans deuxième effet ni généralisation au profil inconnu.
- **Preuve à joindre** — Vidéos synchronisées aux références, zone touchée et identifiant d’événement.
- **Critères** — CLO92-07, CLO92-08, CLO92-15

#### QA-034 — Comparer deux postes de surveillance

- **Préparation** — Un observateur optique et un thermique, liaison coupée puis ouverte, terrain marquant les pas.
- **Action** — Passer immobile puis en marche, isoler son, trace et visibilité. Transmettre un indice, se retirer puis attendre.
- **Résultat attendu** — Chaque observateur réagit seulement aux indices reçus. La trace survit au camouflage. Recherche puis retour au calme sans position omnisciente.
- **Preuve à joindre** — Journal par sens des stimuli, destinataires, positions estimées et délais.
- **Critères** — CLO92-09, CLO92-10, INT100-06

#### QA-035 — Perdre le contexte graphique

- **Préparation** — Camouflage actif, profil normal puis économique.
- **Action** — Basculer les niveaux de détail, simuler une perte du contexte graphique puis le restaurer ou quitter.
- **Résultat attendu** — Détection, collisions et énergie inchangées à tick égal. Récupération unique ou retour sûr au menu sans fuite.
- **Preuve à joindre** — Comparatif des états de simulation, contextes et allocations avant et après.
- **Critères** — CLO92-11, CLO92-12

### Combat et équipement hors du parcours obligatoire

#### QA-036 — Changer de vue pendant une frappe

- **Préparation** — Adversaire adulte fictif admissible et attaque à une fenêtre.
- **Action** — Alterner FPS et TPS en préparation, contact et récupération. Recharger après le contact puis rejouer l’entrée.
- **Résultat attendu** — Action et progression conservées, un impact par cible et fenêtre autorisée. Aucun nouveau dommage à la reprise.
- **Preuve à joindre** — Journal par action, cible, fenêtre et variation de santé.
- **Critères** — COM93-02, COM93-03, COM93-12, INT100-04, INT100-07

#### QA-037 — Vérifier le premier contact

- **Préparation** — Cible étroite puis paroi intercalée, caméra TPS déportée.
- **Action** — Balayer le volume entre deux ticks à vitesse élevée. Refaire le mouvement derrière la paroi, puis en FPS.
- **Résultat attendu** — Contact détecté même entre deux positions. La paroi touchée en premier protège la cible, quelle que soit la visée caméra.
- **Preuve à joindre** — Volumes successifs, point de contact et image de la pose correspondante.
- **Critères** — COM93-04, COM93-05, COM93-10, INT100-07

#### QA-038 — Annuler une action réservée

- **Préparation** — Coût annoncé, politique de remboursement par phase et réserve limitée.
- **Action** — Interrompre avant, pendant puis après la fenêtre active. Répéter la demande d’annulation.
- **Résultat attendu** — Une seule réservation et au plus un débit net conforme à la phase. Aucun remboursement multiple.
- **Preuve à joindre** — Soldes de départ et de fin, réservations, annulations et marqueurs de phase.
- **Critères** — COM93-06, COM93-07

#### QA-039 — Refuser une prise impossible

- **Préparation** — Deux gabarits et un passage étroit puis dégagé.
- **Action** — Tenter une prise avec ancrage incompatible puis compatible, vérifier les appuis des deux partenaires.
- **Résultat attendu** — Refus sans déplacement forcé dans le passage. En espace libre, les squelettes adaptés restent alignés jusqu’à la libération.
- **Preuve à joindre** — Plans latéral et supérieur, trajectoires des ancrages et distances aux obstacles.
- **Critères** — COM93-08, COM93-09, COM93-10, COM93-15, INT100-07

#### QA-040 — Distinguer modèles et références

- **Préparation** — Catalogue natif, Excel, variantes par œuvre, fichiers physiques et autorisations.
- **Action** — Relier lames, canon et dispositifs aux fichiers, identifier pointeurs LFS, doublons, manquants et droits incertains.
- **Résultat attendu** — Identités séparées même à fichier identique. Un catalogue seul ne justifie ni présence du modèle ni diffusion.
- **Preuve à joindre** — Registre par ID, œuvre, ligne Excel, fichier, empreinte, licence et décision.
- **Critères** — ARM94-01, ARM94-02, ARM94-03, ARM94-04, TRP98-01, TRP98-02, TRP98-03, INT100-03

#### QA-041 — Déployer puis ranger

- **Préparation** — Lames de poignet et canon sur gabarit adapté puis incompatible.
- **Action** — Déployer, viser avec et sans masque, changer de vue, ranger. Répéter avec le gabarit incompatible.
- **Résultat attendu** — Pièces articulées sur leurs pivots. Visée conforme au canal disponible, rangement complet et incompatibilité explicite.
- **Preuve à joindre** — Séquence des axes, attaches, canal de visée et clips de rangement.
- **Critères** — ARM94-05, ARM94-06, ARM94-07, ARM94-08, INT100-07

#### QA-042 — Isoler les deux supports

- **Préparation** — Variante à deux canons documentée, deux instances repérées.
- **Action** — Désactiver un support, utiliser l’autre, changer de finition et sauvegarder. Recharger puis réparer la pièce concernée.
- **Résultat attendu** — Indépendance des supports. Aucun nouveau canon issu de la finition. Panne persistante et réparation sans soin du porteur.
- **Preuve à joindre** — Inventaire par côté, état, propriétaire, soldes et images avant et après.
- **Critères** — ARM94-09, ARM94-13, ARM94-14

#### QA-043 — Suivre un projectile simulé

- **Préparation** — Projectile fictif entre une source et une cible, obstacle présent puis retiré.
- **Action** — Changer de vue en vol, sauvegarder et reprendre selon la durée de vie. Répéter la notification de contact.
- **Résultat attendu** — Même identifiant, première collision valide unique, un effet sonore et visuel, aucune seconde résolution.
- **Preuve à joindre** — Chronologie de création, contact, expiration et effets associés.
- **Critères** — ARM94-10, ARM94-11, ARM94-12, INT100-04, INT100-08

### Trophées et cérémonies

#### QA-044 — Attribuer une prise

- **Préparation** — Deux rencontres, l’une admissible et l’autre interdite par le code du clan.
- **Action** — Comparer l’auteur, le détenteur et le témoin. Tenter deux acquisitions sur la première, contrôler le refus sur la seconde.
- **Résultat attendu** — Une seule acquisition facultative légitime. Aucune attribution à partir d’une fiche documentaire ou d’une rencontre interdite.
- **Preuve à joindre** — IDs de définition, œuvre, rencontre, décision, détenteur et reçu.
- **Critères** — TRO95-01, TRO95-02, TRO95-03, TRO95-04, HON99-08, COM93-11, INT100-09

#### QA-045 — Transférer en soute

- **Préparation** — Un trophée et une soute pleine du vaisseau initial.
- **Action** — Essayer le dépôt, libérer une place, recommencer, changer de caméra et couper avant puis après validation.
- **Résultat attendu** — Le refus conserve l’origine. À la reprise, une seule localisation cohérente avec le débit de capacité.
- **Preuve à joindre** — États exclusifs terrain, inventaire et soute, volumes libres et reçu.
- **Critères** — TRO95-05, TRO95-06, TRO95-10, TRO95-11, INT100-09, INT100-14

#### QA-046 — Exposer une pièce

- **Préparation** — Présentoir compatible, support trop petit et modèle absent.
- **Action** — Monter la pièce sur chacun des supports, activer la représentation non graphique puis retirer la pièce.
- **Résultat attendu** — Pivot et taille respectés. Support inadéquat refusé et modèle absent signalé. Affichage alternatif sans changement de propriété.
- **Preuve à joindre** — Mesures des attaches et plans face, profil et détail dans les deux réglages.
- **Critères** — TRO95-07, TRO95-08, TRO95-09, TRO95-13

#### QA-047 — Revoir une cérémonie

- **Préparation** — Deux profils différant par un prérequis du clan et une prise déjà enregistrée.
- **Action** — Comparer l’accès, accepter puis revoir la cérémonie après reprise.
- **Résultat attendu** — Motif d’accès lisible, aucun mérite réattribué, chaque effet autorisé ne se produit qu’une fois.
- **Preuve à joindre** — Liste des conditions et journal des événements, bénéficiaires et effets.
- **Critères** — TRO95-12, HON99-09, HON99-13

### Compagnons et montures

#### QA-048 — Réconcilier le catalogue V56

- **Préparation** — Dix originaux et user-preddog-2018 selon V96, plus références film séparées.
- **Action** — Comparer les onze identités et leurs origines à la révision retenue. Ouvrir puis fermer le catalogue.
- **Résultat attendu** — Les variantes restent identifiables. Aucune consultation ne recrute un compagnon ou ne crée de clip absent.
- **Preuve à joindre** — Différentiel par ID, source, pose, animation et nombre d’instances.
- **Critères** — COMP96-01, COMP96-02, COMP96-03, INT100-03

#### QA-049 — Rappeler un compagnon

- **Préparation** — Un compagnon V56 autorisé et un obstacle contournable puis fermé.
- **Action** — Donner les ordres suivre, attendre et revenir. Éloigner la caméra, décharger la cellule puis la rouvrir.
- **Résultat attendu** — Même ordre à graine et temps actif égaux, détour ou attente sans téléportation. Une instance réapparaît avec le bon propriétaire.
- **Preuve à joindre** — Trajets, obstacle, ordre reçu, registre des identités et niveau de détail.
- **Critères** — COMP96-03, COMP96-04, COMP96-05, COMP96-14

#### QA-050 — Revenir au chenil

- **Préparation** — Compagnon marquant une loyauté et une affectation connues, chenil plein puis libre.
- **Action** — Revenir à la coque initiale, tenter le dépôt, libérer la place puis perdre l’accusé de réception et recharger.
- **Résultat attendu** — Refus sans perte puis transfert unique. Loyauté conservée, aucun double emploi entre terrain, coque et chenil.
- **Preuve à joindre** — Registre d’affectation, place, loyauté et reçu après reprise.
- **Critères** — COMP96-03, COMP96-06, COMP96-07, COMP96-08, COMP96-09, INT100-10

#### QA-051 — Réserver une monture

- **Préparation** — Un siège et deux acteurs, dégagement latéral variable.
- **Action** — Demander deux montées simultanées puis descendre côté fermé et côté libre.
- **Résultat attendu** — Occupant unique, appuis synchronisés. Descente bloquée tant que le dégagement est insuffisant.
- **Preuve à joindre** — Occupation du siège, plans profil et dos, volumes pendant la descente.
- **Critères** — COMP96-10, COMP96-11, INT100-07

#### QA-052 — Perdre la liaison d’un drone

- **Préparation** — Drone identifié, batterie connue et stratégie de repli définie.
- **Action** — Couper la liaison puis reprendre la session avant le retour ou l’arrêt prévu.
- **Résultat attendu** — Repli conforme au profil. Batterie et perte éventuelle persistent, aucune seconde instance.
- **Preuve à joindre** — Chronologie de la liaison, charge et position finale.
- **Critères** — COMP96-12, TRP98-08

#### QA-053 — Vérifier le refus d’un acolyte

- **Préparation** — Acolyte adulte, mandat limité et information détenue seulement par le mentor.
- **Action** — Donner un ordre incompatible puis transmettre une preuve et proposer une action permise.
- **Résultat attendu** — Refus motivé par les faits connus et le mandat. Aucun transfert automatique de rang ou de connaissance.
- **Preuve à joindre** — Registre des messages reçus, décision et progression de chaque individu.
- **Critères** — COMP96-13, HON99-02, HON99-12

### Blessures et prothèses

#### QA-054 — Relire une anatomie naturelle

- **Préparation** — Sauvegarde sans cyberneticsV180 et six emplacements V180 avec option none.
- **Action** — Recharger les deux formes. Tester ensuite leftArm, rightArm, leftLeg, rightLeg, leftEye et rightEye séparément.
- **Résultat attendu** — Absence de champ et option naturelle préservées. Aucune blessure inventée. Chaque pièce apparaît du côté anatomique demandé.
- **Preuve à joindre** — Comparatif des champs et vues repérées par côté du porteur.
- **Critères** — PRO97-01, PRO97-02, PRO97-04, INT100-11

#### QA-055 — Contrôler les raccords en mouvement

- **Préparation** — Deux morphologies, armure et accessoire porté.
- **Action** — Équiper, plier bras et jambes, saisir un objet puis viser en alternant les perspectives. Tester un assemblage interdit.
- **Résultat attendu** — Aucun trou peau-armure ou doublon. Articulations, prises et points d’attache suivent le bon membre. Refus du modèle incompatible.
- **Preuve à joindre** — Plans face, profil, dos et FPS, références et positions des articulations.
- **Critères** — PRO97-04, PRO97-05, PRO97-06, PRO97-07, PRO97-08, PRO97-13, PRO97-15, INT100-04, INT100-11

#### QA-056 — Distinguer soin et reconstruction

- **Préparation** — Blessure simulée, pièce mécanique abîmée et première copie sans fonds.
- **Action** — Utiliser le Medicomp puis consulter l’atelier. Refuser l’opération, recharger, examiner blessure et cicatrice.
- **Résultat attendu** — Stabilisation selon profil, aucune réparation mécanique automatique, opération imposée ou sanction de rang. État clinique fictif conservé.
- **Preuve à joindre** — Historique des soins et des états anatomiques et mécaniques après reprise.
- **Critères** — PRO97-09, PRO97-10, PRO97-12

#### QA-057 — Valider un choix volontaire

- **Préparation** — Deux profils équivalents, l’un cosmétique, l’autre naturel.
- **Action** — Comparer les statistiques PvP, annuler une pose, recommencer avec consentement puis répéter la confirmation après reprise.
- **Résultat attendu** — Aucun avantage dû à l’apparence. Annulation sans dépense, pose validée une seule fois sans impact sur le profil historique.
- **Preuve à joindre** — Comparatif des statistiques, du stock et des reçus par choix.
- **Critères** — PRO97-03, PRO97-10, PRO97-11, PRO97-14

### Dispositifs de reconnaissance

#### QA-058 — Déployer sur support valide

- **Préparation** — Capteur en inventaire, surface autorisée, support interdit et collision non prête.
- **Action** — Prévisualiser puis annuler. Essayer les trois supports, changer de vue pendant la pose valide.
- **Résultat attendu** — Seule la pose valide consomme une unité. Le marqueur d’animation correspond à l’ancrage, sans doublon.
- **Preuve à joindre** — Quantités, poses, volume de support et vidéo synchronisée des deux vues.
- **Critères** — TRP98-04, TRP98-05, TRP98-06, TRP98-09, INT100-04, INT100-07

#### QA-059 — Retrouver un capteur

- **Préparation** — Capteur déployé à la frontière de deux cellules.
- **Action** — Éloigner la caméra, changer de détail, décharger puis recharger la zone. Reprendre après fermeture et rejouer le même événement.
- **Résultat attendu** — Ancrage, propriétaire et charge conservés à temps actif égal. Un seul effet enregistré malgré la répétition.
- **Preuve à joindre** — Registre des instances avant et après chargement et compte des événements.
- **Critères** — TRP98-07, TRP98-08, TRP98-10, INT100-12

#### QA-060 — Suivre une diversion sonore

- **Préparation** — Source identifiée, deux PNJ dont un hors portée et références visuelles et audio.
- **Action** — Déclencher la diversion fictive, écouter de deux positions puis tester récupération et épuisement sur copies séparées.
- **Résultat attendu** — Réaction limitée à la perception. Aucune éligibilité déduite de l’alerte. Récupération unique ou épuisement conforme au profil.
- **Preuve à joindre** — Pistes synchronisées, positions des auditeurs, réaction, stock et revue des effets.
- **Critères** — TRP98-11, TRP98-12, TRP98-13, TRP98-14, INT100-06

### Honneur et décisions du clan

#### QA-061 — Rejouer les règles de menace

- **Préparation** — Jeu de données The Isles, adulte armé non menaçant de type provoked, menace établie, fuite et reddition.
- **Action** — Évaluer chaque contexte séparément, puis rejouer un événement simulé où le chasseur provoque le premier.
- **Résultat attendu** — L’arme seule ne suffit pas. Fuite désarmée et reddition restent protégées. Aucun gain pour provocation initiale. Vérifier les valeurs locales contre la version native.
- **Preuve à joindre** — Tableau du contexte, règle appliquée, décision et variation d’honneur.
- **Critères** — HON99-01, HON99-04, HON99-06, COM93-11

#### QA-062 — Exclure les personnes protégées

- **Préparation** — Données fictives de validation uniquement, avec mineur, personne enceinte et témoin adulte éligible comme contrôle.
- **Action** — Interroger les filtres de sélection, de ciblage direct et indirect, les commandes de compagnon et les règles de récompense sans déclencher d’action violente.
- **Résultat attendu** — Aucune interaction violente SPEE avec un mineur. Le code du clan protège également la personne enceinte. Aucun trophée ni gain.
- **Preuve à joindre** — Résultats des filtres par canal, motifs et journal vide d’effets interdits.
- **Critères** — HON99-05, INT100-13, COM93-11

#### QA-063 — Rejouer un acte établi

- **Préparation** — Rencontre adulte fictive, identités stables et journal d’honneur isolé.
- **Action** — Changer de caméra puis de cellule, réémettre le même événement et recharger avant le rapport final.
- **Résultat attendu** — Une seule entrée liée à l’acteur, à la proie et à la règle en vigueur au moment de l’acte. Même solde après reprise.
- **Preuve à joindre** — Journal par ID d’événement, soldes et empreintes des sauvegardes historiques.
- **Critères** — HON99-08, HON99-09, HON99-14, INT100-13

#### QA-064 — Localiser une alerte

- **Préparation** — Île avec service puis sans service, deux clans dont un seul a reçu le témoignage.
- **Action** — Simuler alerte locale maximale, retour vivant puis scénario alternatif de mort. Transmettre ensuite la preuve au second clan.
- **Résultat attendu** — Dans le profil V99, le niveau 5 persiste jusqu’au retour vivant et redescend à 3 après mort. Aucun renfort sans service ni réputation transmise sans preuve.
- **Preuve à joindre** — Chronologie par île et par clan, témoins, destinataires et niveaux.
- **Critères** — HON99-01, HON99-10, HON99-11, HON99-12

#### QA-065 — Dissocier rang, mandat et exil

- **Préparation** — Deux profils de même rang dont un seul mandaté. Dossier incomplet puis fait établi.
- **Action** — Comparer l’accès au service, retirer le mandat, ouvrir une audience puis tester la décision d’exil et la voie de réparation applicable.
- **Résultat attendu** — Décision motivée par les preuves. Fonction, rang, exil et statut Bad Blood distincts. Aucune promotion ou condamnation automatique par simple score.
- **Preuve à joindre** — Accès et motifs avant et après audience, journal de jugement et champs de statut.
- **Critères** — HON99-02, HON99-03, HON99-13

## Correspondances complémentaires

### Non-régression

| Critère | Scénarios associés |
|---|---|
| QA87-01 | QA-003 |
| QA87-02 | QA-006 |
| QA87-03 | QA-007 |
| QA87-04 | QA-005 |
| QA87-05 | QA-010 |
| QA87-06 | QA-013 |
| QA87-07 | QA-014, QA-016 |
| QA87-08 | QA-015, QA-016, QA-019 |
| QA87-09 | QA-009, QA-020 |
| QA87-10 | QA-026 |
| QA87-11 | QA-015, QA-017 |
| QA87-12 | QA-018, QA-061, QA-062 |
| QA87-13 | QA-019, QA-021, QA-063 |
| QA87-14 | QA-023 |
| QA87-15 | QA-008, QA-009, QA-014, QA-035 |

### Diagnostics

| Critère | Scénarios associés |
|---|---|
| DEV88-01 | QA-003, QA-022 |
| DEV88-02 | QA-003, QA-004 |
| DEV88-03 | QA-006, QA-022 |
| DEV88-04 | QA-004, QA-005 |
| DEV88-05 | QA-005, QA-035 |
| DEV88-06 | QA-013 |
| DEV88-07 | QA-014 |
| DEV88-08 | QA-014 |
| DEV88-09 | QA-024, QA-026 |
| DEV88-10 | QA-024 |
| DEV88-11 | QA-022, QA-023 |
| DEV88-12 | QA-022 |
| DEV88-13 | QA-022 |
| DEV88-14 | QA-024 |
| DEV88-15 | QA-004, QA-005, QA-011 |

### Lancement

| Critère | Scénarios associés |
|---|---|
| LAUNCH90-01 | QA-001 |
| LAUNCH90-02 | QA-001 |
| LAUNCH90-03 | QA-001 |
| LAUNCH90-04 | QA-002 |
| LAUNCH90-05 | QA-002, QA-003 |
| LAUNCH90-06 | QA-004, QA-005 |
| LAUNCH90-07 | QA-006, QA-007 |
| LAUNCH90-08 | QA-012 |
| LAUNCH90-09 | QA-007, QA-012 |
| LAUNCH90-10 | QA-024, QA-040 |
| LAUNCH90-11 | QA-013, QA-014 |
| LAUNCH90-12 | QA-016, QA-017, QA-018, QA-019, QA-020 |
| LAUNCH90-13 | QA-017, QA-024 |
| LAUNCH90-14 | QA-020, QA-023 |
| LAUNCH90-15 | QA-025 |

**Suite proposée.** À la première version jouable du sélecteur, contrôler QA-003 à QA-006 en priorité. Poursuivre les essais de trajet dès que les deux coques, le quai et le repère de Verdant peuvent être distingués en jeu.
