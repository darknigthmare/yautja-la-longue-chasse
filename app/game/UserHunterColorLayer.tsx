"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { nativeHunterColorCanvasSource, prepareNativeHunterColorMaterial, type NativeHunterColorOptions } from "./hunterNativeColorCanvas";
import { userHunterHasColors, type UserHunterColorDescriptor } from "./userHunterColors";
import type { UserHunterPart } from "./userHunterVariants";

interface Props {
  part: UserHunterPart;
  descriptor: UserHunterColorDescriptor;
  /** Existing authored element keeps its load/error fallback and registration. */
  base: ReactNode;
  /** Transform applies to the complete rig frame; the canvas keeps the crop inside it. */
  style: CSSProperties;
  opacity?: number;
}

export default function UserHunterColorLayer(props: Props) {
  if (!userHunterHasColors(props.descriptor)) return props.base;
  const signature = JSON.stringify(props.descriptor);
  return <ColoredPart key={`${props.part.src}|${signature}`} {...props} signature={signature} />;
}

function ColoredPart({ part, descriptor, base, style, opacity, signature }: Props & { signature: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const src = part.src;
  useEffect(() => {
    let active = true;
    const image = new Image();
    image.decoding = "async";
    const options = JSON.parse(signature) as NativeHunterColorOptions;
    image.onload = async () => {
      await prepareNativeHunterColorMaterial(options.chromatics, options.channel);
      const canvas = ref.current;
      if (!active || !canvas) return;
      const result = nativeHunterColorCanvasSource(image, options);
      const context = canvas.getContext("2d");
      if (!result || !context) return;
      canvas.width = result.width; canvas.height = result.height;
      context.drawImage(result, 0, 0);
      setReady(true);
    };
    image.src = src;
    return () => { active = false; image.onload = null; };
  }, [src, signature]);
  const slot = `user-variant-${part.slot}`;
  const p = part.placement;
  return <>
    {!ready && base}
    <span aria-hidden="true" data-rig-placement={ready ? slot : undefined}
      data-user-part-color-mode={descriptor.mode} data-user-part-color-channel={descriptor.channel}
      data-user-part-colored={ready ? part.id : undefined}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none",
        transformOrigin: "0 0", ...style, display: ready ? style.display : "none" }}>
      <canvas ref={ref} data-rig-slot={ready ? slot : undefined} style={{ position: "absolute", pointerEvents: "none",
        left: `${p.x / 256 * 100}%`, top: `${p.y / 384 * 100}%`, width: `${p.width / 256 * 100}%`,
        height: `${p.height / 384 * 100}%`, opacity }} />
    </span>
  </>;
}
