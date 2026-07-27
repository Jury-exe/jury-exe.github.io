import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { EvidenceItem, Statement } from "../types/case";
import { useGame } from "../store/GameContext";
import { SceneStage3D } from "./art/SceneStage3D";
import { placeCourtroom } from "./art/seating";

type PieceKind = "dialogue" | "evidence" | "timeline";

interface DeskPiece {
  id: string;
  kind: PieceKind;
  sourceId: string;
  title: string;
  text: string;
  description?: string;
  speaker?: string;
  time?: string;
  large?: boolean;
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

interface ChatMessage {
  id: string;
  speakerId: string;
  speaker: string;
  role: string;
  time?: string;
  text: string;
  pieces: DeskPiece[];
}

const timePattern = /\b(?:\d{1,2}:\d{2}(?:\s?[AP]M)?|~\d{1,2}:\d{2}|\d{1,2}:\d{2}[\u2013-]\d{1,2}:\d{2})\b/;
const WORKSPACE_MARGIN = 28;
const TIMELINE_START: Point = { x: 288, y: 14 };
const TIMELINE_PIECE_SIZE: Size = { width: 190, height: 70 };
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

interface DragState extends Size {
  id: string;
  kind: PieceKind;
  offsetX: number;
  offsetY: number;
  members: Array<{ id: string; offsetX: number; offsetY: number }>;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

interface LogbookDragState {
  offsetX: number;
  offsetY: number;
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
  return { width: 190, height: 70 };
}

function getWorkspaceMetrics(workspace: HTMLElement) {
  const rect = workspace.getBoundingClientRect();
  return {
    rect,
    scaleX: rect.width / workspace.clientWidth || 1,
    scaleY: rect.height / workspace.clientHeight || 1,
    width: workspace.clientWidth,
    height: workspace.clientHeight,
  };
}

function pointInWorkspace(workspace: HTMLElement, clientX: number, clientY: number): Point {
  const metrics = getWorkspaceMetrics(workspace);
  return {
    x: (clientX - metrics.rect.left) / metrics.scaleX,
    y: (clientY - metrics.rect.top) / metrics.scaleY,
  };
}

function clampToWorkspace(workspace: HTMLElement, point: Point, size: Size): Point {
  const metrics = getWorkspaceMetrics(workspace);
  return {
    x: clamp(point.x, WORKSPACE_MARGIN, Math.max(WORKSPACE_MARGIN, metrics.width - size.width - WORKSPACE_MARGIN)),
    y: clamp(point.y, WORKSPACE_MARGIN, Math.max(WORKSPACE_MARGIN, metrics.height - size.height - WORKSPACE_MARGIN)),
  };
}

function clampGroupToWorkspace(workspace: HTMLElement, point: Point, drag: DragState): Point {
  const metrics = getWorkspaceMetrics(workspace);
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

export function InvestigationDesk() {
  const { caseFile, state } = useGame();
  const [placed, setPlaced] = useState<PlacedPiece[]>([]);
  const [logbook, setLogbook] = useState<DeskPiece[]>([]);
  const [logbookPosition, setLogbookPosition] = useState<Point>({ x: 14, y: 14 });
  const [expandedLogbookId, setExpandedLogbookId] = useState<string | null>(null);
  const [flags, setFlags] = useState<FlagRecord[]>([]);
  const [isFlagMode, setIsFlagMode] = useState(false);
  const workspaceRef = useRef<HTMLElement | null>(null);
  const logbookRef = useRef<HTMLElement | null>(null);
  const chatLogRef = useRef<HTMLDivElement | null>(null);
  const pieceRefs = useRef(new Map<string, HTMLElement>());
  const dragState = useRef<DragState | null>(null);
  const logbookDragState = useRef<LogbookDragState | null>(null);
  const moveFrame = useRef<number | null>(null);
  const pendingMove = useRef<{ points: Array<{ id: string; point: Point }> } | null>(null);
  const [visibleCount, setVisibleCount] = useState(1);

  const witnessById = useMemo(
    () => new Map(caseFile.witnesses.map((witness) => [witness.id, witness])),
    [caseFile.witnesses],
  );
  const evidenceById = useMemo(
    () => new Map(caseFile.evidence.map((evidence) => [evidence.id, evidence])),
    [caseFile.evidence],
  );

  const chat = useMemo<ChatMessage[]>(() => {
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
  }, [caseFile.testimonies, evidenceById, witnessById]);

  const placedIds = useMemo(() => new Set(placed.map((piece) => piece.id)), [placed]);
  const logbookIds = useMemo(() => new Set(logbook.map((piece) => piece.id)), [logbook]);
  const visibleChat = chat.slice(0, visibleCount);
  const activeSpeakerId = visibleChat.at(-1)?.speakerId ?? null;
  const people = useMemo(() => placeCourtroom(caseFile, activeSpeakerId), [caseFile, activeSpeakerId]);
  const canStepForward = visibleCount < chat.length;

  useEffect(() => {
    setPlaced([]);
    setLogbook([]);
    setLogbookPosition({ x: 14, y: 14 });
    setExpandedLogbookId(null);
    setIsFlagMode(false);
    setVisibleCount(1);
  }, [state.currentSceneId]);

  useEffect(() => {
    chatLogRef.current?.scrollTo({ top: chatLogRef.current.scrollHeight });
  }, [visibleCount]);

  useEffect(() => {
    return () => {
      if (moveFrame.current !== null) cancelAnimationFrame(moveFrame.current);
    };
  }, []);

  function toggleFlag(target: string, detail: string) {
    setFlags((current) => {
      const existing = current.find((flag) => flag.target === target && flag.detail === detail);
      if (existing) return current.filter((flag) => flag.id !== existing.id);
      return [...current, { id: `flag_${current.length + 1}`, target, detail }];
    });
  }

  function isFlagged(target: string, detail: string) {
    return flags.some((flag) => flag.target === target && flag.detail === detail);
  }

  function placePiece(piece: DeskPiece) {
    if (piece.kind === "evidence") {
      addToLogbook(piece);
      return;
    }
    setPlaced((current) => {
      if (current.some((item) => item.id === piece.id)) return current;
      const y = piece.kind === "timeline" ? TIMELINE_START.y : 28 + current.length * 84;
      const x = piece.kind === "timeline" ? TIMELINE_START.x : 28;
      return [...current, { ...piece, x, y }];
    });
  }

  function addToLogbook(piece: DeskPiece) {
    if (piece.kind !== "evidence") return;
    setLogbook((current) => (current.some((item) => item.id === piece.id) ? current : [...current, piece]));
    setPlaced((current) => current.filter((item) => item.id !== piece.id));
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

  function pieceSize(piece: PlacedPiece): Size {
    if (piece.kind === "timeline") return TIMELINE_PIECE_SIZE;
    const node = pieceRefs.current.get(piece.id);
    if (node) return { width: node.offsetWidth, height: node.offsetHeight };
    return fallbackPieceSize(piece);
  }

  function snapPoint(id: string, point: Point, size: Size, ignoreIds = new Set<string>()): Point {
    let best: { point: Point; distance: number } | null = null;
    const workspace = workspaceRef.current;
    const metrics = workspace ? getWorkspaceMetrics(workspace) : null;
    const anchors = [
      ...placed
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
          metrics &&
          (
            candidate.x < WORKSPACE_MARGIN ||
            candidate.y < WORKSPACE_MARGIN ||
            candidate.x > metrics.width - size.width - WORKSPACE_MARGIN ||
            candidate.y > metrics.height - size.height - WORKSPACE_MARGIN
          )
        ) {
          continue;
        }

        const occupied = placed.some((piece) => {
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

    event.currentTarget.setPointerCapture(event.pointerId);
    const pointer = pointInWorkspace(workspace, event.clientX, event.clientY);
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
      width: size.width,
      height: size.height,
      offsetX: pointer.x - piece.x,
      offsetY: pointer.y - piece.y,
      members,
      bounds,
    };
    setPlaced((current) => [
      ...current.filter((item) => !groupIds.has(item.id)),
      ...current.filter((item) => groupIds.has(item.id)),
    ]);
  }

  function movePiece(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragState.current;
    const workspace = workspaceRef.current;
    if (!drag || !workspace) return;

    const pointer = pointInWorkspace(workspace, event.clientX, event.clientY);
    const rawPoint = { x: pointer.x - drag.offsetX, y: pointer.y - drag.offsetY };
    const ignoreIds = new Set(drag.members.map((member) => member.id));
    const snapTarget = drag.kind === "timeline" ? snapPoint(drag.id, rawPoint, drag, ignoreIds) : rawPoint;
    const point = clampGroupToWorkspace(workspace, snapTarget, drag);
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
      setPlaced((current) =>
        current.map((item) => {
          const nextPoint = pointsById.get(item.id);
          return nextPoint ? { ...item, ...nextPoint } : item;
        }),
      );
    });
  }

  function endPieceDrag(event: ReactPointerEvent<HTMLElement>) {
    if (!dragState.current) return;
    dragState.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* Pointer capture can already be gone after a cancel. */
    }
  }

  function beginLogbookDrag(event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0) return;
    const workspace = workspaceRef.current;
    if (!workspace) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const pointer = pointInWorkspace(workspace, event.clientX, event.clientY);
    logbookDragState.current = {
      offsetX: pointer.x - logbookPosition.x,
      offsetY: pointer.y - logbookPosition.y,
    };
  }

