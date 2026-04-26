import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import type { User, Session } from "@supabase/supabase-js";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  phone: string;
  job_title: string;
  company_name: string;
  department: string;
  timezone: string;
  role: string;
  access_level: string;
  email_notifications: boolean;
  in_app_notifications: boolean;
  opportunity_alerts: boolean;
  proposal_alerts: boolean;
  approval_alerts: boolean;
  system_alerts: boolean;
  created_at: string;
  updated_at: string;
}

const DEFAULT_PROFILE: Omit<Profile, "id" | "email" | "created_at" | "updated_at"> = {
  full_name: "",
  avatar_url: null,
  phone: "",
  job_title: "",
  company_name: "",
  department: "",
  timezone: "America/Los_Angeles",
  role: "member",
  access_level: "standard",
  email_notifications: true,
  in_app_notifications: true,
  opportunity_alerts: true,
  proposal_alerts: true,
  approval_alerts: true,
  system_alerts: true,
};

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: string | null }>;
  uploadAvatar: (file: File) => Promise<{ url: string | null; error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId: string, userEmail: string) => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (error && error.code !== "PGRST116") {
        console.error("Profile fetch error:", error);
      }

      if (data) {
        setProfile({
          ...DEFAULT_PROFILE,
          ...data,
          email: data.email || userEmail,
        } as Profile);
      } else {
        // Create profile on first login
        const newProfile = {
          id: userId,
          email: userEmail,
          ...DEFAULT_PROFILE,
        };
        const { data: created, error: createErr } = await supabase
          .from("user_profiles")
          .upsert(newProfile)
          .select()
          .maybeSingle();

        if (createErr) {
          console.error("Profile create error:", createErr);
          // Still set a local profile so UI works
          setProfile({
            ...newProfile,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as Profile);
        } else if (created) {
          setProfile({ ...DEFAULT_PROFILE, ...created } as Profile);
        }
      }
    } catch (err) {
      console.error("Profile fetch failed:", err);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user.id, user.email || "");
  }, [user, fetchProfile]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        fetchProfile(s.user.id, s.user.email || "");
      }
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, s) => {
        setSession(s);
        setUser(s?.user ?? null);
        if (s?.user) {
          fetchProfile(s.user.id, s.user.email || "");
        } else {
          setProfile(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const signIn = async (email: string, password: string) => {
    if (!supabase) return { error: "Supabase not configured" };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    if (!supabase) return { error: "Supabase not configured" };
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!supabase || !user) return { error: "Not authenticated" };
    const { error } = await supabase
      .from("user_profiles")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", user.id);
    if (!error) await refreshProfile();
    return { error: error?.message ?? null };
  };

  const uploadAvatar = async (file: File) => {
    if (!supabase || !user) return { url: null, error: "Not authenticated" };

    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      return { url: null, error: "Invalid file type. Use PNG, JPG, or WebP." };
    }
    if (file.size > 5 * 1024 * 1024) {
      return { url: null, error: "File too large. Maximum 5MB." };
    }

    const ext = file.name.split(".").pop() || "jpg";
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from("profile-avatars")
      .upload(path, file, { upsert: true });

    if (uploadErr) return { url: null, error: uploadErr.message };

    const { data: { publicUrl } } = supabase.storage
      .from("profile-avatars")
      .getPublicUrl(path);

    // Save to profile
    await updateProfile({ avatar_url: publicUrl });

    return { url: publicUrl, error: null };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        signIn,
        signUp,
        signOut,
        refreshProfile,
        updateProfile,
        uploadAvatar,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
