# Qualification locale — dépôts régionaux

**11 décembre 2026.** Base : `2f00adf86d07e29bdcf4a50a9ffb60a9202c4ec2`, descendant documentaire de la tête fonctionnelle `71c55f15722b0b7cad3264535c14950b07da59b7`. Les empreintes des fichiers réellement modifiés sont dans [summary.json](summary.json). Les sources du banc navigateur sont aussi conservées intégralement par empreinte dans son rapport.

## Résultats finaux

| Preuve | Résultat |
| --- | --- |
| [Domaine et callback racine](cargo-domain-root.log) | 18 tests réussis, dont une extraction complète du moteur natif et les deux incidents d’écriture du vrai callback |
| [Compatibilité](compatibility.log), [JUnit](compatibility.junit.xml) | 35 tests dans six fichiers : mallette, sauvegardes, remplacements, anciens journaux, départs et réessais racine |
| [Navigateur final](browser/report.json) | 106 contrôles, 885 SHA256 stables, zéro erreur JavaScript/console ou requête échouée |
| [Ressources observées](browser/observed-assets.json) | 125 chemins d’assets originaux demandés ; aucun substitut ou fichier absent |
| [Lint borné](lint-bounded.log) | Dix fichiers, sortie 0, zéro avertissement ; un log vide signifie absence de diagnostic pour cette commande réussie |

Les **53 tests locaux distincts** ne s’ajoutent pas aux anciens totaux V3 : les 35 contrôles de compatibilité rejouent en partie des suites déjà qualifiées sur d’autres sources. Le navigateur constitue une catégorie de preuve distincte. Ses neuf captures montrent le dossier, l’accès depuis le camp, les refus d’écriture, l’interface à 320 px, la reprise, l’abandon et le dépôt partagé avec la voie haute.

Captures relues dans cette reprise : [panneau mobile](browser/05-mobile-confirmed-stock-top.png), [premier accès](browser/02-camp-physically-reached.png) et [revisite haute](browser/08-other-route-shared-camp.png). Titre, stocks, capacité, commandes et avertissement restent lisibles ; le panneau mobile se parcourt verticalement. Cette inspection ne constitue pas une validation artistique humaine.

## Portée de la recette

Le banc monte le dossier, l’expédition, HuntCanvas et le panneau de production, avec le vrai writer. Rang Blooded, déblocages Wolf et camp historique sont des préconditions déclarées. Le stock utilise l’initialiseur existant. Après départ, aucune donnée de position, d’objectif, de santé, de stock, d’horloge ou de checkpoint n’est injectée.

La recette vérifie le débit au départ, la marche au camp, le dépôt, le retrait, les deux pannes de confirmation, la conservation de la même commande/candidature, le rejet d’un rollback, la suspension, le rechargement, l’abandon et la revisite haute. La réussite physique par navette est prouvée séparément dans les 18 tests du domaine ; le navigateur clôt sa première sortie par abandon.

Pour le cycle de vie, Playwright maintenait le focus de ses pages headless. Le banc ouvre un autre onglet et désactive temporairement cette émulation avant minimisation/restauration de fenêtre. Il observe alors de vrais `blur` et `focus` avec `isTrusted=true`. Il émet aussi un `pagehide` explicitement synthétique, sans modifier la simulation. Les dix écritures primaires restent au même nombre, le candidat cargo reste identique et aucun checkpoint concurrent n’est soumis. La reprise confirmée ne nécessite aucun second déblocage natif.

Chromium local : **158.0.8127.0**, fourni par `@sparticuz/chromium@158.0.1` dans un dossier de QA isolé après un refus HTTP 403 du CDN Playwright. Le `package.json` et le lockfile du projet restent inchangés. La CI utilise son installation Chromium habituelle. Le rendu est Canvas 2D logiciel, avec React production minifié ; aucune performance matérielle ou navigation complète GameClient n’est revendiquée.

## Essais conservés et limites

| Essai | Résultat conservé |
| --- | --- |
| [01](browser-attempt-01.json) | Entrée synthétique esbuild initialement traitée comme un fichier à hasher ; correction du banc |
| [02](browser-attempt-02.json) | Opt-in de lecture QA native absent ; correction du banc |
| [03](browser-attempt-03.json) | Parcours comportemental passé, mais sources modifiées pendant l’exécution ; non qualifié |
| [04](browser-attempt-04.json) | Focus headless maintenu par Playwright ; mécanisme de diagnostic du blur corrigé |
| [05](browser-attempt-05.json) | 106 contrôles passés, mais correctif de focus HuntCanvas encore modifié pendant le passage ; non qualifié |
| [06](browser/report.json) | Passage final qualifié, sources stables |

Les rapports bruts des essais exploratoires restent versionnés sans réécriture. Seules les captures du passage final sont publiées ici ; les captures exploratoires restent dans les dossiers scratch d’origine.

Le [typage local](typecheck-local.json) s’est arrêté à la limite V8 de 2 048 Mio, sortie 134. Le [lint incluant les deux grands composants](lint-final.log.gz) s’est arrêté à 1 536 Mio, sortie 134. Aucun de ces arrêts n’est annoncé réussi ou assimilé à un diagnostic TypeScript. Le lint borné final concerne tous les fichiers TS/TSX/MJS modifiés sauf GameClient et HuntCanvas. Ces deux grands composants demandent la qualification distante du nouveau source.

L’[audit CI de 71c55f15](previous-head-ci-audit.json) concerne exclusivement la tête précédente. La [transmission d’inventaire](inventory-before-publication.json) vérifie les treize gardes et prévoit le delta ; elle n’est ni un candidat officiel ni une admission. Le producteur GitHub doit créer le nouvel inventaire, dont les octets et le reçu seront revus séparément. Aucune fusion ou mise en production n’est attestée par ce dossier local.