  function moveLogbook(event: ReactPointerEvent<HTMLElement>) {
    const drag = logbookDragState.current;
    const workspace = workspaceRef.current;
    const logbookNode = logbookRef.current;
    if (!drag || !workspace || !logbookNode) return;
    const pointer = pointInWorkspace(workspace, event.clientX, event.clientY);
    setLogbookPosition(
      clampToWorkspace(
        workspace,
        { x: pointer.x - drag.offsetX, y: pointer.y - drag.offsetY },
        { width: logbookNode.offsetWidth, height: logbookNode.offsetHeight },
      ),
    );
  }

  function endLogbookDrag(event: ReactPointerEvent<HTMLElement>) {
    if (!logbookDragState.current) return;
    logbookDragState.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* Pointer capture can already be gone after a cancel. */
    }
  }

  return (
    <section className="investigation" aria-label="Juror investigation desk">
      <div className="scene-panel" aria-label="3D scene">
        <SceneStage3D kind="courtroom" sceneId="desk_courtroom" people={people} activeSpeakerId={activeSpeakerId} />
        <div className="scene-label">
          <span>Studio B reconstruction</span>
          <strong>{caseFile.charge}</strong>
        </div>
      </div>

      <aside className="intel-panel">
        <div className="chat-log" aria-label="Dialogue messages" ref={chatLogRef}>
          {visibleChat.map((message, index) => (
            <article
              className={[
                "chat-line",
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
              </div>
              <div className="chat-tools">
                {message.pieces.filter((piece) => !placedIds.has(piece.id) && !logbookIds.has(piece.id)).map((piece) => (
                  <button
                    key={piece.id}
                    className={
                      piece.kind === "evidence"
                        ? "evidence-mini-book evidence-mini-book--inline"
                        : "timeline-mini-card"
                    }
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      placePiece(piece);
                    }}
                    aria-label={`Add ${piece.kind === "evidence" ? "evidence" : "information"} ${piece.title}`}
                  >
                    {piece.kind === "evidence" ? (
                      <>
                        <span className="book-spine" aria-hidden="true" />
                        <span>{piece.title}</span>
                      </>
                    ) : (
                      <span>{message.time ?? "--:--"}</span>
                    )}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
        <div className="chat-controls" aria-label="Dialogue controls">
          <span>{Math.min(visibleCount, chat.length)} / {chat.length}</span>
          <button
            className="desk-button"
            type="button"
            disabled={!canStepForward}
            onClick={() => setVisibleCount((count) => Math.min(chat.length, count + 1))}
          >
            Next
          </button>
        </div>
      </aside>

      <section
        className="workspace"
        aria-label="Evidence workspace"
        ref={workspaceRef}
      >
        {placed.length === 0 && logbook.length === 0 ? (
          <p className="desk-empty">Case file empty.</p>
        ) : null}
        <aside
          ref={logbookRef}
          className="logbook"
          aria-label="Object logbook"
          style={{ left: logbookPosition.x, top: logbookPosition.y }}
          onPointerMove={moveLogbook}
          onPointerUp={endLogbookDrag}
          onPointerCancel={endLogbookDrag}
        >
          <header onPointerDown={beginLogbookDrag}>
            <span>Logbook</span>
            <strong>{logbook.length}</strong>
          </header>
          {logbook.length > 0 ? (
            <ul>
              {logbook.map((piece) => (
                <li key={piece.id} className={`logbook-entry logbook-entry--${piece.kind}`}>
                  <button
                    type="button"
                    aria-expanded={expandedLogbookId === piece.id}
                    onClick={() => setExpandedLogbookId((id) => (id === piece.id ? null : piece.id))}
                  >
                    <strong>{piece.title}</strong>
                  </button>
                  {expandedLogbookId === piece.id ? <p>{piece.description ?? piece.text}</p> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p>No evidence filed.</p>
          )}
        </aside>
        {placed.map((piece) => (
          <article
            key={piece.id}
            ref={registerPiece(piece.id)}
            className={[
              "workspace-piece",
              `workspace-piece--${piece.kind}`,
              piece.large ? "workspace-piece--book" : "",
            ].filter(Boolean).join(" ")}
            style={{ left: piece.x, top: piece.y }}
            onPointerDown={(event) => beginPieceDrag(event, piece)}
            onPointerMove={movePiece}
            onPointerUp={endPieceDrag}
            onPointerCancel={endPieceDrag}
          >
            <h3>{piece.title}</h3>
            <p>{piece.text}</p>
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
    </section>
  );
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
