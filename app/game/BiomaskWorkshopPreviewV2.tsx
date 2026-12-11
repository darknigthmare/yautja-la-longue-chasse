"use client";

import { useEffect, useRef, useState } from "react";
import { findBiomaskEdition } from "./biomaskEditions.ts";
import { PRESERVED_BIOMASKS_V62, REFERENCE_BIOMASKS_V62 } from "./biomaskCatalogueV62";
import { conceptBiomaskV133 } from "./conceptBiomasksV133";
import { drawBiomaskDamageV1 } from "./biomaskPresentationV1";
import { hunterMaskThumbnailPath } from "./hunterVisuals";
import { USER_HUNTER_PARTS, userHunterPartOwnerName } from "./userHunterVariants";
import { userHunterSourceBitmapV1, type UserHunterSourceRectV1 } from "./userHunterSourceRectV1";

export interface BiomaskWorkshopIdentityV2 { label: string; source: string | null; detail: string; sourceRect?: UserHunterSourceRectV1 }

/** Resolve the saved identity against existing art; unknown IDs never borrow a
 * different mask. The preview is a model view, not an item present on the bench. */
export function biomaskWorkshopIdentityV2(maskId: string): BiomaskWorkshopIdentityV2 {
  const part = USER_HUNTER_PARTS.find(value => value.id === maskId && value.slot === "mask");
  if (part) return { label: part.name, source: part.src, detail: userHunterPartOwnerName(part),
    ...(part.sourceRect ? { sourceRect: part.sourceRect } : {}) };
  const edition = findBiomaskEdition(maskId);
  if (edition) return { label: edition.label, source: edition.face, detail: edition.editionLabel };
  const reference = REFERENCE_BIOMASKS_V62.find(value => value.id === maskId);
  if (reference) return { label: reference.label, source: hunterMaskThumbnailPath(reference.id), detail: reference.work };
  const preserved = PRESERVED_BIOMASKS_V62.find(value => value.id === maskId);
  if (preserved) return { label: preserved.label, source: hunterMaskThumbnailPath(preserved.id), detail: "Création du clan" };
  const concept = conceptBiomaskV133(maskId);
  if (concept) return { label: concept.name, source: concept.assetPath, detail: "Création du clan" };
  return { label: "Biomask enregistré", source: null, detail: "Fiche visuelle indisponible" };
}

/** One bounded, static raster from the original selected source. No compositor
 * loop, replacement art, item grant or wall-clock repair animation is involved. */
export default function BiomaskWorkshopPreviewV2({ identity, condition, lost }: {
  identity: BiomaskWorkshopIdentityV2; condition: number; lost: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">(identity.source ? "loading" : "unavailable");
  const sourceRectKey = JSON.stringify(identity.sourceRect ?? null);
  useEffect(() => {
    const target = canvas.current, context = target?.getContext("2d");
    if (!target || !context || !identity.source) return;
    let active = true;
    const source = new Image(); source.decoding = "async";
    source.onload = () => {
      if (!active) return;
      try {
        const rect = JSON.parse(sourceRectKey) as UserHunterSourceRectV1 | null;
        const viewport = rect ? userHunterSourceBitmapV1(source, rect) : source;
        if (!viewport) throw new Error("Incompatible source viewport");
        const viewportWidth = rect?.width ?? source.naturalWidth;
        const viewportHeight = rect?.height ?? source.naturalHeight;
        const raster = document.createElement("canvas");
        const scale = Math.min(1, 512 / Math.max(viewportWidth, viewportHeight));
        raster.width = Math.max(1, Math.round(viewportWidth * scale));
        raster.height = Math.max(1, Math.round(viewportHeight * scale));
        const read = raster.getContext("2d", { willReadFrequently: true });
        if (!read) throw new Error("Canvas unavailable");
        read.drawImage(viewport, 0, 0, raster.width, raster.height);
        const rgba = read.getImageData(0, 0, raster.width, raster.height).data;
        let left = raster.width, right = 0, top = raster.height, bottom = 0;
        for (let y = 0; y < raster.height; y++) for (let x = 0; x < raster.width; x++) {
          if (rgba[(y * raster.width + x) * 4 + 3] < 16) continue;
          left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
        }
        if (right <= left || bottom <= top) throw new Error("Empty source");
        const width = right - left, height = bottom - top, fit = Math.min(228 / width, 220 / height);
        const displayWidth = width * fit, displayHeight = height * fit;
        const x = (target.width - displayWidth) / 2, y = (target.height - displayHeight) / 2;
        context.clearRect(0, 0, target.width, target.height);
        context.drawImage(raster, left, top, width, height, x, y, displayWidth, displayHeight);
        context.save(); context.globalCompositeOperation = "source-atop";
        drawBiomaskDamageV1(context, { a: displayWidth / 100, b: 0, c: 0, d: displayHeight / 100, e: x, f: y },
          { x: 0, y: 0, width: 100, height: 100 }, condition);
        context.restore(); raster.width = raster.height = 1; setStatus("ready");
      } catch { setStatus("unavailable"); }
    };
    source.onerror = () => { if (active) setStatus("unavailable"); };
    source.src = identity.source;
    return () => { active = false; source.onload = null; source.onerror = null; };
  }, [condition, identity.source, sourceRectKey]);

  return <div data-biomask-workshop-preview={status} data-unavailable={lost || undefined}>
    <canvas ref={canvas} width={280} height={264} role="img" aria-label={`${identity.label} · vue du modèle enregistré${lost ? ", équipement indisponible" : ""}`} />
    {status !== "ready" && <p>{status === "loading" ? "Chargement de la vue du modèle…" : "La vue de cette pièce n’est pas disponible."}</p>}
  </div>;
}
