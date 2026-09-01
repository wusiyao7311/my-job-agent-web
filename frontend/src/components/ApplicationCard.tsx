import { useState } from "react";
import type { Application, ApplicationStatus } from "../types";
import { draftCoverLetter, saveCoverLetter, updateStatus } from "../api/client";
import { useProfile } from "../context/ProfileContext";

const STATUS_OPTIONS: ApplicationStatus[] = [
  "interested",
  "applied",
  "interviewing",
  "offer",
  "rejected",
  "waitlist",
  "not_interested",
];

interface Props {
  app: Application;
  onUpdated: (message: string) => void;
  showCoverLetter?: boolean;
}

function slugForFilename(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "job";
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Word opens plain HTML saved with a .doc extension just fine (it shows a
// one-time "this isn't really a .doc" warning, which is the tradeoff for
// not pulling in a docx-generation library for one text file).
function buildWordDocHtml(text: string): string {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`)
    .join("\n");
  return (
    "<html xmlns:o='urn:schemas-microsoft-com:office:office' " +
    "xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>" +
    `<head><meta charset="utf-8"><title>Cover Letter</title></head><body>${paragraphs}</body></html>`
  );
}

export function ApplicationCard({ app, onUpdated, showCoverLetter = false }: Props) {
  const { activeProfileId } = useProfile();
  const [status, setStatus] = useState<ApplicationStatus>(app.status);
  const [pending, setPending] = useState(false);
  // Hydrated from the tracked entry so a previously-drafted letter shows
  // up again without re-drafting -- see save_cover_letter in tools.py.
  const [letter, setLetter] = useState<string | null>(app.cover_letter || null);
  const [draftingLetter, setDraftingLetter] = useState(false);
  const [letterExpanded, setLetterExpanded] = useState(true);

  async function handleUpdate() {
    if (!activeProfileId) return;
    setPending(true);
    try {
      const outcome = await updateStatus(activeProfileId, app.company, app.job_title, app.url, status);
      onUpdated(outcome.message);
    } catch (error) {
      onUpdated(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  async function handleDraftLetter() {
    if (!activeProfileId) return;
    setDraftingLetter(true);
    try {
      const response = await draftCoverLetter(activeProfileId, app.job_title, app.company, app.description);
      if (response.error) {
        onUpdated(response.error);
      } else {
        setLetter(response.letter);
        setLetterExpanded(true);
        try {
          await saveCoverLetter(activeProfileId, app.company, app.job_title, app.url, response.letter);
        } catch {
          onUpdated("Drafted, but couldn't save it -- it'll be gone if you leave this page.");
        }
      }
    } catch (error) {
      onUpdated(error instanceof Error ? error.message : "Cover letter drafting failed.");
    } finally {
      setDraftingLetter(false);
    }
  }

  function handleDownloadLetter() {
    if (!letter) return;
    const blob = new Blob([buildWordDocHtml(letter)], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cover-letter-${slugForFilename(app.company)}-${slugForFilename(app.job_title)}.doc`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <article className="job-card">
      <div className="job-body">
        <h3>{app.job_title}</h3>
        <p className="meta">
          {app.company} &middot; added {app.date_added.slice(0, 10)}
        </p>

        {app.url && (
          <p className="meta">
            <a href={app.url} target="_blank" rel="noopener noreferrer">
              {app.url}
            </a>
          </p>
        )}
        {app.notes && <p className="meta">{app.notes}</p>}

        <div className="status-form">
          <select value={status} onChange={(event) => setStatus(event.target.value as ApplicationStatus)}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <button type="button" disabled={pending} onClick={handleUpdate}>
            Update status
          </button>
        </div>

        {showCoverLetter && (
          <div className="cover-letter-form">
            <button
              type="button"
              disabled={draftingLetter || !app.description}
              onClick={handleDraftLetter}
              title={
                app.description
                  ? undefined
                  : "No description was saved for this job -- it was tracked before this feature existed."
              }
            >
              {draftingLetter ? "Drafting…" : "Draft cover letter"}
            </button>
            {!app.description && (
              <span className="cover-letter-unavailable">
                No description saved for this job (tracked before this feature existed).
              </span>
            )}
          </div>
        )}

        {letter && (
          <div className="cover-letter-draft">
            <div className="cover-letter-draft-header">
              <p className="meta">
                Draft only -- review and edit before you send this anywhere. Nothing is submitted
                automatically.
              </p>
              <div className="cover-letter-draft-actions">
                <button
                  type="button"
                  className="cover-letter-toggle"
                  onClick={() => setLetterExpanded((value) => !value)}
                >
                  {letterExpanded ? "Collapse" : "Expand"}
                </button>
                <button type="button" onClick={handleDownloadLetter}>
                  Download
                </button>
              </div>
            </div>
            {letterExpanded && (
              <textarea
                className="editor-textarea"
                rows={12}
                value={letter}
                onChange={(event) => setLetter(event.target.value)}
              />
            )}
          </div>
        )}
      </div>
    </article>
  );
}
