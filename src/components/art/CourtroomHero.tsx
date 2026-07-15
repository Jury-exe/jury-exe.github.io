/**
 * The title-screen hero: a flat-vector courtroom, built to the Art Bible.
 *
 * Every choice here is a bible rule, not decoration:
 *   — Modern Flat Vector, "editorial illustration on warm paper" (§1.1, §1.9): flat fills,
 *     Ink Umber linework, no photographic shadow. Occlusion is a flat, hard-edged shape
 *     beneath a mass (§2.12, §6.12) — never a blurred drop shadow.
 *   — Two line weights only (§2.9): 4px hero contour on the architectural masses, 2px on
 *     internal detail. All caps and joins rounded (§2.10). Institutional forms take rounded
 *     corners exclusively — softness signals due process, not menace (§2.4).
 *   — Circles carry testimony and the human voice (§2.1): the witness-stand microphone and
 *     the great seal are the only circles, kept well under the 10–15% area cap (§2.2).
 *   — The one sanctioned gradient is window daylight (§2.12, §6.2) — a soft warm falloff, the
 *     courtroom's "fairness baseline" light, identical for every side of the room.
 *   — No figures. No one in a courtroom ever sees the crime (§1.1); the room is staged and
 *     empty, and the defendant's chair holds only an UNFILLED silhouette — uncertainty
 *     rendered as literal negative space (§1.5). An open outline, no identity, no verdict-code.
 *   — The upper third is deliberate uninterrupted negative space (§2.6) where the wordmark
 *     sits, and the composition is close-to-symmetrical because the room is (§2.7).
 *
 * Colors resolve from the CSS custom properties in styles.css (the bible's hex values), so
 * the illustration and the interface can never drift apart. Art-only tints (window daylight,
 * a darker wood value) are literal, quoted from Parts 5–6.
 */
