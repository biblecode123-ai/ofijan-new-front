"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { useRouter } from "next/navigation";

// ─── Types ──────────────────────────────────────────────────────────────────

/** The role as returned by the backend – can be a full object or a plain string */
interface RoleObject {
  id: number;
  name: string;
  slug: string;
  description?: string;
}

/** Raw user shape from the API (role may be object or string) */
interface RawApiUser {
  id: number | string;
  name: string;
  email: string;
  role: RoleObject | string;
  is_premium?: boolean;
  avatar?: string;
  [key: string]: unknown;
}

/** Normalised user stored in context & localStorage */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  /** Always a lowercase slug, e.g. "student", "admin", "encoder" */
  role: string;
  is_premium: boolean;
  avatar?: string;
}

interface AuthContextValue {
  /** The currently authenticated user, or `null` while loading / logged-out */
  user: AuthUser | null;
  /** `true` while the initial session check is in flight */
  isLoading: boolean;
  /** Whether the user is authenticated */
  isLoggedIn: boolean;
  /** Call after a successful login API response to persist the session */
  login: (token: string, rawUser: RawApiUser) => void;
  /** Log the user out (clears cookie + localStorage, redirects to `/`) */
  logout: () => Promise<void>;
  /** Force a re-fetch of the session from the server */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Normalise whatever the backend sends into a clean AuthUser.
 * Handles `role` being either `{ slug: "student" }` or `"student"`.
 */
function normalizeUser(raw: RawApiUser): AuthUser {
  let roleSlug: string;
  if (typeof raw.role === "object" && raw.role !== null) {
    roleSlug = raw.role.slug || raw.role.name || "student";
  } else {
    roleSlug = String(raw.role || "student");
  }

  return {
    id: String(raw.id),
    name: raw.name,
    email: raw.email,
    role: roleSlug.toLowerCase(),
    is_premium: Boolean(raw.is_premium),
    avatar: raw.avatar || undefined,
  };
}

// ─── Provider ───────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();

  // Inactivity timeout settings (5 minutes)
  const INACTIVITY_TIMEOUT = 5 * 60 * 1000; // 5 minutes in milliseconds

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Hydrate from localStorage first (instant), then validate with the server lazily.
  const bootstrap = useCallback(async () => {
    // 1. Instant hydration from localStorage (avoids flash of logged-out UI)
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("user");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          setUser(normalizeUser(parsed));
        } catch {
          localStorage.removeItem("user");
        }
      }
    }

    setIsLoading(false);

    // 2. Deferred server validation — after idle so first paint stays fast
    const validate = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        const res = await fetch("/api/auth/me", {
          credentials: "include",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          const rawUser = data.user ?? null;
          if (rawUser) {
            const normalized = normalizeUser(rawUser);
            setUser(normalized);
            localStorage.setItem("user", JSON.stringify(normalized));
          } else {
            // Keep cached user if server validation fails but we have a token
            const hasCachedUser = !!localStorage.getItem("user");
            if (!hasCachedUser) {
              setUser(null);
              localStorage.removeItem("user");
              localStorage.removeItem("token");
            }
          }
        } else {
          // Keep cached user if server validation fails but we have a token
          const hasCachedUser = !!localStorage.getItem("user");
          if (!hasCachedUser) {
            setUser(null);
            localStorage.removeItem("user");
            localStorage.removeItem("token");
          }
        }
      } catch {
        /* keep cached user on network errors */
      }
    };

    if (typeof requestIdleCallback !== "undefined") {
      requestIdleCallback(() => {
        void validate();
      });
    } else {
      setTimeout(() => {
        void validate();
      }, 1500);
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      bootstrap();
    }
  }, [bootstrap, isMounted]);

  // ── login ─────────────────────────────────────────────────────────────
  const login = useCallback(
    (token: string, rawUser: RawApiUser) => {
      const normalized = normalizeUser(rawUser);

      // Persist to localStorage
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(normalized));

      // Update context (page handles its own navigation)
      setUser(normalized);
    },
    [],
  );

  // ── logout ────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // Best-effort – still clear local state
    }

    // Clear local storage
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("remembered_email");

    setUser(null);

    // Redirect to home using router.push for navigation
    router.push("/");
  }, [router]);

  // Auto-logout on inactivity (30 minutes)
  useEffect(() => {
    if (!user) return;

    let timeoutId: NodeJS.Timeout;

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        logout();
      }, INACTIVITY_TIMEOUT);
    };

    // Activity events to track
    const activityEvents = [
      'mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'
    ];

    // Add event listeners
    activityEvents.forEach(event => {
      window.addEventListener(event, resetTimer);
    });

    // Initial timer start
    resetTimer();

    // Cleanup
    return () => {
      clearTimeout(timeoutId);
      activityEvents.forEach(event => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [user, logout]);

  // ── refreshUser ───────────────────────────────────────────────────────
  const refreshUser = useCallback(async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await fetch("/api/auth/me", {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        const rawUser = data.user ?? null;
        if (rawUser) {
          const normalized = normalizeUser(rawUser);
          setUser(normalized);
          localStorage.setItem("user", JSON.stringify(normalized));
        }
      }
    } catch {
      // Silently fail
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isLoggedIn: !!user,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ───────────────────────────────────────────────────────────────────
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    // Return a safe default instead of throwing to prevent crashes
    return {
      user: null,
      isLoading: false,
      isLoggedIn: false,
      login: () => {},
      logout: async () => {},
      refreshUser: async () => {},
    };
  }
  return ctx;
}
