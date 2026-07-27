import type { EvidenceItem } from "../types/case";

/**
 * The icon set, per Part 10 of the Art Bible. Every icon lives on a 24x24 live area, draws
 * with a single 2px stroke in `currentColor` (pulled from the Ink/Semantic families only —
 * never a character or location accent, §10.6), and never dips below that stroke weight.
 *
 * Two construction languages, distinguishable by silhouette alone (§8.15, §10.2, §10.8):
 *   — Evidence-category icons use HARD corners (miter joins), marking them as evidentiary
 *     objects. Line caps stay rounded even here, the one detail the hard-corner family keeps
 *     from the rest of the system (§2.10).
 *   — Every other icon (Notebook tabs, the gavel) uses rounded corners and joins.
 */

const BOX = { viewBox: "0 0 24 24", width: 24, height: 24, fill: "none" as const };
const ROUND = { stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const HARD = { stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "miter" as const };

/** Evidence-category icons — hard-corner family (§10.2). One per `EvidenceItem["type"]`. */
export function EvidenceTypeIcon({ type }: { type: EvidenceItem["type"] }) {
  switch (type) {
    case "witness_statement": // testimony excerpt — a squared quote block
      return (
        <svg {...BOX} {...HARD} aria-hidden="true">
          <path d="M3 4h18v11H9l-4 4v-4H3z" />
          <line x1="7" y1="8" x2="17" y2="8" />
          <line x1="7" y1="11" x2="14" y2="11" />
        </svg>
      );
    case "security_footage": // a studio monitor with a play mark
      return (
        <svg {...BOX} {...HARD} aria-hidden="true">
          <rect x="3" y="5" width="18" height="12" />
          <line x1="8" y1="20" x2="16" y2="20" />
          <line x1="12" y1="17" x2="12" y2="20" />
          <path d="M11 9l3 2-3 2z" />
        </svg>
      );
    case "text_message": // a squared envelope
      return (
        <svg {...BOX} {...HARD} aria-hidden="true">
          <rect x="3" y="6" width="18" height="12" />
          <path d="M3 6l9 6 9-6" />
        </svg>
      );
    case "court_document": // a page with a folded corner
      return (
        <svg {...BOX} {...HARD} aria-hidden="true">
          <path d="M6 3h9l4 4v14H6z" />
          <path d="M15 3v4h4" />
          <line x1="9" y1="12" x2="16" y2="12" />
          <line x1="9" y1="16" x2="16" y2="16" />
        </svg>
      );
    case "police_report": // a clipboard
      return (
        <svg {...BOX} {...HARD} aria-hidden="true">
          <rect x="5" y="4" width="14" height="17" />
          <rect x="9" y="2" width="6" height="4" />
          <line x1="9" y1="11" x2="15" y2="11" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      );
    case "photo": // a framed photograph
      return (
        <svg {...BOX} {...HARD} aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" />
          <circle cx="9" cy="10" r="2" />
          <path d="M4 19l6-6 4 4 3-3 4 4" />
        </svg>
      );
    case "physical_item": // the broadcasting award — the case's hard-angle hero object
      return (
        <svg {...BOX} {...HARD} aria-hidden="true">
          <path d="M12 3l4 4-4 4-4-4z" />
          <line x1="12" y1="11" x2="12" y2="18" />
          <path d="M8 21h8l-1-3H9z" />
        </svg>
      );
  }
}

/** Notebook sub-tab icons — rounded-corner family (§10.3). */
export function TabIcon({ tab }: { tab: "evidence" | "notes" | "timeline" | "scenes" }) {
  switch (tab) {
    case "evidence": // a folder
      return (
        <svg {...BOX} {...ROUND} aria-hidden="true">
          <path d="M4 8h5l2-2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
        </svg>
      );
    case "notes": // a pencil (player-authored annotation)
      return (
        <svg {...BOX} {...ROUND} aria-hidden="true">
          <path d="M4 20l1.2-4.2L15 6l3 3-9.8 9.8z" />
          <line x1="13" y1="8" x2="16" y2="11" />
        </svg>
      );
    case "timeline": // a rule with one confirmed (filled) and one contested (open) node
      return (
        <svg {...BOX} {...ROUND} aria-hidden="true">
          <line x1="4" y1="12" x2="20" y2="12" />
          <circle cx="8.5" cy="12" r="2.4" fill="currentColor" />
          <circle cx="15.5" cy="12" r="2.4" />
        </svg>
      );
    case "scenes": // stacked transcript pages
      return (
        <svg {...BOX} {...ROUND} aria-hidden="true">
          <path d="M7 4h10a2 2 0 0 1 2 2v12" />
          <rect x="4" y="7" width="13" height="13" rx="2" />
          <line x1="7.5" y1="11" x2="13.5" y2="11" />
          <line x1="7.5" y1="14" x2="12" y2="14" />
        </svg>
      );
  }
}

/** The brand gavel — legal-icon set (§10.5), used as the title mark. */
export function GavelIcon() {
  return (
    <svg {...BOX} {...ROUND} aria-hidden="true">
      <rect x="13.5" y="4.6" width="6" height="9" rx="1.4" transform="rotate(45 16.5 9.1)" />
      <line x1="12.5" y1="12" x2="18.5" y2="18" />
      <line x1="8.6" y1="15.9" x2="14.6" y2="21.9" />
      <line x1="7" y1="22.5" x2="16" y2="22.5" />
    </svg>
  );
}
