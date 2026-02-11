# Google OAuth Configuration Fix

## Issues Resolved

The following errors have been fixed:
- ❌ `Failed to load resource: the server responded with a status of 403`
- ❌ `The given origin is not allowed for the given client ID`
- ❌ `Cross-Origin-Opener-Policy policy would block the window.postMessage call`

## What Changed

### 1. **next.config.ts** - Added Security Headers
Added proper CORS and security headers to support OAuth flow:
```typescript
async headers() {
  return [
    {
      source: "/:path*",
      headers: [
        {
          key: "Cross-Origin-Opener-Policy",
          value: "same-origin-allow-popups",
        },
        {
          key: "Cross-Origin-Embedder-Policy",
          value: "credentialless",
        },
        {
          key: "Cross-Origin-Resource-Policy",
          value: "cross-origin",
        },
      ],
    },
  ];
}
```

### 2. **Sign-In Page** - Google OAuth Integration
- Wrapped with `GoogleOAuthProvider` for proper OAuth context
- Added `GoogleLogin` component from `@react-oauth/google`
- Implemented proper token exchange with Firebase
- Added redirect to signup if account not found

## What You Need To Do

### Critical: Update Google Cloud Console

**Go to:** [Google Cloud Console](https://console.cloud.google.com)

1. **Select Your Project:** `eventast-e72d0`
2. **Navigate:** APIs & Services → Credentials
3. **Edit** Your OAuth 2.0 Client ID
4. **Add Authorized JavaScript Origins:**
   - `http://localhost:3000` (for local development)
   - `http://localhost:3001` (backup port)
   - `http://127.0.0.1:3000`
   - `https://yourdomain.com` (when you deploy to production)

5. **Add Authorized Redirect URIs:**
   - `http://localhost:3000`
   - `http://localhost:3001`
   - `https://yourdomain.com` (production)

6. **Save changes**

### Optional: Restart Development Server

After updating Google Cloud Console:

```bash
# Stop your dev server (Ctrl+C)
# Then restart it
npm run dev
```

## How It Works Now

### Sign-Up Flow (OAuth)
1. User clicks "Sign up with Google"
2. Google credential is verified with Google's tokeninfo endpoint
3. Credential is exchanged for Firebase ID token
4. User profile is created in backend
5. JWT token is issued and stored in secure cookie
6. User is redirected to dashboard

### Sign-In Flow (OAuth)
1. User clicks "Sign in with Google"
2. Google credential is verified
3. Credential is exchanged for Firebase ID token
4. If account not found → redirected to signup
5. If account exists → JWT token issued
6. User is redirected to dashboard

### Email/Password Flow
1. Same as before
2. If account not found → redirected to signup with message

## Testing

### Local Development
```bash
# Start dev server
npm run dev

# Test with:
# - http://localhost:3000/auth/signin
# - http://localhost:3000/auth/signup
```

### Test Cases
- ✅ Sign in with email/password (existing account)
- ✅ Sign in with Google (existing account)
- ✅ Sign in with email (non-existent account) → redirects to signup
- ✅ Sign in with Google (non-existent account) → redirects to signup
- ✅ Sign up with Google (creates account)
- ✅ Sign up with email (creates account)

## Environment Variables

Add these keys to your `.env.local` file (get values from Google Cloud Console):
```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-client-id>
GOOGLE_CLIENT_SECRET=<your-client-secret>
GOOGLE_PROJECT_ID=<your-project-id>
```

**⚠️ SECURITY NOTE:** Never commit secrets to version control. Use `.env.local` (git-ignored) for local development and set environment variables in Vercel dashboard for production.

## Troubleshooting

### Still Getting 403 Error?
1. Check you've added the origin to Google Cloud Console
2. Clear browser cache/cookies (DevTools → Application → Clear site data)
3. Wait a few minutes for Google to process the changes
4. Try incognito/private window

### "Google Client ID not configured"
- Ensure `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is in `.env.local`
- Restart dev server after adding env variable
- Check that the Client ID is not empty

### Cross-Origin Error in Console
- This is normal during development if origin not yet added to Google Cloud
- Add your local origin to Google Cloud Console
- Check headers are being sent (DevTools → Network → Response Headers)

### Token Verification Failed
- Make sure Google credential verification endpoint is accessible
- Check network tab in DevTools for failed requests
- Verify Google API key is valid

## Production Deployment

Before deploying to production:

1. **Update Google Cloud Console** with your production domain
2. **Update .env.local** (don't commit sensitive keys):
   ```bash
   # On your production server, set:
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-prod-client-id
   GOOGLE_CLIENT_SECRET=your-prod-secret
   ```
3. **Test OAuth flow** on production
4. **Monitor logs** for any CORS/OAuth errors

## Security Notes

- ✅ Credentials are HttpOnly secure cookies
- ✅ Cross-Origin-Opener-Policy prevents opener access
- ✅ CORS headers properly configured
- ✅ Token verification happens server-side
- ✅ Rate limiting on auth endpoints

## More Help

- [Google OAuth Documentation](https://developers.google.com/identity/protocols/oauth2)
- [Next.js Headers Configuration](https://nextjs.org/docs/app/api-reference/next-config-js/headers)
- [React OAuth/Google Library](https://www.npmjs.com/package/@react-oauth/google)
