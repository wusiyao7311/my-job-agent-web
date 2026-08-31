import { listNotInterested } from "../api/client";
import { ApplicationListPage } from "../components/ApplicationListPage";

export function NotInterestedPage() {
  return (
    <ApplicationListPage
      title="Not Interested"
      subtitle="Jobs you've dismissed. Change your mind? Update the status to bring one back."
      emptyMessage='Nothing dismissed. Mark a job "Not interested" from the search results to see it here.'
      fetchApplications={listNotInterested}
    />
  );
}
