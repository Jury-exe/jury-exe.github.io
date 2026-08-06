const FALSE_VALUES = new Set(["false", "0", "off", "no"]);

function envFlag(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue;
  return !FALSE_VALUES.has(value.trim().toLowerCase());
}

export const STUDY_MODE = envFlag(import.meta.env.VITE_STUDY_MODE, true);
export const MAX_GAMEPLAY_SCENES = 12;
