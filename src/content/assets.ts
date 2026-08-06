/**
 * Asset key -> file path. Content references keys ("portraits/suspect_a"), never paths,
 * so writing and code can land before the real art and audio exist.
 */
export const ASSETS: Record<string, string> = {
  // "portraits/suspect_a": "/assets/portraits/suspect_a.png",
  "sfx/ui-click": "/assets/audio/sfx/kenney-impact-sounds/impactWood_light_000.ogg",
  "sfx/ui-select": "/assets/audio/sfx/kenney-impact-sounds/impactWood_light_002.ogg",
  "sfx/workspace-drop": "/assets/audio/sfx/kenney-impact-sounds/impactWood_medium_001.ogg",
  "sfx/workspace-wire": "/assets/audio/sfx/kenney-impact-sounds/impactSoft_medium_003.ogg",
  "sfx/workspace-expand": "/assets/audio/sfx/kenney-impact-sounds/impactPlank_medium_000.ogg",
};

/** Returns undefined for an unresolved key so the UI can fall back to a placeholder. */
export function resolveAsset(key?: string): string | undefined {
  if (!key) return undefined;
  return ASSETS[key];
}
