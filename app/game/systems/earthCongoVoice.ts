import type { EarthFieldChoice } from "./earthFieldContracts";

export const CONGO_VOICES = [
  { id: "releve", frequency: "A", title: "La relève", words: "La relève est dans la clairière. Je répète, la clairière." },
  { id: "pirogue", frequency: "B", title: "La pirogue", words: "Une pirogue approche. Rendez-vous à la clairière." },
  { id: "guetteur", frequency: "B", title: "Le guetteur", words: "Ici le guetteur. Du mouvement à la clairière." },
] as const;

export const CONGO_OUTPUTS = { voix: "À voix haute", radio: "Sur la radio du camp" } as const;
export type CongoOutput = keyof typeof CONGO_OUTPUTS;
export type CongoVoice = typeof CONGO_VOICES[number];
export type CongoFrequency = CongoVoice["frequency"];

/** Called only after the native order AND its save have returned success. */
export function congoCapturedFrequencyV270(contractId: string, goalId: string | undefined, commandKind: string, accepted: boolean): CongoFrequency | null {
  if (!accepted || contractId !== "T-CT-07A" || commandKind !== "interact") return null;
  return goalId === "radios-a" ? "A" : goalId === "radios-b" ? "B" : null;
}

export function congoVoiceRecorded(voice: CongoVoice, completed: readonly string[]) {
  return completed.includes(voice.frequency === "A" ? "radios-a" : "radios-b");
}

export const CONGO_VOICE_CHOICES: readonly EarthFieldChoice[] = CONGO_VOICES.flatMap(voice =>
  Object.entries(CONGO_OUTPUTS).map(([output, label]) => ({
    id: voice.id + "-" + output,
    label: voice.title + " · " + label,
    report: "Imitation " + (output === "radio" ? "sur la radio du camp" : "à voix haute") +
      " · « " + voice.words + " » La patrouille a quitté le camp pour la clairière.",
  })),
);
