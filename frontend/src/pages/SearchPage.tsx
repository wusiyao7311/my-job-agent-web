import { useEffect, useState, type FormEvent } from "react";
import { search } from "../api/client";
import type { RankMethod } from "../types";
import { JobCard } from "../components/JobCard";
import { Flash } from "../components/Flash";
import { Pagination } from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useSearchState } from "../context/SearchContext";
import { useProfile } from "../context/ProfileContext";

export function SearchPage() {
  // Form + results live in SearchContext, not local state, so they
  // survive navigating to another page and back (React Router unmounts
  // this component on route change, which would otherwise reset it).
  const { query, method, limit, minScore, jobs, resultMethod, setState } = useSearchState();
  const { activeProfileId } = useProfile();

  const [flash, setFlash] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { pageItems, page, totalPages, canPrev, canNext, setPage } = usePagination(jobs);

  // Results were ranked against whichever profile's resume/rules was
  // active when the search ran -- stale once you switch profiles, since
  // they'd otherwise look like a match against the new profile too.
  useEffect(() => {
    setState({ jobs: null });
    setFlash(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProfileId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!activeProfileId) {
      setFlash("No profile selected yet.");
      return;
    }
    if (!query.trim()) {
      setFlash("Enter a search query first.");
      setState({ jobs: null });
      return;
    }

    setLoading(true);
    setFlash(null);
    try {
      const response = await search(activeProfileId, query, method, limit, minScore);
      if (response.error) {
        setFlash(response.error);
        setState({ jobs: null });
      } else {
        setState({ resultMethod: response.method, jobs: response.jobs });
        if (response.jobs.length === 0) {
          setFlash(
            response.all_marked
              ? "Every posting that met the threshold is already tracked, waitlisted, or dismissed."
              : `No postings met the ${minScore}/100 threshold (best was ${response.best_score}/100).`,
          );
        }
      }
    } catch (error) {
      setFlash(error instanceof Error ? error.message : "Search failed -- is the backend running?");
      setState({ jobs: null });
    } finally {
      setLoading(false);
    }
  }

  function removeJob(url: string | null) {
    setState({ jobs: jobs ? jobs.filter((job) => job.url !== url) : jobs });
  }

  return (
    <>
      <header>
        <h1>my-job-agent</h1>
        <p className="subtitle">Search, rank, and track job postings against your resume and rules.</p>
      </header>

      <Flash message={flash} />

      <form className="search-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="e.g. Java Spring Boot microservices"
          value={query}
          onChange={(event) => setState({ query: event.target.value })}
          required
        />

        <div className="row">
          <label>
            <input
              type="radio"
              name="method"
              checked={method === "rules"}
              onChange={() => setState({ method: "rules" as RankMethod })}
            />
            Rule-based (free)
          </label>
          <label>
            <input
              type="radio"
              name="method"
              checked={method === "llm"}
              onChange={() => setState({ method: "llm" as RankMethod })}
            />
            LLM-judged (costs an API call)
          </label>
        </div>

        <div className="row">
          <label>
            Results to consider
            <input
              type="number"
              min={1}
              max={100}
              value={limit}
              onChange={(event) => setState({ limit: Number(event.target.value) })}
            />
          </label>
          <label>
            Minimum score
            <input
              type="number"
              min={0}
              max={100}
              value={minScore}
              onChange={(event) => setState({ minScore: Number(event.target.value) })}
            />
          </label>
        </div>
        {method === "llm" && limit > 15 && (
          <p className="meta">
            LLM-judged ranking is capped at 15 postings per search to limit token cost -- only the
            first 15 will actually be sent to the model.
          </p>
        )}

        <button type="submit" disabled={loading || !activeProfileId}>
          {loading ? "Searching…" : "Search & Rank"}
        </button>
      </form>

      {jobs && jobs.length > 0 && (
        <section className="results">
          <h2>
            {jobs.length} job(s) &mdash; {resultMethod === "rules" ? "rule-based" : "LLM-judged"} ranking
          </h2>
          {pageItems.map((job) => (
            <JobCard
              key={job.url ?? job.position}
              job={job}
              onActioned={(message) => {
                setFlash(message);
                removeJob(job.url);
              }}
            />
          ))}
          <Pagination page={page} totalPages={totalPages} canPrev={canPrev} canNext={canNext} onChange={setPage} />
        </section>
      )}
    </>
  );
}
