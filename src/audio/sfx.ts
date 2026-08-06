import { resolveAsset } from "../content/assets";

export type SfxKey =
  | "sfx/ui-click"
  | "sfx/ui-select"
  | "sfx/workspace-drop"
  | "sfx/workspace-wire"
  | "sfx/workspace-expand";

const cache = new Map<SfxKey, HTMLAudioElement>();

export function playSfx(key: SfxKey, volume = 0.35) {
  const src = resolveAsset(key);
  if (!src || typeof Audio === "undefined") return;

  let audio = cache.get(key);
  if (!audio) {
    audio = new Audio(src);
    audio.preload = "auto";
    cache.set(key, audio);
  }

  audio.pause();
  audio.currentTime = 0;
  audio.volume = volume;
  void audio.play().catch(() => {
    /* Browsers can reject audio before the first user gesture. */
  });
}
