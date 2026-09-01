import { BrowserRouter, Route, Routes } from "react-router-dom";
import { TopNav } from "./components/TopNav";
import { SearchPage } from "./pages/SearchPage";
import { TrackedPage } from "./pages/TrackedPage";
import { WaitlistPage } from "./pages/WaitlistPage";
import { NotInterestedPage } from "./pages/NotInterestedPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SearchProvider } from "./context/SearchContext";
import { ProfileProvider } from "./context/ProfileContext";

export default function App() {
  return (
    <BrowserRouter>
      <ProfileProvider>
        <SearchProvider>
          <TopNav />
          <div className="page-content">
            <Routes>
              <Route path="/" element={<SearchPage />} />
              <Route path="/tracked" element={<TrackedPage />} />
              <Route path="/waitlisted" element={<WaitlistPage />} />
              <Route path="/not-interested" element={<NotInterestedPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </div>
        </SearchProvider>
      </ProfileProvider>
    </BrowserRouter>
  );
}
