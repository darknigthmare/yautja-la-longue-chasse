# SPEE · Exploration spatiale et planétaire

**Yautja — La Longue Chasse · V11.0 · 20 décembre 2026**

[Lire le dossier de décision](SPEE_Consolidation_V110.md) · [Ouvrir la matrice Excel](SPEE_Matrice_V11.xlsx) · [Consulter les blocages](SPEE_G00.md) · [Reprendre le premier lot](SPEE_Ordonnancement_V109.md)

La première boucle à tester relie le hangar du Clan Ship à Verdant dans le même appareil personnel, avec une reconnaissance au sol et un retour sans combat obligatoire. **La réalisation de SPEE reste à commencer.** Le jeu historique reste le choix par défaut.

![Verdant en jeu dans le mode historique de The Isles](https://raw.githubusercontent.com/darknigthmare/yautja-la-longue-chasse/7cf808603b674328b0146d313f4cbb0ee981ba26/production/qa/evidence/isles-performance-20261212/9.1-verdant.png)

*Capture historique du 12 décembre 2026, zone 9.1 de l’archipel. [Fichier d’origine](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/qa/evidence/isles-performance-20261212/9.1-verdant.png) et [mesures de cette session](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/qa/evidence/isles-performance-20261212/summary.md). Le repère de la carte Verdant libre est distinct.*

## Accès par besoin

| Version | Document | Données associées |
|---|---|---|
| 10.1 | [Retrouver un critère, la Bible et les classeurs](SPEE_Tracabilite_V101.md) | [150 critères](tracabilite.csv) · [246 lignes R7](registre_r7.csv) · [9 classeurs](provenance_excel.json) |
| 10.2 | [Identifier le code existant et ses limites](SPEE_Systemes_Natifs_V102.md) | [73 repères](systemes.csv) · [9 demandes de fusion](branches.csv) |
| 10.3 | [Contrôler les ressources physiques](SPEE_Inventaire_Physique_V103.md) | [322 fichiers](assets.csv) · [Empreintes et décodages](preuves_assets.csv) · [80 GLB et 17 Blender](fichiers_3d.csv) |
| 10.4 | [Identifier les modèles et animations manquants](SPEE_Manquants_3D_V104.md) | [Travaux par priorité](modeles.csv) |
| 10.5 | [Raccorder les identités à Yautja_Base](SPEE_Correspondances_Base_V105.md) | [236 entrées](base.csv) |
| 10.6 | [Résoudre les incompatibilités](SPEE_Dependances_V106.md) | Échelle, appareils, morphologies, stockage et reprise |
| 10.7 | [Préparer la production 3D](SPEE_Production_Modeles_V107.md) | [56 travaux et leurs dépendances](modeles.csv) |
| 10.8 | [Exécuter les essais en situation](SPEE_Validation_Ingame_V108.md) | [65 fiches](scenarios.csv) · [Témoin historique](SPEE_Baseline_Historique.md) |
| 10.9 | [Planifier les branches et les retours arrière](SPEE_Ordonnancement_V109.md) | [15 tickets et 10 extensions proposées](tickets.csv) |
| 11.0 | [Décider du démarrage](SPEE_Consolidation_V110.md) | [État de G00](SPEE_G00.md) |

## Contrôler une copie

Depuis le répertoire du dossier extrait, sous Python 3.9 ou ultérieur, lancer la commande suivante. Elle compare le contenu au manifeste puis contrôle les registres, références et dépendances. Utiliser une copie intacte, sans fichier ajouté par l’éditeur. Pour renseigner le suivi, travailler sur une copie séparée du classeur.

```sh
python3 qa/verifier_dossier.py --empreintes
```

Pour une copie de travail du jeu contenant les sources de référence, lancer les commandes ci-dessous depuis la racine du jeu. Adapter le chemin du dossier si celui-ci est extrait à côté du dépôt. Le dernier contrôle utilise Node 24 et les 33 fichiers exacts du relevé. Les tests ne démarrent pas le rendu SPEE.

```sh
python3 docs/spee/qa/verifier_excel.py .
python3 docs/spee/qa/verifier_assets.py . --inventaire
sh docs/spee/qa/rejouer.sh
```

## Documents de conception antérieurs

La [Bible SPEE](SPEE_Bible.md), la [feuille de route](SPEE_Roadmap.md), l’[audit d’intégration](SPEE_Audit_Integration.md) et le [prompt maître](SPEE_Prompt_Astra.md) incluent une mise à jour V11 à leur fin. Lire la [décision de cohabitation](SPEE_Architecture_Cohabitation_V82.md) avant toute proposition de migration. La numérotation compacte des fichiers est historique. `V11` désigne l’ancien audit 1.1 et `V110` la consolidation 11.0.
