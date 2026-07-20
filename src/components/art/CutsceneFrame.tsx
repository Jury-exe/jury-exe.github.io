import type { CutsceneFrameId } from "../../types/case";

/**
 * The staged compositions a cutscene shot can call for.
 *
 * Content names a shot (`frame: "gavel"`) and never specifies geometry, so these can be
 * redrawn wholesale without touching a single case file. Each one is built to the same noir
 * rules as the rest of the game: one hard light source, masses reduced to silhouette, cast
 * shadow as flat black shape, and a halftone screen over the shadow side.
 *
 * They are deliberately GRAPHIC rather than detailed — a cutscene frame is on screen for a
 * couple of seconds behind a line of dialogue, so it has to read instantly at a glance. That
 * means big shapes and extreme value contrast, not rendering.
 */
export function CutsceneFrame({ frame }: { frame: CutsceneFrameId }) {
  return (
    <svg
      className="shot-art"
      viewBox="0 0 1200 700"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="shotLamp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eaf1f7" stopOpacity="0.55" />
          <stop offset="1" stopColor="#eaf1f7" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="shotPool" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#cfdae4" stopOpacity="0.45" />
          <stop offset="1" stopColor="#cfdae4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shotRim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#eaf1f7" stopOpacity="0.8" />
          <stop offset="0.3" stopColor="#eaf1f7" stopOpacity="0" />
        </linearGradient>
        <pattern id="shotDots" width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#000" opacity="0.45" />
        </pattern>
      </defs>

      <rect width="1200" height="700" fill="#101317" />
      {SHOTS[frame]()}
      {/* Halftone across the whole frame, then a vignette — the print pass. */}
      <rect width="1200" height="700" fill="url(#shotDots)" opacity="0.35" />
      <rect width="1200" height="700" fill="url(#shotVig)" />
      <defs>
        <radialGradient id="shotVig" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.85" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const SHOTS: Record<CutsceneFrameId, () => React.ReactNode> = {
  /* The gavel mid-fall, lit from the left, its shadow thrown long across the bench. The
     act-break punctuation — this is the shot that ends a chapter. */
  gavel: () => (
    <g>
      <rect y="470" width="1200" height="230" fill="#14181c" />
      <rect y="470" width="1200" height="5" fill="#7a756b" opacity="0.7" />
      <ellipse cx="600" cy="520" rx="300" ry="40" fill="url(#shotPool)" />
      {/* the long cast shadow, thrown right, away from the key */}
      <g transform="translate(640 500) skewX(-52) scale(1.5 0.35)" opacity="0.85">
        <rect x="-120" y="-40" width="240" height="80" rx="18" fill="#000" />
        <rect x="90" y="-14" width="230" height="28" rx="12" fill="#000" />
      </g>
      {/* the gavel itself, caught at the top of its arc */}
      <g transform="translate(560 380) rotate(-32)">
        <rect x="-110" y="-38" width="220" height="76" rx="18" fill="#2a3138" />
        <rect x="-110" y="-38" width="220" height="10" rx="5" fill="#eaf1f7" opacity="0.75" />
        <rect x="100" y="-13" width="250" height="26" rx="12" fill="#2a3138" />
        <rect x="100" y="-13" width="250" height="6" rx="3" fill="#7a756b" opacity="0.7" />
      </g>
      {/* the strike block */}
      <rect x="700" y="430" width="150" height="42" rx="10" fill="#1e242a" />
      <rect x="700" y="430" width="150" height="5" fill="#7a756b" opacity="0.6" />
    </g>
  ),

  /* Exterior night: a streetlight cone, rain as diagonal strokes, the city as flat black
     blocks. The establishing shot for anything happening outside the courthouse. */
  street: () => (
    <g>
      {/* skyline: flat blocks with scattered lit windows */}
      {[0, 150, 330, 470, 660, 820, 1000].map((x, i) => (
        <g key={x}>
          <rect x={x} y={200 + (i % 3) * 60} width={130 + (i % 2) * 50} height="400" fill="#1b1e22" />
          {Array.from({ length: 6 }, (_, w) => (
            <rect
              key={w}
              x={x + 18 + (w % 3) * 34}
              y={220 + (i % 3) * 60 + Math.floor(w / 3) * 46}
              width="16"
              height="22"
              fill="#cfdae4"
              opacity={(i + w) % 4 === 0 ? 0.55 : 0.08}
            />
          ))}
        </g>
      ))}
      {/* street and the pool of lamplight */}
      <rect y="560" width="1200" height="140" fill="#0b0e11" />
      <g>
        <rect x="286" y="120" width="10" height="440" fill="#1e242a" />
        <ellipse cx="291" cy="120" rx="34" ry="14" fill="#eaf1f7" opacity="0.9" />
        <path d="M262 128 L320 128 L470 620 L112 620 Z" fill="url(#shotLamp)" />
        <ellipse cx="291" cy="612" rx="180" ry="34" fill="url(#shotPool)" />
      </g>
      {/* rain — thin diagonals, denser inside the light where you'd actually see it */}
      <g stroke="#eaf1f7" strokeLinecap="round">
        {Array.from({ length: 70 }, (_, i) => {
          const x = (i * 137) % 1200;
          const y = (i * 211) % 620;
          const lit = x > 120 && x < 470;
          return (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={x - 16}
              y2={y + 44}
              strokeWidth="1.6"
              opacity={lit ? 0.4 : 0.13}
            />
          );
        })}
      </g>
    </g>
  ),

  /* A door at the end of a corridor, light spilling from the gap beneath and around it. The
     "something is on the other side of this" shot. */
  door: () => (
    <g>
      {/* corridor walls converging — one-point perspective toward the door */}
      <path d="M0 0 L380 190 L380 520 L0 700 Z" fill="#1b1e22" />
      <path d="M1200 0 L820 190 L820 520 L1200 700 Z" fill="#1b1e22" />
      <path d="M0 0 L380 190 L820 190 L1200 0 Z" fill="#0b0e11" />
      <path d="M0 700 L380 520 L820 520 L1200 700 Z" fill="#14181c" />
      {/* the door */}
      <rect x="450" y="190" width="300" height="330" fill="#1e242a" />
      <rect x="450" y="190" width="300" height="330" fill="none" stroke="#2a3138" strokeWidth="6" />
      <circle cx="710" cy="360" r="10" fill="#7a756b" />
      {/* light escaping around and under it */}
      <rect x="450" y="506" width="300" height="14" fill="#eaf1f7" opacity="0.85" />
      <path d="M450 520 L750 520 L900 700 L300 700 Z" fill="url(#shotLamp)" opacity="0.8" />
      <rect x="446" y="190" width="6" height="330" fill="#eaf1f7" opacity="0.35" />
    </g>
  ),

  /* A lone figure in silhouette, backlit — no face, no identity, just a shape and the light
     behind it. Used whenever a cutscene stages a person. */
  figure: () => (
    <g>
      <rect y="480" width="1200" height="220" fill="#1b1e22" />
      {/* the light source behind them */}
      <ellipse cx="600" cy="300" rx="330" ry="290" fill="url(#shotPool)" />
      <ellipse cx="600" cy="300" rx="180" ry="160" fill="#cfdae4" opacity="0.22" />
      {/* the cast shadow, thrown toward the viewer */}
      <ellipse cx="600" cy="640" rx="230" ry="52" fill="#000" opacity="0.7" />
      <path d="M540 480 L660 480 L760 700 L440 700 Z" fill="#000" opacity="0.55" />
      {/* the figure — head, shoulders, coat. Pure black, no interior detail at all. */}
      <g fill="#05070a">
        <circle cx="600" cy="232" r="62" />
        <path d="M600 300 C 680 300 726 350 738 480 L 462 480 C 474 350 520 300 600 300 Z" />
        <rect x="516" y="470" width="168" height="40" />
      </g>
      {/* rim light down the key-side edge — the only thing separating them from the dark */}
      <path
        d="M545 190 C 512 216 512 268 545 292 C 520 316 480 380 470 480"
        fill="none"
        stroke="#eaf1f7"
        strokeWidth="4"
        opacity="0.65"
        strokeLinecap="round"
      />
    </g>
  ),

  /* An object on a bare table under a hard interrogation lamp. The evidence shot. */
  exhibit: () => (
    <g>
      <rect y="430" width="1200" height="270" fill="#14181c" />
      <rect y="430" width="1200" height="4" fill="#4d4a44" opacity="0.6" />
      {/* the lamp and its cone */}
      <line x1="600" y1="0" x2="600" y2="90" stroke="#1e242a" strokeWidth="6" />
      <path d="M540 150 L660 150 L634 92 L566 92 Z" fill="#1e242a" />
      <ellipse cx="600" cy="150" rx="30" ry="9" fill="#eaf1f7" />
      <path d="M566 156 L634 156 L880 520 L320 520 Z" fill="url(#shotLamp)" />
      <ellipse cx="600" cy="510" rx="270" ry="60" fill="url(#shotPool)" />
      {/* the object: a document and a small item, hard shadows thrown right */}
      <g>
        <rect x="470" y="392" width="180" height="120" rx="3" fill="#000" opacity="0.6" transform="skewX(-28) translate(150 0)" />
        <rect x="470" y="392" width="180" height="120" rx="3" fill="#bfc7d0" />
        {[410, 432, 454, 476].map((y) => (
          <rect key={y} x="490" y={y} width="140" height="6" rx="3" fill="#4a5158" opacity="0.6" />
        ))}
        <rect x="672" y="452" width="76" height="58" rx="6" fill="#000" opacity="0.6" transform="skewX(-28) translate(150 0)" />
        <rect x="672" y="452" width="76" height="58" rx="6" fill="#2a3138" stroke="#7a756b" strokeWidth="2" />
      </g>
    </g>
  ),

  /* A clock face, lit hard from one side. Time passing between acts. */
  clock: () => (
    <g>
      <ellipse cx="600" cy="350" rx="420" ry="380" fill="url(#shotPool)" opacity="0.4" />
      <circle cx="600" cy="350" r="230" fill="#1b1e22" stroke="#2a3138" strokeWidth="10" />
      <path d="M370 350 a230 230 0 0 1 230 -230" fill="none" stroke="#eaf1f7" strokeWidth="8" opacity="0.7" />
      {/* hour ticks */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return (
          <line
            key={i}
            x1={600 + Math.cos(a) * 196}
            y1={350 + Math.sin(a) * 196}
            x2={600 + Math.cos(a) * 172}
            y2={350 + Math.sin(a) * 172}
            stroke="#7a756b"
            strokeWidth={i % 3 === 0 ? 9 : 4}
            strokeLinecap="round"
            opacity={0.85}
          />
        );
      })}
      {/* hands at 11:52 — the time the case turns on */}
      <g stroke="#dfe4ea" strokeLinecap="round">
        <line x1="600" y1="350" x2="640" y2="228" strokeWidth="12" />
        <line x1="600" y1="350" x2="514" y2="270" strokeWidth="8" />
      </g>
      <circle cx="600" cy="350" r="14" fill="#eaf1f7" />
      {/* shadow half of the face */}
      <path d="M600 120 a230 230 0 0 1 0 460 z" fill="#000" opacity="0.42" />
    </g>
  ),

  /* The empty courtroom, held wide. The "we are back where we started" shot. */
  room: () => (
    <g>
      {[80, 300, 520].map((x) => (
        <g key={x}>
          <rect x={x} y="60" width="150" height="300" fill="#cfdae4" opacity="0.4" />
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={x} y={66 + i * 30} width="150" height="14" fill="#101317" opacity="0.88" />
          ))}
        </g>
      ))}
      <g transform="skewX(-24)" opacity="0.8">
        {[80, 300, 520].map((x) =>
          Array.from({ length: 10 }, (_, i) => (
            <rect key={`${x}-${i}`} x={x + 150} y={70 + i * 30} width="260" height="15" fill="url(#shotLamp)" />
          )),
        )}
      </g>
      {/* benches receding, pure silhouette */}
      {[0, 1, 2, 3, 4].map((r) => (
        <g key={r}>
          <rect x={140 - r * 60} y={400 + r * 62} width={900 + r * 130} height="38" rx="5" fill="#0b0e11" />
          <rect x={140 - r * 60} y={400 + r * 62} width={900 + r * 130} height="3" fill="#7a756b" opacity={0.5 - r * 0.09} />
        </g>
      ))}
      <rect y="660" width="1200" height="40" fill="#000" />
    </g>
  ),
};
