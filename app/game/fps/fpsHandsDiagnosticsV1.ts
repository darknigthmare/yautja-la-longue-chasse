import { projectFpsHandsPointV1, resolveFpsHandsLayoutV1, type FpsHandsFrameV1, type FpsHandsPortV1 } from "./fpsHandsV1";

interface FpsHudCssRectV1 { left: number; top: number; right: number; bottom: number; width: number; height: number }
interface FpsHudBottomOcclusionV1 {
  canvas: FpsHudCssRectV1;
  paddingCss: number;
  insetBottomCss: number;
  obstructions: readonly { name: string; rect: FpsHudCssRectV1 }[];
}
const fpsHudBottomOcclusionsV1 = new WeakMap<HTMLCanvasElement, FpsHudBottomOcclusionV1>();
const fpsHudCssRectV1 = (rect: DOMRect): FpsHudCssRectV1 => ({ left: rect.left, top: rect.top,
  right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height });

/** Observer-driven DOM layout only. No game state, clock or foreground changes. */
export function measureFpsHudBottomOcclusionV1(canvas: HTMLCanvasElement,
  obstructions: readonly { name: string; element: HTMLElement | null }[], paddingCss = 8): void {
  const bounds = fpsHudCssRectV1(canvas.getBoundingClientRect());
  const visible = obstructions.flatMap(({ name, element }) => {
    if (!element) return [];
    const rect = fpsHudCssRectV1(element.getBoundingClientRect());
    return rect.width > 0 && rect.height > 0 && rect.left < bounds.right && rect.right > bounds.left &&
      rect.top < bounds.bottom && rect.bottom > bounds.top ? [{ name, rect }] : [];
  });
  const insetBottomCss = Math.min(bounds.height, Math.max(0, ...visible.map(({ rect }) =>
    bounds.bottom - Math.max(bounds.top, rect.top) + paddingCss)));
  fpsHudBottomOcclusionsV1.set(canvas, { canvas: bounds, paddingCss, insetBottomCss, obstructions: visible });
}

export function clearFpsHudBottomOcclusionV1(canvas: HTMLCanvasElement): void { fpsHudBottomOcclusionsV1.delete(canvas); }

/** All exported rectangles are snapshots; physical coordinates share the HUD's canvas. */
export function fpsHudBottomOcclusionV1(canvas: HTMLCanvasElement, width: number, height: number) {
  const measured = fpsHudBottomOcclusionsV1.get(canvas);
  if (!measured) return { insetBottom: 0, insetBottomCss: 0, paddingCss: 8, cssCanvas: null,
    coordinates: "canvas-backing-store" as const, obstructions: [] };
  const scaleX = width / Math.max(1, measured.canvas.width), scaleY = height / Math.max(1, measured.canvas.height);
  return { insetBottom: Math.min(height, measured.insetBottomCss * scaleY), insetBottomCss: measured.insetBottomCss,
    paddingCss: measured.paddingCss, cssCanvas: { ...measured.canvas }, coordinates: "canvas-backing-store" as const,
    obstructions: measured.obstructions.map(({ name, rect }) => ({ name, css: { ...rect },
      physical: { x: (rect.left - measured.canvas.left) * scaleX, y: (rect.top - measured.canvas.top) * scaleY,
        width: rect.width * scaleX, height: rect.height * scaleY } })) };
}

/** Read-only QA evidence from the same frame contract as the production painter. */
export function fpsHandsDiagnosticsV1(frame: FpsHandsFrameV1, width: number, height: number) {
  const layout = resolveFpsHandsLayoutV1(frame, width, height);
  const foreground = layout.foreground;
  const foregroundHand = (side: "left" | "right") => foreground ? {
    grip: projectFpsHandsPointV1(foreground.hands[side].grip, layout.camera),
    wrist: projectFpsHandsPointV1(foreground.hands[side].wrist, layout.camera),
    cutBoundary: foreground.hands[side].cutBoundary.map(point => projectFpsHandsPointV1(point, layout.camera)),
  } : null;
  const hand = (port: FpsHandsPortV1) => ({
    side: port.side, pose: port.pose, requestedRole: port.requestedRole, artSource: port.artSource,
    contactBasis: port.contactBasis,
    ...(port.closingGrip?.art ? { closingGrip: { src: port.closingGrip.art.src,
      crop: [...port.closingGrip.art.crop], pose: port.closingGrip.pose,
      wrist: projectFpsHandsPointV1(port.closingGrip.wrist, layout.camera) } } : {}),
    gripFit: port.gripFit ? structuredClone(port.gripFit) : null,
    src: port.art?.src ?? null, crop: port.art ? [...port.art.crop] : null,
    grip: projectFpsHandsPointV1(port.grip, layout.camera),
    wrist: projectFpsHandsPointV1(port.wrist, layout.camera),
    interactionTip: port.interactionTip ? projectFpsHandsPointV1(port.interactionTip, layout.camera) : null,
    exit: port.exit?.map(point => projectFpsHandsPointV1(point, layout.camera)) ?? null,
    cutBoundary: port.cutBoundary?.map(point => projectFpsHandsPointV1(point, layout.camera)) ?? null,
    foregroundPolygons: port.art?.foregroundPolygons?.map(polygon => polygon.map(point => [...point])) ?? [],
  });
  return {
    gripProfileId: layout.gripProfile?.id ?? null,
    gesture: layout.gesture ? structuredClone(layout.gesture) : null,
    medicalAction: frame.medicalAction ? { ...frame.medicalAction } : null,
    // This is the current draw plan. A drawImage witness must establish paint.
    foreground: foreground ? { id: foreground.id, mode: foreground.mode, src: foreground.src,
      width: foreground.width, height: foreground.height, crop: [...foreground.crop],
      sourceVisualIds: [...foreground.sourceVisualIds], presentation: foreground.presentation,
      status: foreground.status, depiction: foreground.depiction, sourceAim: [...foreground.sourceAim],
      sourceBore: foreground.sourceBore ? structuredClone(foreground.sourceBore) : null,
      aimPixels: { ...foreground.aimPixels }, anchorPixels: { ...foreground.anchorPixels },
      transform: { ...foreground.transform }, framingStatus: foreground.framingStatus, drawPlanOnly: true,
      quad: foreground.quad.map(point => projectFpsHandsPointV1(point, layout.camera)),
      hands: { left: foregroundHand("left"), right: foregroundHand("right") },
      boreRear: foreground.boreRear ? projectFpsHandsPointV1(foreground.boreRear, layout.camera) : null,
      muzzle: foreground.muzzle ? projectFpsHandsPointV1(foreground.muzzle, layout.camera) : null,
    } : null,
    left: hand(layout.left), right: hand(layout.right),
    items: layout.items.map(item => ({ id: item.visual.id, sourceVisualId: item.sourceVisualId,
      presentation: item.presentation, povArtId: item.povArtId, requiresNewPovArt: item.requiresNewPovArt ?? false,
      sourceMirrored: item.sourceMirrored ?? false,
      offscreenByReference: item.offscreenByReference ?? false,
      coveredByForeground: item.coveredByForeground ?? false,
      whipOrSupport: item.whipOrSupport ? structuredClone(item.whipOrSupport) : null,
      coupledPose: item.coupledPose ? structuredClone(item.coupledPose) : null,
      handleAlignment: item.handleAlignment ? { ...item.handleAlignment,
        sourceAxis: item.handleAlignment.sourceAxis.map(point => ({ ...point })),
        channelPixels: item.handleAlignment.channelPixels.map(point => ({ ...point })) } : null })),
  };
}
