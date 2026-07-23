import { currentScene } from "../engine/sceneMachine";
import { useGame } from "../store/GameContext";
import { BalanceScene } from "./scenes/BalanceScene";
import { ChoiceScene } from "./scenes/ChoiceScene";
import { CaseBoard } from "./scenes/CaseBoard";
import { CourtroomScene } from "./scenes/CourtroomScene";
import { CrossExamination } from "./scenes/CrossExamination";
import { Cutscene } from "./scenes/Cutscene";
import { Dashboard } from "./scenes/Dashboard";
import { Deliberation } from "./scenes/Deliberation";
import { EvidenceReviewScene } from "./scenes/EvidenceReviewScene";
import { JuryQuestion } from "./scenes/JuryQuestion";
import { RevealScene } from "./scenes/RevealScene";
import { VerdictScreen } from "./scenes/VerdictScreen";
import { VoteScene } from "./scenes/VoteScene";
import { WitnessAssessment } from "./scenes/WitnessAssessment";

/**
 * The only router. Routing is in-memory by scene id — never the URL — because GitHub
 * Pages is static and has no SPA fallback (docs/BUILD_GUIDE.md).
 */
export function SceneRouter() {
  const { state, caseFile } = useGame();
  const scene = currentScene(state, caseFile);

  if (!scene) {
    return (
      <p className="error">
        No scene "{state.currentSceneId}" in case "{caseFile.id}".
      </p>
    );
  }

  // Keyed on the scene id so every scene remounts with fresh local state — a half-read
  // transcript must never leak its cursor into the next witness.
  switch (scene.type) {
    case "cutscene":
      return <Cutscene key={scene.id} scene={scene} />;
    case "case_board":
      return <CaseBoard key={scene.id} scene={scene} />;
    case "courtroom":
      return <CourtroomScene key={scene.id} scene={scene} />;
    case "evidence_review":
      return <EvidenceReviewScene key={scene.id} scene={scene} />;
    case "cross_examination":
      return <CrossExamination key={scene.id} scene={scene} />;
    case "choice":
      return <ChoiceScene key={scene.id} scene={scene} />;
    case "jury_question":
      return <JuryQuestion key={scene.id} scene={scene} />;
    case "witness_assessment":
      return <WitnessAssessment key={scene.id} scene={scene} />;
    case "balance":
      return <BalanceScene key={scene.id} scene={scene} />;
    case "vote":
      return <VoteScene key={scene.id} scene={scene} />;
    case "deliberation":
      return <Deliberation key={scene.id} scene={scene} />;
    case "verdict":
      return <VerdictScreen key={scene.id} scene={scene} />;
    case "reveal":
      return <RevealScene key={scene.id} scene={scene} />;
    case "dashboard":
      return <Dashboard key={scene.id} />;
  }
}
