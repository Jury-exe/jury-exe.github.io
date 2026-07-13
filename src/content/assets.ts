/**
 * Asset key -> file path. Content references keys ("portraits/suspect_a"), never paths,
 * so writing and code can land before the real art and audio exist.
 */
export const ASSETS: Record<string, string> = {
  // "portraits/suspect_a": "/assets/portraits/suspect_a.png",
  // "sfx/correct": "/assets/audio/correct.mp3",
};

/** Returns undefined for an unresolved key so the UI can fall back to a placeholder. */
export function resolveAsset(key?: string): string | undefined {
  if (!key) return undefined;
  return ASSETS[key];
}
