import { useEffect, useState } from "react";
import type { Application } from "../types";
import { ApplicationCard } from "./ApplicationCard";
import { Flash } from "./Flash";
import { Pagination } from "./Pagination";
import { usePagination } from "../hooks/usePagination";

interface Props {
  title: string;
  subtitle: string;
  emptyMessage: string;
  fetchApplications: () => Promise<Application[]>;
  showCoverLetter?: boolean;
}

export function ApplicationListPage({
  title,
  subtitle,
  emptyMessage,
  fetchApplications,
  showCoverLetter = false,
}: Props) {
  const [applications, setApplications] = useState<Application[] | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const { pageItems, page, totalPages, canPrev, canNext, setPage } = usePagination(applications);

  function reload() {
    fetchApplications()
      .then(setApplications)
      .catch((error) => setFlash(error instanceof Error ? error.message : "Failed to load."));
  }

  useEffect(reload, [fetchApplications]);

  return (
    <>
      <header>
        <h1>{title}</h1>
        <p className="subtitle">{subtitle}</p>
      </header>

      <Flash message={flash} />

      {applications && applications.length === 0 && <p className="empty-state">{emptyMessage}</p>}

      {applications && applications.length > 0 && (
        <section className="results">
          {pageItems.map((app) => (
            <ApplicationCard
              key={`${app.company}::${app.job_title}::${app.url}`}
              app={app}
              showCoverLetter={showCoverLetter}
              onUpdated={(message) => {
                setFlash(message);
                reload();
              }}
            />
          ))}
          <Pagination page={page} totalPages={totalPages} canPrev={canPrev} canNext={canNext} onChange={setPage} />
        </section>
      )}
    </>
  );
}
