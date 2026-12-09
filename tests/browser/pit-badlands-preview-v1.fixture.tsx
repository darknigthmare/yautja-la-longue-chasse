import { createRoot } from "react-dom/client";
import PitStagePreview, { type PitStagePreviewStatus } from "../../app/game/PitStagePreview";
import { PIT_BADLANDS_AMBER_CAVE_V1 } from "../../app/game/systems/pitBadlandsArenaV1";

function observePreview(arenaId: string, status: PitStagePreviewStatus) {
  document.documentElement.dataset.badlandsArena = arenaId;
  document.documentElement.dataset.badlandsPreviewStatus = status;
}

createRoot(document.getElementById("root")!).render(
  <PitStagePreview arenaId={PIT_BADLANDS_AMBER_CAVE_V1.id} reducedMotion highContrast={false} onStatus={observePreview} />,
);
