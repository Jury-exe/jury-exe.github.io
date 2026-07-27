import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

/**
 * Who holds the floor, lifted out of the scene components so the 3D courtroom can point its
 * camera and its key light at them.
 *
 * The trial content (Dialogue, CrossExamination) knows which character is speaking on any given
 * beat; the walkable set needs that same fact to spotlight the right figure and float their
 * nameplate. Rather than thread a speaker id down through every scene prop, the scene that owns
 * the beat pushes it up here, and the stage reads it. Purely presentational — it never touches
 * the reducer or the record.
 */
export interface StageFocus {
  /** Character id currently speaking, or null when the floor is quiet / an action line. */
  speakerId: string | null;
  /** What the speaker is saying right now — mirrored into the lower-third caption bar. */
  line: string | null;
  setFocus: (speakerId: string | null, line?: string | null) => void;
}

const Ctx = createContext<StageFocus | null>(null);

export function StageFocusProvider({ children }: { children: React.ReactNode }) {
  const [speakerId, setSpeakerId] = useState<string | null>(null);
  const [line, setLine] = useState<string | null>(null);
  // Guard against redundant setState from a per-frame typewriter: only re-render on real change.
  const last = useRef<{ id: string | null; line: string | null }>({ id: null, line: null });

  const setFocus = useCallback((id: string | null, l: string | null = null) => {
    if (last.current.id === id && last.current.line === l) return;
    last.current = { id, line: l };
    setSpeakerId(id);
    setLine(l);
  }, []);

  const value = useMemo(() => ({ speakerId, line, setFocus }), [speakerId, line, setFocus]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Safe outside a provider (returns a no-op) so scenes never crash if rendered standalone. */
export function useStageFocus(): StageFocus {
  const ctx = useContext(Ctx);
  if (ctx) return ctx;
  return { speakerId: null, line: null, setFocus: () => {} };
}
