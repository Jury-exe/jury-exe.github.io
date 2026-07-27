/**
 * The room behind a scene, drawn as a noir comic panel — now split into depth planes so the
 * camera can move through it (see SceneStage.tsx).
 *
 * The old backdrop was a single flat SVG. The composition intent is unchanged — one hard key
 * source, real cast shadows thrown away from it, venetian slats breaking the light into bars,
 * and a value crush down the middle so the architecture never fights the type — but the room
 * is now authored as three stacked layers (far / mid / near) that a parent parallaxes at
 * different rates. Far is the light source and the wall; near is the rail the player sits
 * behind. Nothing here knows it is being moved; it only declares which plane each mass is on.
 *
 * Shared gradients and patterns are defined once, in a single hidden <svg> (StageDefs), and
 * referenced by `url(#id)` from every layer — SVG paint references resolve against the whole
 * document, so one definition serves all three planes without duplicating them.
 *
 * Purely decorative, so every layer is aria-hidden.
 */

export type Backdrop = "courtroom" | "juryroom" | "none";

/** Which room a scene reads as. Evidence review and the debrief stay on a bare dark ground. */
export function backdropFor(type: string): Backdrop {
  switch (type) {
    case "courtroom":
    case "cross_examination":
    case "witness_assessment":
    case "jury_question":
    case "choice":
    case "reveal":
      return "courtroom";
    case "deliberation":
    case "vote":
    case "verdict":
    case "balance":
      return "juryroom";
    default:
      return "none";
  }
}

/** The shared paint, defined once for the whole stage. */
export function StageDefs() {
  return (
    <svg className="stage-defs" aria-hidden="true" width="0" height="0">
      <defs>
        {/* The key light itself — a hard-edged warm shaft that falls off fast. Two stops
            rather than a smooth ramp, so it reads as a cut beam and not as a glow. */}
        <linearGradient id="jxeShaft" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#cfdae4" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="#cfdae4" stopOpacity="0.05" />
          <stop offset="1" stopColor="#cfdae4" stopOpacity="0" />
        </linearGradient>

        {/* Vertical crush: the middle band where the testimony is read gets pulled to near
            black, which is what keeps the art from ever fighting the type. */}
        <linearGradient id="jxeCrush" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1e22" stopOpacity="0" />
          <stop offset="0.42" stopColor="#101317" stopOpacity="0.6" />
          <stop offset="0.7" stopColor="#101317" stopOpacity="0.6" />
          <stop offset="1" stopColor="#1b1e22" stopOpacity="0.1" />
        </linearGradient>

        <linearGradient id="jxeLamp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eaf1f7" stopOpacity="0.42" />
          <stop offset="1" stopColor="#eaf1f7" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** One depth plane: a full-bleed SVG the parent positions and parallaxes. */
function Plane({ depth, children }: { depth: "far" | "mid" | "near"; children: React.ReactNode }) {
  return (
    <div className={`depth depth--${depth}`} aria-hidden="true">
      <svg viewBox="0 0 1200 820" preserveAspectRatio="xMidYMid slice">
        <g strokeLinecap="round" strokeLinejoin="round">{children}</g>
      </svg>
    </div>
  );
}

/**
 * All three planes of a room, plus the value-crush overlay. The parent (SceneStage) wraps
 * these in a perspective world and moves each plane by its depth; here they are just stacked.
 */
export function BackdropLayers({ kind }: { kind: Backdrop }) {
  if (kind === "none") return null;
  const planes = kind === "courtroom" ? COURTROOM : JURYROOM;
  return (
    <>
      <Plane depth="far">{planes.far}</Plane>
      <Plane depth="mid">{planes.mid}</Plane>
      <Plane depth="near">{planes.near}</Plane>
      {/* Applied last, over the architecture, so the reading band is always the darkest part
          of the frame. Held on its own near-static plane so the value control does not slide
          off the text column when the camera moves. */}
      <div className="depth depth--crush" aria-hidden="true">
        <svg viewBox="0 0 1200 820" preserveAspectRatio="none">
          <rect x="0" y="0" width="1200" height="820" fill="url(#jxeCrush)" />
        </svg>
      </div>
    </>
  );
}

/**
 * Back-compat single-layer render, kept for any non-parallax caller. The trial uses
 * BackdropLayers via SceneStage; this collapses the same art onto one flat plane.
 */
export function SceneBackdrop({ kind }: { kind: Backdrop }) {
  if (kind === "none") return null;
  const planes = kind === "courtroom" ? COURTROOM : JURYROOM;
  return (
    <div className={`stage-bg stage-bg--${kind}`} aria-hidden="true">
      <svg viewBox="0 0 1200 820" preserveAspectRatio="xMidYMid slice">
        <g strokeLinecap="round" strokeLinejoin="round">
          {planes.far}
          {planes.mid}
          {planes.near}
          <rect x="0" y="0" width="1200" height="820" fill="url(#jxeCrush)" />
        </g>
      </svg>
    </div>
  );
}

/**
 * The courtroom at night: a tall window bank on the left throwing barred light across the
 * floor, the bench and gallery reduced to silhouette masses, and one lit edge on each mass
 * where the beam catches it. The player is behind the near rail, in the dark.
 */
const COURTROOM = {
  far: (
    <>
      {/* --- the far wall: window bank, the room's only light source --- */}
      {[70, 250, 430].map((x) => (
        <g key={x}>
          <rect x={x} y="40" width="130" height="290" rx="8" fill="#2a3138" />
          {/* The glazing. Kept well below text brightness on purpose: this is the brightest
              mass in the room and it sits high-left, exactly where the headline and the first
              paragraph land. It only has to read as "lit window", not as light. */}
          <rect x={x + 6} y="46" width="118" height="278" rx="5" fill="#8fa3b5" opacity="0.3" />
          {/* venetian slats — the light is barred before it ever enters the room */}
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={x + 6} y={54 + i * 30} width="118" height="13" fill="#1b1e22" opacity="0.88" />
          ))}
          <line x1={x + 65} y1="46" x2={x + 65} y2="324" stroke="#1b1e22" strokeWidth="5" opacity="0.7" />
        </g>
      ))}

      {/* the great seal, catching only a rim of the light */}
      <g transform="translate(880 190)">
        <circle r="78" fill="#14181c" stroke="#4d4a44" strokeWidth="3" />
        <path d="M-78 0 a78 78 0 0 1 78 -78" fill="none" stroke="#cfdae4" strokeWidth="4" opacity="0.75" />
        <g stroke="#7a756b" strokeWidth="4" fill="none" opacity="0.8">
          <line x1="0" y1="-42" x2="0" y2="36" />
          <line x1="-44" y1="-32" x2="44" y2="-32" />
          <path d="M-44 -32 l-13 28 h26 z" fill="#14181c" />
          <path d="M44 -32 l-13 28 h26 z" fill="#14181c" />
        </g>
      </g>

      {/* --- the light shafts themselves, thrown down and to the right across the room.
              Skewed so they read as beams in perspective rather than as wallpaper. --- */}
      <g opacity="0.5">
        {[70, 250, 430].map((x) => (
          <g key={x} transform="skewX(-22)">
            {Array.from({ length: 9 }, (_, i) => (
              <rect key={i} x={x + 130} y={60 + i * 30} width="150" height="15" fill="url(#jxeShaft)" />
            ))}
          </g>
        ))}
      </g>
    </>
  ),

  mid: (
    <>
      {/* --- middle: the gallery, receding into pure silhouette --- */}
      {[0, 1, 2, 3].map((row) => (
        <g key={row}>
          <rect x={180 - row * 70} y={452 + row * 52} width={840 + row * 140} height="34" rx="6" fill="#0b0e11" />
          {/* one lit top edge per bench — the beam grazing the rail */}
          <rect x={180 - row * 70} y={452 + row * 52} width={840 + row * 140} height="3" fill="#7a756b" opacity={0.5 - row * 0.1} />
        </g>
      ))}

      {/* --- the judge's bench, a black mass with a hard lit left edge --- */}
      <g>
        <rect x="330" y="330" width="420" height="150" rx="10" fill="#0b0e11" />
        <rect x="330" y="330" width="7" height="150" fill="#cfdae4" opacity="0.55" />
        <rect x="330" y="330" width="420" height="6" fill="#7a756b" opacity="0.5" />
      </g>
    </>
  ),

  near: (
    <>
      {/* --- near plane: the rail the player sits behind, closest and darkest --- */}
      <rect x="0" y="700" width="1200" height="120" fill="#06080a" />
      <rect x="0" y="700" width="1200" height="4" fill="#4d4a44" opacity="0.6" />
      <rect x="330" y="640" width="540" height="70" rx="12" fill="#101317" />
      <rect x="330" y="640" width="540" height="4" fill="#7a756b" opacity="0.45" />
    </>
  ),
};

