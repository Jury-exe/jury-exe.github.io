import type { CSSProperties, ReactNode } from "react";

/**
 * Parametric flat-vector portraits — head-and-shoulders, front-facing "witness stand" framing.
 *
 * The cast is 17+ people; the bible's own answer to that scale is to differentiate by silhouette,
 * not proportion (§3.15, §3.21): a fixed head construction, and per-character hair mass, wardrobe
 * shape, and one accessory. So this renders a single neutral head and composes identity from a
 * config table (content/portraits.ts) drawn from each §3.24 spec.
 *
 * The governing rule (§3.1) is enforced structurally: the renderer has NO parameter for guilt,
 * side, or reliability. Richard Vale draws from the same warm skin tones, professional wardrobe
 * shapes, and open features as everyone else — nothing here can verdict-code a face. Eyes are the
 * emotional instrument (§3.5) but their base shape is fixed; no squint/wide "tell" is expressible.
 *
 * Construction obeys the flat-vector rules: two line weights (4px silhouette contour, 2px detail,
 * §2.9), rounded caps/joins (§2.10), a softened rounded head that is never a perfect circle (§3.3),
 * minimal nose (a single base mark, §3.9), flat-mass hair (§3.11), skin strictly from the eight-step
 * warm palette (§3.14). Wardrobe carries the one signature accent (§5.5); the backdrop stays a
 * neutral paper so no accent leaks into a field color.
 */

export type HairStyle = "crop" | "part" | "flatBob" | "up" | "bun" | "mess" | "short";

export interface FaceConfig {
  skin: string;
  hair: string;
  wear: string;
  /** eyebrow fill; defaults to hair color (set explicitly for silver hair so brows still read). */
  brow?: string;
  /** signature accent worn at the collar — tie, scarf, jabot tint. */
  tie?: string;
  style: HairStyle;
  mouth?: "narrow" | "mid" | "wide";
  /** vertical nudge applied to ONE brow — each character's fixed asymmetry marker (§3.4). */
  browShift?: number;
  /** broader shoulders — the sanctioned build deviation for a few characters (§3.2). */
  broad?: boolean;
  glasses?: boolean;
  /** badge color, e.g. Badge Gold for security roles (§3.16, §3.24). */
  badge?: string;
  /** a flat stubble shape over the jaw (§3.11). */
  stubble?: boolean;
  /** the judge's white jabot — her single permitted accent (§3.24). */
  jabot?: boolean;
}

/**
 * Linework, deliberately NOT `--ink`.
 *
 * The bible's two weights (4px contour / 2px detail) were specified for a large editorial
 * illustration. On a 100-unit viewBox rendered at 40–120px those weights are proportionally
 * enormous — the portrait ends up ringed in hard line and the face disappears behind its own
 * outline. Two levers matter and both had to move: WEIGHT (now 2 / 1.1) and CONTRAST against
 * the fills it borders. A line only has to separate two shapes; the moment it is brighter
 * than the shapes themselves it stops describing the form and starts being the form.
 *
 * These are also drawn with a slight transparency rather than at full opacity, which is what
 * softens the joins at small sizes — a hairline at 80% reads as drawn, at 100% as stamped.
 */
