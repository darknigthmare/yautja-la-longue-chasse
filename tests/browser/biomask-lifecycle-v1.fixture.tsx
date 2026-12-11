import { createRoot } from "react-dom/client";
import BiomaskLifecycleLab from "../../app/dev/biomask-lifecycle/BiomaskLifecycleLab";
import type { HunterBodyMorphId } from "../../app/game/types";

const query = new URLSearchParams(location.search), morph = query.get("morph"), mask = query.get("mask");
const initialMorph = morph && ["classic", "elder", "super", "feral", "huntress", "young"].includes(morph) ? morph as HunterBodyMorphId : "classic";
const initialMaskId = mask === "feral" || mask === "wolf" ? mask : "jungle";
createRoot(document.getElementById("root")!).render(<BiomaskLifecycleLab initialMorph={initialMorph} initialMaskId={initialMaskId} />);
