import type { ReactElement } from "react";
import type { EvidenceItem } from "../../types/case";

/**
 * Illustrated exhibits — the flat-vector objects the jury actually inspects, so the evidence
 * board is something to look at, not only to read.
 *
 * Everything here obeys the evidence shape grammar (§2.4, §8.15, §10.2): hard 90° corners,
 * the one asset category permitted them, so an exhibit reads as evidentiary by silhouette
 * before the pictogram registers. Line caps stay rounded even so (§2.10). Two weights only —
 * 4px hero contour, 2px internal detail (§2.9). Presentation is the Evidence-Viewer register
 * (§6.9): flat, shadow-minimal, a mediated representation rather than a witnessed moment — so
 * dimension is carried by two flat color values, never a gradient or a blurred shadow (§2.12).
 *
 * Plot-critical hero props (the award/weapon, the stopped watch, the dark jacket, the hallway
 * footage) carry full, recognizable construction keyed to their id (§2.13); every other exhibit
 * falls back to a faithful illustration of its category. Material color comes from the world
 * palette — this is the illustrated world, not the UI chrome, so objects may hold their own
 * hues; only the card *frame* stays a neutral, side-neutral gray (§5.9), enforced in CSS.
 */

const OUTER = {
  viewBox: "0 0 200 150",
  preserveAspectRatio: "xMidYMid meet",
} as const;

// Hard-corner families: hero contour and internal detail. Rounded caps, mitered joins (§2.10).
// Stroke-only — every shape sets its own fill so a spread never clobbers it.
const C = { stroke: "var(--ink)", strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "miter" as const };
const D = { stroke: "var(--ink-mid)", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "miter" as const };

type Kind =
  | "award"
  | "watch"
  | "jacket"
  | "footage"
  | "phone"
  | "photo"
  | "document"
  | "bag";

/** Resolve which illustration to draw: hero props by id, everything else by category. */
function kindOf(item: EvidenceItem): { kind: Kind; mark?: "seal" | "badge" | "quote" } {
  switch (item.id) {
    case "ev_award":
      return { kind: "award" };
    case "ev_watch":
      return { kind: "watch" };
    case "ev_dark_jacket":
      return { kind: "jacket" };
  }
  switch (item.type) {
    case "security_footage":
      return { kind: "footage" };
    case "text_message":
      return { kind: "phone" };
    case "photo":
      return { kind: "photo" };
    case "court_document":
      return { kind: "document", mark: "seal" };
    case "police_report":
      return { kind: "document", mark: "badge" };
    case "witness_statement":
      return { kind: "document", mark: "quote" };
    case "physical_item":
      return { kind: "bag" };
  }
}

export function ExhibitArt({ item, className }: { item: EvidenceItem; className?: string }) {
  const { kind, mark } = kindOf(item);
  return (
    <svg {...OUTER} className={className} role="img" aria-label={`Exhibit: ${item.name}`}>
      {BODY[kind](mark)}
    </svg>
  );
}

