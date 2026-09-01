import type {
  Application,
  ApplicationStatus,
  CoverLetterResponse,
  NavCounts,
  OutcomeResponse,
  Profile,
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

export const listProfiles = () => request<Profile[]>("/api/profiles");

export const createProfile = (name: string) =>
  request<Profile>("/api/profiles", {
    method: "POST",
    body: JSON.stringify({ name }),
  });

export function search(
  profileId: string,
  query: string,
  method: RankMethod,
  limit: number,
  minScore: number,
): Promise<SearchResponse> {
  return request<SearchResponse>("/api/search", {
    method: "POST",
    body: JSON.stringify({ profile_id: profileId, query, method, limit, min_score: minScore }),
  });
}

export function draftCoverLetter(
  profileId: string,
  jobTitle: string,
  company: string,
  description: string,
): Promise<CoverLetterResponse> {
  return request<CoverLetterResponse>("/api/cover-letter", {
    method: "POST",
    body: JSON.stringify({ profile_id: profileId, job_title: jobTitle, company, description }),
  });
}

export function saveCoverLetter(
  profileId: string,
  company: string,
  jobTitle: string,
  url: string,
  letter: string,
): Promise<OutcomeResponse> {
  return request<OutcomeResponse>("/api/tracked/cover-letter", {
    method: "POST",
    body: JSON.stringify({ profile_id: profileId, company, job_title: jobTitle, url, letter }),
  });
}

async function trackAction(
  path: string,
  profileId: string,
  company: string,
  jobTitle: string,
  url: string,
  description: string,
) {
  const outcome = await request<OutcomeResponse>(path, {
    method: "POST",
    body: JSON.stringify({ profile_id: profileId, company, job_title: jobTitle, url, description }),
  });
  notifyNavCountsChanged();
  return outcome;
}

export const trackInterested = (
  profileId: string,
  company: string,
  jobTitle: string,
  url: string,
  description: string,
) => trackAction("/api/track", profileId, company, jobTitle, url, description);

export const trackWaitlist = (
  profileId: string,
  company: string,
  jobTitle: string,
  url: string,
  description: string,
) => trackAction("/api/waitlist", profileId, company, jobTitle, url, description);

export const trackDismiss = (
  profileId: string,
  company: string,
  jobTitle: string,
  url: string,
  description: string,
) => trackAction("/api/dismiss", profileId, company, jobTitle, url, description);

export async function updateStatus(
  profileId: string,
  company: string,
  jobTitle: string,
  url: string,
  status: ApplicationStatus,
): Promise<OutcomeResponse> {
  const outcome = await request<OutcomeResponse>("/api/tracked/update", {
    method: "POST",
    body: JSON.stringify({ profile_id: profileId, company, job_title: jobTitle, url, status }),
  });
  notifyNavCountsChanged();
  return outcome;
}

export const listTracked = (profileId: string) =>
  request<Application[]>(`/api/tracked?profile_id=${encodeURIComponent(profileId)}`);
export const listWaitlisted = (profileId: string) =>
  request<Application[]>(`/api/waitlisted?profile_id=${encodeURIComponent(profileId)}`);
export const listNotInterested = (profileId: string) =>
  request<Application[]>(`/api/not-interested?profile_id=${encodeURIComponent(profileId)}`);
export const getNavCounts = (profileId: string) =>
  request<NavCounts>(`/api/nav-counts?profile_id=${encodeURIComponent(profileId)}`);

export const getSettings = (profileId: string) =>
  request<ResumeRulesText>(`/api/settings?profile_id=${encodeURIComponent(profileId)}`);

export const saveResume = (profileId: string, text: string) =>
  request<OutcomeResponse>("/api/settings/resume", {
    method: "POST",
    body: JSON.stringify({ profile_id: profileId, text }),
  });

export const saveRules = (profileId: string, text: string) =>
  request<OutcomeResponse>("/api/settings/rules", {
    method: "POST",
    body: JSON.stringify({ profile_id: profileId, text }),
  });
