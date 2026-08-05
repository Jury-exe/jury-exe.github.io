import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import type {
  DialogueLine,
  EvidenceItem,
  GameplayConnectionPair,
  GameplayConnectionTask,
  GameplayScriptScene,
  Statement,
} from "../types/case";
import { MAX_GAMEPLAY_SCENES } from "../config";
import { useGame } from "../store/GameContext";
import { SceneStage3D } from "./art/SceneStage3D";
import { placeCourtroom } from "./art/seating";
import { EvidenceTypeIcon } from "./Icon";

type PieceKind = "evidence" | "timeline";

interface DeskPiece {
  id: string;
  kind: PieceKind;
  sourceId: string;
  title: string;
  text: string;
  description?: string;
  evidenceType?: EvidenceItem["type"];
  evidenceTags?: string[];
  reliability?: number;
  speaker?: string;
  time?: string;
  large?: boolean;
  lane?: string;
}

interface PlacedPiece extends DeskPiece {
  x: number;
  y: number;
}

interface FlagRecord {
  id: string;
  target: string;
  detail: string;
}

interface StringConnection {
  id: string;
  fromId: string;
  toId: string;
  relationship?: string;
}

interface ChatMessage {
  id: string;
  speakerId: string;
  speaker: string;
  role: string;
  time?: string;
  text: string;
  pieces: DeskPiece[];
  requiresReview?: boolean;
  reviewAnswer?: DialogueLine["reviewAnswer"];
  requiresPlacedPieceIds?: string[];
  requiresTimelineOrderIds?: string[];
  requiresConnectionPairs?: GameplayConnectionPair[];
}

const timePattern = /\b(?:\d{1,2}:\d{2}(?:\s?[AP]M)?|~\d{1,2}:\d{2}|\d{1,2}:\d{2}[\u2013-]\d{1,2}:\d{2})\b/;
const WORKSPACE_MARGIN = 28;
const TIMELINE_START: Point = { x: 288, y: 14 };
const TIMELINE_PIECE_SIZE: Size = { width: 190, height: 70 };
const EVIDENCE_PIECE_SIZE: Size = { width: 300, height: 62 };
const SNAP_DISTANCE = 30;
const JIGSAW_CONNECTOR_DEPTH = 12;
const MAX_EVIDENCE_PIECES_PER_SCENE = 6;

interface Point {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

interface WorkspaceMetrics {
  rect: DOMRect;
  scaleX: number;
  scaleY: number;
  width: number;
  height: number;
}

interface DragState extends Size {
  id: string;
  kind: PieceKind;
  pointerId: number;
  captureTarget: HTMLElement;
  offsetX: number;
  offsetY: number;
  origin: Point;
  workspaceMetrics: WorkspaceMetrics;
  members: Array<{ id: string; offsetX: number; offsetY: number }>;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

interface SourceDragState {
  piece: DeskPiece;
  pointerId: number;
  captureTarget: HTMLElement;
  startClient: Point;
  currentClient: Point;
  active: boolean;
}

interface SourceDragPreview {
  piece: DeskPiece;
  x: number;
  y: number;
  canDrop: boolean;
}

interface StringDragState {
  fromId: string;
  pointerId: number;
  captureTarget: HTMLElement;
}

interface StringPreview {
  fromId: string;
  to: Point;
}

function firstTime(...texts: Array<string | undefined>): string | undefined {
  for (const text of texts) {
    const match = text?.match(timePattern);
    if (match) return match[0].replace("\u2013", "-");
  }
  return undefined;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function fallbackPieceSize(piece: DeskPiece): Size {
  if (piece.kind === "timeline") return TIMELINE_PIECE_SIZE;
  if (piece.kind === "evidence") return EVIDENCE_PIECE_SIZE;
  return { width: 190, height: 70 };
}

function getWorkspaceMetrics(workspace: HTMLElement): WorkspaceMetrics {
  const rect = workspace.getBoundingClientRect();
  return {
    rect,
    scaleX: rect.width / workspace.clientWidth || 1,
    scaleY: rect.height / workspace.clientHeight || 1,
    width: workspace.clientWidth,
    height: workspace.clientHeight,
  };
}

function pointInWorkspace(metrics: WorkspaceMetrics, clientX: number, clientY: number): Point {
  return {
    x: (clientX - metrics.rect.left) / metrics.scaleX,
    y: (clientY - metrics.rect.top) / metrics.scaleY,
  };
}

function clampGroupToWorkspace(metrics: WorkspaceMetrics, point: Point, drag: DragState): Point {
  return {
    x: clamp(
      point.x,
      WORKSPACE_MARGIN - drag.bounds.minX,
      Math.max(WORKSPACE_MARGIN - drag.bounds.minX, metrics.width - drag.bounds.maxX - WORKSPACE_MARGIN),
    ),
    y: clamp(
      point.y,
      WORKSPACE_MARGIN - drag.bounds.minY,
      Math.max(WORKSPACE_MARGIN - drag.bounds.minY, metrics.height - drag.bounds.maxY - WORKSPACE_MARGIN),
    ),
  };
}

function clampPieceToWorkspace(metrics: WorkspaceMetrics, point: Point, size: Size): Point {
  return {
    x: clamp(point.x, WORKSPACE_MARGIN, Math.max(WORKSPACE_MARGIN, metrics.width - size.width - WORKSPACE_MARGIN)),
    y: clamp(point.y, WORKSPACE_MARGIN, Math.max(WORKSPACE_MARGIN, metrics.height - size.height - WORKSPACE_MARGIN)),
  };
}

function piecesIntersect(a: Point, aSize: Size, b: Point, bSize: Size): boolean {
  return a.x < b.x + bSize.width && a.x + aSize.width > b.x && a.y < b.y + bSize.height && a.y + aSize.height > b.y;
}

function intersectsPlacedPieces(point: Point, size: Size, pieces: PlacedPiece[]): boolean {
  return pieces.some((piece) => piecesIntersect(point, size, piece, fallbackPieceSize(piece)));
}

function firstOpenTimelinePoint(pieces: PlacedPiece[], metrics?: WorkspaceMetrics): Point {
  const size = TIMELINE_PIECE_SIZE;
  const gap = 18;
  const workspaceMetrics = metrics ?? fallbackWorkspaceMetrics();
  const start = clampPieceToWorkspace(workspaceMetrics, TIMELINE_START, size);
  const maxX = Math.max(start.x, workspaceMetrics.width - size.width - WORKSPACE_MARGIN);
  const maxY = Math.max(start.y, workspaceMetrics.height - size.height - WORKSPACE_MARGIN);

  for (let y = start.y; y <= maxY; y += size.height + gap) {
    for (let x = start.x; x <= maxX; x += size.width + gap) {
      const point = clampPieceToWorkspace(workspaceMetrics, { x, y }, size);
      if (!intersectsPlacedPieces(point, size, pieces)) return point;
    }
  }

  return start;
}

function fallbackWorkspaceMetrics(): WorkspaceMetrics {
  return {
    rect: new DOMRect(),
    scaleX: 1,
    scaleY: 1,
    width: 1280,
    height: 720,
  };
}

function bindWindowDragListeners(
  pointerId: number,
  onMove: (event: PointerEvent) => void,
  onFinish: (event: PointerEvent) => void,
  onCancel = onFinish,
): () => void {
  const move = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    onMove(event);
  };
  const finish = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    onFinish(event);
  };
  const cancel = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    onCancel(event);
  };

  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", cancel);

