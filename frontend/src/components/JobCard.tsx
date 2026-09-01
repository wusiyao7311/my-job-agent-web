import { useState } from "react";
import type { JobResult } from "../types";
import { trackDismiss, trackInterested, trackWaitlist } from "../api/client";
import { useProfile } from "../context/ProfileContext";

interface Props {
  job: JobResult;
  onActioned: (message: string) => void;
}

export function JobCard({ job, onActioned }: Props) {
  const { activeProfileId } = useProfile();
  const [pending, setPending] = useState(false);
  const [gone, setGone] = useState(false);

  async function handle(
    action: (p: string, c: string, t: string, u: string, d: string) => Promise<{ message: string }>,
  ) {
    if (!activeProfileId) return;
    setPending(true);
    try {
      const outcome = await action(
        activeProfileId,
        job.company ?? "",
        job.position ?? "",
        job.url ?? "",
        job.description ?? "",
      );
      onActioned(outcome.message);
      setGone(true);
    } catch (error) {
      onActioned(error instanceof Error ? error.message : "Something went wrong.");
      setPending(false);
    }
  }

  if (gone) return null;

  const missingOrGaps = job.missing.length > 0 ? job.missing : job.gaps;

  return (
    <article className="job-card">
      <div className="score">
        {job.score}
        <span>/100</span>
      </div>
      <div className="job-body">
        <h3>{job.position}</h3>
        <p className="meta">
          {job.company} &middot; via {job.source}
          {job.other_urls.length > 0 && (
            <>
              {" "}
              &middot;{" "}
              <span className="more-locations">
                +{job.other_urls.length} more location{job.other_urls.length > 1 ? "s" : ""}
              </span>
            </>
          )}
        </p>

        <div className="tags matched">
          {job.matched.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
        <div className="tags missing">
          {missingOrGaps.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>

        <div className="actions">
          <a href={job.url ?? "#"} target="_blank" rel="noopener noreferrer">
            View posting &rarr;
          </a>
          <div className="track-form">
            <button type="button" disabled={pending} onClick={() => handle(trackInterested)}>
              Track as interested
            </button>
          </div>
          <div className="waitlist-form">
            <button type="button" disabled={pending} onClick={() => handle(trackWaitlist)}>
              Not sure yet
            </button>
          </div>
          <div className="dismiss-form">
            <button type="button" disabled={pending} onClick={() => handle(trackDismiss)}>
              Not interested
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
