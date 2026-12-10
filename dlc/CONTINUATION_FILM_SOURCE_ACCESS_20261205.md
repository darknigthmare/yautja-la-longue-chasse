# Raccord de Fugitive et préservation des lecteurs DLC — 5 décembre 2026

## Résultat

Fugitive devient consultable dans le Codex 2018. La publication parallèle
`2a93898d`, découverte lors du contrôle avant publication, est intégrée comme
nouveau parent : ses raccords Ursa et Harrigan sont conservés sans doublon.
Le travail réutilise les PNG, manifestes, références et comptes rendus artistiques
déjà publiés.

| Source | Accès dans le lecteur | Action de cette passe |
|---|---|---|
| Ursa, portrait tête et épaules | *Killer of Killers* → **Profil** et **Galerie** | Raccord `2a93898d` conservé, une seule fiche Ursa ; tabulation corrigée dans cette fiche |
| Harrigan, portrait tête et épaules | *Predator 2* → **Codex** | Raccord `2a93898d` conservé avec sa référence et son volet d’empreinte |
| Fugitive en armure, trois quarts | *The Predator 2018* → **Codex fidélité** | Nouveau raccord de la source publiée dans `d26f5cfdf66f7c7846e42fbeb671b3dfc3990d37` |

La nouvelle fiche Fugitive donne accès à l’image source, à sa provenance et aux
références du film. Un volet présente les limites documentées, les références
complémentaires, la revue du candidat et son manifeste. Les liens Git pointent
sur la publication qui contient effectivement cette source.

Les cinq descripteurs du nouveau parent — City Hunter, Oni, Warlord, Ursa et
Harrigan — conservent tous leurs champs et leur ordre relatif. Le comportement
de provenance de Harrigan est conservé : `provenanceCommit: null` affiche son
empreinte et son dossier source, sans construire de lien vers un mauvais commit.

L’essai réel a aussi révélé que KOK capte globalement Tab pour ouvrir sa carte,
même quand un lien possède le focus. La fiche Ursa publiée empêche uniquement
la propagation de Tab dans son propre DOM, sans annuler la navigation du
navigateur. Tab et Maj+Tab parcourent ainsi ses liens après mise au focus ;
Entrée ouvre ou ferme le volet de limites de Fugitive. Hors fiche Ursa, le raccourci de carte demeure
fonctionnel. Cette correction ne prétend pas résoudre toute l’accessibilité
clavier historique du lecteur.

## Portée du raccord

Le travail a commencé sur `94ad9f3acb31019c7f137a23d1da52a05fb186c3`, puis a été
raccordé au nouveau parent `2a93898daf2e49abcd4a7c38d040a684fa0d3979`, sur la branche
`feat/latest-dlc-archive-integration-20261204`, dans la
[PR nº 256](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/256).

Le commit concurrent comporte 88 chemins modifiés ou ajoutés. Ses 87 chemins
hors helper partagé restent identiques. Les premiers reçus de notre travail sur
94ad sont conservés sous
[`pre-concurrent-94ad/`](../production/dlc-film-source-access-20261205/pre-concurrent-94ad/README.md).
Le résultat combiné a été testé à nouveau ; les anciens PASS ne lui sont pas
attribués.

La modification du lecteur se situe dans
[`scripts/lib/archive-film-visuals-20261204.mjs`](../scripts/lib/archive-film-visuals-20261204.mjs).
Le préparateur lit le manifeste courant de Fugitive et conserve les helpers
Ursa/Harrigan publiés. Dans le lecteur 2018, l’insertion se fait
à l’intérieur de la fonction locale `showCodex`, après l’ajout de son panneau et
avant son bouton Retour. Le code original reste conservé autour de cette seule
insertion. Les ancres absentes, modifiées ou dupliquées font échouer la préparation
au lieu de produire un raccord silencieusement incomplet.

