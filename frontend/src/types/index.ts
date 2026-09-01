// Mirrors the Pydantic models in backend/main.py -- kept in sync by hand
// since this is a small project without a schema-generation step.

export interface Profile {
  id: string;
  name: string;
}

export type RankMethod = "rules" | "llm";

export interface JobResult {
  score: number;
  position: string | null;
  company: string | null;
  source: string | null;
  url: string | null;
  other_urls: string[];
  description: string;
  matched: string[];
  missing: string[];
  gaps: string[];
}

export interface SearchResponse {
  method: string;
  jobs: JobResult[];
  best_score: number;
  error: string | null;
  all_marked: boolean;
}

export type ApplicationStatus =
  | "interested"
  | "applied"
  | "interviewing"
  | "offer"
  | "rejected"
  | "waitlist"
  | "not_interested";

export interface Application {
  company: string;
  job_title: string;
  status: ApplicationStatus;
  notes: string;
  url: string;
  description: string;
  cover_letter: string;
  date_added: string;
}

export interface OutcomeResponse {
  message: string;
}

export interface NavCounts {
  tracked: number;
  waitlisted: number;
  dismissed: number;
}

export interface ResumeRulesText {
  resume_text: string;
  rules_text: string;
}

export interface CoverLetterResponse {
  letter: string;
  error: string | null;
}