/**
 * The jury room: no windows to speak of, one low hanging lamp over the table, and twelve
 * chairs mostly lost in the dark. The cone of the lamp is the whole composition — it is the
 * only place in the game where the light is man-made and interrogative rather than civic.
 */
const JURYROOM = {
  far: (
    <>
      {/* blinded window at the back, shut — the deliberation happens sealed off */}
      <g>
        <rect x="450" y="50" width="300" height="170" rx="6" fill="#14181c" />
        {Array.from({ length: 11 }, (_, i) => (
          <rect key={i} x="456" y={56 + i * 15} width="288" height="9" fill="#313840" />
        ))}
        <rect x="450" y="50" width="300" height="170" rx="6" fill="none" stroke="#2a3138" strokeWidth="5" />
      </g>
    </>
  ),

  mid: (
    <>
      {/* the hanging lamp and its cone */}
      <g>
        <line x1="600" y1="0" x2="600" y2="150" stroke="#2a3138" strokeWidth="4" />
        <path d="M540 210 L660 210 L630 150 L570 150 Z" fill="#313840" stroke="#4d4a44" strokeWidth="3" />
        <ellipse cx="600" cy="210" rx="30" ry="8" fill="#eaf1f7" opacity="0.9" />
        {/* the cone of light, widening to the table */}
        <path d="M570 214 L630 214 L900 700 L300 700 Z" fill="url(#jxeLamp)" />
      </g>

      {/* chairs — silhouettes, the two nearest the lamp catching a rim */}
      <g>
        {[170, 340, 510, 690, 860, 1030].map((x, i) => (
          <g key={x}>
            <rect x={x} y="560" width="118" height="110" rx="10" fill="#0b0e11" />
            {i > 0 && i < 5 && <rect x={x} y="560" width="118" height="4" fill="#7a756b" opacity="0.45" />}
          </g>
        ))}
      </g>
    </>
  ),

  near: (
    <>
      {/* the table — the one lit surface in the room, brightest directly under the lamp */}
      <g>
        <ellipse cx="600" cy="700" rx="460" ry="115" fill="#14181c" />
        <ellipse cx="600" cy="694" rx="450" ry="108" fill="#4d4a44" opacity="0.55" />
        <ellipse cx="600" cy="676" rx="250" ry="58" fill="#7a756b" opacity="0.4" />
        <ellipse cx="600" cy="700" rx="460" ry="115" fill="none" stroke="#2a3138" strokeWidth="4" />
      </g>
    </>
  ),
};
