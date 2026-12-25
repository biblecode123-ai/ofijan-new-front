import { BACKEND_URL } from '@shared/lib/config';

export interface GoogleUser {
  id: string;
  email: string;
  name: string;
  role: string;
  is_premium: boolean;
  avatar?: string;
}

export interface GoogleAuthResponse {
  message: string;
  user: GoogleUser;
  token: string;
}

/**
 * Result of the web Google flow. The backend callback redirects the popup to
 * `/auth/success?token=…`, and that page posts `{ type, token }` — it does not
 * send the user object, so callers must load the profile with the token.
 */
export interface GoogleAuthTokenResult {
  token: string;
}

/**
 * Ask the backend for the Google authorize URL and run the OAuth flow in a
 * popup window.
 *
 * The endpoint is the v1 route the rest of the app uses. The legacy
 * `/api/auth/google` route ignores a `callback_url` query param, so passing one
 * silently did nothing while sending users through an unregistered redirect URI.
 */
export const initiateGoogleAuth = async (): Promise<GoogleAuthTokenResult> => {
  let googleAuthUrl: string;

  try {
    // Same-origin proxy: a direct backend fetch is blocked by CORS from any
    // origin outside the backend's whitelist (only ofijan.com / localhost:3000).
    // Must be the v1 route — the legacy /api/auth/google ignores callback
    // config and sends users through an unregistered redirect URI.
    // Preserve the first-party acquisition context across the popup OAuth
    // redirect. The backend stores it server-side behind an opaque state token.
    const acquisition = new URLSearchParams();
    const pageParams = new URLSearchParams(window.location.search);
    try {
      const referralCode =
        localStorage.getItem('ofijan_referral_code') ||
        pageParams.get('referral_code') ||
        pageParams.get('ref');
      let visitorId = localStorage.getItem('ofijan_visitor_id');
      if (!visitorId && typeof crypto !== 'undefined' && crypto.randomUUID) {
        visitorId = crypto.randomUUID();
        localStorage.setItem('ofijan_visitor_id', visitorId);
      }
      if (referralCode) acquisition.set('referral_code', referralCode.slice(0, 100));
      if (visitorId) acquisition.set('visitor_id', visitorId);
    } catch {
      // Authentication must still work when browser storage is unavailable.
    }
    const query = acquisition.toString();
    const authEndpoint = query ? `/api/v1/auth/google?${query}` : '/api/v1/auth/google';
    const res = await fetch(authEndpoint, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    const data = await res.json();

    if (!res.ok || !data?.data?.url) {
      throw new Error(data?.message || 'Failed to initialize Google login.');
    }
    googleAuthUrl = data.data.url;

    // A blank client_id means GOOGLE_CLIENT_ID is unset on the backend and
    // Google would reject the request with "Missing required parameter".
    let parsed: URL;
    try {
      parsed = new URL(googleAuthUrl);
    } catch {
      throw new Error('Google sign-in returned an invalid URL. Please try again later.');
    }
    if (!parsed.searchParams.get('client_id')) {
      throw new Error(
        'Google sign-in is not configured yet. The server is missing its Google Client ID — please contact the site administrator.'
      );
    }
  } catch (err) {
    // Preserve the real reason (network vs. misconfiguration) instead of
    // flattening everything into one opaque message.
    throw err instanceof Error ? err : new Error('Unable to reach the authentication server.');
  }

  const width = 500;
  const height = 600;
  const left = (window.screen.width - width) / 2;
  const top = (window.screen.height - height) / 2;

  const popup = window.open(
    googleAuthUrl,
    'google-auth',
    `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
  );

  if (!popup) {
    throw new Error('Popup blocked. Please allow popups for this site.');
  }

  return new Promise<GoogleAuthTokenResult>((resolve, reject) => {
    let checkClosed: ReturnType<typeof setInterval>;

    const cleanup = () => {
      window.removeEventListener('message', messageHandler);
      clearInterval(checkClosed);
      if (popup && !popup.closed) popup.close();
    };

    const messageHandler = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;

      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
        const token = event.data.token;
        cleanup();
        if (!token) {
          reject(new Error('Google authentication returned no token.'));
          return;
        }
        try {
          localStorage.removeItem('ofijan_referral_code');
          localStorage.removeItem('ofijan_visitor_id');
        } catch {
          // Authentication success must not depend on browser storage.
        }
        resolve({ token });
      } else if (event.data?.type === 'GOOGLE_AUTH_ERROR') {
        cleanup();
        reject(new Error(event.data.error || 'Google authentication failed'));
      }
    };

    window.addEventListener('message', messageHandler);

    checkClosed = setInterval(() => {
      if (popup.closed) {
        cleanup();
        reject(new Error('Authentication cancelled'));
      }
    }, 1000);
  });
};

export const linkGoogleAccount = () => {
  // Redirect to backend Google account linking endpoint
  const authUrl = `${BACKEND_URL}/api/auth/google/link`;
  
  // Open in popup
  const width = 500;
  const height = 600;
  const left = (window.screen.width - width) / 2;
  const top = (window.screen.height - height) / 2;
  
  const popup = window.open(
    authUrl,
    'google-link',
    `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
  );
  
  return new Promise<GoogleAuthResponse>((resolve, reject) => {
    if (!popup) {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }
    
    const messageHandler = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      
      if (event.data.type === 'GOOGLE_LINK_SUCCESS') {
        cleanup();
        resolve(event.data.response);
      } else if (event.data.type === 'GOOGLE_LINK_ERROR') {
        cleanup();
        reject(new Error(event.data.error));
      }
    };
    
    const cleanup = () => {
      window.removeEventListener('message', messageHandler);
      if (popup && !popup.closed) {
        popup.close();
      }
    };
    
    // Check if popup was closed manually
    const checkClosed = setInterval(() => {
      if (popup?.closed) {
        cleanup();
        clearInterval(checkClosed);
        reject(new Error('Linking cancelled'));
      }
    }, 1000);
    
    window.addEventListener('message', messageHandler);
  });
};

export const unlinkGoogleAccount = async (token: string) => {
  try {
    // Same-origin proxy (/api/auth/google/unlink → backend) — direct backend
    // fetches are CORS-blocked from origins other than http://localhost:3000.
    const response = await fetch(`/api/auth/google/unlink`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to unlink Google account');
    }
    
    return await response.json();
  } catch (error) {
    throw error;
  }
};

export const checkGoogleLink = async (googleEmail: string, token: string) => {
  try {
    const response = await fetch(`/api/auth/google/check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ google_email: googleEmail }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to check Google link');
    }
    
    return await response.json();
  } catch (error) {
    throw error;
  }
};
