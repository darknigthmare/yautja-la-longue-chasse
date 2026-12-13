# V288 — diagnostic des contrôles V287 et références du chantier

Relecture du 11 décembre 2026 sur la tête publiée
`75c4d38df45bdd102e735c0f9d24cfd066c5b71c` de la PR #317.
La PR était ouverte, en brouillon et non fusionnée. Ce diagnostic conserve
les échecs observés et distingue les corrections de banc des règles du jeu.

## Échecs distants identifiés

| Contrôle | Constat lu dans le journal |
| --- | --- |
| [Pod atmosphere, run 48825876748](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48825876748/job/150126800238) | Arrêt avant les scénarios : l’inventaire courant ne correspond plus à la sortie du générateur officiel V113. |
| [Clan dialogue, run 48825877306](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48825877306/job/150126802211) | Même divergence d’inventaire ; aucun rapport natif produit. L’envoi d’artefacts échoue ensuite faute de fichiers. |
| [P0/P1, run 48825876735](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48825876735/job/150126800201) | 1 258/1 290 tests : 29 échecs dans le contrat catalogue, trois dans le banc de poste de travail. Les TAP originaux ont été lus dans l’artefact 16549869075. |
| [Pigments, run 48825876925](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48825876925/job/150126801104) | La VM de `user-hunter-variants.test.mjs` extrait le dessin du chasseur mais omet `currentFieldTrophyVictoryV282` ; ReferenceError au contrôle du chargement des pièces. |

Ces échecs ne sont pas attribués à un quota ou à une panne réseau. Les deux
premiers sont des contrôles d’identité de sources périmées, les suivants
exposent des attentes ou dépendances de banc devenues incomplètes.

## Inventaire officiel : divergence exacte et candidat retrouvé

Le fichier comparé est **`docs/qa/current-integration-20261208/runtime-inputs.json`**
lui-même. Ses 1 296 281 octets ont pour SHA256
`4c88f56e0f52ac36b9cbd1099ab2fc1b743ac62685b794db0bf7ca69e481d029`.
Le message d’échec concerne sa sérialisation JSON, pas la taille d’un sprite.

Le [producteur assets-raccords, run 48825876721](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48825876721/job/150126807806)
a ensuite exécuté le vrai `snapshot-runtime-v113.mjs`, reproduit sa sortie,
contrôlé les sources du commit exact et préservé son candidat avant le gate.
L’artefact **16552393513** contient 1 311 778 octets, SHA256 ZIP
`276950105b8e47755d573440dcac38d51c6ced1cf903d401b47135e21d5d8b0b`.

Son inventaire candidat compte **6 706 entrées**, 1 299 861 octets de JSON,
SHA256 `8327f0d2bcf0ee73ea9daebccda6106498d0391c308df17201cde69bf567aba5`.
Les 44 lignes ajoutées ou modifiées ont été comparées à leurs vrais blobs
Git du commit V287 ; 6 662 autres lignes restent identiques et aucune n’est
supprimée. Le contrôle source indique `runtimeExecuted: false` ; les
86 tests de consolidation du producteur passent. Au relevé, le job des
preuves navigateur était encore en file.

Le reçu porte **`CANDIDATE_GENERATED_NOT_ADMITTED`**. Aucun inventaire n’est
promu par ce diagnostic et aucun freeze historique n’est changé. Le
candidat appartient à V287 ; il ne valide pas les modifications V288
ultérieures. Une génération finale liée aux sources V288 est nécessaire
avant toute nouvelle admission. La copie locale partielle ne contient pas
environ 2,5 Go d’entrées nécessaires ; le générateur n’a pas été contourné
par une réécriture manuelle des empreintes.

Le rapprochement de la sortie officielle est dans
[official-candidate-review.json](ci-reference-audit/official-candidate-review.json).

## Corrections des trois bancs

**Catalogue.** Le contrat historique garde ses 39 espèces et 56 pièces,
vérifiées à partir de `LEGACY_ANATOMY_CATALOGUE_V112` et du document V112.
Il contrôle que ces valeurs existent encore dans le catalogue cumulé.
Les 39 scénarios comportementaux continuent aussi de prélever les nouvelles
pièces : ils passent les enfants avant leurs parents, suivent l’horloge de
l’opération réellement admise et vérifient l’aperçu, les ressources physiques,
le refus de double prélèvement, la reprise et la livraison unique.
Les durées brutes de 1,9 seconde ne sont plus confondues avec leur méthode
rapide de 1,178 seconde.

