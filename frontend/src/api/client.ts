import type {
  Application,
  ApplicationStatus,
  CoverLetterResponse,
  NavCounts,
  OutcomeResponse,
  RankMethod,
  ResumeRulesText,
  SearchResponse,
} from "../types";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

// Fired whenever an action changes which bucket a job is in (tracked,
// waitlisted, dismissed) -- TopNav listens for this to refresh its badge
// counts even when you don't navigate to a new page (e.g. tracking a job
// from the search results without leaving /).
export const NAV_COUNTS_CHANGED = "nav-counts-changed";
function notifyNavCountsChanged() {
  window.dispatchEvent(new Event(NAV_COUNTS_CHANGED));
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!response.ok) {
    throw new Error(`${options?.method ?? "GET"} ${path} failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export function search(
  query: string,
  method: RankMethod,
  limit: number,
  minScore: number,
): Promise<SearchResponse> {
  return request<SearchResponse>("/api/search", {
    method: "POST",
    body: JSON.stringify({ query, method, limit, min_score: minScore }),
  });
}

export function draftCoverLetter(
  jobTitle: string,
  company: string,
  description: string,
): Promise<CoverLetterResponse> {
  return request<CoverLetterResponse>("/api/cover-letter", {
    method: "POST",
    body: JSON.stringify({ job_title: jobTitle, company, description }),
  });
}

export function saveCoverLetter(
  company: string,
  jobTitle: string,
  url: string,
  letter: string,
): Promise<OutcomeResponse> {
  return request<OutcomeResponse>("/api/tracked/cover-letter", {
    method: "POST",
    body: JSON.stringify({ company, job_title: jobTitle, url, letter }),
  });
}

async function trackAction(
  path: string,
  company: string,
  jobTitle: string,
  url: string,
  description: string,
) {
  const outcome = await request<OutcomeResponse>(path, {
    method: "POST",
    body: JSON.stringify({ company, job_title: jobTitle, url, description }),
  });
  notifyNavCountsChanged();
  return outcome;
}

export const trackInterested = (company: string, jobTitle: string, url: string, description: string) =>
  trackAction("/api/track", company, jobTitle, url, description);

export const trackWaitlist = (company: string, jobTitle: string, url: string, description: string) =>
  trackAction("/api/waitlist", company, jobTitle, url, description);

export const trackDismiss = (company: string, jobTitle: string, url: string, description: string) =>
  trackAction("/api/dismiss", company, jobTitle, url, description);

export async function updateStatus(
  company: string,
  jobTitle: string,
  url: string,
  status: ApplicationStatus,
): Promise<OutcomeResponse> {
  const outcome = await request<OutcomeResponse>("/api/tracked/update", {
    method: "POST",
    body: JSON.stringify({ company, job_title: jobTitle, url, status }),
  });
  notifyNavCountsChanged();
  return outcome;
}

export const listTracked = () => request<Application[]>("/api/tracked");
export const listWaitlisted = () => request<Application[]>("/api/waitlisted");
export const listNotInterested = () => request<Application[]>("/api/not-interested");
export const getNavCounts = () => request<NavCounts>("/api/nav-counts");

export const getSettings = () => request<ResumeRulesText>("/api/settings");

export const saveResume = (text: string) =>
  request<OutcomeResponse>("/api/settings/resume", {
    method: "POST",
    body: JSON.stringify({ text }),
  });

export const saveRules = (text: string) =>
  request<OutcomeResponse>("/api/settings/rules", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
