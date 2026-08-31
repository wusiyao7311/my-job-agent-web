import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { getNavCounts, NAV_COUNTS_CHANGED } from "../api/client";
import type { NavCounts } from "../types";
import { useTheme } from "../hooks/useTheme";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "topbar-link active" : "topbar-link";

export function TopNav() {
  const { theme, toggleTheme } = useTheme();
  const [counts, setCounts] = useState<NavCounts>({ tracked: 0, waitlisted: 0, dismissed: 0 });
  const location = useLocation();

  useEffect(() => {
    function reload() {
      getNavCounts()
        .then(setCounts)
        .catch(() => {
          /* Backend not reachable -- badges just show 0, non-fatal. */
        });
    }

    // Refetch on every route change (in case you edited the tracker
    // elsewhere) AND on NAV_COUNTS_CHANGED (fired by the api client after
    // any track/waitlist/dismiss/update -- covers actions taken without
    // leaving the current page, e.g. tracking a job from search results).
    reload();
    window.addEventListener(NAV_COUNTS_CHANGED, reload);
    return () => window.removeEventListener(NAV_COUNTS_CHANGED, reload);
  }, [location.pathname]);

  return (
    <nav className="topbar">
      <NavLink to="/" className="topbar-brand">
        my-job-agent
      </NavLink>
      <div className="topbar-links">
        <NavLink to="/" end className={navLinkClass}>
          Search
        </NavLink>
        <NavLink to="/tracked" className={navLinkClass}>
          Tracked{counts.tracked ? ` (${counts.tracked})` : ""}
        </NavLink>
        <NavLink to="/waitlisted" className={navLinkClass}>
          Waitlist{counts.waitlisted ? ` (${counts.waitlisted})` : ""}
        </NavLink>
        <NavLink to="/not-interested" className={navLinkClass}>
          Not Interested{counts.dismissed ? ` (${counts.dismissed})` : ""}
        </NavLink>
        <NavLink to="/settings" className={navLinkClass}>
          Resume &amp; Rules
        </NavLink>
      </div>
      <button
        type="button"
        className="theme-toggle"
        aria-label="Toggle dark mode"
        onClick={toggleTheme}
      >
        {theme === "dark" ? "☀" : "◐"}
      </button>
    </nav>
  );
}