const BODY: Record<Kind, (mark?: "seal" | "badge" | "quote") => ReactElement> = {
  // The Broadcasting Award — the case's hard-angle hero prop and the murder weapon. A faceted
  // metal shard on a plinth, two Warm Silver values for dimension.
  award: () => (
    <g>
      <rect x="66" y="112" width="68" height="20" fill="#949ca6" {...C} />
      <rect x="90" y="100" width="20" height="14" fill="#aeb6c0" {...C} />
      <polygon points="100,18 78,100 122,100" fill="#c2c9d1" {...C} />
      <polygon points="100,18 100,100 122,100" fill="#aeb6c0" stroke="none" />
      <polygon points="100,18 78,100 122,100" fill="none" {...C} />
      <line x1="100" y1="24" x2="100" y2="100" {...D} />
      <path d="M92 40 L100 30 L108 40" fill="none" {...D} />
      <line x1="74" y1="122" x2="126" y2="122" {...D} />
    </g>
  ),

  // Maya's Stopped Watch — hands frozen, the glass cracked. Broken glass is hard-angle (§2.4).
  watch: () => (
    <g>
      <rect x="82" y="22" width="36" height="26" fill="var(--ink-mid)" {...C} />
      <rect x="82" y="102" width="36" height="26" fill="var(--ink-mid)" {...C} />
      <rect x="72" y="46" width="56" height="58" fill="#949ca6" {...C} />
      <rect x="82" y="54" width="36" height="42" fill="var(--paper)" {...D} />
      <line x1="100" y1="57" x2="100" y2="60" {...D} />
      <line x1="100" y1="90" x2="100" y2="93" {...D} />
      <line x1="85" y1="75" x2="88" y2="75" {...D} />
      <line x1="112" y1="75" x2="115" y2="75" {...D} />
      {/* hands, stopped */}
      <line x1="100" y1="75" x2="100" y2="62" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      <line x1="100" y1="75" x2="111" y2="79" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      {/* the crack */}
      <polyline points="100,54 95,68 104,80 98,96" stroke="var(--ink)" strokeWidth="2" fill="none" strokeLinejoin="miter" />
    </g>
  ),

  // The Dark Jacket — folded torso, a dark neutral material (not any character's reserved accent).
  jacket: () => (
    <g>
      <path d="M62 42 L86 34 L100 46 L114 34 L138 42 L134 120 L66 120 Z" fill="#3e4a5c" {...C} />
      <polygon points="86,34 100,46 90,64" fill="#4a6b8a" {...C} />
      <polygon points="114,34 100,46 110,64" fill="#4a6b8a" {...C} />
      <line x1="100" y1="46" x2="100" y2="118" {...D} />
      <rect x="96" y="74" width="8" height="8" fill="#949ca6" {...D} />
      <line x1="74" y1="52" x2="70" y2="110" {...D} />
      <line x1="126" y1="52" x2="130" y2="110" {...D} />
    </g>
  ),

  // Security / hallway footage — a monitor, recording. Screen Blue is the mediated-tech color
  // (§5.6, §6.6a). An unfilled figure in the frame: witnessed only through a lens.
  footage: () => (
    <g>
      <rect x="34" y="24" width="132" height="90" fill="#2e3440" {...C} />
      <rect x="44" y="32" width="112" height="66" fill="#4d7590" {...D} />
      {/* hallway perspective */}
      <line x1="44" y1="32" x2="92" y2="70" stroke="#d8e6f0" strokeWidth="2" opacity="0.7" />
      <line x1="156" y1="32" x2="108" y2="70" stroke="#d8e6f0" strokeWidth="2" opacity="0.7" />
      <line x1="44" y1="98" x2="156" y2="98" stroke="#d8e6f0" strokeWidth="2" opacity="0.5" />
      {/* the figure, unfilled */}
      <path d="M96 92 v-14 a4 4 0 0 1 8 0 v14" fill="none" stroke="#d8e6f0" strokeWidth="2" strokeLinejoin="miter" />
      <rect x="97" y="66" width="6" height="6" fill="none" stroke="#d8e6f0" strokeWidth="2" />
      {/* rec dot + timestamp ticks */}
      <rect x="50" y="38" width="6" height="6" fill="#c25f4e" />
      <g stroke="#d8e6f0" strokeWidth="2" opacity="0.85">
        <line x1="120" y1="92" x2="128" y2="92" />
        <line x1="132" y1="92" x2="140" y2="92" />
        <line x1="144" y1="92" x2="150" y2="92" />
      </g>
      {/* stand */}
      <polygon points="86,114 114,114 122,132 78,132" fill="#949ca6" {...C} />
    </g>
  ),

  // A phone thread — squared bubbles, one incoming, one sent.
  phone: () => (
    <g>
      <rect x="70" y="16" width="60" height="118" fill="#949ca6" {...C} />
      <rect x="76" y="30" width="48" height="90" fill="var(--paper)" {...D} />
      <line x1="92" y1="23" x2="108" y2="23" {...D} />
      <rect x="82" y="40" width="30" height="18" fill="var(--paper-shadow)" {...D} />
      <rect x="90" y="66" width="30" height="18" fill="#6e8fb0" {...D} />
      <rect x="82" y="92" width="22" height="16" fill="var(--paper-shadow)" {...D} />
      <line x1="94" y1="126" x2="106" y2="126" {...D} />
    </g>
  ),

  // A framed photograph — a cool, neutral image behind a hard border.
  photo: () => (
    <g>
      <rect x="48" y="26" width="104" height="98" fill="var(--paper)" {...C} />
      <rect x="56" y="34" width="88" height="66" fill="#d8e6f0" {...D} />
      <rect x="118" y="44" width="12" height="12" fill="#c2c9d1" {...D} />
      <polyline points="56,100 84,74 100,88 118,72 144,96" fill="none" {...D} />
      <line x1="56" y1="110" x2="120" y2="110" {...D} />
    </g>
  ),

  // A document — page with a folded corner, a header, ruled text, one redacted line. The mark
  // at the foot distinguishes court seal / police badge / sworn-statement quote.
  document: (mark) => (
    <g>
      <path d="M56 20 H128 L144 36 V130 H56 Z" fill="var(--paper)" {...C} />
      <path d="M128 20 V36 H144" fill="none" {...D} />
      <rect x="66" y="32" width="52" height="10" fill="var(--paper-shadow)" {...D} />
      <line x1="66" y1="54" x2="134" y2="54" {...D} />
      <rect x="66" y="62" width="46" height="7" fill="var(--ink)" stroke="none" />
      <line x1="66" y1="80" x2="134" y2="80" {...D} />
      <line x1="66" y1="90" x2="120" y2="90" {...D} />
      {mark === "seal" && (
        <g fill="none" stroke="var(--court-blue)">
          <rect x="104" y="102" width="26" height="26" strokeWidth="3" strokeLinejoin="miter" />
          <path d="M117 106 v18 M110 110 h14 M113 122 h8" strokeWidth="2" />
        </g>
      )}
      {mark === "badge" && (
        <polygon points="117,102 130,110 126,128 108,128 104,110" fill="none" stroke="var(--court-blue)" strokeWidth="3" strokeLinejoin="miter" />
      )}
      {mark === "quote" && (
        <g>
          <rect x="104" y="104" width="8" height="8" fill="var(--ink-mid)" />
          <rect x="118" y="104" width="8" height="8" fill="var(--ink-mid)" />
          <line x1="104" y1="122" x2="130" y2="122" {...D} />
        </g>
      )}
    </g>
  ),

  // Generic physical exhibit — a sealed evidence bag with a chain-of-custody tag.
  bag: () => (
    <g>
      <rect x="54" y="34" width="92" height="98" fill="var(--paper-2)" {...C} />
      <line x1="54" y1="50" x2="146" y2="50" {...D} />
      <rect x="118" y="20" width="30" height="18" fill="var(--paper)" {...C} />
      <line x1="118" y1="29" x2="103" y2="42" {...D} />
      <circle cx="123" cy="25" r="2" fill="var(--ink)" />
      <g stroke="var(--ink-mid)" strokeWidth="2">
        <line x1="124" y1="30" x2="142" y2="30" />
        <line x1="124" y1="34" x2="138" y2="34" />
      </g>
      {/* the object inside, abstracted */}
      <rect x="76" y="72" width="48" height="40" fill="#949ca6" {...D} />
      <line x1="76" y1="92" x2="124" y2="92" {...D} />
    </g>
  ),
};
