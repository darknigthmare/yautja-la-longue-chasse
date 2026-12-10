"use client";

import { useEffect, useMemo, useState } from "react";
import { preloadSceneImagesV94 } from "./systems/nativeImagePreloadV94";

/** Pixel dimensions belong to a source image, never to its scaled rig placement.
 * Older modular parts only record placement; those retain a non-empty decoder
 * check until their source dimensions are recorded in the catalogue. */
export interface HunterRecoveryImageV258 {
  readonly src: string;
  readonly width?: number;
  readonly height?: number;
}

interface RecoveryRequestV258 {
  readonly selection: { readonly key: string };
  readonly attempt: number;
  readonly reload: boolean;
  readonly recovered?: () => void;
}

/** Explicit retry of the currently selected images, with optional initial
 * preload. A retry refreshes each exact URL before decoding it; the initial
 * preload uses the browser cache normally. Neither rewrites the appearance.
 * A changed source set or unmount cancels every in-flight request and callback. */
export function useHunterImageRecoveryV258(sources: readonly HunterRecoveryImageV258[], options: { preload?: boolean } = {}) {
  const key = JSON.stringify([...new Map(sources.map(source => [source.src, source])).values()]
    .map(({ src, width, height }) => ({ src, width, height })).sort((a, b) => a.src.localeCompare(b.src)));
  // Returning later to the same body is a new selection, not permission to
  // restart an abandoned retry from an earlier visit.
  const selection = useMemo(() => ({ key }), [key]);
  const [request, setRequest] = useState<RecoveryRequestV258 | null>(null);
  const preload = options.preload === true;
  const initial = useMemo<RecoveryRequestV258 | null>(() => preload
    ? { selection, attempt: 0, reload: false } : null, [selection, preload]);
  const current = request?.selection === selection ? request : initial;
  const [result, setResult] = useState<{ request: RecoveryRequestV258 | null; status: "loading" | "ready" | "error"; error: string | null }>(
    { request: null, status: "ready", error: null });

  useEffect(() => {
    if (!current) return;
    const selected = JSON.parse(key) as HunterRecoveryImageV258[];
    const dimensions = new Map(selected.map(source => [source.src, source]));
    let active = true;
    let recovered = false;
    const batch = preloadSceneImagesV94({
      urls: selected.map(source => source.src),
      reload: current.reload,
      validateDimensions: (src, width, height) => {
        const source = dimensions.get(src)!;
        return (source.width === undefined || source.width === width)
          && (source.height === undefined || source.height === height);
      },
      onProgress: progress => {
        if (!active) return;
        setResult({ request: current, status: progress.error ? "error" : progress.ready ? "ready" : "loading", error: progress.error });
        if (progress.ready && !recovered) {
          recovered = true;
          current.recovered?.();
        }
      },
    });
    return () => { active = false; batch.cancel(); };
  }, [key, current]);

  const status = !current ? "idle" : result.request === current ? result.status : "loading";
  return {
    status,
    error: current && result.request === current ? result.error : null,
    attempt: current?.attempt ?? 0,
    retry: (recovered?: () => void) => setRequest(previous => ({ selection, attempt: (previous?.attempt ?? 0) + 1, reload: true, recovered })),
  };
}
