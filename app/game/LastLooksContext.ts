"use client";
import { createContext } from "react";
import type { LastLooksLedger, LookChange } from "./systems/lastLooks";

export const LastLooksContext = createContext<{
  ledger?: LastLooksLedger;
  effectsLevel?: number;
  playSound: (sound: "mask-on" | "mask-off" | "scan" | "ceremony-rack") => void;
  commit: (change: LookChange) => boolean;
} | null>(null);