Les versions sources restent Predator 2 **0.3.0**, Killer of Killers **0.5.0** et
The Predator 2018 **0.5.0-candidate.1**. Leurs fichiers natifs, banques d’acteurs,
animations et contrats de sauvegarde sont préservés.

Ce lot ajoute **un accès Fugitive dans le lecteur 2018**. Il ne génère ni nouveau sprite,
ni rig, ni animation et ne change aucun pixel des sources. Les cinq indicateurs
de validation artistique humaine, certification canonique, animation, rig et
intégration de gameplay restent tous à `false` pour le candidat Fugitive.

Le catalogue général reste à **3 169 fiches, 2 785 entrées sélectionnées et
80 lots**, conformément au nouveau parent publié. Les registres et l’interface
de cette galerie restent identiques à `2a93898d` ; ses dix fiches historiques V182
sont conservées.

## Contrôles

Les **22 tests ciblés passent** : 10 tests historiques du raccord cinéma,
6 nouveaux cas, 4 tests Ursa et 2 tests Harrigan publiés par le nouveau parent.
Ils vérifient les identités et octets des PNG, les liens vers les
bons commits, la séparation entre lecteurs, l’insertion dans le codex 2018,
le refus des ancres invalides et la prévention des fiches en double.

Le nouveau workflow
[`film-source-access-20261205.yml`](../.github/workflows/film-source-access-20261205.yml)
exécute ces quatre suites sur les PR visant `main` ou
`codex/bible-consolidation-20261203`. Son ensemble de **340 fichiers d’entrée** a
été reproduit dans un dossier isolé sans dépendances npm : les 22 tests y passent
et tous les fichiers conservent leurs octets.

Cette exécution locale reproduit les entrées et la commande du workflow ; le
statut distant de GitHub est vérifié séparément après publication. Les résultats
techniques ne constituent pas une validation artistique ou canonique.

Les **21 contrôles navigateur KOK/2018 passent** dans les lecteurs réellement préparés,
chargés dans une iframe de même origine avec leur politique de sécurité desktop.
Le reçu comprend 522 entrées hachées, 244 ressources physiques servies, deux PNG
décodés avec leurs dimensions et SHA256 exacts et quatre captures inspectées.

Les essais vérifient trois ouvertures et fermetures par lecteur, la stabilité de
l’état observé et des sauvegardes, la pause/reprise, l’isolation des propriétaires,
Alt+Échap vers le parent et l’absence des candidats dans le rendu des acteurs.
Les deux fiches tiennent dans leur panneau à 320 et 390 pixels et conservent un
Retour fonctionnel. La disposition globale historique des lecteurs n’est pas
qualifiée par ces essais ciblés.

Aucune erreur JavaScript ou HTTP n’apparaît pendant le parcours normal. Un essai
séparé provoque volontairement une 404 sur le PNG Fugitive : l’image reste
indisponible, aucune substitution n’est faite et Retour fonctionne encore.

La revue indépendante confirme la conservation des données historiques, des
fonctions natives de rendu et des fichiers sources. Le lint des trois fichiers
JavaScript concernés et le contrôle du diff passent.

Le banc Predator 2 publié par le nouveau parent a aussi été rejoué sur le helper
fusionné : **9 contrôles passent**, avec **6 captures**. Il vérifie le démarrage
humain et le déplacement, la carte d’arme d’origine, les portraits City Hunter et
Harrigan, l’ouverture des sources, l’empreinte, la réouverture sans écriture de
sauvegarde et les panneaux à 390/320 pixels. Au total, le résultat combiné dispose
de **30 contrôles navigateur et 10 captures** issus de deux exécutions distinctes.

Preuves associées :

