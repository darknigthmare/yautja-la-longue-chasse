"use client";

import { createContext, useContext, useEffect, useRef } from 'react';

/** A mounted native scene reports whether its own simulation is running. */
export const PlanetaryClockContextV1 = createContext<((owner: symbol, active: boolean | null) => void) | null>(null);

export function usePlanetarySceneActivityV1(active: boolean): void {
  const report = useContext(PlanetaryClockContextV1);
  const owner = useRef(Symbol('planetary-scene'));
  useEffect(() => { report?.(owner.current, active); }, [active, report]);
  useEffect(() => {
    const id = owner.current;
    return () => report?.(id, null);
  }, [report]);
}
