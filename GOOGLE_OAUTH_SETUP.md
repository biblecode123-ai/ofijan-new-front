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
# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:8000

# Application Configuration
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

### Frontend Callback URL
The frontend callback page handles the OAuth response:
- `http://localhost:3000/auth/google/callback`

## 3. Backend Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Go to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth 2.0 Client IDs**
5. Select **Web application** as the application type
6. Configure the following:
   - **Name**: Ofijan Backend API
   - **Authorized redirect URIs**: `http://localhost:8000/auth/google/callback`
   - For production, use your actual backend domain:
     - `https://your-backend-domain.com/auth/google/callback`

7. Add the credentials to your backend `.env` file:
   ```env
   # Laravel Socialite Google OAuth
   GOOGLE_CLIENT_ID=your-google-client-id-here
   GOOGLE_CLIENT_SECRET=your-google-client-secret-here
   GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback
   ```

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
2. **Popup opens** with backend Google OAuth endpoint (`/auth/google`)
3. **Laravel Socialite redirects** to Google OAuth consent screen
4. **User authenticates** with Google account
5. **Google redirects** to backend callback (`/auth/google/callback`)
6. **Backend processes** OAuth response using Socialite
7. **User authentication/registration** logic executes:
   - Checks if Google ID exists in database
   - Links to existing user if email matches
   - Creates new user if first-time authentication
   - Generates JWT token
8. **Backend redirects** to frontend callback with user data and token
9. **Frontend stores** token and user data in localStorage
10. **User redirected** to dashboard automatically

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
   GOOGLE_CLIENT_ID=production-google-client-id
   GOOGLE_CLIENT_SECRET=production-google-client-secret
   GOOGLE_REDIRECT_URI=https://your-backend-domain.com/auth/google/callback
   ```
2. Add production domain to Google OAuth console
3. Ensure HTTPS is enabled (required for OAuth)
4. Test backend OAuth endpoints

### Frontend Deployment
1. Update `.env.local` with production backend URL:
   ```env
   NEXT_PUBLIC_API_URL=https://your-backend-domain.com
   NEXT_PUBLIC_BASE_URL=https://your-frontend-domain.com
   ```
2. Add frontend callback URL to Google OAuth console:
   - `https://your-frontend-domain.com/auth/google/callback`
3. Test complete authentication flow in production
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

#### "Invalid authentication response" Error
- Verify backend Google OAuth configuration
- Check redirect URI in Google Console
- Ensure backend and frontend URLs match

#### Token Not Stored
- Check localStorage availability
- Verify callback URL parameters
- Ensure backend returns proper JSON response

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
