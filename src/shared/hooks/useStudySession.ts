import { useEffect, useRef, useCallback, useState } from 'react';
import { useAuth } from '@shared/contexts/AuthContext';
import { API_BASE_URL } from '@shared/lib/config';

interface StudySessionState {
  sessionId: number | null;
  activeSeconds: number;
  status: 'idle' | 'active' | 'paused' | 'completed';
  progressPercent: number;
}

interface UseStudySessionOptions {
  noteId: number;
  autoStart?: boolean;
  heartbeatInterval?: number;
  inactivityTimeout?: number;
  onProgressUpdate?: (seconds: number) => void;
}

const TOKEN_KEY = 'ofijan_token';

function getToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.token ?? parsed?.token ?? null;
  } catch {
    return null;
  }
}

async function apiCall(
  path: string,
  method: string = 'GET',
  body?: Record<string, unknown>
): Promise<any> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = path.startsWith('http') ? path : `${API_BASE_URL.replace(/\/api$/, '')}/${path}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  return res.json();
}

export function useStudySession({
  noteId,
  autoStart = true,
  heartbeatInterval = 30000,
  inactivityTimeout = 120000,
  onProgressUpdate,
}: UseStudySessionOptions) {
  const { user } = useAuth();
  const [state, setState] = useState<StudySessionState>({
    sessionId: null,
    activeSeconds: 0,
    status: 'idle',
    progressPercent: 0,
  });

  const sessionRef = useRef<number | null>(null);
  const heartbeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const startAttempted = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, []);

  const clearTimers = useCallback(() => {
    if (heartbeatTimer.current) {
      clearInterval(heartbeatTimer.current);
      heartbeatTimer.current = null;
    }
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
      inactivityTimer.current = null;
    }
  }, []);

  const sendHeartbeat = useCallback(async () => {
    if (!sessionRef.current) return;

    try {
      const res = await apiCall(
        `api/study-sessions/${sessionRef.current}/heartbeat`,
        'POST'
      );
      if (mountedRef.current && res?.data) {
        setState((prev) => ({
          ...prev,
          activeSeconds: res.data.active_seconds ?? prev.activeSeconds,
          status: res.data.status ?? prev.status,
        }));
        onProgressUpdate?.(res.data.active_seconds ?? 0);
      }
    } catch {
      // Heartbeat failure is non-fatal
    }
  }, [onProgressUpdate]);

  const pauseSession = useCallback(async () => {
    if (!sessionRef.current) return;

    try {
      await apiCall(`api/study-sessions/${sessionRef.current}/pause`, 'POST');
      if (mountedRef.current) {
        setState((prev) => ({ ...prev, status: 'paused' }));
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const endSession = useCallback(async () => {
    if (!sessionRef.current) return;

    clearTimers();

    try {
      await apiCall(`api/study-sessions/${sessionRef.current}/end`, 'POST');
      if (mountedRef.current) {
        setState((prev) => ({ ...prev, status: 'completed' }));
      }
      sessionRef.current = null;
    } catch {
      // Best-effort end
    }
  }, [clearTimers]);

  const startSession = useCallback(async () => {
    if (!user || !noteId || startAttempted.current) return;
    startAttempted.current = true;

    try {
      const res = await apiCall('api/study-sessions/start', 'POST', {
        session_type: 'note_viewed',
        study_material_id: noteId,
      });

      if (mountedRef.current && res?.data) {
        const sessionId = res.data.id;
        sessionRef.current = sessionId;

        setState({
          sessionId,
          activeSeconds: res.data.active_seconds ?? 0,
          status: 'active',
          progressPercent: res.data.progress_percent ?? 0,
        });

        heartbeatTimer.current = setInterval(() => {
          sendHeartbeat();
        }, heartbeatInterval);
      }
    } catch {
      startAttempted.current = false;
    }
  }, [user, noteId, heartbeatInterval, sendHeartbeat]);

  // Visibility change handler
  useEffect(() => {
    if (!autoStart || !user || !noteId) return;

    const handleVisibility = () => {
      if (document.hidden) {
        pauseSession();
      } else if (sessionRef.current) {
        sendHeartbeat();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [autoStart, user, noteId, pauseSession, sendHeartbeat]);

  // Inactivity timer
  useEffect(() => {
    if (!autoStart || !user || !noteId) return;

    const resetInactivity = () => {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
      if (sessionRef.current && state.status === 'active') {
        inactivityTimer.current = setTimeout(() => {
          pauseSession();
        }, inactivityTimeout);
      }
    };

    const events = ['mousemove', 'mousedown', 'keypress', 'scroll', 'touchstart'];
    events.forEach((e) => document.addEventListener(e, resetInactivity, { passive: true }));

    resetInactivity();

    return () => {
      events.forEach((e) => document.removeEventListener(e, resetInactivity));
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, [autoStart, user, noteId, inactivityTimeout, pauseSession, state.status]);

  // Auto-start
  useEffect(() => {
    if (autoStart && user && noteId && state.status === 'idle') {
      startSession();
    }
  }, [autoStart, user, noteId, state.status, startSession]);

  // End session on unmount
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (sessionRef.current) {
        const token = getToken();
        if (token) {
          navigator.sendBeacon(
            `${API_BASE_URL.replace(/\/api$/, '')}/api/study-sessions/${sessionRef.current}/end`,
            new Blob(
              [JSON.stringify({ progress_percent: state.progressPercent })],
              { type: 'application/json' }
            )
          );
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      endSession();
    };
  }, [endSession, state.progressPercent]);

  const updateProgress = useCallback(
    async (percent: number) => {
      if (!sessionRef.current) return;

      try {
        await apiCall(`api/study-sessions/${sessionRef.current}/progress`, 'POST', {
          progress_percent: percent,
        });
        if (mountedRef.current) {
          setState((prev) => ({ ...prev, progressPercent: percent }));
        }
      } catch {
        // Non-fatal
      }
    },
    []
  );

  return {
    ...state,
    startSession,
    endSession,
    updateProgress,
    isActive: state.status === 'active',
    isPaused: state.status === 'paused',
    formatTime: (seconds: number) => {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const s = seconds % 60;
      if (h > 0) return `${h}h ${m}m`;
      if (m > 0) return `${m}m ${s}s`;
      return `${s}s`;
    },
  };
}
