import { useEffect, useRef, useState } from "react";

/**
 * The reasonable-doubt readout — the one number the whole trial moves, so it is built to be
 * *felt*, not just displayed. When the meter moves, the change announces itself: the track
 * pulses and the delta rises off the bar. Otherwise a juror can sit through a contradiction
 * landing and never notice the room shift under them.
 *
 * Deliberately not a red-to-green scale (§5.9) — that would pre-judge the case. The fill is the
 * court's own blue on a paper track, and the delta is stated as a signed fact ("+5"), never
 * colored as good news or bad. The mark at 50 is the "beyond a reasonable doubt" line.
 */
export function DoubtMeter({ doubt }: { doubt: number }) {
  const [delta, setDelta] = useState<number | null>(null);
  const prev = useRef(doubt);
  const nonce = useRef(0);

  useEffect(() => {
    const change = doubt - prev.current;
    prev.current = doubt;
    if (change === 0) return;
    nonce.current += 1;
    setDelta(change);
    const id = window.setTimeout(() => setDelta(null), 1400);
    return () => window.clearTimeout(id);
  }, [doubt]);

  return (
    <div className="bar-meter">
      <div
        className={`meter ${delta !== null ? "meter--moved" : ""}`}
        role="img"
        aria-label={`Reasonable doubt at ${doubt} percent`}
      >
        <div className="meter-fill" style={{ width: `${doubt}%` }} />
        <div className="meter-mark" style={{ left: "50%" }} />
      </div>

      <p className="meter-label">
        REASONABLE DOUBT <strong>{doubt}</strong>
        {delta !== null && (
          <span key={nonce.current} className="meter-delta" aria-hidden="true">
            {delta > 0 ? "▲" : "▼"}
            {delta > 0 ? `+${delta}` : delta}
          </span>
        )}
      </p>

      {/* Announced politely so a screen reader hears the shift without losing its place. */}
      <span className="sr-only" role="status">
        {delta !== null ? `Reasonable doubt ${delta > 0 ? "up" : "down"} to ${doubt}` : ""}
      </span>
    </div>
  );
}
