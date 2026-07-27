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

function facingToward(
  position: Placed["position"],
  target: [number, number],
): number {
  return Math.atan2(target[0] - position[0], target[1] - position[2]);
}

export function placeCourtroom(caseFile: CaseFile, activeWitnessId: string | null): Placed[] {
  const out: Placed[] = [];
  const cast = caseFile.cast;

  const bench = cast.filter((c) => c.side === "bench");
  const prosecution = cast.filter((c) => c.side === "prosecution");
  const defense = cast.filter((c) => c.side === "defense");
  const court = cast.filter((c) => c.side === "court");

  // the bench
  bench.forEach((c, i) => {
    const position: Placed["position"] = [i * 1.4, 1.0, -7.2];
    out.push({ ...c, position, facing: facingToward(position, [0, -4.7]), seated: true });
  });

  // court officers: the clerk seated below the bench, the bailiff on his feet by the wall
  court.forEach((c, i) => {
    const position: Placed["position"] = i === 0 ? [0, 0.45, -5.35] : [-4.8, 0, -4.6];
    const target: [number, number] = i === 0 ? [0, -4.2] : [0, -4.6];
    out.push({ ...c, position, facing: facingToward(position, target), seated: i === 0 });
  });

  // counsel — prosecution at the left table, defense at the right
  prosecution.forEach((c, i) => {
    const position: Placed["position"] = [-3.4 + i * 1.0, 0.45, -3.15];
    out.push({ ...c, position, facing: facingToward(position, [0, -6.4]), seated: true });
  });
  defense.forEach((c, i) => {
    const position: Placed["position"] = [2.3 + i * 1.0, 0.45, -3.15];
    out.push({ ...c, position, facing: facingToward(position, [0, -6.4]), seated: true });
  });

  // the accused, beside the defense — drawn as negative space in the figure itself
  caseFile.suspects.slice(0, 1).forEach((s) => {
    const position: Placed["position"] = [3.6, 0.45, -3.15];
    out.push({
      id: s.id,
      name: s.name,
      role: "defendant",
      side: "defense",
      position,
      facing: facingToward(position, [0, -6.4]),
      seated: true,
    });
  });

  // whichever witness is sworn, up in the box
  if (activeWitnessId) {
    const w = caseFile.witnesses.find((x) => x.id === activeWitnessId);
    if (w) {
      const position: Placed["position"] = [4.3, 0.7, -5.2];
      out.push({
        id: w.id,
        name: w.name,
        role: w.role,
        side: "witness",
        position,
        facing: facingToward(position, [0, -4.6]),
        seated: true,
      });
    }
  }

  // the box — two rows, filling from the front. The player's own seat stays empty (they are it).
  caseFile.jurors.slice(0, 12).forEach((j, i) => {
    if (i === PLAYER_SEAT_INDEX) return;
    const row = i % 2; // 0 = front rail, 1 = back
    const col = Math.floor(i / 2);
    const position: Placed["position"] = [6.7 + row * 0.85, 0.5, -5.2 + col * 0.95];
    out.push({
      id: j.id,
      name: j.name,
      role: `Juror ${j.seat}`,
      side: "jury",
      position,
      facing: facingToward(position, [0, -4.6]),
      seated: true,
    });
  });

  return out;
}

export function placeJuryRoom(caseFile: CaseFile): Placed[] {
  return caseFile.jurors
    .slice(0, 12)
    .filter((_, i) => i !== PLAYER_SEAT_INDEX)
    .map((j, i) => {
      const a = ((i + 1) / 12) * Math.PI * 2;
      const position: Placed["position"] = [Math.sin(a) * 2.2, 0.5, -3 + Math.cos(a) * 2.2];
      return {
        id: j.id,
        name: j.name,
        role: `Juror ${j.seat}`,
        side: "jury",
        position,
        facing: facingToward(position, [0, -3]),
        seated: true,
      };
    });
}
