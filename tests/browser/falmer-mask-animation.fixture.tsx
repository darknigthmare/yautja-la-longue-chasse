import { useState } from "react";
import { createRoot } from "react-dom/client";
import UserFalmerAnimationWorkbench from "../../app/game/UserFalmerAnimationWorkbench";
import { selectUserHunterPart, selectUserHunterVariant } from "../../app/game/userHunterVariants";
import { defaultSave, loadSave, writeSaveWithStatus } from "../../app/game/save";
import type { HunterAppearance } from "../../app/game/types";

const KEY = "falmer-animation-review-20261206";
function Fixture() {
  const [save, setSave] = useState(() => {
    if (new URL(location.href).searchParams.has("reset")) localStorage.removeItem(KEY);
    if (localStorage.getItem(KEY)) return loadSave(localStorage, KEY);
    const initial = defaultSave("2026-12-06T00:00:00Z");
    initial.appearance = selectUserHunterPart(selectUserHunterVariant(initial.appearance, "series02-rhino-rider"),
      "mask", "series02-mask-falmer-covered");
    writeSaveWithStatus(initial, localStorage, KEY);
    return initial;
  });
  const choose = (appearance: HunterAppearance) => {
    const next = { ...save, appearance };
    if (writeSaveWithStatus(next, localStorage, KEY).persisted) setSave(loadSave(localStorage, KEY));
  };
  const rider = (id: string) => choose(selectUserHunterPart(selectUserHunterVariant(save.appearance, id), "mask",
    save.appearance.userVariant?.partOverrides.mask ?? "series02-mask-falmer-covered"));
  return <main style={{ maxWidth: "900px", margin: "0 auto" }}>
    <div><button type="button" data-falmer-rider="rhino" onClick={() => rider("series02-rhino-rider")}>Cavalier rhinocéros</button>
      <button type="button" data-falmer-rider="biomech" onClick={() => rider("series02-biomech-rider")}>Cavalier biomécanique</button>
      <button type="button" data-falmer-remove onClick={() => choose(selectUserHunterPart(save.appearance, "mask", null))}>Retirer le masque</button></div>
    <UserFalmerAnimationWorkbench appearance={save.appearance} onChange={choose} loadout={save.loadout} />
    <output data-falmer-save style={{ display: "none" }}>{JSON.stringify(save.appearance)}</output>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
