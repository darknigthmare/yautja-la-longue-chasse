"use client";

/* eslint-disable @next/next/no-img-element -- ship catalogue art keeps its native alpha and fit */
import { useId } from "react";
import { shipHullPaintMatrix } from "./systems/shipAppearance";

export default function ShipHullImage({ src, alt, paint }: { src: string; alt: string; paint: string | null }) {
  const filterId = "ship-hull-" + useId().replace(/[^\w-]/g, "");
  return <>
    {paint && (
      <svg aria-hidden="true" focusable="false" width={0} height={0} style={{ position: "absolute", pointerEvents: "none" }}>
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
            <feColorMatrix type="matrix" values={shipHullPaintMatrix(paint)} />
          </filter>
        </defs>
      </svg>
    )}
    <img src={src} alt={alt} aria-hidden={alt ? undefined : true} draggable={false}
      data-ship-hull-color={paint ?? undefined} style={paint ? { filter: "url(#" + filterId + ")" } : undefined} />
  </>;
}