- [Vérification finale de la version combinée](../production/dlc-film-source-access-20261205/root-verification.json).
- [État de départ et empreintes préservées](../production/dlc-film-source-access-20261205/baseline.json).
- [Restauration des seuls fichiers absents du checkout partiel](../production/dlc-film-source-access-20261205/source-materialization.json).
- [Exécution isolée des entrées CI](../production/dlc-film-source-access-20261205/ci-fixture-check.json) et [journal des 22 tests](../production/dlc-film-source-access-20261205/ci-fixture-tests.log).
- [Parcours réels des lecteurs](../production/dlc-film-source-access-20261205/browser/report.json) et [inspection des captures](../production/dlc-film-source-access-20261205/browser/visual-inspection.json).
- [Revue indépendante](../production/dlc-film-source-access-20261205/independent-review.json).
- [Vérification des trois références locales](../production/dlc-film-source-access-20261205/local-reference-links.json).
- [Non-régression du lecteur Predator 2 et de Harrigan](../production/dlc-film-source-access-20261205/predator2-regression/report.json).

Captures : [Ursa sur ordinateur](../production/dlc-film-source-access-20261205/browser/killer-of-killers-candidate-desktop.png),
[Ursa à 390 pixels](../production/dlc-film-source-access-20261205/browser/killer-of-killers-candidate-mobile-390.png),
[Fugitive sur ordinateur](../production/dlc-film-source-access-20261205/browser/the-predator-2018-candidate-desktop.png),
[Fugitive à 320 pixels](../production/dlc-film-source-access-20261205/browser/the-predator-2018-candidate-mobile-320.png).

## Recherche des livraisons récentes

La branche Homeworld a avancé jusqu’à
`4cf6730892774c20d75b8b4a4e376c7f7a7f8141`. Le delta examiné comporte 77 fichiers,
dont huit captures JPEG de vérification sous `docs/qa/homeworld-v244`. Aucun
nouveau pack de sprites n’est identifié dans ce delta. Les derniers lots RTS
V242 et Customisation LOT13 observés sont déjà intégrés.

[Détail des fichiers examinés et des décisions d’import](../production/dlc-film-source-access-20261205/producer-delta.json).

## Badlands : correction du niveau de preuve

Les recherches retrouvent deux annonces de l’assistant du 18 novembre 2026 :

- À **07:51:01, heure de Paris**, un panneau de commande WY annoncé comme généré depuis une
  photographie du décor.
- À **07:54:27, heure de Paris**, un panneau WY et **deux** pièces d’équipement Njohrr annoncés,
  avant leur contrôle et leur publication.

Les résultats ne donnent ni image produite, ni nom de fichier, ni description
permettant de rattacher ces annonces à un original. Ils n’établissent pas
l’existence d’une troisième pièce Njohrr distincte. Le statut retenu est donc
**annonce historique sans identité de fichier attestée**.

Les originaux V15 attestés restent les PNG 167 et 172. Le total documenté de
168 PNG correspond à 166 fichiers V14 et deux ajouts ; il ne prouve pas qu’un
sprite numéroté 168 ait été livré. Les rapports antérieurs sont conservés et la
présente enquête précise leurs limites.

[Enquête Badlands et sources exactes](../production/dlc-film-source-access-20261205/badlands-followup.json).

## Harrigan : attribution précisée, référence visuelle encore insuffisante

Deux notices primaires, de Propstore et de Heritage Auctions, attribuent à
Harrigan un accessoire en résine d’après un Benelli M1 Super 90 « Entry ».
Propstore indique que la finition a été repeinte après le tournage. La
correspondance entre les deux objets vendus n’est pas établie.

Cette passe n’a pas permis d’inspecter une nouvelle vue intégrale exploitable du
fusil. Elle précise son attribution, sans certifier sa silhouette complète ou ses
couleurs à l’écran. Le schéma de l’arme est conservé ; aucune reconstruction du
fusil n’est produite sur cette seule base. Le nouveau portrait de Harrigan publié
dans `2a93898d` est un ajout distinct, conservé avec son raccord au Codex.

[Notices primaires, limites et décision](../production/dlc-film-source-access-20261205/harrigan-reference-followup.json).
