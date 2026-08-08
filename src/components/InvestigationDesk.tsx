import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { playSfx } from "../audio/sfx";
import type {
  DialogueLine,
  EvidenceItem,
  GameplayConnectionPair,
  GameplayConnectionTask,
  GameplayFlagTask,
  GameplayScriptScene,
  RevealScene,
  Statement,
  VerdictOption,
  VerdictScene,
} from "../types/case";
import { MAX_GAMEPLAY_SCENES } from "../config";
import { useGame } from "../store/GameContext";
import { useShellNav } from "./App";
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
  /** Board gestures the scene leaves open, in plain words. Never names which pieces pair up. */
  boardTasks?: string[];
  /** The scene's reading of itself. Rendered behind a disclosure, never shown unasked. */
  deduction?: string;
}

const timePattern = /\b(?:\d{1,2}:\d{2}(?:\s?[AP]M)?|~\d{1,2}:\d{2}|\d{1,2}:\d{2}[–-]\d{1,2}:\d{2})\b/;
/** The board keeps a gutter so pieces never tuck under its inset frame. The top gutter clears
 *  the board toolbar — which is a *variable* height, because the objectives checklist wraps to
 *  more rows on a narrow board, so the real margin is measured (see `getWorkspaceMetrics`) and
 *  this is only the fallback for when there is nothing to measure yet. */
const WORKSPACE_MARGIN = 16;
const WORKSPACE_TOP_MARGIN = 82;
/** Breathing room between the bottom of the toolbar and the first piece. */
const BOARD_BAR_CLEARANCE = 12;
/* Both piece kinds are two-line cards: a heading (time / exhibit name) and the thing it
   actually says. A card that shows only its heading is a card nobody can read the board from. */
const TIMELINE_PIECE_SIZE: Size = { width: 206, height: 92 };
const EVIDENCE_PIECE_SIZE: Size = { width: 262, height: 84 };
const SNAP_DISTANCE = 34;
/** Depth of the jigsaw tab, and therefore `height − depth` is the stacking pitch. Must match
 *  the `--jigsaw-mask` silhouette in styles.css, which is authored at 206×92 with an 8px tab. */
const JIGSAW_CONNECTOR_DEPTH = 8;
const MAX_EVIDENCE_PIECES_PER_SCENE = 6;
/** Free-spot search: how far a nudged piece may travel before we give up and stack it. */
const FREE_SPOT_STEP = 14;
const FREE_SPOT_RINGS = 40;
/** Detail recorded for a flag the player raised on a line that has nothing wrong with it. */
const LOOSE_FLAG_DETAIL = "Flagged for review";
/** Above this, the board stops being a surface you can read and starts being a pile — the
 *  scene-change notice says so rather than quietly deleting the player's work for them. */
const CROWDED_BOARD_COUNT = 12;
/** How far a red string dips between its two pins. Straight lines read as UI connectors;
 *  a sagging line reads as string with weight on it. */
const STRING_SAG = 24;

/* The board is user-resizable. The stored value is the *fraction of the desk* the board takes,
   so it survives a window resize; everything the board gives up goes to the 3D render and the
   dialogue, which share the remaining column. */
const BOARD_FRACTION_MIN = 0.24;
const BOARD_FRACTION_MAX = 0.68;
const BOARD_FRACTION_DEFAULT = 0.44;
const BOARD_FRACTION_STEP = 0.03;
const BOARD_FRACTION_KEY = "jury.desk.boardFraction";
/** Set once the player dismisses the instructions, so they open unprompted only on a first run. */
const BOARD_HELP_SEEN_KEY = "jury.desk.boardHelpSeen";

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
  /** Measured height of the board toolbar plus clearance — the top edge of usable board. */
  topMargin: number;
}

type SizeOf = (piece: PlacedPiece) => Size;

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
  /** True when the last move landed on a jigsaw join — a snapped piece keeps its slot. */
  snapped: boolean;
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
  startClient: Point;
  moved: boolean;
}

interface StringPreview {
  fromId: string;
  to: Point;
  /** Set while the pointer is over a piece — the preview snaps to that piece's pin so you can
   *  see the connection you are about to make before you commit to it. */
  targetId?: string;
}

/** One line of the board's checklist. The board is the only place that says, in plain words,
 *  what this scene is asking the player to do — everything else is flavour.
 *
 *  `detail` is a *method*, never an answer. The checklist tells the player which tool to reach
 *  for; working out which pieces belong together is the game, so no objective may name the pair,
 *  the order, or the line the scene is testing. */
interface Objective {
  id: string;
  label: string;
  detail: string;
  done: boolean;
  /** Only a `required` objective can hold the Continue button. Everything else is invitation. */
  required: boolean;
}

/**
 * What the desk is doing once the script runs out.
 *
 * The gameplay script ends on the verdict scene, which asks the player to complete a verdict
 * sentence — and used to ask it with nothing on screen that could answer it and a Continue
 * button wired to `scriptIndex + 1`, an index that does not exist. So the run dead-ended on its
 * own closing instruction. These two stages are the rest of the trial: the sentence and the
 * ballot, then the record — the case's authored `reveal` scene, which is where the truth was
 * always meant to be told.
 */
type ClosingStage = "script" | "verdict" | "record";

/** The player's own reading, in their words. Never scored, never compared to the answer key —
 *  it is recorded as a juror note so the run's telemetry holds the reasoning behind the vote. */
interface VerdictSentence {
  strongest: string;
  limitation: string;
  unresolved: string;
}

const EMPTY_VERDICT_SENTENCE: VerdictSentence = { strongest: "", limitation: "", unresolved: "" };

function firstTime(...texts: Array<string | undefined>): string | undefined {
  for (const text of texts) {
    const match = text?.match(timePattern);
    if (match) return match[0].replace("–", "-");
  }
  return undefined;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function fallbackPieceSize(piece: DeskPiece): Size {
  if (piece.kind === "timeline") return TIMELINE_PIECE_SIZE;
  return EVIDENCE_PIECE_SIZE;
}

function readStoredBoardFraction(): number {
  try {
    const stored = Number(window.localStorage.getItem(BOARD_FRACTION_KEY));
    if (Number.isFinite(stored) && stored > 0) return clamp(stored, BOARD_FRACTION_MIN, BOARD_FRACTION_MAX);
  } catch {
    /* Private-mode storage denials are not worth a crash. */
  }
  return BOARD_FRACTION_DEFAULT;
}

function hasSeenBoardHelp(): boolean {
  try {
    return window.localStorage.getItem(BOARD_HELP_SEEN_KEY) === "1";
  } catch {
    /* Storage denied — better to show the instructions again than to hide them forever. */
    return false;
  }
}

function markBoardHelpSeen() {
  try {
    window.localStorage.setItem(BOARD_HELP_SEEN_KEY, "1");
  } catch {
    /* Private-mode storage denials are not worth a crash. */
  }
}

function getWorkspaceMetrics(workspace: HTMLElement): WorkspaceMetrics {
  const rect = workspace.getBoundingClientRect();
  return {
    rect,
    scaleX: rect.width / workspace.clientWidth || 1,
    scaleY: rect.height / workspace.clientHeight || 1,
    width: workspace.clientWidth,
    height: workspace.clientHeight,
    topMargin: measureBoardTopMargin(workspace),
  };
}

/**
 * How far down the board the first piece may sit. The toolbar is one row of buttons plus a
 * checklist whose chips wrap, so its height depends on the board's width and on how many things
 * the scene is asking for — a fixed gutter left pieces sitting under the checklist as soon as
 * the player narrowed the board.
 */
function measureBoardTopMargin(workspace: HTMLElement): number {
  const bar = workspace.querySelector<HTMLElement>(".board-bar");
  if (!bar) return WORKSPACE_TOP_MARGIN;
  return bar.offsetTop + bar.offsetHeight + BOARD_BAR_CLEARANCE;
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
      metrics.topMargin - drag.bounds.minY,
      Math.max(metrics.topMargin - drag.bounds.minY, metrics.height - drag.bounds.maxY - WORKSPACE_MARGIN),
    ),
  };
}

function clampPieceToWorkspace(metrics: WorkspaceMetrics, point: Point, size: Size): Point {
  return {
    x: clamp(point.x, WORKSPACE_MARGIN, Math.max(WORKSPACE_MARGIN, metrics.width - size.width - WORKSPACE_MARGIN)),
    y: clamp(
      point.y,
      metrics.topMargin,
      Math.max(metrics.topMargin, metrics.height - size.height - WORKSPACE_MARGIN),
    ),
  };
}

function piecesIntersect(a: Point, aSize: Size, b: Point, bSize: Size): boolean {
  return a.x < b.x + bSize.width && a.x + aSize.width > b.x && a.y < b.y + bSize.height && a.y + aSize.height > b.y;
}

/**
 * Overlap test used by placement. Two timeline pieces sitting in a jigsaw join overlap on
 * purpose (the tab sinks into the notch), so a valid stack slot is never a collision — every
 * other overlap is, because a buried piece is an unreachable piece.
 */
