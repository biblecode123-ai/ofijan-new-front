// Backend API configuration
const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'https://ofijan.barakaagroplc.com';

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

export const initiateGoogleAuth = () => {
  // Get the current origin for callback URL
  const callbackUrl = `${window.location.origin}/auth/google/callback`;
  
  // Redirect to backend Google OAuth endpoint with callback URL
  const authUrl = `${BACKEND_URL}/api/auth/google?callback_url=${encodeURIComponent(callbackUrl)}`;
  
  // Check if backend is accessible
  return fetch(`${BACKEND_URL}/api/health`, { method: 'GET' })
    .then(response => {
      if (!response.ok) {
        throw new Error('Backend server is not responding');
      }
      
      // Open in popup for better UX
      const width = 500;
      const height = 600;
      const left = (window.screen.width - width) / 2;
      const top = (window.screen.height - height) / 2;
      
      const popup = window.open(
        authUrl,
        'google-auth',
        `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
      );
      
      if (!popup) {
        throw new Error('Popup blocked. Please allow popups for this site.');
      }
      
      return new Promise<GoogleAuthResponse>((resolve, reject) => {
        const messageHandler = (event: MessageEvent) => {
          if (event.origin !== window.location.origin) return;
          
          if (event.data.type === 'GOOGLE_AUTH_SUCCESS') {
            cleanup();
            resolve(event.data.response);
          } else if (event.data.type === 'GOOGLE_AUTH_ERROR') {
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
            reject(new Error('Authentication cancelled'));
          }
        }, 1000);
        
        window.addEventListener('message', messageHandler);
      });
    })
    .catch(error => {
      console.error('Backend connection error:', error);
      throw new Error('Unable to connect to the authentication server. Please try again later.');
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
    const response = await fetch(`${BACKEND_URL}/api/auth/google/unlink`, {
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
    console.error('Unlink Google account error:', error);
    throw error;
  }
};

export const checkGoogleLink = async (googleEmail: string, token: string) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/auth/google/check`, {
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
    console.error('Check Google link error:', error);
    throw error;
  }
};
