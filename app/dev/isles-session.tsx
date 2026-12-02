"use client";

import { useState } from "react";
import IslesModeV1 from "../game/IslesModeV1";
import { createMemoryStorage } from "./destinations";

const ARCHIPELAGO_TEST_SEED = 61330;

export default function IslesDevSession({ onExit }: { onExit: () => void }) {
  const [readProfileStorage] = useState(() => {
    const memory = createMemoryStorage();
    return () => memory;
  });

  return <section data-dev-native-mode="isles">
    <IslesModeV1 onExit={onExit} readProfileStorage={readProfileStorage} initialSeed={ARCHIPELAGO_TEST_SEED} embedded />
  </section>;
}