**Poste de travail.** Chaque proie contrôlée reprend le `kind` de son profil
de production, y compris les synthétiques et les Yautja. L’itération de
toutes les espèces, parties et méthodes reste en place. Le scénario
Hell-Hound prélève ses cinq pièces actuelles, la dent avant la mâchoire ;
le parent conserve explicitement l’exclusion de la dent. Les refus,
l’usure, l’interruption et la reprise restent contrôlés.

**Personnage modulaire.** La VM extrait le garde natif
`currentFieldTrophyVictoryV282` et charge le vrai `carriedFieldSpecimensV112`.
Un cas de dépôt et de source étrangère confirme que le rendu retrouve les
mains disponibles. Le test ne remplace pas ce garde par un retour `null`
constant. Le dessin d’un trophée actif relève des recettes de terrain ;
aucun renderer simulé n’est ajouté à cette VM de chargement des pièces.

Les règles applicatives n’ont pas été modifiées par ces corrections.

## Résultats locaux des corrections

- Catalogue : **41/41** et poste de travail : **10/10**, dans la
  [deuxième passe groupée](ci-reference-audit/three-banks-attempt02.tap).
- Personnage modulaire : **31/31**, dans la
  [passe finale ciblée](ci-reference-audit/user-variants-final.tap).
- ESLint des trois fichiers : zéro erreur et zéro avertissement,
  [sortie JSON](ci-reference-audit/eslint-three-banks.json).

Cela représente **82 contrôles distincts au dernier état des bancs**, et
non un journal groupé 82/82 : la deuxième passe contient encore un échec
du nouveau cas de garde, clôturé par la passe finale ciblée. Le premier
essai avait aussi rencontré le fichier documentaire V112 absent de la
copie partielle ; il a été restauré exactement depuis Git. Les tentatives
précédentes sont conservées. La qualification d’intégration finale doit
porter sur le gel des sources V288 du chantier principal.

## Croisement bible et Excel

Le classeur `docs/YAUTJA_V112_MECANIQUES_CHASSE.xlsx` contient les règles
historiques : feuille **Anatomie**, lignes 5/9/13–17 pour catalogue, identité,
aperçu, présence réelle, capacité finale, extraction et reprise ; lignes
19 et 32 pour Hell-Hound et Drone. La feuille **Conservation**, lignes 5–17,
exige objet réel, progression et coût persistés ensemble, suspension et
reprise sans copie. Ces lignes anciennes ne prétendent pas déjà énumérer
les dents ajoutées en V282.

Le classeur `docs/audit-global-20261209/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx`,
feuille **Priorités** ligne 11 et **Constats** ligne 7, demande des pieds et
mains correctement attachés à vitesse normale et ralentie, puis une
qualification par morphologie. **Actualisation** ligne 80 demande de
conserver provenance et résultat après retour et reprise.

La [bible SYS-01](../../docs/campagne/approfondissement-systemique-20261207/01-chasse-de-la-traque-au-trophee.md)
exige, notamment aux lignes 68–72, orientation, pièce, pivot, profondeur,
taille réelle et preuve de source. Elle distingue une image générée d’une
animation intégrée et d’une validation 1:1. Le chapitre
[Provenance des trophées](../../docs/campagne/culture-yautja/PROVENANCE_DES_TROPHEES.md)
distingue la pièce possédée, l’auteur de la prise, le droit de la transmettre
et le rang. Les coûts, petites pièces et méthodes restent des règles locales
de campagne, pas une coutume universelle ajoutée au canon.

Les références visuelles multiples disponibles pour chaque dent sont les
mâchoires brute et nettoyée V284/V285 ainsi que les parents sans dent V286.
Ce sont des images identifiées du projet, et non des captures de film.
Les pixels occultés d’une dent sur un cadavre aplati ne doivent pas être
inventés ou effacés sans mesure de la source visible. Les trois classeurs,
six documents et douze images ont leurs chemins, tailles, blobs Git et
SHA256 relevés dans le fichier de travail `tmp/v288-reference-audit.json`.
