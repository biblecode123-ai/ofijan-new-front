"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";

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
  is_tutorial?: boolean;
  subscription_plan?: string;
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
  is_tutorial: boolean;
  subscription_plan?: string;
  avatar?: string;
  /** Department ID for dept-specific features like short notes */
  department_id?: number | string | null;
  /** University ID */
  university_id?: number | string | null;
  /** Nested relations (may be present on server user payload) */
  university?: { id?: number | string; name?: string } | null;
  department?: { id?: number | string; name?: string } | null;
  exam_category?: { id?: number | string; name?: string } | null;
  /** Whether the backend has confirmed the account's email address */
  email_verified?: boolean;
  /** False = social sign-up that never chose a password (lockout-protection flag) */
  has_password?: boolean;
  /** True = a Google identity is linked (alternative recovery method for the Telegram unlink guard) */
  google_linked?: boolean;
  /** Linked Telegram identity, when present (Phase D) */
  telegram?: import('../lib/apiTypes').TelegramIdentity | null;
  /** Contact details from GET /profile. `undefined` = the payload didn't
   *  carry the key (unknown); `null` = known to be empty. Used by the
   *  complete-your-profile reminder. */
  phone_number?: string | null;
  telegram_username?: string | null;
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
    is_tutorial: Boolean(raw.is_tutorial),
    subscription_plan: raw.subscription_plan ? String(raw.subscription_plan) : undefined,
    avatar: raw.avatar || undefined,
    department_id: (raw as any).department_id ?? null,
    university_id: (raw as any).university_id ?? null,
    university: (raw as any).university ?? null,
    department: (raw as any).department ?? null,
    exam_category: (raw as any).exam_category ?? null,
    // Telegram/email-verification fields (may be absent on older payloads)
    email_verified: (raw as any).email_verified,
    has_password: (raw as any).has_password,
    google_linked: (raw as any).google_linked,
    telegram: (raw as any).telegram ?? null,
    phone_number: optionalText(raw, "phone_number"),
    telegram_username: optionalText(raw, "telegram_username"),
  };
}

/** Keep "absent" (undefined) apart from "empty" (null) for optional text fields. */
function optionalText(raw: RawApiUser, key: string): string | null | undefined {
  if (!(key in raw)) return undefined;
  const value = raw[key];
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

// ─── Provider ───────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [bootstrapDone, setBootstrapDone] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Inactivity timeout settings (30 minutes)
  const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes in milliseconds

  // Track fullscreen state — real-exam mode runs fullscreen, so the inactivity
  // timer must stay paused while the student is actually sitting an exam.
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Exam pages run their own timers and can have long silent stretches of
  // reading — never auto-logout while the student is mid-exam.
  const isExamRoute = !!pathname?.startsWith('/student/exam/') || !!pathname?.startsWith('/exam/');
  const inactivityPaused = isExamRoute || isFullscreen;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Remove the persisted session + context user. Called ONLY on explicit auth
  // failures (HTTP 401) — never on network errors or transient server failures,
  // which must keep the cached session.
  const clearSession = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  }, []);

  // Hydrate from localStorage first (instant), then validate with the server lazily.
  const bootstrap = useCallback(async () => {
    // 1. Instant hydration from localStorage (avoids flash of logged-out UI)
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      const cached = localStorage.getItem("user");
      if (token && cached) {
        try {
          const parsed = JSON.parse(cached);
          setUser(normalizeUser(parsed));
          console.log("Auth: Initialized from cache");
        } catch {
          localStorage.removeItem("user");
        }
      } else if (cached || token) {
        // Stale auth state with no matching session is not a valid login state.
        // This prevents redirect loops caused by cached user data surviving a
        // logout or expired session without a fresh token.
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
      }
    }

    // 2. Deferred server validation — after idle so first paint stays fast
    const validate = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          console.log("Auth: No token found");
          return;
        }

        console.log("Auth: Validating token with server...");
        const res = await fetch("/api/auth/me", {
          credentials: "include",
          headers: { Authorization: `Bearer ${token}` },
        });

        // Explicit 401 → the token is expired or revoked. The session is
        // invalid — clear it. Do NOT clear on any other status or on a thrown
        // fetch error: transient server failures (e.g. 500) or being offline
        // must never destroy a valid session.
        if (res.status === 401) {
          console.log("Auth: Token invalid (401)");
          clearSession();
          return;
        }

        if (res.ok) {
          const data = await res.json();
          const rawUser = data.user ?? null;
          if (rawUser) {
            console.log("Auth: User validated successfully");
            const normalized = normalizeUser(rawUser);
            setUser(normalized);
            localStorage.setItem("user", JSON.stringify(normalized));
          }
          // A 200 without a user body keeps the cached session untouched.
        } else {
          console.log("Auth: Validation failed with status", res.status);
        }
      } catch (e) {
        console.error("Auth: Validation error", e);
        /* keep cached user on network errors */
      }
    };

    await validate();
    setIsLoading(false);
    setBootstrapDone(true);
  }, [clearSession]);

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

    // clearSession() removes token + user; also clear the remembered email
    // (a login-form convenience, not session state).
    clearSession();
    localStorage.removeItem("remembered_email");

    // Redirect to home using router.push for navigation
    router.push("/");
  }, [clearSession, router]);

  // Auto-logout on inactivity
  useEffect(() => {
    if (!user) return;

    // Never auto-logout mid-exam (exam routes / fullscreen real-exam mode)
    if (inactivityPaused) return;

    // Log the initiation of the inactivity timer
    console.log("Auth: Starting inactivity timer");
    
    let timeoutId: NodeJS.Timeout;

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        console.log("Auth: Inactivity timeout reached, logging out");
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
  }, [user, logout, inactivityPaused]);

  // ── refreshUser ───────────────────────────────────────────────────────
  const refreshUser = useCallback(async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await fetch("/api/auth/me", {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      // Explicit 401 → token expired/revoked. Same policy as bootstrap:
      // only a hard 401 clears the session.
      if (res.status === 401) {
        clearSession();
        return;
      }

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
      // Silently fail — keep cached session on network errors
    }
  }, [clearSession]);

  const isAuthenticated = bootstrapDone && !!user && !!(typeof window !== "undefined" ? localStorage.getItem("token") : null);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading: !bootstrapDone,
        isLoggedIn: isAuthenticated,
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
