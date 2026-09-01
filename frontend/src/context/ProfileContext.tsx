import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Profile } from "../types";
import { createProfile as apiCreateProfile, listProfiles } from "../api/client";

const STORAGE_KEY = "my-job-agent:active-profile";

interface ProfileContextValue {
  profiles: Profile[];
  activeProfileId: string | null;
  loading: boolean;
  error: string | null;
  setActiveProfileId: (id: string) => void;
  addProfile: (name: string) => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

function readStoredProfileId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function storeProfileId(id: string) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* localStorage unavailable -- selection still works for this session. */
  }
}

/**
 * Which person's resume/rules/tracked-jobs the app is currently acting
 * as -- multiple people can share one instance of this tool, each with
 * their own data, switched via a dropdown in the top nav. Persisted in
 * localStorage so it survives a reload.
 */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfileId, setActiveProfileIdRaw] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listProfiles()
      .then((list) => {
        setProfiles(list);
        if (list.length > 0) {
          const stored = readStoredProfileId();
          const initial = stored && list.some((profile) => profile.id === stored) ? stored : list[0].id;
          setActiveProfileIdRaw(initial);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load profiles."))
      .finally(() => setLoading(false));
  }, []);

  function setActiveProfileId(id: string) {
    setActiveProfileIdRaw(id);
    storeProfileId(id);
  }

  async function addProfile(name: string) {
    const profile = await apiCreateProfile(name);
    setProfiles((current) => [...current, profile]);
    setActiveProfileId(profile.id);
  }

  const value = useMemo(
    () => ({ profiles, activeProfileId, loading, error, setActiveProfileId, addProfile }),
    [profiles, activeProfileId, loading, error],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error("useProfile must be used within a ProfileProvider");
  return context;
}
