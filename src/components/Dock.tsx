import { useState } from "react";
import { useGame } from "../store/GameContext";
import { discoveredEvidence, unlockedTimeline } from "../store/selectors";
import type { EvidenceItem } from "../types/case";
import { ExhibitArt } from "./art/ExhibitArt";
import { EvidenceTypeIcon, TabIcon } from "./Icon";

type Tab = "evidence" | "notes" | "timeline";

const TYPE_LABEL: Record<EvidenceItem["type"], string> = {
  witness_statement: "STATEMENT",
  security_footage: "FOOTAGE",
  text_message: "MESSAGE",
  court_document: "DOCUMENT",
  police_report: "REPORT",
  photo: "PHOTO",
  physical_item: "EXHIBIT",
};

/** The juror's tools: what you hold, what you wrote down, what you can prove happened. */
export function Dock({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, caseFile } = useGame();
  const [tab, setTab] = useState<Tab>("evidence");
  const [openId, setOpenId] = useState<string | null>(null);

  const evidence = discoveredEvidence(state, caseFile);
  const timeline = unlockedTimeline(state, caseFile);

  const counts: Record<Tab, number> = {
    evidence: evidence.length,
    notes: state.notes.length,
    timeline: timeline.length,
  };

  return (
    <aside className={`dock ${open ? "dock--open" : ""}`} aria-label="Juror tools">
      <div className="dock-tabs" role="tablist">
        {(["evidence", "notes", "timeline"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className="dock-tab"
            onClick={() => setTab(t)}
          >
            <TabIcon tab={t} />
            {t}
            <span className="pill">{counts[t]}</span>
          </button>
        ))}
        <button type="button" className="dock-close" onClick={onClose} aria-label="Close tools">
          ✕
        </button>
      </div>

      <div className="dock-body">
        {tab === "evidence" &&
          (evidence.length === 0 ? (
            <p className="empty">No exhibits yet. They arrive as the court admits them.</p>
          ) : (
            <ul className="cards">
              {evidence.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`card ${openId === item.id ? "card--open" : ""}`}
                    onClick={() => setOpenId(openId === item.id ? null : item.id)}
                  >
                    <span className="card-type">
                      <EvidenceTypeIcon type={item.type} />
                      {TYPE_LABEL[item.type]}
                    </span>
                    <span className="card-name">{item.name}</span>
                    <span className="card-summary">{item.summary}</span>
                    {openId === item.id && (
                      <>
                        <span className="card-art" aria-hidden="true">
                          <ExhibitArt item={item} />
                        </span>
                        <span className="card-detail">{item.detail}</span>
                      </>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {tab === "notes" &&
          (state.notes.length === 0 ? (
            <p className="empty">
              Your notebook is empty. Contradictions you catch — and answers you get from the
              stand — are written here.
            </p>
          ) : (
            <ul className="notes">
              {state.notes.map((note) => (
                <li key={note.id}>{note.text}</li>
              ))}
            </ul>
          ))}

        {tab === "timeline" &&
          (timeline.length === 0 ? (
            <p className="empty">The night of October 17 is still blank.</p>
          ) : (
            <ol className="timeline">
              {timeline.map((entry) => (
                <li key={entry.id} className={`tl tl--${entry.source}`}>
                  <span className="tl-time">{entry.time}</span>
                  <span className="tl-text">{entry.text}</span>
                  <span className="tl-source">{entry.source}</span>
                </li>
              ))}
            </ol>
          ))}
      </div>
    </aside>
  );
}
