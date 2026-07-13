import { currentScene } from "../engine/sceneMachine";
import { useGame } from "../store/GameContext";
import { CourtroomScene } from "./scenes/CourtroomScene";
import { CrossExamination } from "./scenes/CrossExamination";
import { Dashboard } from "./scenes/Dashboard";
import { Deliberation } from "./scenes/Deliberation";
import { EvidenceReviewScene } from "./scenes/EvidenceReviewScene";
import { VerdictScreen } from "./scenes/VerdictScreen";

/**
 * The only router. Routing is in-memory by scene id — never the URL — because GitHub
 * Pages is static and has no SPA fallback (docs/BUILD_GUIDE.md).
 */
export function SceneRouter() {
  const { state, caseFile } = useGame();
  const scene = currentScene(state, caseFile);

  if (!scene) {
    return <p className="error">No scene "{state.currentSceneId}" in case "{caseFile.id}".</p>;
  }

  switch (scene.type) {
    case "courtroom":
      return <CourtroomScene scene={scene} />;
    case "evidence_review":
      return <EvidenceReviewScene scene={scene} />;
    case "cross_examination":
      return <CrossExamination scene={scene} />;
    case "deliberation":
      return <Deliberation scene={scene} />;
    case "verdict":
      return <VerdictScreen scene={scene} />;
    case "dashboard":
      return <Dashboard />;
  }
}