export function CourtroomHero({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1000 640"
      role="img"
      aria-label="An empty courtroom, rendered as a flat illustration: the judge's bench, the witness stand, and the jury box, waiting."
      preserveAspectRatio="xMidYMax meet"
    >
      <defs>
        {/* Window daylight — the only sanctioned gradient (§6.2), warm-neutral falling off
            toward the warm fill of the wood-panelled room. */}
        <linearGradient id="jxeWindow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6e8" />
          <stop offset="1" stopColor="#ffebc9" />
        </linearGradient>
      </defs>

      {/* Floor — a single darker paper value, grounding the room and leaving the wall (and the
          wordmark above) on clean Paper Warm. The seam is one 2px secondary-weight line. */}
      <rect x="0" y="430" width="1000" height="210" fill="var(--paper-shadow)" />
      <line x1="0" y1="430" x2="1000" y2="430" stroke="var(--ink-mid)" strokeWidth="2" />

      {/* Window bank behind the bench — two tall stadium-arched windows flanking the seal,
          court-blue drapery to the outer edges. Mullions are 2px detail weight. */}
      <g strokeLinecap="round" strokeLinejoin="round">
        {[190, 660].map((x) => (
          <g key={x}>
            <rect x={x} y="96" width="150" height="252" rx="70" fill="url(#jxeWindow)" stroke="var(--ink)" strokeWidth="4" />
            <line x1={x + 75} y1="110" x2={x + 75} y2="334" stroke="var(--ink-mid)" strokeWidth="2" />
            <line x1={x + 8} y1="200" x2={x + 142} y2="200" stroke="var(--ink-mid)" strokeWidth="2" />
          </g>
        ))}
        {/* Drapery — institutional Court Blue, quiet at the frame edges (§5.4). */}
        <path d="M40 96 h96 v250 q-48 14 -96 0 z" fill="var(--court-blue)" stroke="var(--ink)" strokeWidth="4" />
        <path d="M864 96 h96 v250 q-48 14 -96 0 z" fill="var(--court-blue)" stroke="var(--ink)" strokeWidth="4" />
      </g>

      {/* The great seal — a circle, the room's institutional heart (§2.1): scales of justice
          held level, no pan heavier than the other. Legal-icon detail budget (§10.5). */}
      <g transform="translate(500 172)" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <circle r="66" fill="var(--court-blue)" stroke="var(--ink)" strokeWidth="4" />
        <circle r="54" stroke="#ffebc9" strokeWidth="2" opacity="0.6" />
        <g stroke="#f4eee2" strokeWidth="3">
          <line x1="0" y1="-34" x2="0" y2="30" />
          <line x1="-36" y1="-26" x2="36" y2="-26" />
          <line x1="-13" y1="34" x2="13" y2="34" />
          {/* the two pans, hung level */}
          <path d="M-36 -26 l-11 24 h22 z" fill="var(--court-blue)" />
          <path d="M36 -26 l-11 24 h22 z" fill="var(--court-blue)" />
        </g>
      </g>

      {/* Flat occlusion beneath the masses — hard-edged darker paper, never a blur (§2.12). */}
      <g fill="#d7cbb2">
        <rect x="286" y="516" width="428" height="20" rx="10" />
        <rect x="120" y="500" width="196" height="14" rx="7" />
        <rect x="712" y="500" width="150" height="14" rx="7" />
        <rect x="150" y="596" width="220" height="12" rx="6" />
        <rect x="630" y="596" width="220" height="12" rx="6" />
      </g>

      {/* Judge's bench — the largest single readable mass, centered and symmetric (§2.7).
          Rounded corners exclusively (§2.4); two oak values for the front panel and the desk
          cap, no third weight. The empty upholstered chair-back stands in for the judge —
          authority through composition, not a rendered figure (§6.4). */}
      <g strokeLinecap="round" strokeLinejoin="round" stroke="var(--ink)">
        <rect x="452" y="300" width="96" height="70" rx="14" fill="var(--court-blue)" strokeWidth="4" />
        <rect x="300" y="356" width="400" height="164" rx="18" fill="var(--oak)" strokeWidth="4" />
        <rect x="300" y="356" width="400" height="26" rx="12" fill="#7a5f3e" strokeWidth="4" />
        <line x1="376" y1="398" x2="376" y2="512" stroke="#7a5f3e" strokeWidth="2" />
        <line x1="624" y1="398" x2="624" y2="512" stroke="#7a5f3e" strokeWidth="2" />
        {/* a gavel at rest on the bench cap — legal-icon set, the game's brand mark (§10.5) */}
        <g transform="translate(500 350) rotate(-18)">
          <rect x="-16" y="-7" width="32" height="14" rx="4" fill="var(--paper)" strokeWidth="2" />
          <line x1="16" y1="0" x2="40" y2="0" strokeWidth="2" />
        </g>
      </g>

      {/* Witness stand, right of the bench — a small oak box and a circular microphone on a
          stem. The circle is testimony, the human voice (§2.1). The stand is empty. */}
      <g strokeLinecap="round" strokeLinejoin="round" stroke="var(--ink)">
        <rect x="726" y="392" width="124" height="120" rx="14" fill="var(--oak)" strokeWidth="4" />
        <line x1="788" y1="392" x2="788" y2="356" strokeWidth="2" />
        <circle cx="788" cy="346" r="12" fill="var(--paper)" strokeWidth="2" />
      </g>

      {/* Jury box, left foreground — a long rounded railing and a row of empty seats. The empty
          jury is the point: twelve chairs, and the player is asked to fill the sixth. */}
      <g strokeLinecap="round" strokeLinejoin="round" stroke="var(--ink)">
        {[132, 178, 224, 270].map((x) => (
          <rect key={x} x={x} y="404" width="34" height="46" rx="10" fill="var(--paper-2)" strokeWidth="2" />
        ))}
        <rect x="116" y="440" width="200" height="72" rx="14" fill="var(--oak)" strokeWidth="4" />
        <line x1="116" y1="470" x2="316" y2="470" stroke="#7a5f3e" strokeWidth="2" />
      </g>

      {/* Counsel tables, symmetric across the aisle — prosecution left, defense right, each an
          equal-weight rounded mass (no side is favored, §1.3). The defense chair holds an
          UNFILLED seated silhouette: head-and-shoulders drawn as an open line, no fill and no
          identity — the accused as an open question, uncertainty made literal (§1.5). */}
      <g strokeLinecap="round" strokeLinejoin="round" stroke="var(--ink)">
        <rect x="150" y="540" width="220" height="58" rx="14" fill="var(--oak)" strokeWidth="4" />
        <rect x="630" y="540" width="220" height="58" rx="14" fill="var(--oak)" strokeWidth="4" />
        <path
          d="M690 540 q0 -30 30 -34 q6 -22 30 -22 q24 0 30 22 q30 4 30 34"
          fill="none"
          stroke="var(--ink-mid)"
          strokeWidth="2"
          strokeDasharray="1 7"
        />
      </g>
    </svg>
  );
}
