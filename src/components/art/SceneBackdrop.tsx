/**
 * Faint environment behind a scene — enough to say "you are in the courtroom / the jury room"
 * without ever competing with the testimony text (§1.2, §4.2's lowest-clutter mandate). It is
 * rendered at low opacity in styles.css, and drawn so the middle band (where the reading happens)
 * stays empty: architecture lives only at the top and bottom edges, in the room's own muted accents
 * (§5.6). Purely decorative, so aria-hidden.
 */

export type Backdrop = "courtroom" | "juryroom" | "none";

/** Which room a scene reads as. Evidence review and the debrief stay on clean paper. */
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

export function SceneBackdrop({ kind }: { kind: Backdrop }) {
  if (kind === "none") return null;
  return (
    <div className="stage-bg" aria-hidden="true">
      <svg viewBox="0 0 1200 820" preserveAspectRatio="xMidYMid slice">
        {kind === "courtroom" ? <Courtroom /> : <JuryRoom />}
      </svg>
    </div>
  );
}

// Window bank + a hint of the seal up top; the bench mass along the bottom. Warm Oak + Court Blue.
function Courtroom() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[120, 300, 800, 980].map((x) => (
        <rect key={x} x={x} y="60" width="120" height="200" rx="58" fill="none" stroke="#9c7a52" strokeWidth="4" />
      ))}
      <circle cx="600" cy="150" r="52" fill="none" stroke="#2e4a6b" strokeWidth="5" />
      <line x1="600" y1="120" x2="600" y2="180" stroke="#2e4a6b" strokeWidth="4" />
      <line x1="576" y1="130" x2="624" y2="130" stroke="#2e4a6b" strokeWidth="4" />
      {/* bench + rail along the bottom */}
      <rect x="360" y="640" width="480" height="180" rx="20" fill="#9c7a52" />
      <rect x="360" y="640" width="480" height="30" rx="14" fill="#7a5f3e" />
      <rect x="120" y="720" width="240" height="100" rx="16" fill="#9c7a52" />
      <rect x="840" y="720" width="240" height="100" rx="16" fill="#9c7a52" />
    </g>
  );
}

// Oval deliberation table (the one sanctioned non-base shape, §4.3) + a blinded window. Amber + teal.
function JuryRoom() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* window with partially-closed blinds */}
      <rect x="470" y="60" width="260" height="150" rx="16" fill="#d8e6f0" stroke="#5a5147" strokeWidth="4" />
      {[86, 116, 146, 176].map((y) => (
        <line key={y} x1="478" y1={y} x2="722" y2={y} stroke="#7a8088" strokeWidth="8" opacity="0.7" />
      ))}
      {/* chairs (slate teal) around a warm amber oval table */}
      {[200, 420, 640, 780, 1000].map((x) => (
        <rect key={x} x={x} y="600" width="110" height="90" rx="18" fill="#4a6b6b" />
      ))}
      <ellipse cx="600" cy="720" rx="440" ry="110" fill="#c99a55" stroke="#7a5f3e" strokeWidth="4" />
    </g>
  );
}