function overlapsPiece(kind: PieceKind, point: Point, size: Size, piece: PlacedPiece, otherSize: Size): boolean {
  if (!piecesIntersect(point, size, piece, otherSize)) return false;
  if (kind === "timeline" && piece.kind === "timeline") {
    const pitch = joinPitch(TIMELINE_PIECE_SIZE);
    if (sameStackPosition(point, size, { x: piece.x, y: piece.y + pitch }, otherSize)) return false;
    if (sameStackPosition(point, size, { x: piece.x, y: piece.y - pitch }, otherSize)) return false;
  }
  return true;
}

function collidesWithBoard(
  kind: PieceKind,
  point: Point,
  size: Size,
  pieces: PlacedPiece[],
  sizeOf: SizeOf,
  ignoreIds: Set<string> = new Set(),
): boolean {
  return pieces.some((piece) => !ignoreIds.has(piece.id) && overlapsPiece(kind, point, size, piece, sizeOf(piece)));
}

/** The cells on the perimeter of a square ring, used to spiral outward from a wanted spot. */
function ringOffsets(ring: number): Point[] {
  const offsets: Point[] = [];
  for (let x = -ring; x <= ring; x += 1) {
    offsets.push({ x, y: -ring });
    offsets.push({ x, y: ring });
  }
  for (let y = -ring + 1; y <= ring - 1; y += 1) {
    offsets.push({ x: -ring, y });
    offsets.push({ x: ring, y });
  }
  return offsets;
}

/** The wanted spot if it is clear, otherwise the nearest clear spot on the board. */
function findFreeSpot(
  kind: PieceKind,
  preferred: Point,
  size: Size,
  pieces: PlacedPiece[],
  metrics: WorkspaceMetrics,
  sizeOf: SizeOf,
  ignoreIds: Set<string> = new Set(),
): Point {
  const start = clampPieceToWorkspace(metrics, preferred, size);
  if (!collidesWithBoard(kind, start, size, pieces, sizeOf, ignoreIds)) return start;

  for (let ring = 1; ring <= FREE_SPOT_RINGS; ring += 1) {
    for (const offset of ringOffsets(ring)) {
      const candidate = clampPieceToWorkspace(
        metrics,
        { x: preferred.x + offset.x * FREE_SPOT_STEP, y: preferred.y + offset.y * FREE_SPOT_STEP },
        size,
      );
      if (!collidesWithBoard(kind, candidate, size, pieces, sizeOf, ignoreIds)) return candidate;
    }
  }

  return start;
}

/** Where a newly added piece wants to live: timeline down the left, evidence down the right. */
function preferredSpot(piece: DeskPiece, pieces: PlacedPiece[], metrics: WorkspaceMetrics): Point {
  if (piece.kind === "timeline") {
    const count = pieces.filter((item) => item.kind === "timeline").length;
    return { x: WORKSPACE_MARGIN, y: metrics.topMargin + count * (TIMELINE_PIECE_SIZE.height + 14) };
  }
  const count = pieces.filter((item) => item.kind === "evidence").length;
  return {
    x: Math.max(WORKSPACE_MARGIN, metrics.width - WORKSPACE_MARGIN - EVIDENCE_PIECE_SIZE.width),
    y: metrics.topMargin + count * (EVIDENCE_PIECE_SIZE.height + 12),
  };
}

