"""
main.py -- FastAPI backend for my-job-agent-web.

Same core logic as the original my-job-agent (tools.py is copied over
unchanged -- it was already framework-agnostic, no Flask dependency).
What's different is the interface: this is a stateless JSON API instead
of server-rendered HTML forms, so a React frontend owns the UI state
(last search results, theme, etc.) instead of a Flask session cookie.

Run with: uvicorn main:app --reload --port 8000
Interactive API docs: http://localhost:8000/docs
"""

import os
from typing import Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from tools import (
    _load_applications,
    _rank_jobs_llm_data,
    _rank_jobs_rules_data,
    create_profile,
    draft_cover_letter,
    list_profiles,
    read_resume_text,
    read_rules_text,
    save_cover_letter,
    track_application,
    write_resume_text,
    write_rules_text,
)

load_dotenv()

app = FastAPI(title="my-job-agent-web API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class ProfileOut(BaseModel):
    id: str
    name: str


class CreateProfileRequest(BaseModel):
    name: str


class SearchRequest(BaseModel):
    profile_id: str
    query: str
    method: Literal["rules", "llm"] = "rules"
    limit: int = 30
    min_score: int = 30


class JobResult(BaseModel):
    score: int
    position: Optional[str] = None
    company: Optional[str] = None
    source: Optional[str] = None
    url: Optional[str] = None
    other_urls: list = []
    description: str = ""
    matched: list = []
    missing: list = []
    gaps: list = []


class SearchResponse(BaseModel):
    method: str
    jobs: list[JobResult]
    best_score: int = 0
    error: Optional[str] = None
    # True when postings DID meet the score threshold but all of them were
    # already tracked/waitlisted/dismissed -- lets the frontend show an
    # accurate empty-state message instead of "nothing met the threshold"
    # when something actually did, it's just already been acted on.
    all_marked: bool = False


class TrackRequest(BaseModel):
    profile_id: str
    company: str
    job_title: str
    url: str = ""
    description: str = ""


class CoverLetterRequest(BaseModel):
    profile_id: str
    job_title: str
    company: str
    description: str


class CoverLetterResponse(BaseModel):
    letter: str
    error: Optional[str] = None


class SaveCoverLetterRequest(BaseModel):
    profile_id: str
    company: str
    job_title: str
    url: str = ""
    letter: str


class UpdateStatusRequest(BaseModel):
    profile_id: str
    company: str
    job_title: str
    url: str = ""
    status: str


class ApplicationOut(BaseModel):
    company: str
    job_title: str
    status: str
    notes: str = ""
    url: str = ""
    description: str = ""
    cover_letter: str = ""
    date_added: str = ""


class OutcomeResponse(BaseModel):
    message: str


class ResumeRulesText(BaseModel):
    resume_text: str
    rules_text: str


class TextBody(BaseModel):
    profile_id: str
    text: str


# ---------------------------------------------------------------------------
# Profiles
# ---------------------------------------------------------------------------

@app.get("/api/profiles", response_model=list[ProfileOut])
def get_profiles() -> list[ProfileOut]:
    return [ProfileOut(**profile) for profile in list_profiles()]


@app.post("/api/profiles", response_model=ProfileOut)
def add_profile(req: CreateProfileRequest) -> ProfileOut:
    try:
        return ProfileOut(**create_profile(req.name))
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


# ---------------------------------------------------------------------------
# Search / rank
# ---------------------------------------------------------------------------

MAX_LLM_LIMIT = 15


@app.post("/api/search", response_model=SearchResponse)
def search(req: SearchRequest) -> SearchResponse:
    data_fn = _rank_jobs_llm_data if req.method == "llm" else _rank_jobs_rules_data
    # Rule-based ranking is local string matching -- free to run against
    # any number of postings. LLM ranking pays per posting in the prompt,
    # so it's capped here regardless of what the client sends.
    limit = min(req.limit, MAX_LLM_LIMIT) if req.method == "llm" else req.limit
    result = data_fn(req.profile_id, req.query, limit, req.min_score)

    if "error" in result:
        return SearchResponse(method=req.method, jobs=[], error=result["error"])

    # Once you've acted on a posting (tracked, waitlisted, or dismissed --
    # any status), it belongs on its own list page, not back in a later
    # search's results. Keyed by URL, same identity rule as everywhere
    # else in this project.
    marked_urls = {a["url"] for a in _load_applications(req.profile_id) if a.get("url")}
    jobs = [job for job in result["qualified"] if job.get("url") not in marked_urls]

    return SearchResponse(
        method=req.method,
        jobs=[JobResult(**job) for job in jobs],
        best_score=result.get("best_score", 0),
        all_marked=bool(result["qualified"]) and not jobs,
    )


@app.post("/api/cover-letter", response_model=CoverLetterResponse)
def cover_letter(req: CoverLetterRequest) -> CoverLetterResponse:
    """
    Drafts a cover letter for the user to review -- see draft_cover_letter's
    own docstring for why this never sends or submits anything itself.
    """
    result = draft_cover_letter(req.job_title, req.company, req.description, profile_id=req.profile_id)
    if result.startswith("Error:"):
        return CoverLetterResponse(letter="", error=result)
    return CoverLetterResponse(letter=result)


@app.post("/api/tracked/cover-letter", response_model=OutcomeResponse)
def save_tracked_cover_letter(req: SaveCoverLetterRequest) -> OutcomeResponse:
    """Persist a drafted letter onto its tracked entry so it's still there next visit."""
    outcome = save_cover_letter(req.company, req.job_title, req.url, req.letter, profile_id=req.profile_id)
    if outcome.startswith("Error:"):
        raise HTTPException(status_code=404, detail=outcome)
    return OutcomeResponse(message=outcome)


# ---------------------------------------------------------------------------
# Track / waitlist / dismiss
# ---------------------------------------------------------------------------

def _add(req: TrackRequest, status: str) -> OutcomeResponse:
    outcome = track_application(
        action="add",
        company=req.company,
        job_title=req.job_title,
        status=status,
        url=req.url,
        description=req.description,
        profile_id=req.profile_id,
    )
    return OutcomeResponse(message=outcome)


@app.post("/api/track", response_model=OutcomeResponse)
def track(req: TrackRequest) -> OutcomeResponse:
    return _add(req, "interested")


@app.post("/api/waitlist", response_model=OutcomeResponse)
def waitlist(req: TrackRequest) -> OutcomeResponse:
    return _add(req, "waitlist")


@app.post("/api/dismiss", response_model=OutcomeResponse)
def dismiss(req: TrackRequest) -> OutcomeResponse:
    return _add(req, "not_interested")


@app.post("/api/tracked/update", response_model=OutcomeResponse)
def update_status(req: UpdateStatusRequest) -> OutcomeResponse:
    outcome = track_application(
        action="update",
        company=req.company,
        job_title=req.job_title,
        status=req.status,
        url=req.url,
        profile_id=req.profile_id,
    )
    return OutcomeResponse(message=outcome)


# ---------------------------------------------------------------------------
# Lists
# ---------------------------------------------------------------------------

def _split_applications(profile_id: str):
    """Split this profile's tracker file into (tracked, waitlisted, dismissed)
    by status, each ordered most-recently-added first."""
    applications = sorted(
        _load_applications(profile_id), key=lambda a: a.get("date_added", ""), reverse=True
    )
    waitlisted = [a for a in applications if a.get("status") == "waitlist"]
    dismissed = [a for a in applications if a.get("status") == "not_interested"]
    tracked = [a for a in applications if a.get("status") not in ("waitlist", "not_interested")]
    return tracked, waitlisted, dismissed


@app.get("/api/tracked", response_model=list[ApplicationOut])
def list_tracked(profile_id: str) -> list[ApplicationOut]:
    tracked, _waitlisted, _dismissed = _split_applications(profile_id)
    return [ApplicationOut(**a) for a in tracked]


@app.get("/api/waitlisted", response_model=list[ApplicationOut])
def list_waitlisted(profile_id: str) -> list[ApplicationOut]:
    _tracked, waitlisted, _dismissed = _split_applications(profile_id)
    return [ApplicationOut(**a) for a in waitlisted]


@app.get("/api/not-interested", response_model=list[ApplicationOut])
def list_not_interested(profile_id: str) -> list[ApplicationOut]:
    _tracked, _waitlisted, dismissed = _split_applications(profile_id)
    return [ApplicationOut(**a) for a in dismissed]


@app.get("/api/nav-counts")
def nav_counts(profile_id: str) -> dict:
    tracked, waitlisted, dismissed = _split_applications(profile_id)
    return {"tracked": len(tracked), "waitlisted": len(waitlisted), "dismissed": len(dismissed)}


# ---------------------------------------------------------------------------
# Settings (resume / rules)
# ---------------------------------------------------------------------------

@app.get("/api/settings", response_model=ResumeRulesText)
def get_settings(profile_id: str) -> ResumeRulesText:
    return ResumeRulesText(
        resume_text=read_resume_text(profile_id=profile_id), rules_text=read_rules_text(profile_id=profile_id)
    )


@app.post("/api/settings/resume", response_model=OutcomeResponse)
def save_resume(body: TextBody) -> OutcomeResponse:
    write_resume_text(profile_id=body.profile_id, text=body.text)
    return OutcomeResponse(message="Resume saved.")


@app.post("/api/settings/rules", response_model=OutcomeResponse)
def save_rules(body: TextBody) -> OutcomeResponse:
    write_rules_text(profile_id=body.profile_id, text=body.text)
    return OutcomeResponse(message="Rules saved.")
