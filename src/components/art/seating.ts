import type { CaseFile } from "../../types/case";
import type { Placed } from "./WalkableCourtroom";

/**
 * Where each member of the cast stands or sits. Driven entirely off the roster's `side`, so a new
 * case seats itself — the judge on the bench, counsel at their tables, the accused beside the
 * defense, the twelve in the box, and whichever witness is currently sworn up in the stand.
 *
 * The player is the thirteenth juror (SEAT 6 in the bar): they occupy one seat in the box, so that
 * juror figure is NOT drawn — the camera sits exactly there. `PLAYER_EYE` is derived from the same
 * seat formula below, so the reserved chair and the camera never drift apart.
 */

/** Which juror slot the player fills — that figure is skipped and the camera takes its place. */
export const PLAYER_SEAT_INDEX = 6;

/** Eye position of the seated player, matching the reserved seat's coordinates (row/col below). */
export const PLAYER_EYE: [number, number, number] = [6.7, 1.5, -2.35];
export function placeCourtroom(caseFile: CaseFile, activeWitnessId: string | null): Placed[] {
  const out: Placed[] = [];
  const cast = caseFile.cast;

  const bench = cast.filter((c) => c.side === "bench");
  const prosecution = cast.filter((c) => c.side === "prosecution");
  const defense = cast.filter((c) => c.side === "defense");
  const court = cast.filter((c) => c.side === "court");

  // the bench
  bench.forEach((c, i) => {
    out.push({ ...c, position: [i * 1.4, 1.0, -7.2], facing: Math.PI, seated: true });
  });

  // court officers: the clerk seated below the bench, the bailiff on his feet by the wall
  court.forEach((c, i) => {
    if (i === 0) out.push({ ...c, position: [0, 0.45, -5.35], facing: Math.PI, seated: true });
    else out.push({ ...c, position: [-4.8, 0, -4.6], facing: Math.PI / 2, seated: false });
  });

  // counsel — prosecution at the left table, defense at the right
  prosecution.forEach((c, i) => {
    out.push({ ...c, position: [-3.4 + i * 1.0, 0.45, -3.15], facing: 0, seated: true });
  });
  defense.forEach((c, i) => {
    out.push({ ...c, position: [2.3 + i * 1.0, 0.45, -3.15], facing: 0, seated: true });
  });

  // the accused, beside the defense — drawn as negative space in the figure itself
  caseFile.suspects.slice(0, 1).forEach((s) => {
    out.push({
      id: s.id,
      name: s.name,
      role: "defendant",
      side: "defense",
      position: [3.6, 0.45, -3.15],
      facing: 0,
      seated: true,
    });
  });

  // whichever witness is sworn, up in the box
  if (activeWitnessId) {
    const w = caseFile.witnesses.find((x) => x.id === activeWitnessId);
    if (w) {
      out.push({
        id: w.id,
        name: w.name,
        role: w.role,
        side: "witness",
        position: [4.3, 0.7, -5.2],
        facing: Math.PI,
        seated: true,
      });
    }
  }

  // the box — two rows, filling from the front. The player's own seat stays empty (they are it).
  caseFile.jurors.slice(0, 12).forEach((j, i) => {
    if (i === PLAYER_SEAT_INDEX) return;
    const row = i % 2; // 0 = front rail, 1 = back
    const col = Math.floor(i / 2);
    out.push({
      id: j.id,
      name: j.name,
      role: `Juror ${j.seat}`,
      side: "jury",
      position: [6.7 + row * 0.85, 0.5, -5.2 + col * 0.95],
      facing: -Math.PI / 2,
      seated: true,
    });
  });

  return out;
}
