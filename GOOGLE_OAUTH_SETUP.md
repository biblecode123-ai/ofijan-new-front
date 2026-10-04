# Google OAuth Setup Instructions

## 1. Backend Configuration (Laravel)

The backend uses Laravel Socialite for Google OAuth. The following endpoints are available:

### Public Endpoints
- `GET /auth/google` - Redirect to Google OAuth
- `GET /auth/google/callback` - Handle Google callback

### Authenticated Endpoints
- `GET /auth/google/link` - Link Google account to existing user
- `GET /auth/google/link/callback` - Handle link callback
- `POST /auth/google/unlink` - Unlink Google account
- `POST /auth/google/check` - Check if Google account can be linked

## 2. Frontend Configuration

### Backend URL Configuration
Add the following to your `.env.local` file:

```env
# Backend API URL — origin + /api is accepted; src/shared/lib/config.ts
# normalises it, so "https://host" and "https://host/api" behave identically.
NEXT_PUBLIC_API_URL=https://2019api.ofijan.com/api
```

### Where Google Actually Redirects Back To
Google redirects to the **backend** callback, never to the frontend. The backend
then redirects the popup to `<FRONTEND_URL>/auth/success?token=…`, which posts the
token to the opener window via `postMessage`.

So the frontend does **not** need an entry in Google's *Authorized redirect URIs*.
The frontend pages involved are `/auth/success` (the real landing page) and
`/auth/google/callback` (legacy, unused).

## 3. Backend Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Go to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth 2.0 Client IDs**
5. Select **Web application** as the application type
6. Configure the following:
   - **Name**: Ofijan Backend API
   - **Authorized redirect URIs** — must match `GOOGLE_REDIRECT_URI` *exactly*
     (scheme, host, path, and **no trailing slash**). Google compares these as
     literal strings; anything else fails with `Error 400: redirect_uri_mismatch`.

     | Environment | Authorized redirect URI |
     | --- | --- |
     | Local | `http://127.0.0.1:8000/api/v1/auth/google/callback` |
     | Production | `https://2019api.ofijan.com/api/v1/auth/google/callback` |

     Note the `/api/v1` prefix. The legacy `/auth/google/callback` form does
     **not** satisfy the request the app actually sends.

7. Add the credentials to your backend `.env` file:
   ```env
   # Laravel Socialite Google OAuth
   GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   GOOGLE_REDIRECT_URI=https://2019api.ofijan.com/api/v1/auth/google/callback
   ```

   `GOOGLE_CLIENT_SECRET` is required. If it is missing the authorize step
   succeeds and the flow then fails at the code exchange with `Error 400:
   invalid_client`. Run `php artisan config:clear` after editing `.env`.

## 4. Features Implemented

### Login Page
- ✅ Google OAuth button with loading state
- ✅ Popup-based authentication using backend endpoints
- ✅ Automatic token storage and user data management
- ✅ Error handling and user feedback

### Register Page  
- ✅ Google OAuth button with loading state
- ✅ Automatic account creation for new users via backend
- ✅ Seamless integration with existing registration flow
- ✅ Automatic user role assignment (student)

### Backend Integration (Laravel Socialite)
- ✅ Google OAuth redirect and callback handling
- ✅ User authentication and registration
- ✅ JWT token generation and management
- ✅ Account linking for existing users
- ✅ Email conflict detection and handling
- ✅ Activity logging for Google authentication
- ✅ Account unlinking functionality

## 5. How It Works

### Authentication Flow
1. **User clicks "Continue with Google"** on login/register page
2. The frontend requests the authorize URL from `GET {NEXT_PUBLIC_API_URL}/v1/auth/google`
3. The frontend opens that Google URL in a popup
4. **User authenticates** with their Google account
5. **Google redirects to the backend callback** `{BACKEND}/api/v1/auth/google/callback`
6. **Backend** exchanges the code and redirects the popup to `{FRONTEND_URL}/auth/success?token=…`
7. `/auth/success` posts `{ type: 'GOOGLE_AUTH_SUCCESS', token }` to the opener
8. The opener stores the token, loads `/api/v1/profile`, and routes to the dashboard

### Account Linking Flow
- Existing users can link Google accounts via `/auth/google/link`
- Email conflicts are detected and handled appropriately
- Users can unlink Google accounts if they have a password set

## 6. Security Features

