"use client";

import { useState } from "react";
import { dorsalImageSourceV258, retryDorsalImageV258 } from "./hunterDorsalImageRetryV258";

/** Parent keys by original source. A retry replaces the SVG image node so a
 * late event from the previous request cannot alter the current request. */
export default function DorsalSourceImageV258({ src, width, height }: {
  src: string; width: number; height: number;
}) {
  const [href, setHref] = useState(() => dorsalImageSourceV258(src));
  return <image key={href} href={href} data-dorsal-image-source-v258={src}
    x={0} y={0} width={width} height={height}
    onError={() => setHref(retryDorsalImageV258(src, href))} />;
}
