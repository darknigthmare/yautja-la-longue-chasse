import { nurseryArtSources, nurseryContinuityArtSourcesV72, validateNurseryArt,
  type NurseryArtBank, type NurseryArtManifest } from './nurseryRendering';
import { NURSERY_CONTINUITY_V72 } from './systems/nurseryContinuityV72';
import { homeworldCivilianArtV72 } from './systems/homeworldIdentityV72';
import type { YouthArtManifest } from './youthTrainingRendering';

export type NurseryArtScopeV4 = 'foyer' | 'complete';

/** Childhood has no duel blade, common village or adult audience. Keep those
 * decoded images out of its bank until their own part of the prologue starts. */
export function nurseryFoyerActorSourcesV4(manifest: NurseryArtManifest): string[] {
  return [...new Set(Object.values(manifest.actors).flatMap(actor => Object.values(actor).map(atlas => atlas.src)))];
}
export function nurserySceneArtSourcesV4(manifest: NurseryArtManifest, ceremonyPlayer: YouthArtManifest['actors']['player'],
  scope: NurseryArtScopeV4): string[] {
  return scope === 'foyer'
    ? [...nurseryFoyerActorSourcesV4(manifest), homeworldCivilianArtV72('instructor').src]
    : [...new Set([...nurseryArtSources(manifest), ...nurseryContinuityArtSourcesV72(ceremonyPlayer)])];
}

/** One scene owns its pending requests. Leaving it or retrying cancels every
 * unfinished decode; a stale result can never replace the current scene bank. */
export async function loadNurserySceneArtV4(manifest: NurseryArtManifest, ceremonyPlayer: YouthArtManifest['actors']['player'],
  scope: NurseryArtScopeV4, signal?: AbortSignal): Promise<NurseryArtBank> {
  const controller = new AbortController(), images = new Map<string, HTMLImageElement>();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) controller.abort();
  try {
    await Promise.all(nurserySceneArtSourcesV4(manifest, ceremonyPlayer, scope).map(src => new Promise<void>((resolve, reject) => {
      const image = new Image(); let finished = false;
      const done = (error?: Error) => {
        if (finished) return; finished = true; clearTimeout(timeout);
        controller.signal.removeEventListener('abort', cancel); image.onload = null; image.onerror = null;
        if (error) reject(error); else { images.set(src, image); resolve(); }
      };
      const cancel = () => { done(new DOMException('Chargement de scène annulé.', 'AbortError')); image.src = ''; };
      const timeout = setTimeout(() => done(new Error(`Délai de chargement dépassé : ${src}`)), 20000);
      controller.signal.addEventListener('abort', cancel, { once: true });
      if (controller.signal.aborted) { cancel(); return; }
      image.onload = async () => {
        try {
          await image.decode();
          if (controller.signal.aborted) return;
          if (!(image.naturalWidth > 0 && image.naturalHeight > 0)) throw new Error('Image vide.');
          done();
        } catch { done(new Error(`Image illisible : ${src}`)); }
      };
      image.onerror = () => done(new Error(`Image indisponible : ${src}`));
      image.src = src;
    })));
    const errors = validateNurseryArt(manifest, images, scope === 'foyer' ? nurseryFoyerActorSourcesV4(manifest) : nurseryArtSources(manifest));
    if (errors.length) throw new Error(errors.join(' '));
    if (scope === 'foyer') return { manifest, images, continuityImagesV72: images };
    for (const src of [NURSERY_CONTINUITY_V72.roadSrc, NURSERY_CONTINUITY_V72.corridorSrc, NURSERY_CONTINUITY_V72.hallSrc]) {
      const image = images.get(src)!;
      if (image.width < 960 || image.height < 540 || image.width / image.height < 1.65 || image.width / image.height > 1.9)
        throw new Error("Le cadrage d'une scène d'accueil est invalide.");
    }
    return { manifest, images, continuityImagesV72: images, ceremonyPlayer,
      continuitySceneV72: images.get(NURSERY_CONTINUITY_V72.roadSrc),
      continuityCorridorV72: images.get(NURSERY_CONTINUITY_V72.corridorSrc),
      continuityHallV72: images.get(NURSERY_CONTINUITY_V72.hallSrc) };
  } catch (error) { controller.abort(); throw error; }
  finally { signal?.removeEventListener('abort', abort); }
}
