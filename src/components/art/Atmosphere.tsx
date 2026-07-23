/**
 * The print-and-film layer that sits over the entire app, on every screen.
 *
 * This is the component that does most of the work of making the game read as a noir graphic
 * novel rather than as flat vector art on a dark background. It contributes nothing semantic —
 * it is four decorative planes, fixed to the viewport, above the art and below nothing:
 *
 *   1. halftone  — a 3px dot screen, multiplied. The print signal.
 *   2. grain     — animated luminance noise, overlaid. Breaks the flat fills and kills the
 *                  banding the key-light gradients would otherwise show on a dark ground.
 *   3. key       — the cold raking light from upper-left, screened.
 *   4. letterbox — two black bars, collapsed to zero height until something sets
 *                  `body[data-cinema="on"]` (see useCinema), at which point they slide in.
 *
 * The dot screen, the key, and the vignette are CSS (`.atmos` in styles.css). Only the grain
 * needs real noise, and the cheapest non-repeating source of that is an inline feTurbulence —
 * no image asset, no network request, and it scales to any viewport for free.
 *
 * Rendered once at the App root rather than per-screen, so the texture is continuous across
 * a scene change and across the title/trial boundary. Nothing here is interactive or
 * announced: the wrapper is pointer-events:none and aria-hidden.
 */
export function Atmosphere() {
  return (
    <div className="atmos" aria-hidden="true">
      <svg className="atmos-grain" xmlns="http://www.w3.org/2000/svg">
        <filter id="jxeGrain">
          {/* High baseFrequency = fine grain. numOctaves 3 keeps it from reading as a
              regular weave. The desaturating matrix is what makes it *film* grain
              (luminance only) instead of colored TV static. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.5
                    0 0 0 0 0.5
                    0 0 0 0 0.5
                    0 0 0 1 0"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#jxeGrain)" />
      </svg>

      <div className="atmos-key" />
      <div className="atmos-bar atmos-bar--top" />
      <div className="atmos-bar atmos-bar--bottom" />
    </div>
  );
}
