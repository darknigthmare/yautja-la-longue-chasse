"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { MimicryProfileV276 } from "./systems/mimicryProfileV276";
import type { MimicryProgramV275 } from "./systems/mimicryProgramV275";
import type { GameSceneAudio } from "./systems/sceneAudio";
import type { YautjaVocalFactory } from "./systems/yautjaVocalAudio";

export interface HuntFieldAudioServicesV275 {
  readonly createSceneAudio: () => GameSceneAudio | null;
  readonly createYautjaVocalAudio: YautjaVocalFactory;
  readonly mimicryCompletedV275: readonly string[];
  readonly mimicryProfileV276?: MimicryProfileV276 | null;
  /** True only after the native campaign writer confirms the exact stored bytes. */
  readonly commitMimicryProgramV276?: (program: MimicryProgramV275) => boolean;
}

const HuntFieldAudioContextV275 = createContext<HuntFieldAudioServicesV275 | null>(null);

/** Descendant hunt hosts share the campaign-owned audio bus. This provider never
 * creates an AudioContext or owns a playing channel; each HuntCanvas disposes its own. */
export function HuntFieldAudioProviderV275({
  createSceneAudio, createYautjaVocalAudio, mimicryCompletedV275, mimicryProfileV276, commitMimicryProgramV276, children,
}: HuntFieldAudioServicesV275 & { children: ReactNode }) {
  const completedKey = ["radios-a", "radios-b"]
    .filter(goal => mimicryCompletedV275.includes(goal)).join("|");
  const services = useMemo<HuntFieldAudioServicesV275>(() => ({
    createSceneAudio,
    createYautjaVocalAudio,
    mimicryCompletedV275: Object.freeze(completedKey ? completedKey.split("|") : []),
    mimicryProfileV276, commitMimicryProgramV276,
  }), [createSceneAudio, createYautjaVocalAudio, completedKey, mimicryProfileV276, commitMimicryProgramV276]);
  return <HuntFieldAudioContextV275.Provider value={services}>{children}</HuntFieldAudioContextV275.Provider>;
}

/** Standalone consumers retain their explicit factories when no campaign provider exists. */
export function useHuntFieldAudioV275(): HuntFieldAudioServicesV275 | null {
  return useContext(HuntFieldAudioContextV275);
}