const LINE = "#8b96a4";
const C = { stroke: LINE, strokeWidth: 2, strokeOpacity: 0.85, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const D = { stroke: LINE, strokeWidth: 1.1, strokeOpacity: 0.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const MOUTH_W = { narrow: 5, mid: 7, wide: 10 } as const;

/** Hair is two flat masses (§3.11): a BACK mass giving the outer silhouette (behind the head) and
 *  a FRONT fringe meeting the face. Each style tunes those two shapes. */
function hair(style: HairStyle, color: string): { back: ReactNode; front: ReactNode } {
  const fill = { fill: color };
  switch (style) {
    case "crop": // close-cut, low dome — reads as short hair by a tight silhouette
      return {
        back: <path d="M28 46 C28 20 72 20 72 46 L72 40 C66 30 34 30 28 40 Z" {...fill} {...C} />,
        front: <path d="M31 33 C36 25 64 25 69 33 C60 28 40 28 31 33 Z" {...fill} {...D} />,
      };
    case "part": // swept side-part with an open part gap
      return {
        back: <path d="M27 46 C25 18 46 12 54 14 C68 16 75 26 73 46 L73 38 C68 30 34 30 27 40 Z" {...fill} {...C} />,
        front: <path d="M30 34 C30 19 46 15 55 18 C65 21 70 27 70 35 C63 28 55 28 50 30 C45 26 37 28 33 33 Z" {...fill} {...D} />,
      };
    case "flatBob": // flat-topped, squared bob mass — the judge's institutional stillness
      return {
        back: <path d="M26 48 L26 20 C26 15 74 15 74 20 L74 48 L74 40 C66 32 34 32 26 40 Z" {...fill} {...C} />,
        front: <path d="M30 32 C30 24 70 24 70 32 C60 28 40 28 30 32 Z" {...fill} {...D} />,
      };
    case "up": // gathered / coiled hair worn up — a rounded crown bump
      return {
        back: (
          <>
            <ellipse cx="50" cy="16" rx="16" ry="11" {...fill} {...C} />
            <path d="M28 46 C28 22 72 22 72 46 L72 40 C66 30 34 30 28 40 Z" {...fill} {...C} />
          </>
        ),
        front: <path d="M30 33 C32 22 68 22 70 33 C62 27 38 27 30 33 Z" {...fill} {...D} />,
      };
    case "bun": // low loose bun to one side with a couple of flyaways
      return {
        back: (
          <>
            <ellipse cx="66" cy="22" rx="9" ry="10" {...fill} {...C} />
            <path d="M28 47 C28 22 72 22 72 47 L72 40 C66 30 34 30 28 40 Z" {...fill} {...C} />
            <path d="M70 16 l6 -4 M72 24 l7 -1" stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </>
        ),
        front: <path d="M30 34 C33 22 67 22 70 34 C61 28 39 28 30 34 Z" {...fill} {...D} />,
      };
    case "mess": // disheveled / tousled — an irregular top with two soft bumps
      return {
        back: <path d="M26 46 C24 22 34 14 44 16 C48 10 60 12 62 18 C72 18 76 30 74 46 L74 38 C66 30 34 30 26 40 Z" {...fill} {...C} />,
        front: <path d="M30 35 C30 22 42 18 50 20 C58 17 70 24 70 35 C62 27 54 30 50 28 C44 30 37 28 30 35 Z" {...fill} {...D} />,
      };
    case "short": // neutral short hair — the player's un-coded default
      return {
        back: <path d="M29 45 C29 22 71 22 71 45 L71 40 C66 31 34 31 29 40 Z" {...fill} {...C} />,
        front: <path d="M31 33 C36 26 64 26 69 33 C60 29 40 29 31 33 Z" {...fill} {...D} />,
      };
  }
}

export function Avatar({ config, className, idle = 0 }: { config: FaceConfig; className?: string; idle?: number }) {
  const { skin, wear, style } = config;
  const browColor = config.brow ?? config.hair;
  const mw = MOUTH_W[config.mouth ?? "mid"];
  const shift = config.browShift ?? 0;
  const h = hair(style, config.hair);

  // Shoulders: a rounded hump, wider for the broad-build characters (§3.2).
  const sx = config.broad ? 6 : 14;
  const shoulders = `M${sx} 100 C${sx} 82 ${sx + 20} 74 50 74 C${100 - sx - 20} 74 ${100 - sx} 82 ${100 - sx} 100 Z`;

  // Negative delays desync every portrait's breathing and blink so a group shot never blinks in
  // unison — the synchronized-blink bug the bible calls out (§9.5). Idle amplitude is fixed, so
  // motion never reads as "this witness is uncomfortable" (§9.2).
  const timing = { "--breathe-delay": `-${idle % 5}s`, "--blink-delay": `-${idle % 6}s` } as CSSProperties;

  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {/* FLAT BACKDROP, NO LIGHTING PASS.
          These render at 40–120px. At that size the noir treatment that works on a full-bleed
          backdrop actively destroys them: a half-face shadow gradient plus a halftone screen
          eats most of the face, and every portrait ends up reading as the same dark smudge.
          Legibility of the icon beats atmosphere on the icon — the room around it is carrying
          the mood already. One flat panel, full-value linework, nothing over the top. */}
      <rect x="0" y="0" width="100" height="100" fill="var(--paper-2)" />

      <g className="av-body" style={timing}>
        {h.back}

        {/* shoulders + collar */}
        <path d={shoulders} fill={wear} {...C} />
        <path d="M42 76 L50 86 L58 76" fill="none" {...D} />
        {config.tie && !config.jabot && <path d="M50 82 L45 88 L50 100 L55 88 Z" fill={config.tie} {...D} />}
        {config.jabot && <path d="M44 76 L44 96 L50 100 L56 96 L56 76 Z" fill="#cdd5dd" {...D} />}
        {config.badge && <rect x={config.broad ? 22 : 28} y="86" width="9" height="8" rx="1.5" fill={config.badge} {...D} />}

        {/* neck + head */}
        <rect x="43" y="60" width="14" height="18" fill={skin} />
        <rect x="30" y="18" width="40" height="50" rx="18" fill={skin} {...C} />

        {h.front}

        {/* eyebrows — flat filled bars, one nudged for the fixed asymmetry (§3.4, §3.7) */}
        <rect x="36" y={40 + Math.max(0, shift)} width="10" height="3" rx="1.5" fill={browColor} />
        <rect x="54" y={40 - Math.min(0, shift)} width="10" height="3" rx="1.5" fill={browColor} />

        {/* eyes — fixed almond shape, iris a flat circle; no squint/wide "tell" (§3.5, §3.6).
            Kept small and level for the composed, editorial register (§1.2), never wide/round. */}
        {/* Sclera is bone, not white: at this size two #eef3f8 dots on a dark panel were the
            brightest pixels in the whole portrait and pulled the eye straight to them. The
            pupil carries the darkest value instead, which is what actually reads as a gaze. */}
        <g>
          <ellipse cx="41.5" cy="48" rx="3.6" ry="2.2" fill="#c3ccd6" {...D} />
          <ellipse cx="58.5" cy="48" rx="3.6" ry="2.2" fill="#c3ccd6" {...D} />
          <circle cx="41.5" cy="48" r="1.6" fill="#1b1e22" />
          <circle cx="58.5" cy="48" r="1.6" fill="#1b1e22" />
        </g>

        {/* eyelids — flat skin shapes collapsed to nothing at rest; a quick blink drops them (§9.5) */}
        <g className="av-blink" style={timing}>
          <rect x="37.5" y="45.4" width="8" height="5" fill={skin} />
          <rect x="54.5" y="45.4" width="8" height="5" fill={skin} />
        </g>

        {config.glasses && (
          <g fill="none" {...D}>
            <rect x="34" y="43" width="13" height="10" rx="3" />
            <rect x="53" y="43" width="13" height="10" rx="3" />
            <line x1="47" y1="47" x2="53" y2="47" />
          </g>
        )}

        {/* nose — a single base mark only, never a full outline (§3.9) */}
        <path d="M50 50 L50 55 L53 56" fill="none" {...D} />

        {/* stubble — a flat low-jaw shape, not rendered hairs (§3.11) */}
        {config.stubble && (
          <path d="M33 52 C35 65 65 65 67 52 C60 60 40 60 33 52 Z" fill={config.hair} opacity="0.28" />
        )}

        {/* mouth — one rounded line, width a personality dial (§3.8) */}
        <path d={`M${50 - mw} 61 Q 50 63.5 ${50 + mw} 61`} fill="none" stroke={LINE} strokeWidth="1.4" strokeOpacity="0.85" strokeLinecap="round" />
      </g>

    </svg>
  );
}
