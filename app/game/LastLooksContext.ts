"use client";
import { createContext } from "react";
import type { LastLooksLedger, LookChange } from "./systems/lastLooks";

export const LastLooksContext = createContext<{
  ledger?: LastLooksLedger;
  playSound: (sound: "mask-on" | "mask-off" | "scan" | "ceremony-rack" | "trophy") => void;
  commit: (change: LookChange) => boolean;
} | null>(null);
