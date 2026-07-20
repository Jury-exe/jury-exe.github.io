import type { FaceConfig } from "../components/art/Avatar";

/**
 * Per-character portrait specs, authored directly from the Art Bible's §3.24 Character
 * Specifications and the §5.5 signature-accent table. Each entry fixes the three silhouette
 * choices the bible requires (hair mass, wardrobe shape, one accessory) plus the personality
 * dials (brow asymmetry, mouth width) — never anything that encodes guilt or reliability (§3.1).
 *
 * Skin tones are the exact eight-step values (§3.14); wardrobe colors are each character's
 * reserved accent (§5.5). Ids match the case file; Vale and Evan appear as both suspect and
 * witness, so both ids alias the same face.
 *
 * NOTE: this is the one deliberate crossing of the "content is data" line for art config — it
 * lives in content/ beside the case, keyed by the case's own ids, and feeds only the portrait
 * layer. It never reaches the reducer.
 */

// Skin — the eight-step warm palette (§3.14).
const SKIN = {
  ivory: "#f0d9c4",
  sand: "#e3be9c",
  honey: "#d4a579",
  amber: "#c08a56",
  sienna: "#a6693d",
  umber: "#8a5232",
  espresso: "#6b3e24",
} as const;

const SILVER_BROW = "#7a6f63"; // keeps silver-haired brows legible against light skin

export const PORTRAITS: Record<string, FaceConfig> = {
  // Judge Evelyn Monroe — silver flat-topped bob, Ink Umber robe + white jabot, level low brows.
  char_judge: { skin: SKIN.umber, hair: "#b8b0a0", brow: SILVER_BROW, wear: "#2b241e", style: "flatBob", mouth: "mid", jabot: true },

  // Prosecutor Daniel Hart — dark side-part, charcoal-navy suit, the one reserved Ember tie, wide mouth.
  char_hart: { skin: SKIN.sand, hair: "#2b241e", wear: "#2e3b4a", tie: "#5f6a7d", style: "part", mouth: "wide" },

  // Defense Nadia Reyes — coiled natural hair up, teal-forest suit, Ochre scarf, wide mouth.
  char_reyes: { skin: SKIN.sienna, hair: "#2b241e", wear: "#2e5c4a", tie: "#8d9aa6", style: "up", mouth: "wide" },

  // Evan Brooks — disheveled hair, ill-fitting Slate Blue jacket, narrow mouth, left brow lower (§3.4).
  suspect_brooks: { skin: SKIN.honey, hair: "#4a3a2a", wear: "#4a6b8a", style: "mess", mouth: "narrow", browShift: 2 },

  // Richard Vale — precise dark side-part, premium graphite suit, Warm Silver tie, right brow slightly higher.
  suspect_vale: { skin: SKIN.ivory, hair: "#2b241e", wear: "#3b4552", tie: "#b8b0a0", style: "part", mouth: "mid", browShift: -1.5 },

  // Lena Ortiz — low loose bun with flyaways, Rust cardigan, expressive high brows.
  wit_lena: { skin: SKIN.amber, hair: "#2b241e", wear: "#6d6572", style: "bun", mouth: "mid" },

  // Marcus Reed — close-cropped, broad build, navy uniform + Badge Gold, low brows.
  wit_marcus: { skin: SKIN.umber, hair: "#2b241e", wear: "#3a4048", style: "crop", mouth: "mid", broad: true, badge: "#a3b4c2" },

  // Dr. Priya Shah — neat silver-black updo, Clinical Teal blazer, rectangular reading glasses.
  wit_shah: { skin: SKIN.sand, hair: "#6e6a64", brow: SILVER_BROW, wear: "#4e7a78", style: "up", mouth: "narrow", glasses: true },

  // Detective Aaron Cole — short graying hair, light stubble, rumpled olive blazer, heavyset, low brows.
  wit_cole: { skin: SKIN.sienna, hair: "#7a6f63", brow: SILVER_BROW, wear: "#5c5240", style: "crop", mouth: "mid", broad: true, stubble: true },

  // The five jurors + foreperson — each a distinct hair/wardrobe silhouette, equal-weight (§3.24).
  juror_grace: { skin: SKIN.amber, hair: "#2b241e", wear: "#3e5c7a", style: "crop", mouth: "mid" },
  juror_malcolm: { skin: SKIN.espresso, hair: "#3a2a1e", wear: "#5c5a52", style: "mess", mouth: "mid", browShift: -1.5 },
  juror_tessa: { skin: SKIN.sand, hair: "#2b241e", wear: "#5c7a6e", style: "up", mouth: "mid" },
  juror_noah: { skin: SKIN.honey, hair: "#4a3a2a", wear: "#aab0b6", style: "mess", mouth: "mid" },
  juror_foreperson: { skin: SKIN.amber, hair: "#5a5147", wear: "#3e4a5c", style: "crop", mouth: "mid" },

  // Court officers (Tier 2) — efficient, procedural designs.
  char_clerk: { skin: SKIN.amber, hair: "#4a3a2a", wear: "#5a6472", style: "crop", mouth: "mid" },
  char_bailiff: { skin: SKIN.espresso, hair: "#2b241e", wear: "#2e3440", style: "crop", mouth: "mid", broad: true, badge: "#a3b4c2" },
};

// Vale and Evan on the stand reuse their defendant faces exactly.
PORTRAITS.wit_vale = PORTRAITS.suspect_vale;
PORTRAITS.wit_evan = PORTRAITS.suspect_brooks;

/** The player's own seat (Juror 6): the most neutral design in the room, minimal accent (§3.24). */
export const PLAYER_FACE: FaceConfig = {
  skin: SKIN.honey,
  hair: "#5a5147",
  wear: "#6e6a64",
  style: "short",
  mouth: "mid",
};

export function faceFor(id?: string): FaceConfig | undefined {
  if (!id) return undefined;
  return PORTRAITS[id];
}