function fallbackWorkspaceMetrics(): WorkspaceMetrics {
  return {
    rect: new DOMRect(),
    scaleX: 1,
    scaleY: 1,
    width: 1280,
    height: 720,
    topMargin: WORKSPACE_TOP_MARGIN,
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

/**
 * Offset of a descendant inside `container`, in the container's own coordinates.
 *
 * A plain `offsetLeft` read is wrong here: `.workspace-piece > *` is `position: relative`, so
 * the nearest offsetParent of the string pin is its action cluster, not the piece — reading
 * `offsetLeft` directly pinned every string to the piece's top-left corner. Walk the chain.
 */
function offsetWithin(node: HTMLElement, container: HTMLElement): Point | null {
  let x = 0;
  let y = 0;
  let current: HTMLElement | null = node;

  while (current && current !== container) {
    x += current.offsetLeft;
    y += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }

  return current === container ? { x, y } : null;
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

/**
 * Everything hanging *below* a piece. Grabbing a piece takes the run under it and leaves the
 * pieces above behind — that downward-only rule is what lets a player pull a piece back out of
 * the middle of a stack to reorder it.
 */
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

/** The whole stack a piece belongs to, in both directions. Used for board-level layout, where
 *  a stack has to move as one object rather than shear apart. */
function timelineStackIds(rootId: string, pieces: PlacedPiece[]): Set<string> {
  const connected = new Set<string>([rootId]);
  let changed = true;

  while (changed) {
    changed = false;
    for (const parent of pieces) {
      for (const child of pieces) {
        if (!isTimelineChild(parent, child)) continue;
        if (connected.has(parent.id) && !connected.has(child.id)) {
          connected.add(child.id);
          changed = true;
        } else if (connected.has(child.id) && !connected.has(parent.id)) {
          connected.add(parent.id);
          changed = true;
        }
      }
    }
  }

  return connected;
}

/** Groups the board into things that must move together: timeline stacks, and lone pieces. */
function boardGroups(pieces: PlacedPiece[]): PlacedPiece[][] {
  const seen = new Set<string>();
  const groups: PlacedPiece[][] = [];

  for (const piece of pieces) {
    if (seen.has(piece.id)) continue;
    const ids = piece.kind === "timeline" ? timelineStackIds(piece.id, pieces) : new Set([piece.id]);
    const group = pieces.filter((item) => ids.has(item.id)).sort((a, b) => a.y - b.y);
    group.forEach((item) => seen.add(item.id));
    groups.push(group);
  }

  return groups;
}

/**
 * Pull every piece back inside the board after it changes size. Without this, shrinking the
 * board (which the player can now do at will) strands pieces outside the clipped area with no
 * way to reach them. Stacks translate as a unit so a resize never breaks a solved timeline.
 */
function fitPiecesToWorkspace(pieces: PlacedPiece[], metrics: WorkspaceMetrics, sizeOf: SizeOf): PlacedPiece[] {
  if (!pieces.length || metrics.width <= 0 || metrics.height <= 0) return pieces;

  const moved = new Map<string, Point>();

  for (const group of boardGroups(pieces)) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const member of group) {
      const size = sizeOf(member);
      minX = Math.min(minX, member.x);
      minY = Math.min(minY, member.y);
      maxX = Math.max(maxX, member.x + size.width);
      maxY = Math.max(maxY, member.y + size.height);
    }

    const maxLeft = Math.max(WORKSPACE_MARGIN, metrics.width - (maxX - minX) - WORKSPACE_MARGIN);
    const maxTop = Math.max(metrics.topMargin, metrics.height - (maxY - minY) - WORKSPACE_MARGIN);
    const deltaX = clamp(minX, WORKSPACE_MARGIN, maxLeft) - minX;
    const deltaY = clamp(minY, metrics.topMargin, maxTop) - minY;
    if (deltaX === 0 && deltaY === 0) continue;

    for (const member of group) {
      moved.set(member.id, { x: member.x + deltaX, y: member.y + deltaY });
    }
  }

  if (!moved.size) return pieces;
  return pieces.map((piece) => {
    const next = moved.get(piece.id);
    return next ? { ...piece, ...next } : piece;
  });
}

/** Re-lay the whole board without overlaps, keeping solved stacks intact. */
function layoutBoard(pieces: PlacedPiece[], metrics: WorkspaceMetrics, sizeOf: SizeOf): PlacedPiece[] {
  if (!pieces.length || metrics.width <= 0 || metrics.height <= 0) return pieces;

  const next = new Map<string, Point>();
  const bottom = metrics.height - WORKSPACE_MARGIN;
  const pitch = joinPitch(TIMELINE_PIECE_SIZE);

  let stackX = WORKSPACE_MARGIN;
  let stackY = metrics.topMargin;
  for (const group of boardGroups(pieces)) {
    if (group[0].kind !== "timeline") continue;
    const height = pitch * (group.length - 1) + TIMELINE_PIECE_SIZE.height;
    if (stackY + height > bottom && stackY > metrics.topMargin) {
      stackX += TIMELINE_PIECE_SIZE.width + 18;
      stackY = metrics.topMargin;
    }
    group.forEach((piece, index) => {
      next.set(piece.id, clampPieceToWorkspace(metrics, { x: stackX, y: stackY + index * pitch }, TIMELINE_PIECE_SIZE));
    });
    stackY += height + 20;
  }

  let evidenceX = Math.max(WORKSPACE_MARGIN, metrics.width - WORKSPACE_MARGIN - EVIDENCE_PIECE_SIZE.width);
  let evidenceY = metrics.topMargin;
  for (const piece of pieces) {
    if (piece.kind !== "evidence") continue;
    const size = sizeOf(piece);
    if (evidenceY + size.height > bottom && evidenceY > metrics.topMargin) {
      evidenceY = metrics.topMargin;
      evidenceX = Math.max(WORKSPACE_MARGIN, evidenceX - EVIDENCE_PIECE_SIZE.width - 16);
    }
    next.set(piece.id, clampPieceToWorkspace(metrics, { x: evidenceX, y: evidenceY }, size));
    evidenceY += size.height + 12;
  }

  return pieces.map((piece) => {
    const point = next.get(piece.id);
    return point ? { ...piece, ...point } : piece;
  });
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
  const { caseFile, state, dispatch } = useGame();
  const { returnToMenu } = useShellNav();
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
  const [boardFraction, setBoardFraction] = useState<number>(readStoredBoardFraction);
  const [isResizingBoard, setIsResizingBoard] = useState(false);
  /* A player who has never seen this board has no way to guess that cards are draggable, that
     timeline cards notch together, or that the red dot is a pin. So the instructions are open the
     first time and never again — dismissing them is what records that they were read. */
  const [isBoardHelpOpen, setIsBoardHelpOpen] = useState(() => !hasSeenBoardHelp());
  const [boardNotice, setBoardNotice] = useState<string | null>(null);
  const [closingStage, setClosingStage] = useState<ClosingStage>("script");
  const [verdictSentence, setVerdictSentence] = useState<VerdictSentence>(EMPTY_VERDICT_SENTENCE);
  const [verdictOption, setVerdictOption] = useState<VerdictOption | null>(null);
  /** Mirror of the measured toolbar height, published to CSS so the drop-zone and the help
   *  panel start below the toolbar rather than at a guessed offset. */
  const [boardTopMargin, setBoardTopMargin] = useState(WORKSPACE_TOP_MARGIN);
  const deskRef = useRef<HTMLElement | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);
  const chatLogRef = useRef<HTMLDivElement | null>(null);
  const pieceRefs = useRef(new Map<string, HTMLElement>());
  const pieceShadowRefs = useRef(new Map<string, HTMLElement>());
  const stringLineRefs = useRef(new Map<string, SVGPathElement>());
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
  const isFinalScript = Boolean(currentScript) && scriptIndex >= scriptScenes.length - 1;
  /* The ballot and the reveal are authored content (`scene_final_vote`, `scene_reveal` in
     brooks.ts), not code. The desk replaced the scene router, so it reads them straight out of
     the case file rather than re-stating the prompt or the truth in a component. */
  const verdictScene = useMemo(
    () => caseFile.scenes.find((scene): scene is VerdictScene => scene.type === "verdict"),
    [caseFile.scenes],
  );
  const revealScene = useMemo(
    () => caseFile.scenes.find((scene): scene is RevealScene => scene.type === "reveal"),
    [caseFile.scenes],
  );
  /* A case that never authored a verdict scene still has to be finishable, so the ballot falls
     back to the two votes a jury always has, cast against the first suspect on file. */
  const verdictOptions = useMemo<VerdictOption[]>(() => {
    if (verdictScene?.options.length) return verdictScene.options;
    const suspectId = caseFile.suspects[0]?.id ?? "";
    return [
      { id: "opt_verdict_guilty", label: "Guilty", suspectId, verdict: "guilty" },
      { id: "opt_verdict_not_guilty", label: "Not Guilty", suspectId, verdict: "not_guilty" },
    ];
  }, [caseFile.suspects, verdictScene]);
  const defendantName = useMemo(() => {
    const suspectId = verdictOptions[0]?.suspectId;
    return caseFile.suspects.find((suspect) => suspect.id === suspectId)?.name ?? "the defendant";
  }, [caseFile.suspects, verdictOptions]);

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
  const currentMessageIsActionBoard = Boolean(currentScript && currentMessage?.id === `${currentScript.id}_actions`);
  const currentMessageRequiresReview = Boolean(currentMessage?.requiresReview);
  /**
   * Everything this scene *offers* the board — exhibits, timeline cards, both ends of every
   * string. It drives the checklist and the "there is more here" prompt, but only the exhibits
   * (below) can actually hold the player.
   */
  const sceneSourceIds = useMemo(
    () => (currentScript ? sceneSourceIdsForScene(currentScript) : new Set<string>()),
    [currentScript],
  );
  /**
   * The one hard gate on the board, and deliberately the cheapest task on it: the exhibits this
   * witness put into the record have to be on the board before the trial moves past them. One
   * click per card, no deduction involved, and `blockedReason` names the missing ones outright.
   *
   * Ordering the timeline, tying string, and flagging a claim used to gate too, which meant a
   * player who read the case differently from the author simply could not proceed. Those are
   * now invitations: the checklist still asks for them, the board still records them, and
   * nothing stops a player who leaves them undone.
   */
  const blockingSourceIds = useMemo(
    () => new Set(currentScript?.requiredEvidenceIds ?? []),
    [currentScript],
  );
  const placedSourceIds = useMemo(() => new Set(placed.map((piece) => piece.sourceId)), [placed]);
  const missingBlockingSourceIds = [...blockingSourceIds].filter((id) => !placedSourceIds.has(id));
  const hasRequiredWorkspacePieces = missingBlockingSourceIds.length === 0;
  const hasRequiredFlag = !flagTask || flags.some((flag) => flag.target === flagTask.target && flag.detail === flagTask.flag);
  const hasRequiredConnection = connectionTasks.every((task) => hasConnection(task, placed, stringConnections));
  const hasRequiredTimelineOrder = !timelineOrderTask || hasOrderedTimelineStack(timelineOrderTask.ids, placed);
  const currentMessageTasksComplete =
    (!currentMessage?.requiresPlacedPieceIds ||
      currentMessage.requiresPlacedPieceIds.every((id) => placedSourceIds.has(id))) &&
    (!currentMessage?.requiresTimelineOrderIds || hasOrderedTimelineStack(currentMessage.requiresTimelineOrderIds, placed)) &&
    (!currentMessage?.requiresConnectionPairs ||
      currentMessage.requiresConnectionPairs.every((pair) => hasConnection(pair, placed, stringConnections)));
  /* Only the exhibits gate the *scene*. See `blockingSourceIds`. */
  const sceneTasksComplete = hasRequiredWorkspacePieces;
  /**
   * The tutorial is the exception, and it holds the player a line at a time rather than at the
   * end: its dialogue carries `requires…` asks because being walked through the gesture is the
   * whole point of it. The checklist has to agree with that — a chip stamped "optional" next to a
   * line that will not let you past is worse than no chip at all.
   */
  const lineGates = useMemo(() => {
    return {
      placement: chat.some((message) => message.requiresPlacedPieceIds?.length),
      timeline: chat.some((message) => message.requiresTimelineOrderIds?.length),
      connections: chat.some((message) => message.requiresConnectionPairs?.length),
    };
  }, [chat]);
  const sceneComplete = Boolean(currentScript) && visibleCount >= chat.length && sceneTasksComplete;

  /**
   * The scene's asks, in the order a player would do them, each with a plain-language label and
   * a method for the help panel. Derived rather than authored so a content change can never
   * leave the checklist lying about what the scene wants.
   *
   * Two rules hold here. First, `detail` explains the *tool*, never the answer — naming the pair
   * a string belongs between, the order of the timeline, or the line worth flagging would hand
   * the player the reading they are supposed to arrive at. Second, exactly one objective is
   * `required`; the rest are things worth doing that will never hold the door shut.
   */
  const objectives = useMemo<Objective[]>(() => {
    if (!currentScript) return [];
    const exhibits = currentScript.requiredEvidenceIds;
    const placedExhibits = exhibits.filter((id) => placedSourceIds.has(id)).length;
    const extras = [...sceneSourceIds].filter((id) => !exhibits.includes(id));
    const placedExtras = extras.filter((id) => placedSourceIds.has(id)).length;
    const connections = connectionTasks.filter((task) => hasConnection(task, placed, stringConnections)).length;

    return [
      exhibits.length
        ? {
            id: "obj_place",
            label: `Pin ${placedExhibits}/${exhibits.length} exhibits to the board`,
            detail:
              "Click any card in the transcript on the left and it lands on the board — or drag it " +
              "where you want it. These are the exhibits this witness put into the record, so the " +
              "board has to hold them before the trial moves on.",
            done: placedExhibits >= exhibits.length,
            required: true,
          }
        : undefined,
      extras.length
        ? {
            id: "obj_gather",
            label: `Add ${placedExtras}/${extras.length} of the scene's other cards`,
            detail:
              "The timeline cards and the loose exhibits are the raw material for everything else " +
              "on this board — you cannot stack or string a card you have not put down. Take the " +
              "ones you think matter; leaving one in the transcript costs you nothing.",
            done: placedExtras >= extras.length,
            required: lineGates.placement,
          }
        : undefined,
      timelineOrderTask
        ? {
            id: "obj_timeline",
            label: "Stack the timeline in order",
            detail:
              "Timeline cards are notched. Drop one just below another and it clicks into place; " +
              "drag it away to pull it back out. Put them in the order you believe the night ran — " +
              "each card carries its own time, and some of those times are only claims.",
            done: hasRequiredTimelineOrder,
            required: lineGates.timeline,
          }
        : undefined,
      connectionTasks.length
        ? {
            id: "obj_string",
            label: `Tie ${connections}/${connectionTasks.length} red ${connectionTasks.length === 1 ? "string" : "strings"}`,
            detail:
              "Every card on the board has a red pin on its toolbar. Drag from that pin onto another " +
              "card to tie string between them, and click a string to cut it. String is for pieces " +
              "that bear on each other — one supporting another, limiting it, or making it possible.",
            done: connections >= connectionTasks.length,
            required: lineGates.connections,
          }
        : undefined,
      flagTask
        ? {
            id: "obj_flag",
            label: "Flag a claim that outruns its evidence",
            detail:
              "Press “Flag a claim” in the transcript header, then click any line you think says " +
              "more than the evidence behind it can carry. Press Escape to stop flagging. You " +
              "decide which line that is — the flag is your note, and you can take it back.",
            done: hasRequiredFlag,
            required: false,
          }
        : undefined,
    ].filter((item): item is Objective => Boolean(item));
  }, [
    connectionTasks,
    currentScript,
    flagTask,
    hasRequiredFlag,
    hasRequiredTimelineOrder,
    lineGates,
    placed,
    placedSourceIds,
    sceneSourceIds,
    stringConnections,
    timelineOrderTask,
  ]);
  const currentDialogueResolved = Boolean(
    currentMessage &&
      (!currentMessageRequiresReview || resolvedMessageIds.has(currentMessage.id) || currentMessageIsActionBoard) &&
      currentMessageTasksComplete,
  );
  const canStepForward = visibleCount < chat.length && currentDialogueResolved;
  /* On the last scene "advancing" means leaving the script for the ballot, not stepping to a
     scene index that does not exist — the old `scriptIndex < length - 1` bound left the final
     scene with a permanently disabled button and no way out of the run. */
  const canAdvanceScene = Boolean(sceneComplete && closingStage === "script");
  const canContinueFromLastLine = Boolean(
    !currentMessageIsActionBoard && visibleCount >= chat.length && canAdvanceScene && currentDialogueResolved,
  );
  const primaryAdvancesScene = currentMessageIsActionBoard || canContinueFromLastLine;
  const openObjectives = objectives.filter((objective) => !objective.done);
  const openOptionalObjectives = openObjectives.filter((objective) => !objective.required);
  /**
   * A disabled Next button that will not say why is the single most common way a player gets
   * stuck here, so the control always states its own condition — and, because so little is
   * required now, it states it as an instruction rather than a scolding. It names the cards it
   * is waiting for and the gesture that moves them, and it never names a pairing, an order or a
   * line the player is supposed to work out for themselves.
   */
  const blockedReason = (() => {
    if (primaryAdvancesScene ? canAdvanceScene : canStepForward) return null;
    if (!currentDialogueResolved && currentMessageRequiresReview && !resolvedMessageIds.has(currentMessage?.id ?? "")) {
      return "Answer this line first — flag it, or say nothing is wrong.";
    }
    /* Per-line asks belong to the tutorial, where being told exactly what to do is the point. */
    if (currentMessage && !currentMessageTasksComplete) {
      const missingLinePieces = (currentMessage.requiresPlacedPieceIds ?? []).filter(
        (id) => !placedSourceIds.has(id),
      );
      if (missingLinePieces.length) {
        return `Put ${listSourceLabels(missingLinePieces, currentScript, evidenceById)} on the board — click the card in the transcript.`;
      }
      if (
        currentMessage.requiresTimelineOrderIds &&
        !hasOrderedTimelineStack(currentMessage.requiresTimelineOrderIds, placed)
      ) {
        return "Stack those timeline cards in order — drop each one just under the last until it clicks.";
      }
      if (currentMessage.requiresConnectionPairs) {
        return "Drag from a card's red pin onto the card it belongs with to tie string between them.";
      }
    }
    if (missingBlockingSourceIds.length) {
      return `Pin ${listSourceLabels(missingBlockingSourceIds, currentScript, evidenceById)} to the board — click the card in the transcript, or drag it across.`;
    }
    return null;
  })();
  /* Not a block — what the line says once the door is already open, so a player who is about to
     walk past the board's remaining work knows what they are leaving behind. Required work is
     named first when any is left, because it will stop them later even if it is not stopping
     them now; otherwise the line is explicitly labelled optional so it cannot read as a demand. */
  const progressNote = (() => {
    if (blockedReason) return null;
    const openRequired = openObjectives.filter((objective) => objective.required);
    if (openRequired.length) {
      return `Still to do: ${openRequired.map((objective) => objective.label.toLowerCase()).join(" · ")}`;
    }
    if (openOptionalObjectives.length) {
      return `Optional: ${openOptionalObjectives.map((objective) => objective.label.toLowerCase()).join(" · ")}`;
    }
    return objectives.length ? "Board tasks done" : null;
  })();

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
  }, [visibleCount, closingStage]);

  useEffect(() => {
    if (!boardNotice) return;
    const timer = window.setTimeout(() => setBoardNotice(null), 8000);
    return () => window.clearTimeout(timer);
  }, [boardNotice]);


  useEffect(() => {
    return () => {
      if (moveFrame.current !== null) cancelAnimationFrame(moveFrame.current);
      windowDragCleanup.current?.();
      clearDragTransforms();
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOARD_FRACTION_KEY, String(boardFraction));
    } catch {
      /* Private-mode storage denials are not worth a crash. */
    }
  }, [boardFraction]);

  const measurePiece = useCallback((piece: PlacedPiece): Size => {
    if (piece.kind === "timeline") return TIMELINE_PIECE_SIZE;
    const node = pieceRefs.current.get(piece.id);
    if (node && node.offsetWidth > 0) return { width: node.offsetWidth, height: node.offsetHeight };
    return fallbackPieceSize(piece);
  }, []);

  // The board is resizable, so its usable area moves under the pieces. Re-fit on every size
  // change; otherwise a piece placed on a wide board is unreachable on a narrow one. The
  // toolbar is observed alongside it because its checklist wraps to more rows as the board
  // narrows — that eats into the same usable area, and a piece under the checklist is as
  // unreachable as one off the edge.
  useEffect(() => {
    const workspace = workspaceRef.current;
    if (!workspace || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      const metrics = getWorkspaceMetrics(workspace);
      setBoardTopMargin(metrics.topMargin);
      setPlaced((current) => fitPiecesToWorkspace(current, metrics, measurePiece));
    });
    observer.observe(workspace);
    const bar = workspace.querySelector(".board-bar");
    if (bar) observer.observe(bar);
    return () => observer.disconnect();
  }, [measurePiece, objectives.length]);

  // A string armed by clicking a connector is a mode; Escape has to get the player out of it.
  useEffect(() => {
    if (!stringStartId && !isFlagMode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setStringStartId(null);
      setStringPreview(null);
      setIsFlagMode(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFlagMode, stringStartId]);

  function toggleFlag(target: string, detail: string) {
    setFlags((current) => {
      const existing = current.find((flag) => flag.target === target && flag.detail === detail);
      if (existing) return current.filter((flag) => flag.id !== existing.id);
      return [...current, { id: `flag_${target}_${detail}`, target, detail }];
    });
  }

  /**
   * The guided review button. It records two things: the flag the scene is testing for (which
   * `hasRequiredFlag` reads) and a mark against the line itself, so the transcript shows which
   * line the player challenged. Additive rather than a toggle — the button disables once used.
   */
  function setReviewFlag(message: ChatMessage, task: GameplayFlagTask) {
    setFlags((current) => {
      const requiredFlagExists = current.some((flag) => flag.target === task.target && flag.detail === task.flag);
      const lineFlagExists = current.some(
        (flag) => flag.target === `${message.speaker} line` && flag.detail === message.text,
      );
      const additions: FlagRecord[] = [];

      if (!requiredFlagExists) {
        additions.push({ id: `flag_${task.target}_${task.flag}`, target: task.target, detail: task.flag });
      }
      if (!lineFlagExists) {
        additions.push({
          id: `flag_line_${message.id}`,
          target: `${message.speaker} line`,
          detail: message.text,
        });
      }

      return additions.length ? [...current, ...additions] : current;
    });
  }

  /**
   * Both answers are offered on every reviewed line, so this has to cope with a line the scene
   * was not testing: it records the scene's flag when this *is* that line, and a loose mark on
   * the line otherwise. It never refuses. A review the player has answered must always resolve —
   * the alternative is a line that asks a question the UI cannot accept an answer to, which is
   * the one failure that ends a playthrough outright.
   */
  function recordReviewFlag(message: ChatMessage) {
    if (flagTask && message.text.includes(flagTask.target)) {
      setReviewFlag(message, flagTask);
      return;
    }
    toggleFlag(message.text, LOOSE_FLAG_DETAIL);
  }

  function resolveCurrentMessage() {
    const messageId = currentMessage?.id;
    if (!messageId) return;
    setResolvedMessageIds((current) => new Set(current).add(messageId));
  }

  /**
   * The `!` tool. Clicking a line while it is armed raises the scene's flag when the line is
   * the one the scene is actually testing — that is the record `hasRequiredFlag` reads, so the
   * free-form tool and the guided review button now agree. A flag on any other line is kept as
   * a loose mark the player can take back; it never completes a task.
   */
  function flagLine(message: ChatMessage) {
    if (flagTask && message.text.includes(flagTask.target)) {
      toggleFlag(flagTask.target, flagTask.flag);
      setResolvedMessageIds((current) => new Set(current).add(message.id));
      setIsFlagMode(false);
      return;
    }
    toggleFlag(message.text, LOOSE_FLAG_DETAIL);
  }

  function isMessageFlagged(message: ChatMessage): boolean {
    return flags.some((flag) => flag.target === message.text || message.text.includes(flag.target));
  }

  /**
   * Move to the next scene of the script.
   *
   * The board used to be swept here — every piece not wanted by a *later* scene was silently
   * deleted the moment the player pressed Continue, which reads as the game throwing your work
   * away for no stated reason. The board is the player's own record of the case, so it now
   * persists across scenes and only the player empties it (Clear, or the × on a piece).
   */
  function advanceScriptScene() {
    if (!currentScript || !canAdvanceScene) return;

    setStringStartId(null);
    setIsFlagMode(false);
    setSourceDragPreview(null);
    setStringPreview(null);

    // Past the last scene there is no next scene — there is the jury's own decision.
    if (isFinalScript) {
      setBoardNotice(null);
      setClosingStage("verdict");
      return;
    }

    setBoardNotice(
      placed.length >= CROWDED_BOARD_COUNT
        ? `${placed.length} pieces are still on the board. Take off what you are done with, or use Clear for a fresh surface.`
        : placed.length
          ? `${placed.length} ${placed.length === 1 ? "piece stays" : "pieces stay"} on the board. Nothing is thrown away between scenes.`
          : null,
    );
    setScriptIndex((index) => (index === scriptIndex ? index + 1 : index));
  }

  /**
   * Lock the verdict in.
   *
   * The sentence the player wrote is filed as a juror note and the vote goes through
   * `SUBMIT_VERDICT` — the reducer stays the only thing that mutates state. Neither is graded
   * here: the sentence has no right answer, and what the case says actually happened is the
   * reveal's job, which is the next thing on screen.
   */
  function deliverVerdict(option: VerdictOption) {
    const written = [
      verdictSentence.strongest.trim() ? `Strongest evidence: ${verdictSentence.strongest.trim()}` : "",
      verdictSentence.limitation.trim() ? `Main limitation: ${verdictSentence.limitation.trim()}` : "",
      verdictSentence.unresolved.trim() ? `Unresolved: ${verdictSentence.unresolved.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    if (written) dispatch({ type: "ADD_NOTE", text: written });
    dispatch({ type: "SUBMIT_VERDICT", suspectId: option.suspectId, verdict: option.verdict });
    playSfx("sfx/ui-click", 0.1);
    setVerdictOption(option);
    setClosingStage("record");
  }

  function toggleExpandedPiece(id: string) {
    playSfx("sfx/workspace-expand", 0.1);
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

  /** Take a piece back off the board. Its strings go with it — a string to nothing is a lie. */
  function removePiece(id: string) {
    setPlaced((current) => current.filter((piece) => piece.id !== id));
    setStringConnections((current) =>
      current.filter((connection) => connection.fromId !== id && connection.toId !== id),
    );
    setExpandedPieceIds((current) => {
      if (!current.has(id)) return current;
      const next = new Set(current);
      next.delete(id);
      return next;
    });
    setStringStartId((current) => (current === id ? null : current));
    pieceRefs.current.delete(id);
  }

  function tidyBoard() {
    const workspace = workspaceRef.current;
    if (!workspace) return;
    const metrics = getWorkspaceMetrics(workspace);
    setPlaced((current) => layoutBoard(current, metrics, measurePiece));
  }

  /** Empty the board. Nothing is lost: every piece can be dragged back out of the transcript. */
  function clearBoard() {
    setPlaced([]);
    setStringConnections([]);
    setExpandedPieceIds(new Set());
    setStringStartId(null);
    setStringPreview(null);
    pieceRefs.current.clear();
    setBoardNotice("Board cleared. Pieces are still in the transcript — drag them back any time.");
  }

  function placePiece(piece: DeskPiece) {
    const workspace = workspaceRef.current;
    const metrics = workspace ? getWorkspaceMetrics(workspace) : fallbackWorkspaceMetrics();
    setPlaced((current) => {
      if (current.some((item) => item.id === piece.id)) return current;
      const size = fallbackPieceSize(piece);
      const point = findFreeSpot(piece.kind, preferredSpot(piece, current, metrics), size, current, metrics, measurePiece);
      return [...current, { ...piece, ...point }];
    });
  }

  function placePieceAt(piece: DeskPiece, point: Point, metrics: WorkspaceMetrics) {
    setPlaced((current) => {
      if (current.some((item) => item.id === piece.id)) return current;
      const size = fallbackPieceSize(piece);
      const rawPoint = { x: point.x - size.width / 2, y: point.y - size.height / 2 };
      const snapTarget =
        piece.kind === "timeline" ? snapPoint(piece.id, rawPoint, size, metrics, new Set(), current) : rawPoint;
      const didSnap = snapTarget !== rawPoint;
      const resolved = didSnap
        ? clampPieceToWorkspace(metrics, snapTarget, size)
        : findFreeSpot(piece.kind, snapTarget, size, current, metrics, measurePiece);
      return [...current, { ...piece, ...resolved }];
    });
  }

  function beginSourceDrag(event: ReactPointerEvent<HTMLButtonElement>, piece: DeskPiece) {
    if (event.button !== 0) return;
    playSfx("sfx/ui-select", 0.12);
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
          playSfx("sfx/workspace-drop", 0.13);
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

  function registerPieceShadow(id: string) {
    return (node: HTMLElement | null) => {
      if (node) {
        pieceShadowRefs.current.set(id, node);
      } else {
        pieceShadowRefs.current.delete(id);
      }
    };
  }

  function registerStringLine(id: string) {
    return (node: SVGPathElement | null) => {
      if (node) {
        stringLineRefs.current.set(id, node);
      } else {
        stringLineRefs.current.delete(id);
      }
    };
  }

  function pieceSize(piece: PlacedPiece): Size {
    return measurePiece(piece);
  }

  function clearDragTransforms() {
    const drag = dragState.current;
    if (!drag) return;
    for (const member of drag.members) {
      const node = pieceRefs.current.get(member.id);
      if (node) {
        node.style.transform = "";
        node.classList.remove("workspace-piece--dragging");
        node.classList.remove("workspace-piece--snapping");
      }
      const shadow = pieceShadowRefs.current.get(member.id);
      if (shadow) {
        shadow.style.transform = "";
        shadow.classList.remove("workspace-piece-shadow--dragging");
      }
    }
  }

  /** Strings tie to the connector pin, so a line always meets the thing you dragged it from. */
  function stringPointFromPositions(pieceId: string, positionsById?: Map<string, Point>): Point | null {
    const piece = placed.find((item) => item.id === pieceId);
    if (!piece) return null;
    const point = positionsById?.get(piece.id) ?? piece;
    const node = pieceRefs.current.get(piece.id);
    const anchor = node?.querySelector("[data-string-anchor]");
    if (node && anchor instanceof HTMLElement) {
      const offset = offsetWithin(anchor, node);
      if (offset) {
        return {
          x: point.x + offset.x + anchor.offsetWidth / 2,
          y: point.y + offset.y + anchor.offsetHeight / 2,
        };
      }
    }
    const size = pieceSize(piece);
    return { x: point.x + size.width / 2, y: point.y + size.height / 2 };
  }

  /** A quadratic curve that dips below the straight line between two pins, so the connection
   *  reads as string hanging between them rather than as a wire diagram. */
  function stringPath(from: Point, to: Point): string {
    const control = {
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2 + STRING_SAG,
    };
    return `M ${from.x} ${from.y} Q ${control.x} ${control.y} ${to.x} ${to.y}`;
  }

  function syncStringLines(positionsById?: Map<string, Point>) {
    for (const connection of stringConnections) {
      const line = stringLineRefs.current.get(connection.id);
      if (!line) continue;
      const from = stringPointFromPositions(connection.fromId, positionsById);
      const to = stringPointFromPositions(connection.toId, positionsById);
      if (!from || !to) continue;
      line.setAttribute("d", stringPath(from, to));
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
            candidate.y < metrics.topMargin ||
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

    // A connector armed by a click turns the next piece you touch into the string's other end.
    if (stringStartId && stringStartId !== piece.id) {
      event.stopPropagation();
      toggleStringConnection(stringStartId, piece.id);
      setStringStartId(null);
      setStringPreview(null);
      return;
    }

    playSfx("sfx/ui-select", 0.1);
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
      snapped: false,
    };
    for (const member of members) {
      pieceRefs.current.get(member.id)?.classList.add("workspace-piece--dragging");
      pieceShadowRefs.current.get(member.id)?.classList.add("workspace-piece-shadow--dragging");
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
    drag.snapped = snapTarget !== rawPoint;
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
        // "This will click into place if you let go" — the jigsaw join is invisible otherwise.
        node.classList.toggle("workspace-piece--snapping", drag.snapped);
        const shadow = pieceShadowRefs.current.get(member.id);
        if (shadow) shadow.style.transform = `translate(8px, 9px) translate3d(${deltaX}px, ${deltaY}px, 0)`;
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
    const isSinglePiece = drag.members.length === 1;
    const shouldResolveOverlap = isSinglePiece && !drag.snapped;
    clearDragTransforms();
    dragState.current = null;
    pendingMove.current = null;
    if (moveFrame.current !== null) {
      cancelAnimationFrame(moveFrame.current);
      moveFrame.current = null;
    }
    if (pointsById) {
      playSfx("sfx/workspace-drop", 0.1);
      flushSync(() =>
        setPlaced((current) => {
          // A lone piece dropped on top of another gets nudged clear; a snapped timeline piece
          // keeps its slot, and a whole stack is only ever clamped, never rearranged.
          const resolved = shouldResolveOverlap
            ? (() => {
                const dropped = pointsById.get(drag.id);
                if (!dropped) return pointsById;
                const piece = current.find((item) => item.id === drag.id);
                if (!piece) return pointsById;
                const free = findFreeSpot(
                  drag.kind,
                  dropped,
                  pieceSize(piece),
                  current,
                  drag.workspaceMetrics,
                  measurePiece,
                  new Set([drag.id]),
                );
                return new Map(pointsById).set(drag.id, free);
              })()
            : pointsById;
          return current.map((item) => {
            const nextPoint = resolved.get(item.id);
            return nextPoint ? { ...item, ...nextPoint } : item;
          });
        }),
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
    playSfx("sfx/workspace-wire", 0.08);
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

    // Re-arming the same connector puts it away again.
    if (stringStartId === pieceId && !stringDragState.current) {
      setStringStartId(null);
      setStringPreview(null);
      return;
    }

    windowDragCleanup.current?.();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointInWorkspace(getWorkspaceMetrics(workspace), event.clientX, event.clientY);
    playSfx("sfx/workspace-wire", 0.08);
    stringDragState.current = {
      fromId: pieceId,
      pointerId: event.pointerId,
      captureTarget: event.currentTarget,
      startClient: { x: event.clientX, y: event.clientY },
      moved: false,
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
    if (Math.hypot(clientX - drag.startClient.x, clientY - drag.startClient.y) > 4) drag.moved = true;
    // Over a piece, the preview jumps to that piece's pin — you see the connection you are
    // about to make rather than a line trailing your cursor across it.
    const targetId = pieceIdAtClientPoint(clientX, clientY, drag.fromId) ?? undefined;
    const pointer = pointInWorkspace(getWorkspaceMetrics(workspace), clientX, clientY);
    setStringPreview({
      fromId: drag.fromId,
      to: (targetId ? stringPoint(targetId) : null) ?? pointer,
      targetId,
    });
  }

  function finishStringDrag(pointerId: number, clientX: number, clientY: number) {
    const drag = stringDragState.current;
    if (!drag || drag.pointerId !== pointerId) return;
    const targetId = pieceIdAtClientPoint(clientX, clientY, drag.fromId);
    if (targetId) {
      playSfx("sfx/workspace-drop", 0.1);
      toggleStringConnection(drag.fromId, targetId);
      setStringStartId(null);
      setStringPreview(null);
    } else if (drag.moved) {
      // Dragged out to nothing: drop the string rather than leaving a mode armed.
      setStringStartId(null);
      setStringPreview(null);
    } else {
      // A tap on the connector arms it; the next piece clicked becomes the other end.
      setStringPreview(null);
    }
    stringDragState.current = null;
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

  function beginBoardResize(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const desk = deskRef.current;
    if (!desk) return;

    windowDragCleanup.current?.();
    event.currentTarget.setPointerCapture(event.pointerId);
    const captureTarget = event.currentTarget;
    const rect = desk.getBoundingClientRect();
    setIsResizingBoard(true);

    const apply = (clientX: number) => {
      if (rect.width <= 0) return;
      setBoardFraction(clamp((rect.right - clientX) / rect.width, BOARD_FRACTION_MIN, BOARD_FRACTION_MAX));
    };

    const finish = (pointerId: number) => {
      setIsResizingBoard(false);
      windowDragCleanup.current?.();
      windowDragCleanup.current = null;
      try {
        captureTarget.releasePointerCapture(pointerId);
      } catch {
        /* Pointer capture can already be gone after a cancel. */
      }
    };

    windowDragCleanup.current = bindWindowDragListeners(
      event.pointerId,
      (pointerEvent) => apply(pointerEvent.clientX),
      (pointerEvent) => {
        apply(pointerEvent.clientX);
        finish(pointerEvent.pointerId);
      },
      (pointerEvent) => finish(pointerEvent.pointerId),
    );
  }

  function nudgeBoardFraction(delta: number) {
    setBoardFraction((current) => clamp(current + delta, BOARD_FRACTION_MIN, BOARD_FRACTION_MAX));
  }

  const boardPercent = Math.round(boardFraction * 100);

  return (
    <section
      className={["investigation", isResizingBoard ? "investigation--resizing" : ""].filter(Boolean).join(" ")}
      aria-label="Juror investigation desk"
      ref={deskRef}
      style={{ "--board-fraction": boardFraction } as CSSProperties}
    >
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
            <div className="script-header-actions">
              {flagTask ? (
                <button
                  className={["flag-toggle", isFlagMode ? "flag-toggle--active" : ""].filter(Boolean).join(" ")}
                  type="button"
                  aria-pressed={isFlagMode}
                  title="Mark a claim the evidence does not support. Press Escape to stop."
                  onClick={() => setIsFlagMode((active) => !active)}
                >
                  <span className="flag-toggle-mark" aria-hidden="true">!</span>
                  <span>{isFlagMode ? "Pick a claim" : "Flag a claim"}</span>
                  {flags.length ? <span className="flag-toggle-count">{flags.length}</span> : null}
                </button>
              ) : null}
              <span className={sceneComplete ? "script-status script-status--complete" : "script-status"}>
                {sceneComplete ? "Complete" : "Active"}
              </span>
            </div>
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
                isMessageFlagged(message) ? "chat-line--flagged" : "",
              ].filter(Boolean).join(" ")}
              key={message.id}
              onClick={() => {
                if (isFlagMode) flagLine(message);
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
                  {message.boardTasks?.length ? (
                    <ul className="chat-board-tasks">
                      {message.boardTasks.map((task) => (
                        <li key={task}>{task}</li>
                      ))}
                    </ul>
                  ) : null}
                  {message.deduction ? (
                    <details className="chat-deduction">
                      <summary>Show what this scene establishes</summary>
                      <p>{message.deduction}</p>
                    </details>
                  ) : null}
                  <span>{message.time ?? "court record"}</span>
                </div>
                {message.id === currentMessage?.id && currentMessageRequiresReview && !currentMessageIsActionBoard ? (
                  <div className="line-review-actions" aria-label="Resolve dialogue line">
                    <button
                      className="desk-button desk-button--flag"
                      type="button"
                      disabled={resolvedMessageIds.has(message.id)}
                      onClick={(event) => {
                        event.stopPropagation();
                        playSfx("sfx/ui-click", 0.08);
                        recordReviewFlag(message);
                        resolveCurrentMessage();
                      }}
                    >
                      Flag this claim
                    </button>
                    <button
                      className="desk-button"
                      type="button"
                      disabled={resolvedMessageIds.has(message.id)}
                      onClick={(event) => {
                        event.stopPropagation();
                        playSfx("sfx/ui-click", 0.08);
                        resolveCurrentMessage();
                      }}
                    >
                      Nothing wrong
                    </button>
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
                    aria-label={`Add ${piece.kind === "evidence" ? "evidence" : "information"} ${piece.title} to the board`}
                  >
                    {piece.kind === "evidence" ? (
                      <>
                        <span className="evidence-mini-object-icon" aria-hidden="true">
                          {piece.evidenceType ? <EvidenceTypeIcon type={piece.evidenceType} /> : null}
                        </span>
                        <span>{piece.title}</span>
                      </>
                    ) : (
                      /* A timeline chip labelled only "unknown" or "time disputed" tells the
                         player nothing about what they are about to pick up — the moment itself
                         is the content, the time is the heading. */
                      <>
                        <span className="timeline-mini-card-time">{piece.title}</span>
                        <span>{piece.text}</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </article>
          ))}

          {closingStage === "verdict" ? (
            <section className="verdict-card" aria-label="Return a verdict">
              <h2>{verdictScene?.title ?? "The Verdict"}</h2>
              <p>
                {verdictScene?.prompt ??
                  `Has the prosecution proven its case against ${defendantName} beyond a reasonable doubt?`}
              </p>
              {/* The instruction the last scene ends on — "complete the verdict sentence" — now has
                  the thing that completes it. Free text on purpose: there is no key to match, and
                  a blank field must never hold the ballot shut. */}
              <div className="verdict-sentence">
                <label>
                  <span>The strongest evidence in this case is…</span>
                  <input
                    type="text"
                    value={verdictSentence.strongest}
                    placeholder="name the exhibit or testimony that carried the most weight"
                    onChange={(event) =>
                      setVerdictSentence((current) => ({ ...current, strongest: event.target.value }))
                    }
                  />
                </label>
                <label>
                  <span>Its main limitation is…</span>
                  <input
                    type="text"
                    value={verdictSentence.limitation}
                    placeholder="what that evidence cannot establish on its own"
                    onChange={(event) =>
                      setVerdictSentence((current) => ({ ...current, limitation: event.target.value }))
                    }
                  />
                </label>
                <label>
                  <span>The unresolved issue that matters most is…</span>
                  <input
                    type="text"
                    value={verdictSentence.unresolved}
                    placeholder="the question the trial never answered"
                    onChange={(event) =>
                      setVerdictSentence((current) => ({ ...current, unresolved: event.target.value }))
                    }
                  />
                </label>
              </div>
              <p className="verdict-note">
                Your sentence is recorded as written, including left blank. It is your reasoning, not
                a password — nothing here is checked against an answer.
              </p>
              <div className="verdict-options">
                {verdictOptions.map((option) => (
                  <button
                    key={option.id}
                    className="desk-button desk-button--verdict"
                    type="button"
                    onClick={() => deliverVerdict(option)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {closingStage === "record" ? (
            <section className="verdict-card" aria-label="The record">
              <h2>Verdict entered</h2>
              <p className="verdict-entered">
                {defendantName} — {verdictOption?.label ?? "verdict recorded"}. It is entered.
                Whatever happened that night, this is now the answer.
              </p>
              {revealScene ? (
                <>
                  <h3>{revealScene.title}</h3>
                  {revealScene.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {revealScene.mistakes.length ? (
                    <details className="chat-deduction">
                      <summary>What was there to find</summary>
                      <ul>
                        {revealScene.mistakes.map((mistake) => (
                          <li key={mistake}>{mistake}</li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </>
              ) : null}
              <p className="verdict-note">
                You left {placed.length} {placed.length === 1 ? "piece" : "pieces"} on the board,{" "}
                {stringConnections.length} {stringConnections.length === 1 ? "string" : "strings"} tied,
                and {flags.length} {flags.length === 1 ? "claim" : "claims"} flagged.
              </p>
              <div className="verdict-options">
                <button className="desk-button desk-button--verdict" type="button" onClick={returnToMenu}>
                  Leave the courthouse
                </button>
              </div>
            </section>
          ) : null}
        </div>
        {closingStage === "script" ? (
          <div className="chat-controls" aria-label="Dialogue controls">
            <span>{Math.min(visibleCount, chat.length)} / {chat.length}</span>
            <span
              className={blockedReason ? "task-progress task-progress--blocked" : "task-progress"}
              title={blockedReason ?? progressNote ?? undefined}
            >
              {blockedReason ?? progressNote ?? ""}
            </span>
            <button
              className="desk-button"
              type="button"
              disabled={primaryAdvancesScene ? !canAdvanceScene : !canStepForward}
              onClick={() => {
                playSfx("sfx/ui-click", 0.08);
                if (primaryAdvancesScene) {
                  advanceScriptScene();
                  return;
                }
                setVisibleCount((count) => Math.min(chat.length, count + 1));
              }}
            >
              {primaryAdvancesScene ? (isFinalScript ? "Return a verdict" : "Continue") : "Next"}
            </button>
          </div>
        ) : null}
      </aside>

      <div
        className="desk-resizer"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize the evidence board"
        aria-valuemin={Math.round(BOARD_FRACTION_MIN * 100)}
        aria-valuemax={Math.round(BOARD_FRACTION_MAX * 100)}
        aria-valuenow={boardPercent}
        aria-valuetext={`Evidence board takes ${boardPercent}% of the desk`}
        tabIndex={0}
        title="Drag to resize the board. Double-click to reset."
        onPointerDown={beginBoardResize}
        onDoubleClick={() => setBoardFraction(BOARD_FRACTION_DEFAULT)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            nudgeBoardFraction(BOARD_FRACTION_STEP);
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            nudgeBoardFraction(-BOARD_FRACTION_STEP);
          } else if (event.key === "Home") {
            event.preventDefault();
            setBoardFraction(BOARD_FRACTION_DEFAULT);
          }
        }}
      >
        <span className="desk-resizer-grip" aria-hidden="true" />
      </div>

      <section
        className={["workspace", sourceDragPreview?.canDrop ? "workspace--drop-ready" : ""].filter(Boolean).join(" ")}
        aria-label="Evidence workspace"
        ref={workspaceRef}
        style={{ "--board-top-margin": `${boardTopMargin}px` } as CSSProperties}
      >
        <header className="board-bar">
          <div className="board-bar-row">
            <span className="board-bar-title">Evidence Board</span>
            <span className="board-bar-count">
              {placed.length ? `${placed.length} on board` : "Drag pieces here"}
            </span>
            <button
              className={["board-bar-button", isBoardHelpOpen ? "board-bar-button--active" : ""]
                .filter(Boolean)
                .join(" ")}
              type="button"
              aria-pressed={isBoardHelpOpen}
              title="What this board is for, what this scene is asking, and how to do it"
              onClick={() => setIsBoardHelpOpen((open) => (open ? (markBoardHelpSeen(), false) : true))}
            >
              Instructions
            </button>
            <button
              className="board-bar-button"
              type="button"
              disabled={placed.length < 2}
              title="Lay the board out again with nothing overlapping"
              onClick={tidyBoard}
            >
              Tidy
            </button>
            <button
              className="board-bar-button"
              type="button"
              disabled={!placed.length}
              title="Take everything off the board. Pieces stay in the transcript."
              onClick={clearBoard}
            >
              Clear
            </button>
          </div>
          {objectives.length ? (
            <ul className="board-objectives" aria-label="What this scene needs">
              {objectives.map((objective) => (
                <li
                  key={objective.id}
                  className={[
                    "board-objective",
                    objective.done ? "board-objective--done" : "",
                    objective.required ? "board-objective--required" : "board-objective--optional",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  title={`${objective.required ? "Required to continue." : "Optional — you can move on without it."} ${objective.detail}`}
                >
                  <span className="board-objective-mark" aria-hidden="true">
                    {objective.done ? "✓" : objective.required ? "" : "·"}
                  </span>
                  <span className="board-objective-label">{objective.label}</span>
                  {objective.required ? null : (
                    <span className="board-objective-tag">optional</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </header>

        {/* Arming a string is a mode, and a mode with no on-screen statement of what it wants is
            a trap — so that prompt is bound to the mode itself rather than to a timer, and it
            outranks whatever transient notice the board was showing. */}
        {stringStartId || boardNotice ? (
          <p className="board-notice" role="status">
            {stringStartId ? "Now click the piece you want to tie it to. Press Esc to cancel." : boardNotice}
          </p>
        ) : null}

        {/* The board starts empty and a brown rectangle explains nothing. This is the only
            place a first-time player is told what the surface is for. */}
        {!placed.length ? (
          <div className="board-dropzone" aria-hidden="true">
            <span className="board-dropzone-frame" />
            <strong>Drop evidence here</strong>
            <span>
              Click a card in the transcript on the left and it lands here — or drag it across.
              Stack timeline cards to order them, then pull red string between the pieces that bear
              on each other. “Instructions” above explains the rest.
            </span>
          </div>
        ) : null}

        {/* The one screen that answers "what am I even looking for?" — so it answers that first,
            then what this particular scene has left open, and only then the mechanics. Every word
            of it is method: which tool, which gesture, what counts as done. None of it names a
            pairing, an order, or a line, because working those out is the game. */}
        {isBoardHelpOpen ? (
          <div className="board-help" role="dialog" aria-label="How the evidence board works">
            <h4>What you are doing here</h4>
            <p className="board-help-lede">
              You are a juror, not a detective. Your job is not to work out who did it — it is to
              decide whether what the court actually showed you is enough to prove the charge. The
              board is where you lay that out: what was established, what was only claimed, and
              which pieces hold each other up.
            </p>

            {objectives.length ? (
              <>
                <h4>What this scene is asking</h4>
                <ul className="board-help-tasks">
                  {objectives.map((objective) => (
                    <li key={objective.id} className={objective.done ? "board-help-task--done" : undefined}>
                      <strong>
                        {objective.label}
                        {objective.required ? (
                          <span className="board-help-flagword"> — required to continue</span>
                        ) : (
                          <span className="board-help-flagword board-help-flagword--optional"> — optional</span>
                        )}
                      </strong>
                      <span>{objective.detail}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            <h4>How to work the board</h4>
            <ol>
              <li>
                <strong>Put a card down.</strong> Click any card in the transcript and it lands on
                the board on its own, or drag it if you want it somewhere particular. Nothing is
                lost either way — <code>×</code> on a card sends it back to the transcript.
              </li>
              <li>
                <strong>Read what an exhibit says.</strong> <code>+</code> on an evidence card opens
                the exhibit itself. Read it before you decide what it proves; summaries flatten
                things.
              </li>
              <li>
                <strong>Build a timeline.</strong> Timeline cards are notched. Drop one just below
                another and it clicks in; drag it away to pull it out. Order them the way you think
                the night ran. The time printed on a card is sometimes a fact and sometimes only
                someone's account of one.
              </li>
              <li>
                <strong>Tie red string.</strong> Each card has a red pin on its toolbar. Drag from
                the pin onto another card — or click the pin, then click the target. Click a string
                to cut it. String means "these two bear on each other": one supports another, limits
                it, or makes it possible.
              </li>
              <li>
                <strong>Flag a claim.</strong> Press <strong>Flag a claim</strong> in the transcript
                header, then click any line that says more than its evidence can carry. Press
                <code>Esc</code> to stop. Clicking a flagged line again takes the flag back.
              </li>
              <li>
                <strong>Keep it readable.</strong> <strong>Tidy</strong> re-lays the board with
                nothing overlapping, <strong>Clear</strong> empties it, and the divider between the
                board and the transcript can be dragged (or nudged with arrow keys) to give either
                side more room.
              </li>
            </ol>

            <p>
              Only the exhibits are required to move on — the timeline, the string and the flags are
              yours to take or leave, and the game will not stop you either way. Nothing on this
              board is graded, and it keeps everything you put on it from one scene to the next.
            </p>
            <button
              className="board-bar-button"
              type="button"
              onClick={() => {
                markBoardHelpSeen();
                setIsBoardHelpOpen(false);
              }}
            >
              Got it
            </button>
          </div>
        ) : null}
        <svg className="workspace-string-layer" aria-label="Evidence connections">
          {stringConnections.map((connection) => {
            const from = stringPoint(connection.fromId);
            const to = stringPoint(connection.toId);
            if (!from || !to) return null;
            return (
              <g key={connection.id} className="workspace-string">
                <path
                  className="workspace-string-hit"
                  d={stringPath(from, to)}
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
                <path ref={registerStringLine(connection.id)} d={stringPath(from, to)} />
              </g>
            );
          })}
          {stringPreview
            ? (() => {
                const from = stringPoint(stringPreview.fromId) ?? stringPreview.to;
                const to = stringPreview.targetId
                  ? (stringPoint(stringPreview.targetId) ?? stringPreview.to)
                  : stringPreview.to;
                return <path className="workspace-string-preview" d={stringPath(from, to)} />;
              })()
            : null}
        </svg>
        {placed.map((piece) => (
          /* The jigsaw card is SVG-masked, so it cannot cast a CSS shadow — the mask clips it.
             A masked sibling offset behind the card does the job instead. */
          <Fragment key={piece.id}>
            {piece.kind === "timeline" ? (
              <span
                ref={registerPieceShadow(piece.id)}
                className="workspace-piece-shadow workspace-piece-shadow--timeline"
                style={{ left: piece.x, top: piece.y }}
                aria-hidden="true"
              />
            ) : null}
          <article
            ref={registerPiece(piece.id)}
            className={[
              "workspace-piece",
              `workspace-piece--${piece.kind}`,
              piece.large ? "workspace-piece--evidence-object" : "",
              expandedPieceIds.has(piece.id) ? "workspace-piece--expanded" : "",
              stringStartId === piece.id ? "workspace-piece--string-start" : "",
              stringStartId && stringStartId !== piece.id ? "workspace-piece--string-target" : "",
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
            <div className="workspace-piece-head">
              {piece.kind === "evidence" ? (
                <span className="workspace-piece-object-icon" aria-hidden="true">
                  {piece.evidenceType ? <EvidenceTypeIcon type={piece.evidenceType} /> : null}
                </span>
              ) : null}
              <h3>{piece.title}</h3>
              {/* One bordered tool strip, so the string pin reads as a control and not as a
                  stray red dot dropped on the card. */}
              <div className="workspace-piece-actions">
                <button
                  className={[
                    "workspace-piece-pin",
                    connectionTasks.length && !hasRequiredConnection ? "workspace-piece-pin--hint" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  type="button"
                  data-string-anchor=""
                  aria-pressed={stringStartId === piece.id}
                  aria-label={`Draw red string from ${piece.title}`}
                  title="Red string — drag from this pin onto another piece to connect them"
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    beginStringDrag(event, piece.id);
                  }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <span className="workspace-piece-pin-head" aria-hidden="true" />
                </button>
                {piece.kind === "evidence" ? (
                  <button
                    className="workspace-piece-expand"
                    type="button"
                    aria-expanded={expandedPieceIds.has(piece.id)}
                    aria-label={`${expandedPieceIds.has(piece.id) ? "Collapse" : "Expand"} evidence ${piece.title}`}
                    title={expandedPieceIds.has(piece.id) ? "Hide the exhibit detail" : "Read the exhibit detail"}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleExpandedPiece(piece.id);
                    }}
                  >
                    {expandedPieceIds.has(piece.id) ? "−" : "+"}
                  </button>
                ) : null}
                <button
                  className="workspace-piece-remove"
                  type="button"
                  aria-label={`Take ${piece.title} off the board`}
                  title="Take off the board"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation();
                    removePiece(piece.id);
                  }}
                >
                  {"×"}
                </button>
              </div>
            </div>
            <p>{piece.text}</p>
            {piece.kind === "evidence" && expandedPieceIds.has(piece.id) ? (
              <div className="workspace-piece-detail">
                {piece.description ? <p>{piece.description}</p> : <p>No further detail on the record.</p>}
              </div>
            ) : null}
            {piece.kind === "timeline" && piece.lane ? (
              <span className="workspace-piece-lane" aria-hidden="true">
                {piece.lane}
              </span>
            ) : null}
          </article>
          </Fragment>
        ))}
      </section>
      {sourceDragPreview ? (
        <>
          {sourceDragPreview.piece.kind === "timeline" ? (
            <span
              className="workspace-piece-shadow workspace-piece-shadow--timeline source-drag-preview-shadow"
              style={{ left: sourceDragPreview.x, top: sourceDragPreview.y }}
              aria-hidden="true"
            />
          ) : null}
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
          <div className="workspace-piece-head">
            {sourceDragPreview.piece.kind === "evidence" ? (
              <span className="workspace-piece-object-icon">
                {sourceDragPreview.piece.evidenceType ? (
                  <EvidenceTypeIcon type={sourceDragPreview.piece.evidenceType} />
                ) : null}
              </span>
            ) : null}
            <h3>{sourceDragPreview.piece.title}</h3>
          </div>
          <p>{sourceDragPreview.piece.text}</p>
        </div>
        </>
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
  const connections = connectionTasksForScene(scene);
  /**
   * The board's own card, closing the scene. It used to print the answer key — which pair the
   * string belongs between, the timeline in finished order, the exact line to flag, and the
   * scene's conclusion — before the player had done any of it. Now it lists the *gestures* the
   * scene has left open and stops there.
   */
  const boardTasks = [
    connections.length
      ? `Tie red string between the pieces that bear on each other — drag from a card's red pin onto the card it limits, supports, or makes possible. There ${connections.length === 1 ? "is one pairing" : `are ${connections.length} pairings`} worth marking here.`
      : undefined,
    scene.timelineOrderTask
      ? "Stack the timeline cards in the order you believe the night ran. They notch together top to bottom."
      : undefined,
    scene.flagTask
      ? "Flag any claim that says more than its evidence can carry — “Flag a claim” in the transcript header, then click the line."
      : undefined,
    scene.unlockedQuestion ? `You can now put this to the witness: “${scene.unlockedQuestion}”` : undefined,
  ].filter((task): task is string => Boolean(task));

  if (scene.id === "script_intake") return lineMessages;

  return [
    ...lineMessages,
    {
      id: `${scene.id}_actions`,
      speakerId: "case_board",
      speaker: "Case Board",
      role: "player actions",
      text:
        scene.puzzle ??
        "Everything this witness gave you is on the table. What you do with it is yours to decide.",
      pieces: actionPieces,
      boardTasks,
      /* Kept behind a disclosure the player opens on purpose: it is the scene's conclusion, and
         reading it before you have formed your own is the whole thing this game is against. */
      deduction: scene.deduction,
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

/** Every piece the scene puts within reach of the board. Not every one of them is required —
 *  `blockingSourceIds` is the much smaller set that can actually hold the player. */
function sceneSourceIdsForScene(scene: GameplayScriptScene): Set<string> {
  return new Set([
    ...scene.requiredEvidenceIds,
    ...connectionTasksForScene(scene).flatMap((task) => [task.from, task.to]),
    ...(scene.timelineOrderTask?.ids ?? []),
    ...(scene.timelinePieces ?? []).map((piece) => piece.id),
  ]);
}

/** "the sound test", "the sound test and Lena's statement", "A, B and C" — the names the player
 *  can already read on the cards, so naming them tells them where to click and nothing more. */
function listSourceLabels(
  sourceIds: string[],
  scene: GameplayScriptScene | undefined,
  evidenceById: Map<string, EvidenceItem>,
): string {
  const labels = sourceIds.map((id) =>
    scene ? sourceLabelForScene(scene, id, evidenceById) : (evidenceById.get(id)?.name ?? id),
  );
  if (labels.length <= 1) return labels[0] ?? "the remaining pieces";
  return `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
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
