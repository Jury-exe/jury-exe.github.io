/**
 * Establishing art for the opening cutscene: the WNDR broadcast station on the night of the
 * killing. This is the one place the game shows the world outside the courtroom, so it earns a
 * fuller illustration — but still no violence and no people (§4.9): just a building, a lit window,
 * and a question.
 *
 * The dusk-to-night sky is the sanctioned time-of-day gradient (§6.8): Dusk Amber #b87a52 at the
 * horizon fading up toward Cool Screen Blue — the same warm/cool tension that marks the whole
 * WNDR location cluster (§5.6). Buildings are flat Ink Umber silhouettes (§4.4's black-box studio
 * wall family). One warm-lit window is Studio B, where Maya worked late — the single point of warm
 * light in a cool frame, the visual argument of the Memory theme (§1.5): the person is vivid, the
 * night around her uncertain. The rooftop beacon pulses; windows flicker on in sequence. All motion
 * is CSS, disabled under reduce-motion.
 */

// Window grid for the WNDR tower — most dark, a cluster warm-lit (Studio B).
const DARK = "#3a4048";
const LIT = "#6e8fb0";
const STUDIO = "#ffebc9";

function windows(x: number, y: number, cols: number, rows: number, litSet: Set<number>) {
  const cells = [];
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const on = litSet.has(i);
      cells.push(
        <rect
          key={`${x}-${i}`}
          className={on ? "wndr-win wndr-win--on" : "wndr-win"}
          x={x + c * 26}
          y={y + r * 30}
          width="16"
          height="20"
          fill={on ? LIT : DARK}
          style={{ animationDelay: `${0.6 + i * 0.12}s` }}
        />,
      );
      i++;
    }
  }
  return cells;
}

export function WndrDusk({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1200 700"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="The WNDR broadcast station at dusk, a single window still lit."
    >
      <defs>
        <linearGradient id="jxeDusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2e3b4a" />
          <stop offset="0.5" stopColor="#3e6b8a" />
          <stop offset="0.86" stopColor="#7a5c6e" />
          <stop offset="1" stopColor="#b87a52" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="1200" height="700" fill="url(#jxeDusk)" />

      {/* stars */}
      <g fill="#d8e6f0" opacity="0.7">
        {[[140, 90], [260, 150], [420, 70], [900, 110], [1040, 60], [1120, 170], [680, 60]].map(
          ([cx, cy], i) => (
            <circle key={i} className="wndr-star" cx={cx} cy={cy} r="2" style={{ animationDelay: `${i * 0.5}s` }} />
          ),
        )}
      </g>

      {/* distant skyline */}
      <g fill="#2b241e" opacity="0.55">
        <rect x="0" y="470" width="120" height="230" />
        <rect x="150" y="420" width="90" height="280" />
        <rect x="1010" y="440" width="110" height="260" />
        <rect x="1130" y="500" width="70" height="200" />
      </g>

      {/* mid buildings */}
      <g fill="#2b241e" opacity="0.8">
        <rect x="230" y="500" width="170" height="200" />
        <rect x="820" y="480" width="180" height="220" />
      </g>

      {/* the WNDR tower — center, the beacon on top, Studio B lit near the base */}
      <g>
        <rect x="470" y="300" width="260" height="400" fill="#2b241e" />
        {/* antenna + beacon */}
        <line x1="600" y1="300" x2="600" y2="236" stroke="#2b241e" strokeWidth="8" strokeLinecap="round" />
        <circle className="wndr-beacon" cx="600" cy="230" r="9" fill="#d9663f" />
        {/* window grid */}
        {windows(496, 336, 8, 6, new Set([9, 22, 35, 41]))}
        {/* Studio B — the warm-lit window cluster, brighter than the rest */}
        <rect className="wndr-studio" x="548" y="576" width="44" height="30" fill={STUDIO} />
        <rect className="wndr-studio" x="600" y="576" width="44" height="30" fill={STUDIO} style={{ animationDelay: "0.2s" }} />
        <line x1="574" y1="576" x2="574" y2="606" stroke="#2b241e" strokeWidth="2" />
        <line x1="622" y1="576" x2="622" y2="606" stroke="#2b241e" strokeWidth="2" />
      </g>

      {/* street glow at the base */}
      <rect x="0" y="690" width="1200" height="10" fill="#b87a52" opacity="0.5" />
    </svg>
  );
}
