import { listTracked } from "../api/client";
import { ApplicationListPage } from "../components/ApplicationListPage";

export function TrackedPage() {
  return (
    <ApplicationListPage
      title="Tracked Applications"
      subtitle="Every job you've marked as interested, applied, or further along."
      emptyMessage="Nothing tracked yet. Track a job from the search results to see it here."
      fetchApplications={listTracked}
      showCoverLetter
    />
  );
}
