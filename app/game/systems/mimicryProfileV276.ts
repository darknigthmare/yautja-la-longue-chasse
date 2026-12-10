import { cloneMimicryProgramV275, normalizeMimicryProgramV275,
  type MimicryProgramV275 } from "./mimicryProgramV275";

/** LLH's remembered programming belongs to one campaign, not one deployed trap. */
export interface MimicryProfileV276 {
  readonly version: 1;
  readonly owner: string;
  readonly program: MimicryProgramV275;
}
export interface MimicryProfileContextV276 {
  readonly owner: string;
  readonly availableClipIds: readonly string[];
}
export type MimicryProfileInspectionV276 = {
  status: "valid";
  profile: MimicryProfileV276;
} | { status: "absent" | "invalid" | "future-version"; profile: null };

const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const validOwner = (value: unknown): value is string => typeof value === "string" &&
  value.length <= 64 && Number.isFinite(Date.parse(value));
const isProgram = (value: unknown): value is Record<string, unknown> =>
  object(value) && Object.hasOwn(value, "version") && value.version === 1;

/** Media paths, availability and campaign ownership always come from native data. */
export function inspectMimicryProfileV276(value: unknown, context: MimicryProfileContextV276): MimicryProfileInspectionV276 {
  if (value === undefined || value === null) return { status: "absent", profile: null };
  if (!object(value)) return { status: "invalid", profile: null };
  if (Object.hasOwn(value, "version") && typeof value.version === "number" && value.version > 1)
    return { status: "future-version", profile: null };
  if (!validOwner(context.owner) || !Object.hasOwn(value, "version") || value.version !== 1 ||
      !Object.hasOwn(value, "owner") || value.owner !== context.owner ||
      !Object.hasOwn(value, "program") || !isProgram(value.program)) return { status: "invalid", profile: null };
  return { status: "valid", profile: { version: 1, owner: context.owner,
    program: normalizeMimicryProgramV275(value.program, context.availableClipIds) } };
}

export function normalizeMimicryProfileV276(value: unknown, context: MimicryProfileContextV276): MimicryProfileV276 | null {
  return inspectMimicryProfileV276(value, context).profile;
}

/** Return a proposal; the campaign writer must confirm persistence before using it. */
export function createMimicryProfileV276(program: unknown, context: MimicryProfileContextV276): MimicryProfileV276 | null {
  if (!validOwner(context.owner) || !isProgram(program)) return null;
  return { version: 1, owner: context.owner,
    program: normalizeMimicryProgramV275(program, context.availableClipIds) };
}

/** Retry rewinds the world, not the player's programming choice. A confirmed
 * campaign choice can be newer than the last world checkpoint, so resume keeps
 * that durable choice. Older campaigns inherit their checkpoint's program. */
export function resolveMimicryProgramV276(input: {
  mode: "new" | "retry" | "resume";
  profile?: MimicryProfileV276 | null;
  currentProgram?: unknown;
  checkpointProgram?: unknown;
  availableClipIds: readonly string[];
}): MimicryProgramV275 {
  const saved = input.profile?.program;
  const choices = input.mode === "retry" ? [input.currentProgram, saved, input.checkpointProgram]
    : input.mode === "resume" ? [saved, input.checkpointProgram] : [saved];
  const selected = choices.find(isProgram);
  return cloneMimicryProgramV275(normalizeMimicryProgramV275(selected, input.availableClipIds));
}
