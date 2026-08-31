import { listWaitlisted } from "../api/client";
import { ApplicationListPage } from "../components/ApplicationListPage";

export function WaitlistPage() {
  return (
    <ApplicationListPage
      title="Waitlist"
      subtitle="Jobs you're not sure about yet. Decide later -- update the status when you do."
      emptyMessage='Nothing on the waitlist. Mark a job "Not sure yet" from the search results to see it here.'
      fetchApplications={listWaitlisted}
    />
  );
}
