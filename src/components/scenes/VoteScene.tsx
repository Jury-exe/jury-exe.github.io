import { useGame } from "../../store/GameContext";
import type { VoteScene as VoteSceneData } from "../../types/case";
import type { BallotChoice } from "../../types/state";
import { Portrait } from "../Portrait";

const BALLOT: { vote: BallotChoice; label: string }[] = [
  { vote: "guilty", label: "Guilty" },
  { vote: "not_guilty", label: "Not guilty" },
  { vote: "undecided", label: "Undecided" },
];

const READ: Record<BallotChoice, string> = {
  guilty: "Guilty",
  not_guilty: "Not guilty",
  undecided: "Undecided",
};

/** The first ballot. Nothing is decided here — it only shows the player the room they are in. */
export function VoteScene({ scene }: { scene: VoteSceneData }) {
  const { state, caseFile, dispatch } = useGame();

  const vote = state.initialVote;
  const options = scene.allowUndecided ? BALLOT : BALLOT.filter((b) => b.vote !== "undecided");

  const tally = (choice: BallotChoice) =>
    scene.jurorVotes.filter((j) => j.vote === choice).length + (vote === choice ? 1 : 0);

  return (
    <section className="scene scene--vote">
      <header className="scene-head">
        <h2>{scene.title}</h2>
        <p className="scene-phase">Paper ballot · nobody has spoken yet</p>
      </header>

      <p className="prompt">{scene.prompt}</p>

      <ul className="options options--ballot">
        {options.map((b) => (
          <li key={b.vote}>
            <button
              type="button"
              className={`option ${vote === b.vote ? "option--chosen" : vote ? "option--dimmed" : ""}`}
              onClick={() => dispatch({ type: "CAST_BALLOT", vote: b.vote })}
            >
              {b.label}
            </button>
          </li>
        ))}
      </ul>

      {vote && (
        <>
          <div className="tally">
            {(["guilty", "not_guilty", "undecided"] as BallotChoice[]).map((choice) => (
              <div key={choice} className={`tally-col tally-col--${choice}`}>
                <p className="tally-count">{tally(choice)}</p>
                <p className="tally-label">{READ[choice]}</p>
              </div>
            ))}
          </div>

          <ul className="ballots">
            {scene.jurorVotes.map(({ jurorId, vote: jurorVote }) => {
              const juror = caseFile.jurors.find((j) => j.id === jurorId);
              return (
                <li key={jurorId} className={`ballot ballot--${jurorVote}`}>
                  <Portrait id={jurorId} size="sm" />
                  <div>
                    <p className="line-speaker">{juror?.name}</p>
                    <p className="line-role">{juror?.leaning}</p>
                  </div>
                  <span className="ballot-vote">{READ[jurorVote]}</span>
                </li>
              );
            })}
            <li className="ballot ballot--player">
              <Portrait size="sm" />
              <div>
                <p className="line-speaker">You</p>
                <p className="line-role">Juror 6</p>
              </div>
              <span className="ballot-vote">{READ[vote]}</span>
            </li>
          </ul>
        </>
      )}

      <div className="actions actions--sticky">
        <button
          type="button"
          className="btn btn--primary"
          disabled={!vote}
          onClick={() => dispatch({ type: "ADVANCE_SCENE" })}
        >
          Begin deliberation
        </button>
      </div>
    </section>
  );
}