### Backend Security
- Laravel Socialite handles OAuth token exchange securely
- JWT tokens are generated with proper expiration
- User data validation and sanitization
- Activity logging for all Google authentication events
- Email conflict detection prevents account hijacking

### Frontend Security
- Popup-based authentication prevents page navigation issues
- Token storage in localStorage (consider HttpOnly cookies for production)
- Origin validation for popup message communication
- Automatic popup closure prevents token leakage

## 7. Testing

### Prerequisites
1. **Backend Setup**:
   - Configure Laravel `.env` with Google OAuth credentials
   - Ensure Laravel Socialite is installed
   - Run backend server: `php artisan serve`

2. **Frontend Setup**:
   - Configure `.env.local` with backend URL
   - Run frontend server: `npm run dev`

### Testing Steps
1. Navigate to `/login` or `/register`
2. Click "Continue with Google"
3. Authenticate with your Google account in popup
4. Verify successful authentication and redirect to dashboard
5. Check localStorage for token and user data
6. Test account linking by logging in with email first, then linking Google
7. Test error scenarios (popup blocked, authentication cancelled)

## 8. Production Deployment

### Backend Deployment
1. Update Laravel `.env` with production Google OAuth settings:
   ```env
   GOOGLE_CLIENT_ID=production-google-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=production-google-client-secret
   GOOGLE_REDIRECT_URI=https://2019api.ofijan.com/api/v1/auth/google/callback
   ```
2. Add `https://2019api.ofijan.com/api/v1/auth/google/callback` to the OAuth
   client's **Authorized redirect URIs** — the exact same string
3. Ensure HTTPS is enabled (required for OAuth)
4. Run `php artisan config:clear && php artisan config:cache`
5. Test backend OAuth endpoints

### Frontend Deployment
1. Set the backend API URL:
   ```env
   NEXT_PUBLIC_API_URL=https://2019api.ofijan.com/api
   ```
2. Set `FRONTEND_URL` in the **backend** `.env` to this app's public origin.
   The backend uses it to build the `/auth/success` and `/login?error=…`
   redirects. If it points at a different deployment, the popup lands on the
   wrong origin and the `postMessage` origin check in the opener drops the token.
3. Test the complete authentication flow in production
4. Consider implementing HttpOnly cookies for token storage

### CORS Configuration
Ensure your backend CORS configuration allows:
- Frontend domain
- Popup communication
- Proper headers for authentication

## 9. Troubleshooting

### Common Issues

#### "Popup blocked" Error
- Ensure popups are allowed for your domain
- Check browser popup blocker settings
- Consider fallback to redirect-based flow

#### "Access blocked: This app's request is invalid" — `Error 400: redirect_uri_mismatch`
Google shows this when the `redirect_uri` the backend sends is not registered.
The app-level request is rejected for **every** account, so it is not a
permissions problem.

1. Read the URI the app actually sends:
   ```bash
   curl -s https://2019api.ofijan.com/api/v1/auth/google | grep -o 'redirect_uri=[^&]*'
   ```
2. Copy the decoded value and add it verbatim to the OAuth client's
   **Authorized redirect URIs**. Compare against `GOOGLE_REDIRECT_URI` in the
   backend `.env` — trailing slashes and a missing `/api/v1` prefix are the usual cause.
3. This is fixed in the Google Cloud Console, not in this repository.

#### "Error 400: invalid_client"
`GOOGLE_CLIENT_SECRET` is missing or wrong in the backend `.env`. The authorize
step succeeds and the code exchange then fails. Verify the key is present, then
run `php artisan config:clear`.

#### "Token Not Stored"
- Confirm the popup reached `{FRONTEND_URL}/auth/success`. If it landed on
  `/login?error=…`, the backend `FRONTEND_URL` is wrong.
- The opener ignores messages whose `event.origin` differs from its own, so a
  `FRONTEND_URL` pointing at another deployment drops the token silently.
- `/auth/success` posts `{ type: 'GOOGLE_AUTH_SUCCESS', token }`; the opener
  reads `event.data.token`. It does **not** send the user object — the profile is
  loaded separately from `/api/v1/profile`.

#### Account Conflict Errors
- User may have existing account with same email
- Implement account recovery flow
- Allow manual account linking

### Debug Steps
1. Check browser console for JavaScript errors
2. Verify backend logs for OAuth errors
3. Test Google OAuth endpoints directly
4. Check network requests in browser dev tools
5. Verify environment variables are loaded correctly
