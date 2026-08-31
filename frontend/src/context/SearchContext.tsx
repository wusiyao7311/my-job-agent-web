import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { JobResult, RankMethod } from "../types";

const STORAGE_KEY = "my-job-agent:last-search";

interface SearchState {
  query: string;
  method: RankMethod;
  limit: number;
  minScore: number;
  jobs: JobResult[] | null;
  resultMethod: string;
}

const DEFAULT_STATE: SearchState = {
  query: "",
  method: "rules",
  limit: 30,
  minScore: 30,
  jobs: null,
  resultMethod: "rules",
};

function loadInitialState(): SearchState {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) return { ...DEFAULT_STATE, ...JSON.parse(stored) };
  } catch {
    /* sessionStorage unavailable or corrupt -- fall back to defaults. */
  }
  return DEFAULT_STATE;
}

interface SearchContextValue extends SearchState {
  setState: (patch: Partial<SearchState>) => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

/**
 * Holds the search form + results so they survive navigating away from
 * and back to the Search page -- React Router unmounts SearchPage on
 * route change, which would otherwise reset its local state every time,
 * unlike the original Flask app where this lived in a server-side
 * session. Also mirrored into sessionStorage so a page reload doesn't
 * lose it either.
 */
export function SearchProvider({ children }: { children: ReactNode }) {
  const [state, setStateRaw] = useState<SearchState>(loadInitialState);

  const setState = (patch: Partial<SearchState>) => {
    setStateRaw((current) => {
      const next = { ...current, ...patch };
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* sessionStorage unavailable -- state still works for this tab's lifetime. */
      }
      return next;
    });
  };

  const value = useMemo(() => ({ ...state, setState }), [state]);

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function useSearchState() {
  const context = useContext(SearchContext);
  if (!context) throw new Error("useSearchState must be used within a SearchProvider");
  return context;
}
