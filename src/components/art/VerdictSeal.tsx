/**
 * The court's seal, used as the crest on the end-screen debrief and as the title-screen mark.
 *
 * A legal-icon-set piece (§10.5): a circle — institutional, the human voice (§2.1) — with a
 * marginally higher detail budget (scales, laurel, a beam) because it appears large and
 * infrequently. Rendered entirely in the Neutral Base and Institutional families (§5.3, §5.4):
 * Court Blue ring, Ink Umber linework, Paper Warm ground. Deliberately NOT tinted by outcome —
 * a verdict is not a morality state, and both poles sit in equal-weight neutrals (§1.3, §5.9).
 * The word beneath it is set in the caller's document face, not baked into the art.
 */
export function VerdictSeal({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 200"
      role="img"
      aria-label="The seal of the court: a set of scales held level within a ring of laurel."
    >
      <g fill="none" stroke="var(--ink)" strokeLinecap="round" strokeLinejoin="round">
        {/* the ring */}
        <circle cx="100" cy="100" r="88" fill="var(--paper)" strokeWidth="4" />
        <circle cx="100" cy="100" r="76" fill="var(--court-blue)" strokeWidth="2" />
        <circle cx="100" cy="100" r="66" fill="var(--paper)" strokeWidth="2" />

        {/* laurel — two branches meeting at the base, the raised detail this icon set allows */}
        <g stroke="var(--court-blue)" strokeWidth="3">
          <path d="M100 168 C74 160 60 138 58 108" />
          <path d="M100 168 C126 160 140 138 142 108" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <path d={`M${64 + i * 3} ${150 - i * 13} q-11 -3 -14 -13`} />
              <path d={`M${136 - i * 3} ${150 - i * 13} q11 -3 14 -13`} />
            </g>
          ))}
        </g>

        {/* scales of justice, held level */}
        <g stroke="var(--ink)" strokeWidth="3">
          <circle cx="100" cy="52" r="4" fill="var(--ink)" />
          <line x1="100" y1="56" x2="100" y2="128" />
          <line x1="62" y1="66" x2="138" y2="66" />
          <line x1="82" y1="132" x2="118" y2="132" />
          <line x1="62" y1="66" x2="62" y2="74" />
          <line x1="138" y1="66" x2="138" y2="74" />
          {/* the two pans, level with each other */}
          <path d="M46 74 a16 10 0 0 0 32 0 z" fill="var(--paper)" />
          <path d="M122 74 a16 10 0 0 0 32 0 z" fill="var(--paper)" />
        </g>
      </g>
    </svg>
  );
}