  return () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", cancel);
  };
}

function joinPitch(size: Size): number {
  return size.height - JIGSAW_CONNECTOR_DEPTH;
}

function sameStackPosition(a: Point, aSize: Size, b: Point, bSize: Size): boolean {
  const aCenterX = a.x + aSize.width / 2;
  const bCenterX = b.x + bSize.width / 2;
  return Math.abs(aCenterX - bCenterX) <= 4 && Math.abs(a.y - b.y) <= 4;
}

function isTimelineChild(parent: PlacedPiece, child: PlacedPiece): boolean {
  if (parent.kind !== "timeline" || child.kind !== "timeline") return false;
  const childSlot = { x: parent.x, y: parent.y + joinPitch(TIMELINE_PIECE_SIZE) };
  return sameStackPosition({ x: child.x, y: child.y }, TIMELINE_PIECE_SIZE, childSlot, TIMELINE_PIECE_SIZE);
}

function connectedTimelineIds(rootId: string, pieces: PlacedPiece[]): Set<string> {
  const connected = new Set<string>([rootId]);
  let changed = true;

  while (changed) {
    changed = false;
    for (const parent of pieces) {
      if (!connected.has(parent.id)) continue;
      for (const child of pieces) {
        if (connected.has(child.id) || !isTimelineChild(parent, child)) continue;
        connected.add(child.id);
        changed = true;
      }
    }
  }

  return connected;
}

function hasOrderedTimelineStack(sourceIds: string[], pieces: PlacedPiece[]): boolean {
  if (sourceIds.length < 2) return true;
  const orderedPieces = sourceIds
    .map((sourceId) => pieces.find((piece) => piece.kind === "timeline" && piece.sourceId === sourceId))
    .filter((piece): piece is PlacedPiece => Boolean(piece));
  if (orderedPieces.length !== sourceIds.length) return false;

  return orderedPieces.every((piece, index) => index === 0 || isTimelineChild(orderedPieces[index - 1], piece));
}

function hasConnection(pair: GameplayConnectionPair, pieces: PlacedPiece[], connections: StringConnection[]): boolean {
  return connections.some((connection) => {
    const from = pieces.find((piece) => piece.id === connection.fromId)?.sourceId;
    const to = pieces.find((piece) => piece.id === connection.toId)?.sourceId;
    return (from === pair.from && to === pair.to) || (from === pair.to && to === pair.from);
  });
}

function connectionTasksForScene(scene: GameplayScriptScene): GameplayConnectionTask[] {
  return [...(scene.connectionTask ? [scene.connectionTask] : []), ...(scene.connectionTasks ?? [])];
}

