import { resolveAsset } from "../content/assets";
import { useGame } from "../store/GameContext";
import { characterById } from "../store/selectors";

/**
 * Placeholder portrait: initials in a tinted plate, coloured by which side of the room
 * the speaker sits on. Real art drops in through the asset manifest without touching this.
 */
export function Portrait({ id, size = "md" }: { id?: string; size?: "sm" | "md" }) {
  const { caseFile } = useGame();
  const character = id ? characterById(caseFile, id) : undefined;

  if (!character) {
    return <div className={`portrait portrait--${size} portrait--court`} aria-hidden="true" />;
  }

  const src = resolveAsset(character.portrait);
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
      {src ? <img src={src} alt="" /> : <span aria-hidden="true">{initials}</span>}
    </div>
  );
}
