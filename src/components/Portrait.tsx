import { faceFor, PLAYER_FACE } from "../content/portraits";
import { resolveAsset } from "../content/assets";
import { useGame } from "../store/GameContext";
import { characterById } from "../store/selectors";
import { Avatar } from "./art/Avatar";

/**
 * A character's portrait. Preference order: real art via the asset manifest, then the
 * illustrated flat-vector Avatar keyed to the character (content/portraits.ts), then — only if
 * neither exists — the initials plate. The plate keeps a role-neutral tint; signature accents
 * live in the Avatar's wardrobe, never here (§5.5).
 *
 * `id` omitted is the player's own seat (Juror 6), who gets the deliberately neutral face (§3.24).
 */
export function Portrait({ id, size = "md" }: { id?: string; size?: "sm" | "md" | "lg" | "stage" }) {
  const { caseFile } = useGame();
  const character = id ? characterById(caseFile, id) : undefined;

  // A stable per-character number so each portrait's idle motion is offset from its neighbours.
  const seed = (id ?? "player").split("").reduce((n, ch) => n + ch.charCodeAt(0), 0);

  // The player seat — no character id, but still a face rather than an empty plate.
  if (!id) {
    return (
      <div className={`portrait portrait--${size} portrait--court`} title="You — Juror 6">
        <Avatar config={PLAYER_FACE} idle={seed} />
      </div>
    );
  }

  if (!character) {
    return <div className={`portrait portrait--${size} portrait--court`} aria-hidden="true" />;
  }

  const src = resolveAsset(character.portrait);
  const face = faceFor(character.id);
  const initials = character.name
    .replace(/^(Judge|Dr\.|Prosecutor|Foreperson) /, "")
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("");

  return (
    <div
      className={`portrait portrait--${size} portrait--${character.side}`}
      title={`${character.name} — ${character.role}`}
    >
      {src ? (
        <img src={src} alt="" />
      ) : face ? (
        <Avatar config={face} idle={seed} />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  );
}
