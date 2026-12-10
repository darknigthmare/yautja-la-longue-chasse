# Diagnostic officiel : fixture Isles et vision native

Tête publiée : `aaee37bd3e6f09b2c62231ce4878bcdbbd142ecb`.
Run 48563588957, job 149212181795 :
https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48563588957/job/149212181795

L’étape de tests des claims, images originales, combat et sauvegardes a réussi. L’étape suivante « Typecheck the live game » lance `npm run typecheck`, donc `tsc --noEmit`, et termine avec le code 2. Le lint suivant est skipped.

## Diagnostic intégral

Le journal contient un seul diagnostic TypeScript : TS7053 dans `tests/browser/isles-vision-render-v272.fixture.ts`, ligne 36, colonne 21. Le peintre indexe son tableau `Record<VisionMode, [string,string]>` avec `frame.visionMode`, de type `VisionRenderMode`. Le message précise que la propriété `native-red` manque au tableau.

`app/game/visionMaterials.ts` définit volontairement deux types : `VisionMode` contient les quatre préférences électroniques sélectionnables ; `VisionRenderMode = VisionMode | "native-red"` ajoute l’état de rendu d’un chasseur sans assistance. `IslesViewStateV1.vision` et `ModularHunterCanvasFrame.visionMode` utilisent bien ce second type.

La fixture a le même blob Git `f5985145c4818ed4967a38580ebf3ac20e260509` dans d361, la tête fixée de #319 et le commit commun local. Toutefois, le champ `ModularHunterCanvasFrame.visionMode` passe de `VisionMode` dans d361 à `VisionRenderMode` dans la tête fixée de #319. Le tableau inchangé devient insuffisant après cet élargissement. Le checkout V136 inclut bien `/tests/` aux deux têtes : la fixture n’en est pas exclue. Cela explique que le typecheck d361 ait pu réussir. La première attribution à un défaut déjà présent dans d361 était donc incorrecte et est rectifiée ici.

## Correctif sémantique minimal proposé, non appliqué

Dans la seule fixture :

1. Importer `VisionRenderMode` à la place de `VisionMode`.
2. Déclarer `nativeColours: Record<VisionRenderMode, [string, string]>`.
3. Ajouter une entrée `"native-red": ["#e8450a", "#600303"]`. Ces deux couleurs existent déjà dans les bornes de `NATIVE_RED_STOPS` (232,69,10 et 96,3,3). Elles servent de deux couleurs témoins déjà traitées pour le peintre synthétique de la fixture ; elles n’ajoutent aucun asset ni aucune preuve artistique.
4. Accepter `VisionRenderMode` dans le helper `render(vision, moving)`.
5. Ajouter `"native-red"` aux valeurs de la boucle du contrôle WebGL existant « already coloured native canvas crosses the actual attachment shader exactly once ».

Le contrôle reste l’un des cinq contrôles existants attendus par `qa-isles-vision-render-v272.mjs`. Il vérifie alors les cinq états de rendu avec les vrais pixels du renderer, sans changer le nombre de préférences électroniques ni le comportement de sauvegarde. Aucun cast de `native-red` vers `VisionMode`, aucune normalisation vers `normal` et aucune modification du moteur ne sont nécessaires.

Le test Node `tests/isles-vision-render-v272.test.mjs` exerce déjà le passage de `native-red` au peintre et l’index du shader. La recette navigateur couvre actuellement seulement les quatre états électroniques ; étendre sa boucle ferme ce manque de couverture.

Aucune modification de source ni publication n’a été effectuée pendant ce diagnostic. Le reçu JSON voisin lie le journal complet à son empreinte SHA256.

## Confirmations officielles supplémentaires

Les jobs V136 149212181888 (run 48563588923) et Wolf castle 149212181158 (run 48563588777) échouent à leur typecheck avec le même unique TS7053. Aucun second diagnostic TypeScript ne figure dans leurs journaux. Le build V136 et les étapes suivantes sont skipped ; il ne faut pas les déclarer exécutés.
