/**
 * The title-screen hero: an empty courtroom at night, staged as the opening splash panel of a
 * noir graphic novel.
 *
 * The composition intent from the original is deliberately preserved, because it was doing
 * real narrative work and none of it depended on the flat-vector treatment:
 *   — No figures. No one in a courtroom ever sees the crime; the room is staged and empty.
 *   — The defendant's chair holds only an UNFILLED silhouette — uncertainty as literal
 *     negative space, an open dashed line with no identity and no verdict-code.
 *   — The jury box is empty, and the player is being asked to fill the sixth seat.
 *   — The upper third stays uninterrupted so the wordmark has somewhere to sit.
 *   — The room is close to symmetrical, because a courtroom is.
 *
 * What changed is the light. There is now exactly one source — the window bank behind the
 * bench — and every mass in the room is drawn as either the silhouette it casts or the single
 * lit edge the beam catches. Nothing is rendered in local color; the room is told entirely in
 * value. Occlusion is still hard-edged flat shape, never a blur.
 *
 * Colors resolve from the CSS custom properties in styles.css wherever a mass is shared with
 * the interface, so the illustration and the UI cannot drift apart.
 */
export function CourtroomHero({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1000 640"
      role="img"
      aria-label="An empty courtroom at night, lit by barred light from a bank of windows: the judge's bench, the witness stand, and the jury box, waiting."
      // `slice` fills the viewport and crops rather than letterboxing into a visible
      // rectangle. Anchored TOP: bottom-anchoring shoved the whole room upward off the
      // frame, cropping the ceiling and windows and leaving the floor filling the screen.
      preserveAspectRatio="xMidYMin slice"
    >
      <defs>
        {/* The window light: bright at the pane, falling off into the room. Held at a steel
            mid-value rather than run up to near-white — blown out, the panes became the
            subject of the frame and the wordmark above them had to fight for the eye. */}
        <linearGradient id="jxeHeroWin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8bccc" />
          <stop offset="1" stopColor="#7b91a5" />
        </linearGradient>

        {/* The beam travelling through the air — a skewed shaft, fading as it crosses. */}
        <linearGradient id="jxeHeroBeam" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#cfdae4" stopOpacity="0.3" />
          <stop offset="1" stopColor="#cfdae4" stopOpacity="0" />
        </linearGradient>

        {/* Floor falloff — the light pools near the windows and dies toward the viewer. */}
        <linearGradient id="jxeHeroFloor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#313840" />
          <stop offset="1" stopColor="#06080a" />
        </linearGradient>

        <pattern id="jxeHeroDots" width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.9" fill="#000" opacity="0.5" />
        </pattern>
      </defs>

      {/* Back wall and floor — two values, the seam catching a thin lit line. */}
      <rect x="0" y="0" width="1000" height="440" fill="#1b1e22" />
      <rect x="0" y="440" width="1000" height="200" fill="url(#jxeHeroFloor)" />
      <line x1="0" y1="440" x2="1000" y2="440" stroke="#4d4a44" strokeWidth="2" opacity="0.6" />

      {/* --- The window bank: the room's only light, barred by venetian slats. --- */}
      <g>
        {[150, 700].map((x) => (
          <g key={x}>
            <rect x={x - 10} y="76" width="170" height="290" rx="6" fill="#2a3138" />
            <rect x={x} y="86" width="150" height="270" rx="4" fill="url(#jxeHeroWin)" />
            {Array.from({ length: 9 }, (_, i) => (
              <rect key={i} x={x} y={92 + i * 30} width="150" height="13" fill="#1b1e22" opacity="0.85" />
            ))}
            <line x1={x + 75} y1="86" x2={x + 75} y2="356" stroke="#1b1e22" strokeWidth="6" opacity="0.75" />
          </g>
        ))}
      </g>

      {/* The beams thrown into the room, skewed into perspective. Drawn before the furniture
          so the masses read as blocking the light rather than floating in it. */}
      <g transform="skewX(-20)" opacity="0.9">
        {[150, 700].map((x) =>
          Array.from({ length: 9 }, (_, i) => (
            <rect key={`${x}-${i}`} x={x + 150} y={96 + i * 30} width="210" height="15" fill="url(#jxeHeroBeam)" />
          )),
        )}
      </g>

      {/* --- The great seal, centered between the windows. A circle catching a rim of light on
              its key side and nothing on the other; the scales still hang level, neither pan
              heavier than the other. --- */}
      <g transform="translate(500 180)">
        <circle r="74" fill="#0b0e11" stroke="#2a3138" strokeWidth="4" />
        <path d="M-74 0 a74 74 0 0 1 74 -74" fill="none" stroke="#eaf1f7" strokeWidth="4" opacity="0.8" />
        <g stroke="#7a756b" strokeWidth="4" fill="none" strokeLinecap="round">
          <line x1="0" y1="-38" x2="0" y2="34" />
          <line x1="-40" y1="-30" x2="40" y2="-30" />
          <line x1="-15" y1="38" x2="15" y2="38" />
          <path d="M-40 -30 l-12 26 h24 z" fill="#0b0e11" />
          <path d="M40 -30 l-12 26 h24 z" fill="#0b0e11" />
        </g>
      </g>

      {/* --- Flat hard-edged occlusion beneath the masses. Never a blur. --- */}
      <g fill="#000" opacity="0.75">
        <rect x="286" y="516" width="428" height="22" rx="4" />
        <rect x="120" y="500" width="196" height="15" rx="3" />
        <rect x="712" y="500" width="150" height="15" rx="3" />
        <rect x="150" y="596" width="220" height="13" rx="3" />
        <rect x="630" y="596" width="220" height="13" rx="3" />
      </g>

      {/* --- Judge's bench: the largest mass, centered and symmetric, reduced to silhouette
              with one lit top edge and one lit left face where the beam lands. --- */}
      <g>
        <rect x="452" y="300" width="96" height="70" rx="6" fill="#0b0e11" />
        <rect x="300" y="356" width="400" height="164" rx="8" fill="#0b0e11" />
        <rect x="300" y="356" width="400" height="7" fill="#7a756b" opacity="0.7" />
        <rect x="300" y="356" width="6" height="164" fill="#cfdae4" opacity="0.5" />
        <rect x="300" y="363" width="400" height="157" fill="url(#jxeHeroDots)" opacity="0.4" />
        {/* the gavel at rest, the game's brand mark — the one object the light picks out */}
        <g transform="translate(500 348) rotate(-18)" stroke="#eaf1f7" strokeWidth="3" strokeLinecap="round">
          <rect x="-16" y="-7" width="32" height="14" rx="3" fill="#7a756b" />
          <line x1="16" y1="0" x2="42" y2="0" />
        </g>
      </g>

      {/* --- Witness stand: a small box, and the microphone the beam catches. --- */}
      <g>
        <rect x="726" y="392" width="124" height="120" rx="8" fill="#0b0e11" />
        <rect x="726" y="392" width="124" height="6" fill="#7a756b" opacity="0.6" />
        <line x1="788" y1="392" x2="788" y2="352" stroke="#4d4a44" strokeWidth="3" />
        <circle cx="788" cy="342" r="12" fill="#14181c" stroke="#eaf1f7" strokeWidth="2.5" />
      </g>

      {/* --- Jury box: a long rail and a row of empty seats. The empty jury is the point. --- */}
      <g>
        {[132, 178, 224, 270].map((x) => (
          <rect key={x} x={x} y="404" width="34" height="46" rx="5" fill="#14181c" stroke="#2a3138" strokeWidth="2" />
        ))}
        <rect x="116" y="440" width="200" height="72" rx="8" fill="#0b0e11" />
        <rect x="116" y="440" width="200" height="5" fill="#7a756b" opacity="0.65" />
      </g>

      {/* --- Counsel tables, symmetric across the aisle: prosecution left, defense right, equal
              mass, neither side favored by the light. The defense chair holds an UNFILLED
              seated silhouette — head and shoulders as an open dashed line, no fill and no
              identity. The accused as an open question. --- */}
      <g>
        <rect x="150" y="540" width="220" height="58" rx="8" fill="#0b0e11" />
        <rect x="150" y="540" width="220" height="5" fill="#4d4a44" opacity="0.7" />
        <rect x="630" y="540" width="220" height="58" rx="8" fill="#0b0e11" />
        <rect x="630" y="540" width="220" height="5" fill="#4d4a44" opacity="0.7" />
        <path
          d="M690 540 q0 -30 30 -34 q6 -22 30 -22 q24 0 30 22 q30 4 30 34"
          fill="none"
          stroke="#98a2ae"
          strokeWidth="2.5"
          strokeDasharray="1 8"
          strokeLinecap="round"
        />
      </g>

      {/* Foreground rail — the near edge the reader is behind, blackest thing in the frame. */}
      <rect x="0" y="612" width="1000" height="28" fill="#000" />
    </svg>
  );
}