export function InvestigationDesk() {
  const { caseFile, state } = useGame();
  const scriptScenes = useMemo(
    () => (caseFile.gameplayScript ?? []).slice(0, MAX_GAMEPLAY_SCENES),
    [caseFile.gameplayScript],
  );
  const [scriptIndex, setScriptIndex] = useState(0);
  const [placed, setPlaced] = useState<PlacedPiece[]>([]);
  const [flags, setFlags] = useState<FlagRecord[]>([]);
  const [isFlagMode, setIsFlagMode] = useState(false);
  const [stringStartId, setStringStartId] = useState<string | null>(null);
  const [stringConnections, setStringConnections] = useState<StringConnection[]>([]);
  const [sourceDragPreview, setSourceDragPreview] = useState<SourceDragPreview | null>(null);
  const [stringPreview, setStringPreview] = useState<StringPreview | null>(null);
  const [expandedPieceIds, setExpandedPieceIds] = useState<Set<string>>(() => new Set());
  const [resolvedMessageIds, setResolvedMessageIds] = useState<Set<string>>(() => new Set());
  const workspaceRef = useRef<HTMLElement | null>(null);
  const chatLogRef = useRef<HTMLDivElement | null>(null);
  const pieceRefs = useRef(new Map<string, HTMLElement>());
  const stringLineRefs = useRef(new Map<string, SVGLineElement>());
  const dragState = useRef<DragState | null>(null);
  const sourceDragState = useRef<SourceDragState | null>(null);
  const stringDragState = useRef<StringDragState | null>(null);
  const suppressSourceClick = useRef(false);
  const moveFrame = useRef<number | null>(null);
  const pendingMove = useRef<{ points: Array<{ id: string; point: Point }> } | null>(null);
  const windowDragCleanup = useRef<(() => void) | null>(null);
  const [visibleCount, setVisibleCount] = useState(1);

  const witnessById = useMemo(
    () => new Map(caseFile.witnesses.map((witness) => [witness.id, witness])),
    [caseFile.witnesses],
  );
  const speakerById = useMemo(
    () =>
      new Map(
        [
          ...caseFile.cast,
          ...caseFile.witnesses,
          ...caseFile.suspects,
          ...caseFile.jurors,
        ].map((speaker) => [speaker.id, speaker]),
      ),
    [caseFile.cast, caseFile.jurors, caseFile.suspects, caseFile.witnesses],
  );
  const evidenceById = useMemo(
    () => new Map(caseFile.evidence.map((evidence) => [evidence.id, evidence])),
    [caseFile.evidence],
  );
  const currentScript = scriptScenes[scriptIndex];

  const chat = useMemo<ChatMessage[]>(() => {
    if (currentScript) return makeScriptChat(currentScript, evidenceById, speakerById);

    const includedEvidenceIds = new Set<string>();

    return caseFile.testimonies.flatMap((testimony) => {
      const witness = witnessById.get(testimony.witnessId);
      return testimony.statements.map((statement) => {
        const linkedEvidence = statement.contradictedByEvidenceIds
          .map((id) => evidenceById.get(id))
          .filter((item): item is EvidenceItem => {
            if (!item) return false;
            if (includedEvidenceIds.has(item.id)) return true;
            if (includedEvidenceIds.size >= MAX_EVIDENCE_PIECES_PER_SCENE) return false;
            includedEvidenceIds.add(item.id);
            return true;
          });
        const firstEvidence = linkedEvidence[0];
        const time = firstTime(statement.text, statement.pressResponse, firstEvidence?.summary, firstEvidence?.detail);
        const evidencePieces = linkedEvidence.map((evidence) => makeEvidencePiece(evidence));
        const hasTimelinePiece = Boolean(time && firstEvidence && isTimelineEvidence(firstEvidence));
        return {
          id: statement.id,
          speakerId: testimony.witnessId,
          speaker: witness?.name ?? "Witness",
          role: witness?.role ?? "sworn testimony",
          time,
          text: statement.text,
          pieces: [
            ...(hasTimelinePiece ? [makeTimelinePiece(statement, witness?.name ?? "Witness", time)] : []),
            ...evidencePieces,
          ],
        };
      });
    });
  }, [caseFile.testimonies, currentScript, evidenceById, speakerById, witnessById]);

  const placedIds = useMemo(() => new Set(placed.map((piece) => piece.id)), [placed]);
  const visibleChat = chat.slice(0, visibleCount);
  const currentMessage = visibleChat.at(-1);
  const activeSpeakerId = visibleChat.at(-1)?.speakerId ?? null;
  const speakerSides = useMemo(() => {
    const sides = new Map<string, "left" | "right">();
    chat.forEach((message) => {
      if (sides.has(message.speakerId)) return;
      sides.set(message.speakerId, sides.size % 2 === 0 ? "left" : "right");
    });
    return sides;
  }, [chat]);
  const people = useMemo(() => placeCourtroom(caseFile, activeSpeakerId), [caseFile, activeSpeakerId]);
  const connectionTasks = useMemo(() => (currentScript ? connectionTasksForScene(currentScript) : []), [currentScript]);
  const connectionTask = connectionTasks[0];
  const connectionRelationship = connectionTask?.relationship;
  const flagTask = currentScript?.flagTask;
  const timelineOrderTask = currentScript?.timelineOrderTask;
  const currentMessageHasFlag =
    Boolean(
      flagTask &&
        currentMessage &&
        currentMessage.reviewAnswer === "flag" &&
        currentMessage.text.includes(flagTask.target),
    );
  const currentMessageIsClearReview = currentMessage?.reviewAnswer === "clear";
  const currentMessageIsActionBoard = Boolean(currentScript && currentMessage?.id === `${currentScript.id}_actions`);
  const currentMessageRequiresReview = Boolean(currentMessage?.requiresReview);
  const requiredWorkspaceSourceIds = useMemo(
    () => (currentScript ? requiredSourceIdsForScene(currentScript) : new Set<string>()),
    [currentScript],
  );
  const placedSourceIds = useMemo(() => new Set(placed.map((piece) => piece.sourceId)), [placed]);
  const hasRequiredWorkspacePieces = [...requiredWorkspaceSourceIds].every((id) => placedSourceIds.has(id));
  const hasRequiredFlag = !flagTask || flags.some((flag) => flag.target === flagTask.target && flag.detail === flagTask.flag);
  const hasRequiredConnection = connectionTasks.every((task) => hasConnection(task, placed, stringConnections));
  const hasRequiredTimelineOrder = !timelineOrderTask || hasOrderedTimelineStack(timelineOrderTask.ids, placed);
  const currentMessageTasksComplete =
    (!currentMessage?.requiresPlacedPieceIds ||
      currentMessage.requiresPlacedPieceIds.every((id) => placedSourceIds.has(id))) &&
    (!currentMessage?.requiresTimelineOrderIds || hasOrderedTimelineStack(currentMessage.requiresTimelineOrderIds, placed)) &&
    (!currentMessage?.requiresConnectionPairs ||
      currentMessage.requiresConnectionPairs.every((pair) => hasConnection(pair, placed, stringConnections)));
  const sceneTasksComplete =
    hasRequiredWorkspacePieces &&
    hasRequiredFlag &&
    hasRequiredConnection &&
    hasRequiredTimelineOrder;
  const sceneComplete = Boolean(currentScript) && visibleCount >= chat.length && sceneTasksComplete;
  const currentDialogueResolved = Boolean(
    currentMessage &&
      (!currentMessageRequiresReview || resolvedMessageIds.has(currentMessage.id) || currentMessageIsActionBoard) &&
      currentMessageTasksComplete,
  );
  const canStepForward = visibleCount < chat.length && currentDialogueResolved;
  const canAdvanceScene = Boolean(sceneComplete && scriptIndex < scriptScenes.length - 1);
  const canContinueFromLastLine = Boolean(
    !currentMessageIsActionBoard && visibleCount >= chat.length && canAdvanceScene && currentDialogueResolved,
  );
  const primaryAdvancesScene = currentMessageIsActionBoard || canContinueFromLastLine;

  useEffect(() => {
    setPlaced([]);
    setStringConnections([]);
    setFlags([]);
    setExpandedPieceIds(new Set());
  }, [state.currentSceneId]);

  useEffect(() => {
    setStringStartId(null);
    setIsFlagMode(false);
    setSourceDragPreview(null);
    setStringPreview(null);
    setVisibleCount(1);
    setResolvedMessageIds(new Set());
  }, [scriptIndex, state.currentSceneId]);

  useEffect(() => {
    chatLogRef.current?.scrollTo({ top: chatLogRef.current.scrollHeight });
  }, [visibleCount]);

  useEffect(() => {
    return () => {
      if (moveFrame.current !== null) cancelAnimationFrame(moveFrame.current);
      windowDragCleanup.current?.();
      clearDragTransforms();
    };
  }, []);

  function toggleFlag(target: string, detail: string) {
    setFlags((current) => {
      const existing = current.find((flag) => flag.target === target && flag.detail === detail);
      if (existing) return current.filter((flag) => flag.id !== existing.id);
      return [...current, { id: `flag_${current.length + 1}`, target, detail }];
    });
  }

  function resolveCurrentMessage() {
    const messageId = currentMessage?.id;
    if (!messageId) return;
    setResolvedMessageIds((current) => new Set(current).add(messageId));
  }

  function advanceScriptScene() {
    if (!currentScript || !canAdvanceScene) return;

    const usefulSourceIds = usefulSourceIdsFromScenes(scriptScenes.slice(scriptIndex + 1));
    const usefulFlagTargets = new Set(
      scriptScenes
        .slice(scriptIndex + 1)
        .map((scene) => scene.flagTask?.target)
        .filter((target): target is string => Boolean(target)),
    );

    setPlaced((current) => current.filter((piece) => usefulSourceIds.has(piece.sourceId)));
    setStringConnections((current) =>
      current.filter((connection) => {
        const remainingIds = new Set(
          placed.filter((piece) => usefulSourceIds.has(piece.sourceId)).map((piece) => piece.id),
        );
        return remainingIds.has(connection.fromId) && remainingIds.has(connection.toId);
      }),
    );
    setFlags((current) => current.filter((flag) => usefulFlagTargets.has(flag.target)));
    setStringStartId(null);
    setIsFlagMode(false);
    setSourceDragPreview(null);
    setStringPreview(null);
    setExpandedPieceIds((current) => {
      const remaining = new Set([...current].filter((id) => usefulSourceIds.has(id.replace(/^piece_/, ""))));
      return remaining.size === current.size ? current : remaining;
    });
    setScriptIndex((index) => (index === scriptIndex ? index + 1 : index));
  }

  function isFlagged(target: string, detail: string) {
    return flags.some((flag) => flag.target === target && flag.detail === detail);
  }

  function toggleExpandedPiece(id: string) {
    setExpandedPieceIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function placePiece(piece: DeskPiece) {
    setPlaced((current) => {
      if (current.some((item) => item.id === piece.id)) return current;
      if (piece.kind === "timeline") {
        const workspace = workspaceRef.current;
        const metrics = workspace ? getWorkspaceMetrics(workspace) : undefined;
        return [...current, { ...piece, ...firstOpenTimelinePoint(current, metrics) }];
      }

      const evidenceCount = current.filter((item) => item.kind === "evidence").length;
      const y = 28 + (evidenceCount % 5) * 88;
      const x = 28 + Math.floor(evidenceCount / 5) * 336;
      return [...current, { ...piece, x, y }];
    });
  }

  function placePieceAt(piece: DeskPiece, point: Point, metrics: WorkspaceMetrics) {
    setPlaced((current) => {
      if (current.some((item) => item.id === piece.id)) return current;
      const size = fallbackPieceSize(piece);
      const rawPoint = { x: point.x - size.width / 2, y: point.y - size.height / 2 };
      const snapTarget =
        piece.kind === "timeline" ? snapPoint(piece.id, rawPoint, size, metrics, new Set(), current) : rawPoint;
      const clamped = clampPieceToWorkspace(metrics, snapTarget, size);
      return [...current, { ...piece, ...clamped }];
    });
  }

  function beginSourceDrag(event: ReactPointerEvent<HTMLButtonElement>, piece: DeskPiece) {
    if (event.button !== 0) return;
    windowDragCleanup.current?.();
    sourceDragState.current = {
      piece,
      pointerId: event.pointerId,
      captureTarget: event.currentTarget,
      startClient: { x: event.clientX, y: event.clientY },
      currentClient: { x: event.clientX, y: event.clientY },
      active: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    windowDragCleanup.current = bindWindowDragListeners(
      event.pointerId,
      (pointerEvent) => updateSourceDrag(pointerEvent.pointerId, pointerEvent.clientX, pointerEvent.clientY),
      (pointerEvent) => finishSourceDrag(pointerEvent.pointerId, pointerEvent.clientX, pointerEvent.clientY),
      (pointerEvent) => cancelSourceDragById(pointerEvent.pointerId),
    );
  }

  function updateSourceDrag(pointerId: number, clientX: number, clientY: number) {
    const drag = sourceDragState.current;
    if (!drag || drag.pointerId !== pointerId) return;

    const currentClient = { x: clientX, y: clientY };
    const distance = Math.hypot(currentClient.x - drag.startClient.x, currentClient.y - drag.startClient.y);
    if (!drag.active && distance < 5) return;

    drag.active = true;
    drag.currentClient = currentClient;
    const workspace = workspaceRef.current;
    const rect = workspace?.getBoundingClientRect();
    const canDrop = Boolean(
      rect &&
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom,
    );
    setSourceDragPreview({
      piece: drag.piece,
      x: clientX,
      y: clientY,
      canDrop,
    });
  }

  function moveSourceDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    updateSourceDrag(event.pointerId, event.clientX, event.clientY);
  }

  function finishSourceDrag(pointerId: number, clientX: number, clientY: number) {
    const drag = sourceDragState.current;
    if (!drag || drag.pointerId !== pointerId) return;

    if (drag.active) {
      const workspace = workspaceRef.current;
      if (workspace) {
        const metrics = getWorkspaceMetrics(workspace);
        const rect = metrics.rect;
        const canDrop =
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom;
        if (canDrop) {
          placePieceAt(drag.piece, pointInWorkspace(metrics, clientX, clientY), metrics);
        }
      }
      suppressSourceClick.current = true;
      window.setTimeout(() => {
        suppressSourceClick.current = false;
      }, 0);
    }

    sourceDragState.current = null;
    setSourceDragPreview(null);
    windowDragCleanup.current?.();
    windowDragCleanup.current = null;
    try {
      drag.captureTarget.releasePointerCapture(pointerId);
    } catch {
      /* Pointer capture can already be gone after a cancel. */
    }
  }

  function endSourceDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    finishSourceDrag(event.pointerId, event.clientX, event.clientY);
  }

  function cancelSourceDragById(pointerId: number) {
    const drag = sourceDragState.current;
    if (!drag || drag.pointerId !== pointerId) return;
    sourceDragState.current = null;
    setSourceDragPreview(null);
    windowDragCleanup.current?.();
    windowDragCleanup.current = null;
    try {
      drag.captureTarget.releasePointerCapture(pointerId);
    } catch {
      /* Pointer capture can already be gone after a cancel. */
    }
  }

  function cancelSourceDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    cancelSourceDragById(event.pointerId);
  }

  function registerPiece(id: string) {
    return (node: HTMLElement | null) => {
      if (node) {
        pieceRefs.current.set(id, node);
      } else {
        pieceRefs.current.delete(id);
      }
    };
  }

  function registerStringLine(id: string) {
    return (node: SVGLineElement | null) => {
      if (node) {
        stringLineRefs.current.set(id, node);
      } else {
        stringLineRefs.current.delete(id);
      }
    };
  }

  function pieceSize(piece: PlacedPiece): Size {
    if (piece.kind === "timeline") return TIMELINE_PIECE_SIZE;
    const node = pieceRefs.current.get(piece.id);
    if (node) return { width: node.offsetWidth, height: node.offsetHeight };
    return fallbackPieceSize(piece);
  }

  function clearDragTransforms() {
    const drag = dragState.current;
    if (!drag) return;
    for (const member of drag.members) {
      const node = pieceRefs.current.get(member.id);
      if (!node) continue;
      node.style.transform = "";
      node.classList.remove("workspace-piece--dragging");
    }
  }

  function stringPointFromPositions(pieceId: string, positionsById?: Map<string, Point>): Point | null {
    const piece = placed.find((item) => item.id === pieceId);
    if (!piece) return null;
    const point = positionsById?.get(piece.id) ?? piece;
    if (piece.kind === "evidence") {
      const node = pieceRefs.current.get(piece.id);
      const title = node?.querySelector("h3");
      if (title instanceof HTMLElement) {
        return {
          x: point.x + title.offsetLeft + title.offsetWidth / 2,
          y: point.y + title.offsetTop + title.offsetHeight / 2,
        };
      }
    }
    const size = pieceSize(piece);
    return { x: point.x + size.width / 2, y: point.y + size.height / 2 };
  }

  function syncStringLines(positionsById?: Map<string, Point>) {
    for (const connection of stringConnections) {
      const line = stringLineRefs.current.get(connection.id);
      if (!line) continue;
      const from = stringPointFromPositions(connection.fromId, positionsById);
      const to = stringPointFromPositions(connection.toId, positionsById);
      if (!from || !to) continue;
      line.setAttribute("x1", String(from.x));
      line.setAttribute("y1", String(from.y));
      line.setAttribute("x2", String(to.x));
      line.setAttribute("y2", String(to.y));
    }
  }

  function snapPoint(
    id: string,
    point: Point,
    size: Size,
    metrics: WorkspaceMetrics,
    ignoreIds = new Set<string>(),
    pieces = placed,
  ): Point {
    let best: { point: Point; distance: number } | null = null;
    const anchors = [
      ...pieces
        .filter((piece) => piece.kind === "timeline" && piece.id !== id && !ignoreIds.has(piece.id))
        .map((piece) => ({ id: piece.id, point: { x: piece.x, y: piece.y }, size: TIMELINE_PIECE_SIZE })),
    ];

    for (const anchor of anchors) {
      const centeredX = anchor.point.x + anchor.size.width / 2 - size.width / 2;
      const candidates = [
        { x: centeredX, y: anchor.point.y - joinPitch(size) },
        { x: centeredX, y: anchor.point.y + joinPitch(anchor.size) },
      ];

      for (const candidate of candidates) {
        if (
          (
            candidate.x < WORKSPACE_MARGIN ||
            candidate.y < WORKSPACE_MARGIN ||
            candidate.x > metrics.width - size.width - WORKSPACE_MARGIN ||
            candidate.y > metrics.height - size.height - WORKSPACE_MARGIN
          )
        ) {
          continue;
        }

        const occupied = pieces.some((piece) => {
          if (piece.id === id || piece.id === anchor.id || piece.kind !== "timeline" || ignoreIds.has(piece.id)) return false;
          return sameStackPosition({ x: piece.x, y: piece.y }, TIMELINE_PIECE_SIZE, candidate, size);
        });
        if (occupied) continue;

        const dx = candidate.x - point.x;
        const dy = candidate.y - point.y;
        const distance = Math.hypot(dx, dy);
        const withinJoin = Math.abs(dy) <= SNAP_DISTANCE && Math.abs(dx) <= SNAP_DISTANCE * 1.35;
        if (withinJoin && (!best || distance < best.distance)) {
          best = { point: candidate, distance };
        }
      }
    }

    return best?.point ?? point;
  }

  function beginPieceDrag(event: ReactPointerEvent<HTMLElement>, piece: PlacedPiece) {
    if (event.button !== 0) return;
    const workspace = workspaceRef.current;
    if (!workspace) return;

    windowDragCleanup.current?.();
    event.currentTarget.setPointerCapture(event.pointerId);
    const workspaceMetrics = getWorkspaceMetrics(workspace);
    const pointer = pointInWorkspace(workspaceMetrics, event.clientX, event.clientY);
    const size = pieceSize(piece);
    const groupIds = piece.kind === "timeline" ? connectedTimelineIds(piece.id, placed) : new Set([piece.id]);
    const groupPieces = placed.filter((item) => groupIds.has(item.id));
    const members = groupPieces.map((item) => ({
      id: item.id,
      offsetX: item.x - piece.x,
      offsetY: item.y - piece.y,
    }));
    const bounds = groupPieces.reduce(
      (next, item) => {
        const itemSize = pieceSize(item);
        const offsetX = item.x - piece.x;
        const offsetY = item.y - piece.y;
        return {
          minX: Math.min(next.minX, offsetX),
          minY: Math.min(next.minY, offsetY),
          maxX: Math.max(next.maxX, offsetX + itemSize.width),
          maxY: Math.max(next.maxY, offsetY + itemSize.height),
        };
      },
      { minX: 0, minY: 0, maxX: size.width, maxY: size.height },
    );
    dragState.current = {
      id: piece.id,
      kind: piece.kind,
      pointerId: event.pointerId,
      captureTarget: event.currentTarget,
      width: size.width,
      height: size.height,
      origin: { x: piece.x, y: piece.y },
      workspaceMetrics,
      offsetX: pointer.x - piece.x,
      offsetY: pointer.y - piece.y,
      members,
      bounds,
    };
    for (const member of members) {
      pieceRefs.current.get(member.id)?.classList.add("workspace-piece--dragging");
    }
    setPlaced((current) => [
      ...current.filter((item) => !groupIds.has(item.id)),
      ...current.filter((item) => groupIds.has(item.id)),
    ]);
    windowDragCleanup.current = bindWindowDragListeners(
      event.pointerId,
      (pointerEvent) => updatePieceDrag(pointerEvent.pointerId, pointerEvent.clientX, pointerEvent.clientY),
      (pointerEvent) => finishPieceDrag(pointerEvent.pointerId),
    );
  }

  function updatePieceDrag(pointerId: number, clientX: number, clientY: number) {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== pointerId) return;

    const pointer = pointInWorkspace(drag.workspaceMetrics, clientX, clientY);
    const rawPoint = { x: pointer.x - drag.offsetX, y: pointer.y - drag.offsetY };
    const ignoreIds = new Set(drag.members.map((member) => member.id));
    const snapTarget =
      drag.kind === "timeline" ? snapPoint(drag.id, rawPoint, drag, drag.workspaceMetrics, ignoreIds) : rawPoint;
    const point = clampGroupToWorkspace(drag.workspaceMetrics, snapTarget, drag);
    const points = drag.members.map((member) => ({
      id: member.id,
      point: { x: point.x + member.offsetX, y: point.y + member.offsetY },
    }));

    pendingMove.current = { points };
    if (moveFrame.current !== null) return;
    moveFrame.current = requestAnimationFrame(() => {
      moveFrame.current = null;
      const pending = pendingMove.current;
      if (!pending) return;
      const pointsById = new Map(pending.points.map((item) => [item.id, item.point]));
      for (const member of drag.members) {
        const nextPoint = pointsById.get(member.id);
        const node = pieceRefs.current.get(member.id);
        if (!nextPoint || !node) continue;
        const deltaX = nextPoint.x - (drag.origin.x + member.offsetX);
        const deltaY = nextPoint.y - (drag.origin.y + member.offsetY);
        node.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0)`;
      }
      syncStringLines(pointsById);
    });
  }

  function movePiece(event: ReactPointerEvent<HTMLElement>) {
    updatePieceDrag(event.pointerId, event.clientX, event.clientY);
  }

  function finishPieceDrag(pointerId: number) {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== pointerId) return;
    const pending = pendingMove.current;
    const pointsById = pending ? new Map(pending.points.map((item) => [item.id, item.point])) : null;
    clearDragTransforms();
    dragState.current = null;
    pendingMove.current = null;
    if (moveFrame.current !== null) {
      cancelAnimationFrame(moveFrame.current);
      moveFrame.current = null;
    }
    if (pointsById) {
      flushSync(() =>
        setPlaced((current) =>
          current.map((item) => {
            const nextPoint = pointsById.get(item.id);
            return nextPoint ? { ...item, ...nextPoint } : item;
          }),
        ),
      );
    }
    windowDragCleanup.current?.();
    windowDragCleanup.current = null;
    try {
      drag.captureTarget.releasePointerCapture(pointerId);
    } catch {
      /* Pointer capture can already be gone after a cancel. */
    }
  }

  function endPieceDrag(event: ReactPointerEvent<HTMLElement>) {
    finishPieceDrag(event.pointerId);
  }

  function removeStringConnection(id: string) {
    setStringConnections((current) => current.filter((connection) => connection.id !== id));
  }

  function toggleStringConnection(fromId: string, toId: string) {
    if (fromId === toId) return;
    const pairKey = [fromId, toId].sort().join("__");
    setStringConnections((current) => {
      const existing = current.find(({ fromId, toId }) => [fromId, toId].sort().join("__") === pairKey);
      if (existing) return current.filter((connection) => connection.id !== existing.id);
      const trimmed = current.length >= 6 ? current.slice(1) : current;
      return [
        ...trimmed,
        {
          id: `string_${pairKey}`,
          fromId,
          toId,
          relationship: connectionRelationship,
        },
      ];
    });
  }

  function beginStringDrag(event: ReactPointerEvent<HTMLElement>, pieceId: string) {
    if (event.button !== 0) return;
    const workspace = workspaceRef.current;
    if (!workspace) return;

    windowDragCleanup.current?.();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointInWorkspace(getWorkspaceMetrics(workspace), event.clientX, event.clientY);
    stringDragState.current = {
      fromId: pieceId,
      pointerId: event.pointerId,
      captureTarget: event.currentTarget,
    };
    setStringStartId(pieceId);
    setStringPreview({ fromId: pieceId, to: point });
    windowDragCleanup.current = bindWindowDragListeners(
      event.pointerId,
      (pointerEvent) => updateStringDrag(pointerEvent.pointerId, pointerEvent.clientX, pointerEvent.clientY),
      (pointerEvent) => finishStringDrag(pointerEvent.pointerId, pointerEvent.clientX, pointerEvent.clientY),
      (pointerEvent) => cancelStringDrag(pointerEvent.pointerId),
    );
  }

  function updateStringDrag(pointerId: number, clientX: number, clientY: number) {
    const drag = stringDragState.current;
    const workspace = workspaceRef.current;
    if (!drag || drag.pointerId !== pointerId || !workspace) return;
    setStringPreview({ fromId: drag.fromId, to: pointInWorkspace(getWorkspaceMetrics(workspace), clientX, clientY) });
  }

  function finishStringDrag(pointerId: number, clientX: number, clientY: number) {
    const drag = stringDragState.current;
    if (!drag || drag.pointerId !== pointerId) return;
    const targetId = pieceIdAtClientPoint(clientX, clientY, drag.fromId);
    if (targetId) toggleStringConnection(drag.fromId, targetId);
    stringDragState.current = null;
    setStringStartId(null);
    setStringPreview(null);
    windowDragCleanup.current?.();
    windowDragCleanup.current = null;
    try {
      drag.captureTarget.releasePointerCapture(pointerId);
    } catch {
      /* Pointer capture can already be gone after a cancel. */
    }
  }

  function cancelStringDrag(pointerId: number) {
    const drag = stringDragState.current;
    if (!drag || drag.pointerId !== pointerId) return;
    stringDragState.current = null;
    setStringStartId(null);
    setStringPreview(null);
    windowDragCleanup.current?.();
    windowDragCleanup.current = null;
    try {
      drag.captureTarget.releasePointerCapture(pointerId);
    } catch {
      /* Pointer capture can already be gone after a cancel. */
    }
  }

  function pieceIdAtClientPoint(clientX: number, clientY: number, exceptId: string): string | null {
    for (const piece of [...placed].reverse()) {
      if (piece.id === exceptId) continue;
      const node = pieceRefs.current.get(piece.id);
      const rect = node?.getBoundingClientRect();
      if (!rect) continue;
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        return piece.id;
      }
    }
    return null;
  }

  function stringPoint(pieceId: string): Point | null {
    return stringPointFromPositions(pieceId);
  }

  return (
    <section className="investigation" aria-label="Juror investigation desk">
      <div className="scene-panel" aria-label="3D scene">
        <SceneStage3D kind="courtroom" sceneId="desk_courtroom" people={people} activeSpeakerId={activeSpeakerId} />
        <div className="scene-label">
          <span>{currentScript?.phase ?? "Studio B reconstruction"}</span>
          <strong>{currentScript?.title ?? caseFile.charge}</strong>
        </div>
      </div>

      <aside className="intel-panel">
        {currentScript ? (
          <header className="script-header">
            <div>
              <span>{scriptIndex + 1} / {scriptScenes.length}</span>
              <strong>{currentScript.title}</strong>
            </div>
            <span className={sceneComplete ? "script-status script-status--complete" : "script-status"}>
              {sceneComplete ? "Complete" : "Active"}
            </span>
          </header>
        ) : null}
        <div className="chat-log" aria-label="Dialogue messages" ref={chatLogRef}>
          {visibleChat.map((message, index) => (
            <article
              className={[
                "chat-line",
                `chat-line--${speakerSides.get(message.speakerId) ?? "left"}`,
                index === visibleChat.length - 1 ? "chat-line--current" : "",
                isFlagMode ? "chat-line--flagging" : "",
                isFlagged(`${message.speaker} line`, message.text) ? "chat-line--flagged" : "",
              ].filter(Boolean).join(" ")}
              key={message.id}
              onClick={() => {
                if (isFlagMode) toggleFlag(`${message.speaker} line`, message.text);
              }}
            >
              <div className="chat-avatar" aria-hidden="true">{initials(message.speaker)}</div>
              <div className="chat-copy">
                <div className="chat-meta">
                  <strong>{message.speaker}</strong>
                  <span>{message.role}</span>
                </div>
                <div className="chat-bubble">
                  <p>{message.text}</p>
                  <span>{message.time ?? "court record"}</span>
                </div>
                {message.requiresReview && message.reviewAnswer === "flag" && flagTask && message.text.includes(flagTask.target) ? (
                  <button
                    className="flag-suggestion"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleFlag(flagTask.target, flagTask.flag);
                      setResolvedMessageIds((current) => new Set(current).add(message.id));
                    }}
                  >
                    {flagTask.flag}
                  </button>
                ) : null}
                {message.id === currentMessage?.id && currentMessageRequiresReview && !currentMessageIsActionBoard ? (
                  <div className="line-review-actions" aria-label="Resolve dialogue line">
                    {currentMessageIsClearReview ? (
                      <button
                        className="desk-button"
                        type="button"
                        disabled={resolvedMessageIds.has(message.id)}
                        onClick={(event) => {
                          event.stopPropagation();
                          resolveCurrentMessage();
                        }}
                      >
                        Nothing wrong
                      </button>
                    ) : null}
                    {currentMessageHasFlag ? (
                      <button
                        className="desk-button desk-button--flag"
                        type="button"
                        disabled={resolvedMessageIds.has(message.id)}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (!flagTask) return;
                          toggleFlag(flagTask.target, flagTask.flag);
                          resolveCurrentMessage();
                        }}
                      >
                        Find flag
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <div className="chat-tools">
                {message.pieces.filter((piece) => !placedIds.has(piece.id)).map((piece) => (
                  <button
                    key={piece.id}
                    className={
                      piece.kind === "evidence"
                        ? "evidence-mini-object evidence-mini-object--inline"
                        : "timeline-mini-card"
                    }
                    type="button"
                    onPointerDown={(event) => beginSourceDrag(event, piece)}
                    onPointerMove={moveSourceDrag}
                    onPointerUp={endSourceDrag}
                    onPointerCancel={cancelSourceDrag}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (suppressSourceClick.current) {
                        event.preventDefault();
                        return;
                      }
                      placePiece(piece);
                    }}
                    aria-label={`Add ${piece.kind === "evidence" ? "evidence" : "information"} ${piece.title}`}
                  >
                    {piece.kind === "evidence" ? (
                      <>
                        <span className="evidence-mini-object-icon" aria-hidden="true">
                          {piece.evidenceType ? <EvidenceTypeIcon type={piece.evidenceType} /> : null}
                        </span>
                        <span>{piece.title}</span>
                      </>
                    ) : (
                      <span>{piece.title}</span>
                    )}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
        <div className="chat-controls" aria-label="Dialogue controls">
          <span>{Math.min(visibleCount, chat.length)} / {chat.length}</span>
          {currentScript ? (
            <span className="task-progress">
              {[
                timelineOrderTask ? `Timeline ${hasRequiredTimelineOrder ? "set" : "open"}` : undefined,
                connectionTasks.length ? `String ${hasRequiredConnection ? "set" : "open"}` : undefined,
                flagTask ? `Flag ${hasRequiredFlag ? "set" : "open"}` : undefined,
              ]
                .filter(Boolean)
                .join(" / ")}
            </span>
          ) : null}
          <button
            className="desk-button"
            type="button"
            disabled={primaryAdvancesScene ? !canAdvanceScene : !canStepForward}
            onClick={() => {
              if (primaryAdvancesScene) {
                advanceScriptScene();
                return;
              }
              setVisibleCount((count) => Math.min(chat.length, count + 1));
            }}
          >
            {primaryAdvancesScene ? "Continue" : "Next"}
          </button>
        </div>
      </aside>

      <section
        className={["workspace", sourceDragPreview?.canDrop ? "workspace--drop-ready" : ""].filter(Boolean).join(" ")}
        aria-label="Evidence workspace"
        ref={workspaceRef}
      >
        <svg className="workspace-string-layer" aria-label="Evidence connections">
          {stringConnections.map((connection) => {
            const from = stringPoint(connection.fromId);
            const to = stringPoint(connection.toId);
            if (!from || !to) return null;
            return (
              <g key={connection.id} className="workspace-string">
                <line
                  className="workspace-string-hit"
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  role="button"
                  tabIndex={0}
                  aria-label="Remove connection"
                  onClick={(event) => {
                    event.stopPropagation();
                    removeStringConnection(connection.id);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    removeStringConnection(connection.id);
                  }}
                />
                <line
                  ref={registerStringLine(connection.id)}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                />
              </g>
            );
          })}
          {stringPreview ? (
            <line
              className="workspace-string-preview"
              x1={stringPoint(stringPreview.fromId)?.x ?? stringPreview.to.x}
              y1={stringPoint(stringPreview.fromId)?.y ?? stringPreview.to.y}
              x2={stringPreview.to.x}
              y2={stringPreview.to.y}
            />
          ) : null}
        </svg>
        {placed.map((piece) => (
          <article
            key={piece.id}
            ref={registerPiece(piece.id)}
            className={[
              "workspace-piece",
              `workspace-piece--${piece.kind}`,
              piece.large ? "workspace-piece--evidence-object" : "",
              expandedPieceIds.has(piece.id) ? "workspace-piece--expanded" : "",
              stringStartId === piece.id ? "workspace-piece--string-start" : "",
            ].filter(Boolean).join(" ")}
            style={{ left: piece.x, top: piece.y }}
            onPointerDown={(event) => {
              if (event.shiftKey) {
                event.stopPropagation();
                beginStringDrag(event, piece.id);
                return;
              }
              beginPieceDrag(event, piece);
            }}
            onPointerMove={movePiece}
            onPointerUp={endPieceDrag}
            onPointerCancel={endPieceDrag}
          >
            {piece.evidenceType && piece.kind !== "evidence" ? (
              <span className="workspace-piece-object-icon" aria-hidden="true">
                <EvidenceTypeIcon type={piece.evidenceType} />
              </span>
            ) : null}
            <h3>{piece.title}</h3>
            <p>{piece.text}</p>
            {piece.kind === "evidence" ? (
              <button
                className="workspace-piece-expand"
                type="button"
                aria-expanded={expandedPieceIds.has(piece.id)}
                aria-label={`${expandedPieceIds.has(piece.id) ? "Collapse" : "Expand"} evidence ${piece.title}`}
                title={expandedPieceIds.has(piece.id) ? "Collapse" : "Expand"}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  toggleExpandedPiece(piece.id);
                }}
              >
                {expandedPieceIds.has(piece.id) ? "-" : "+"}
              </button>
            ) : null}
            {piece.kind === "evidence" && expandedPieceIds.has(piece.id) ? (
              <div className="workspace-piece-detail">
                <p className="workspace-piece-summary">{piece.text}</p>
                {piece.description ? <p>{piece.description}</p> : null}
              </div>
            ) : null}
            {piece.speaker || piece.time ? (
              <footer>
                <span>{piece.speaker ?? "Record"}</span>
                <span>{piece.time ?? "undated"}</span>
              </footer>
            ) : null}
          </article>
        ))}
        <div className="workspace-flag-dock">
          <button
            className="workspace-flag-button"
            type="button"
            aria-pressed={isFlagMode}
            aria-label={isFlagMode ? "Stop flagging messages" : "Flag messages"}
            onClick={() => setIsFlagMode((active) => !active)}
          >
            !
            {flags.length ? <span>{flags.length}</span> : null}
          </button>
        </div>
      </section>
      {sourceDragPreview ? (
        <div
          className={[
            "source-drag-preview",
            `source-drag-preview--${sourceDragPreview.piece.kind}`,
            sourceDragPreview.piece.large ? "source-drag-preview--evidence-object" : "",
            sourceDragPreview.canDrop ? "source-drag-preview--droppable" : "",
          ].filter(Boolean).join(" ")}
          style={{ left: sourceDragPreview.x, top: sourceDragPreview.y }}
          aria-hidden="true"
        >
          {sourceDragPreview.piece.evidenceType ? (
            <span className="workspace-piece-object-icon">
              <EvidenceTypeIcon type={sourceDragPreview.piece.evidenceType} />
            </span>
          ) : null}
          <h3>{sourceDragPreview.piece.title}</h3>
        </div>
      ) : null}
    </section>
  );
}

function makeScriptChat(
  scene: GameplayScriptScene,
  evidenceById: Map<string, EvidenceItem>,
  speakerById: Map<string, { name: string; role?: string }>,
): ChatMessage[] {
  const evidenceSourceIds = unique([
    ...scene.requiredEvidenceIds,
    ...(scene.optionalEvidenceIds ?? []),
    ...connectionTasksForScene(scene).flatMap((task) => [task.from, task.to]),
  ]);
  const evidencePieces = evidenceSourceIds
    .map((id) => evidenceById.get(id))
    .filter((item): item is EvidenceItem => Boolean(item))
    .map((evidence) => makeEvidencePiece(evidence));
  const timelinePieces = (scene.timelinePieces ?? []).map((piece) => ({
    id: `piece_${piece.id}`,
    kind: "timeline" as const,
    sourceId: piece.id,
    title: piece.time ?? piece.lane,
    text: piece.label,
    description: piece.detail,
    time: piece.time,
    lane: piece.lane,
  }));
  const scenePieces = [...evidencePieces, ...timelinePieces];
  const piecesBySourceId = new Map(scenePieces.map((piece) => [piece.sourceId, piece]));
  const lineMessages = scene.lines.map((line, index) =>
    makeLineMessage(
      scene,
      line,
      index,
      speakerById,
      unique(line.revealsPieceIds ?? [])
        .map((id) => piecesBySourceId.get(id))
        .filter((piece): piece is DeskPiece => Boolean(piece)),
    ),
  );
  const revealedSourceIds = new Set(scene.lines.flatMap((line) => line.revealsPieceIds ?? []));
  const actionPieces = scenePieces.filter((piece) => !revealedSourceIds.has(piece.sourceId));
  const sourceLabel = (sourceId: string) => sourceLabelForScene(scene, sourceId, evidenceById);
  const actionText = [
    scene.puzzle,
    scene.flagTask
      ? `Flag: ${scene.flagTask.flag} — ${scene.flagTask.target}. ${scene.flagTask.detail}`
      : undefined,
    ...connectionTasksForScene(scene).map(
      (task) =>
        `Connect: ${sourceLabel(task.from)} ${task.relationship} ${sourceLabel(task.to)}.${task.limit ? ` Limit: ${task.limit}` : ""}`,
    ),
    scene.timelineOrderTask ? `Timeline order: ${scene.timelineOrderTask.ids.map(sourceLabel).join(" -> ")}` : undefined,
    scene.unlockedQuestion ? `Jury question: ${scene.unlockedQuestion}` : undefined,
    `Deduction: ${scene.deduction}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  if (scene.id === "script_intake") return lineMessages;

  return [
    ...lineMessages,
    {
      id: `${scene.id}_actions`,
      speakerId: "case_board",
      speaker: "Case Board",
      role: "player actions",
      text: actionText,
      pieces: actionPieces,
    },
  ];
}

function sourceLabelForScene(
  scene: GameplayScriptScene,
  sourceId: string,
  evidenceById: Map<string, EvidenceItem>,
): string {
  const timelinePiece = scene.timelinePieces?.find((piece) => piece.id === sourceId);
  if (timelinePiece) return timelinePiece.time ?? timelinePiece.label;
  return evidenceById.get(sourceId)?.name ?? sourceId;
}

function requiredSourceIdsForScene(scene: GameplayScriptScene): Set<string> {
  return new Set([
    ...scene.requiredEvidenceIds,
    ...connectionTasksForScene(scene).flatMap((task) => [task.from, task.to]),
    ...(scene.timelineOrderTask?.ids ?? []),
    ...(scene.timelinePieces ?? []).map((piece) => piece.id),
  ]);
}

function usefulSourceIdsFromScenes(scenes: GameplayScriptScene[]): Set<string> {
  return new Set(
    scenes.flatMap((scene) => [
      ...scene.requiredEvidenceIds,
      ...(scene.optionalEvidenceIds ?? []),
      ...connectionTasksForScene(scene).flatMap((task) => [task.from, task.to]),
      ...(scene.timelineOrderTask?.ids ?? []),
      ...(scene.timelinePieces ?? []).map((piece) => piece.id),
    ]),
  );
}

function makeLineMessage(
  scene: GameplayScriptScene,
  line: DialogueLine,
  index: number,
  speakerById: Map<string, { name: string; role?: string }>,
  pieces: DeskPiece[] = [],
): ChatMessage {
  const speaker = line.speakerId ? speakerById.get(line.speakerId) : undefined;
  return {
    id: `${scene.id}_line_${index}`,
    speakerId: line.speakerId ?? "narration",
    speaker: line.action ? "Court Record" : speaker?.name ?? "Court Record",
    role: scene.phase ?? speaker?.role ?? "record",
    text: line.text,
    pieces,
    requiresReview: line.requiresReview,
    reviewAnswer: line.reviewAnswer,
    requiresPlacedPieceIds: line.requiresPlacedPieceIds,
    requiresTimelineOrderIds: line.requiresTimelineOrderIds,
    requiresConnectionPairs: line.requiresConnectionPairs,
  };
}

function makeTimelinePiece(statement: Statement, speaker: string, time?: string): DeskPiece {
  return {
    id: `piece_${statement.id}`,
    kind: "timeline",
    sourceId: statement.id,
    title: speaker,
    text: statement.text,
    speaker,
    time,
  };
}

function makeEvidencePiece(evidence: EvidenceItem): DeskPiece {
  return {
    id: `piece_${evidence.id}`,
    kind: "evidence",
    sourceId: evidence.id,
    title: evidence.name,
    text: evidence.summary,
    description: evidence.detail,
    evidenceType: evidence.type,
    evidenceTags: evidence.tags,
    reliability: evidence.reliability,
    time: firstTime(evidence.summary, evidence.detail),
    large: true,
  };
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function isTimelineEvidence(evidence: EvidenceItem): boolean {
  return evidence.tags.some((tag) => ["timeline", "alibi", "access", "footage", "record"].includes(tag));
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}
