# Reprise des sources — RTS V242 et Customisation LOT13

Base de la galerie : `d26f5cfdf66f7c7846e42fbeb671b3dfc3990d37`, PR256.
Les deux livraisons ci-dessous sont postérieures aux versions productrices déjà
reprises. Leur raccord conserve les fichiers natifs et les décisions de sélection.

| Livraison | Fichiers sélectionnés | Octets PNG distincts |
| --- | ---: | ---: |
| [RTS V242, PR254 `009c81d9`](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/009c81d9b7de0b621eb12cb4933600f6e1c44703) | 16 originaux + 52 images extraites | 47 703 988 |
| [LOT13, PR257 `f00bf1ba`](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/f00bf1bae2ece08ede1d08aafee3474b5228ea6b) | Alpha équipé + hache Viking + marteau Norse | 4 552 625 |
| **Total** | **71 sources distinctes** | **52 256 613** |

Les seize originaux V242 comprennent douze planches et quatre objets isolés.
Leurs copies publiques servent l’accès depuis la galerie et ne sont pas comptées
comme de nouvelles images. Les planches et leurs extraits montrent les mêmes
sujets : 32 poses de pisteur/piégeur, 16 poses de deux voyageurs humains adultes
et quatre traces ou états de piège.

## Sélection et accès

**Archives → Sprites** propose deux nouveaux raccourcis :

- **RTS V242 · 16 originaux / 52 images** : pistes, intervention sur le piège,
  portage, marche à mains vides, voyageurs et états du piège. Les 52 extraits
  ouvrent chacun leur véritable source native. Les mains de portage restent vides
  dans ces PNG ; leur charge physique distincte appartient au moteur producteur.
- **Customisation · LOT13 · Alpha / hache Viking / marteau Norse** : une étude
  frontale d’Alpha issue de la référence NECA, et deux armes entières de Hunting
  Grounds issues des rendus de production Hexar / Head Hoppers pour IllFonic.

L’essai `u16-carry-left.png`, écarté pour ajout d’un anneau à la hanche, n’est pas
copié ni sélectionné. La source `u16-carry-left-corrected.png` conserve le lien
de provenance vers cet essai dans le commit producteur. La demande Jungle Hunter
LOT13 n’a livré aucun PNG ; aucune fiche fictive ne lui est attribuée.

Les anciennes tenues humaines restent archivées selon les décisions LOT12. Les
anciens identifiants, valeurs, préférences et ordre sont conservés. Les sources U16
V236 citées par la production ne figuraient pas dans cette galerie : cette reprise
ne doit pas retirer une autre identité appelée « Piégeur » sur la seule proximité
de son nom. Alpha reste documenté comme une référence individuelle, sans
généralisation à tous les Classiques ni attribution à un profil PHG.

## Preuves

- `manifest.json` : sources épinglées, copies, SHA256, blobs Git, sélection et
  exclusions ; les rectangles, pivots et ancrages d’origine restent dans les
  enregistrements producteurs complets.
- `producer/` : dix-huit fichiers de production conservés à l’identique, dont
  les trois manifestes V242 et les manifestes de corps/arsenal LOT13.
- `image-integrity.json` : décodage réel de 71 PNG, transparence, silhouettes,
  bords et comparaison des 52 rectangles RGBA avec leurs originaux.
- `baseline-registry.json` : empreintes des 3 086 fiches complètes, des 2 712
  préférées, des 75 lots et du codex avant modification ; les listes d’identifiants
  permettent de contrôler ces valeurs même après ajout d’autres lots.
- `tests/dlc-delta-recovery-20261205.test.mjs` : intégrité des fichiers,
  respect des exclusions, décodage indépendant par Sharp, liens vers les sources,
  conservation du catalogue et exposition dans le vrai composant React.
- `validation.json`, `tests.txt` et `eslint.txt` : **six tests réussis**, aucun
  échec, test ignoré ou annulé, en **3,876 s** ; ESLint sur les trois fichiers
  concernés sans diagnostic ; `git diff --check` réussi. Le lancement npm signale
  séparément le réglage d’environnement existant `http-proxy`.

À ce point de contrôle, le raccord des deux lots porte la galerie à **3 157 fiches,
77 lots et 2 783 sources préférées**. Les validations de cette étape précèdent
les éventuels packs de reconstruction produits ensuite dans la reprise globale.

Reproduction depuis la racine, avec les deux commits producteurs accessibles :

```bash
python3 production/dlc-delta-recovery-20261205/import-sources.py
node --test --test-concurrency=1 tests/dlc-delta-recovery-20261205.test.mjs
```

L’importeur n’altère ni index ni référence Git. Les fichiers natifs existants
doivent correspondre aux SHA attendus ; il refuse leur remplacement si les octets
diffèrent. Pillow sert uniquement au décodage et à la comparaison en mémoire.

## Portée

Les deux ensembles deviennent des sources consultables. Leurs fonctionnalités de
combat, équipement, quêtes, cadences et sauvegardes restent sur les branches
productrices. Les images conservent les états `generated-unvalidated`,
`not-certified-1-to-1`, `humanArtValidated:false` et `canonCertified:false`.
Leur copie exacte ne constitue pas une nouvelle validation artistique.

Le guide local de développement et la documentation installée du composant client
ont été lus. Les guides amont épinglés n’ont pas pu être ouverts dans cet
environnement ; les contrats vérifiés du projet gouvernent le raccord.

Les résultats de navigateur, les contrôles généraux et la publication finale
sont consignés séparément par la reprise globale. Ce document ne réattribue pas
les tests producteurs à cette branche et n’annonce pas de fusion en production.
