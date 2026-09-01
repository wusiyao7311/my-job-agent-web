import { useEffect, useState } from "react";
import { getSettings, saveResume, saveRules } from "../api/client";
import { Flash } from "../components/Flash";
import { useProfile } from "../context/ProfileContext";

export function SettingsPage() {
  const { activeProfileId, profiles } = useProfile();
  const activeProfile = profiles.find((profile) => profile.id === activeProfileId);
  const [resumeText, setResumeText] = useState("");
  const [rulesText, setRulesText] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [savingResume, setSavingResume] = useState(false);
  const [savingRules, setSavingRules] = useState(false);

  useEffect(() => {
    if (!activeProfileId) return;
    getSettings(activeProfileId)
      .then((data) => {
        setResumeText(data.resume_text);
        setRulesText(data.rules_text);
      })
      .catch((error) => setFlash(error instanceof Error ? error.message : "Failed to load."));
  }, [activeProfileId]);

  async function handleSaveResume() {
    if (!activeProfileId) return;
    setSavingResume(true);
    try {
      const outcome = await saveResume(activeProfileId, resumeText);
      setFlash(outcome.message);
    } catch (error) {
      setFlash(error instanceof Error ? error.message : "Failed to save.");
    } finally {
      setSavingResume(false);
    }
  }

  async function handleSaveRules() {
    if (!activeProfileId) return;
    setSavingRules(true);
    try {
      const outcome = await saveRules(activeProfileId, rulesText);
      setFlash(outcome.message);
    } catch (error) {
      setFlash(error instanceof Error ? error.message : "Failed to save.");
    } finally {
      setSavingRules(false);
    }
  }

  return (
    <>
      <header>
        <h1>Resume &amp; Rules</h1>
        <p className="subtitle">
          Editing {activeProfile ? activeProfile.name : "…"}'s resume and match rules -- switch profiles
          in the top nav to edit someone else's.
        </p>
      </header>

      <Flash message={flash} />

      <section className="editor-section">
        <h2>Resume</h2>
        <p className="meta">
          Used by <code>rank_jobs_llm</code> to judge fit against postings.
        </p>
        <textarea
          className="editor-textarea"
          rows={18}
          placeholder="Paste your resume text here."
          value={resumeText}
          onChange={(event) => setResumeText(event.target.value)}
        />
        <button type="button" disabled={savingResume} onClick={handleSaveResume}>
          Save resume
        </button>
      </section>

      <section className="editor-section">
        <h2>Rules</h2>
        <p className="meta">
          One condition per line for <code>rank_jobs_rules</code>. Lines starting with # are comments.
        </p>
        <textarea
          className="editor-textarea editor-textarea-mono"
          rows={14}
          placeholder={"Java\nSpring Boot\nremote"}
          value={rulesText}
          onChange={(event) => setRulesText(event.target.value)}
        />
        <button type="button" disabled={savingRules} onClick={handleSaveRules}>
          Save rules
        </button>
      </section>
    </>
  );
}
