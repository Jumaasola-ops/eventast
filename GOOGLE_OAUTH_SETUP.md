# Final Setup Guide - Google OAuth Configuration

## Step 1: Get Google OAuth Credentials

### 1A. Create/Access Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click on project dropdown at the top
3. Click "NEW PROJECT"
4. Name it "EventAST" or similar
5. Click "CREATE"
6. Wait for project to be created

### 1B. Enable Google+ API
1. In Google Cloud Console, go to "APIs & Services" > "Library"
2. Search for "Google+ API"
3. Click on it
4. Click "ENABLE"

### 1C. Create OAuth 2.0 Credentials
1. Go to "APIs & Services" > "Credentials"
2. Click "CREATE CREDENTIALS" > "OAuth 2.0 Client ID"
3. Select "Web Application"
4. Name it "EventAST Web Client"
5. Under "Authorized JavaScript origins", add:
   - `http://localhost:3000`
   - `http://127.0.0.1:3000`
   - `https://yourdomain.com` (replace with your domain for production)
6. Under "Authorized redirect URIs", add:
   - `http://localhost:3000`
   - `http://127.0.0.1:3000`
   - `https://yourdomain.com` (replace with your domain for production)
7. Click "CREATE"
8. **Copy the "Client ID"** (you'll need this next)

---

## Step 2: Add Google Client ID to .env.local

### 2A. Open .env.local
```bash
cd C:\Users\HP\event_ast
```

### 2B. Edit .env.local
Add this line:
```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=YOUR_CLIENT_ID_HERE
```

Replace `YOUR_CLIENT_ID_HERE` with the Client ID you copied from Google Cloud Console.

Example:
```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=123456789012-abcdefghijklmnopqrstuvwxyz.apps.googleusercontent.com
```

### 2C. Restart Dev Server
```bash
# Stop current dev server (Ctrl+C)
# Then restart:
npm run dev
```

---

## Step 3: Test Google OAuth

### 3A. Test on Signin Page
1. Open `http://localhost:3000/sign-in`
2. Look for "Continue with Google" button
3. Button should be **enabled** (not grayed out)
4. Click it
5. You should see Google popup or redirect to Google login
6. After authenticating with Google, you should:
   - See success message
   - Get redirected to `/dashboard`
   - Have an `auth_token` cookie set

### 3B. Test on Signup Page
1. Open `http://localhost:3000/sign-up`
2. Look for "Continue with Google" button
3. Click it
4. After Google auth:
   - User should be created in Firebase
   - User profile created in Firestore
   - Redirected to `/dashboard`

### 3C. Verify Cookie
1. Open DevTools (F12)
2. Go to "Application" tab
3. Click "Cookies" > `http://localhost:3000`
4. Look for `auth_token` cookie
5. Should be **HttpOnly** and **Secure** (in production)

---

## Step 4: Test Route Protection

### 4A. Test Middleware Protection
1. Open new browser tab
2. Go to `http://localhost:3000/dashboard`
3. **Before signin:** Should redirect to `/auth`
4. Sign in with email/password or Google
5. Now `/dashboard` should load
6. Refresh page - should stay authenticated (cookie persists)

### 4B. Test Logout
1. In dashboard, look for logout button
2. Click it
3. `auth_token` cookie should be deleted
4. Should redirect to `/auth`
5. Trying to access `/dashboard` again should redirect to `/auth`

---

## Step 5: Verify Everything Works

### Email/Password Authentication
```bash
✅ Test Steps:
1. Go to /auth/signin
2. Enter test email and password (from Firebase)
3. Click "Sign In"
4. Should see success message
5. Redirected to /dashboard
6. auth_token cookie should exist
7. Refresh page - still authenticated
```

### Google OAuth
```bash
✅ Test Steps:
1. Go to /sign-in or /sign-up
2. Click "Continue with Google"
3. Google popup appears
4. Authenticate with your Google account
5. Should redirect to /dashboard
6. auth_token cookie should exist
7. User should be in Firestore (/users collection)
```

### Route Protection
```bash
✅ Test Steps:
1. Open /dashboard WITHOUT signing in first
2. Should redirect to /auth (server-side)
3. Sign in
4. Access /dashboard - should work
5. Logout
6. Try /dashboard again - should redirect to /auth
```

---

## Common Issues & Solutions

### Issue: Google Button Says "Missing Client ID"
**Cause:** `NEXT_PUBLIC_GOOGLE_CLIENT_ID` not set in `.env.local`  
**Solution:** 
1. Add it to `.env.local`
2. Restart dev server (`npm run dev`)
3. Hard refresh browser (Ctrl+Shift+R)

### Issue: Google OAuth Popup Doesn't Appear
**Cause:** Client ID not added to Google Cloud Console authorized origins  
**Solution:**
1. Go back to Google Cloud Console
2. Edit OAuth 2.0 credentials
3. Add `http://localhost:3000` to authorized origins
4. Save and restart dev server

### Issue: "Invalid Client ID" Error
**Cause:** Wrong Client ID copied or formatting error  
**Solution:**
1. Copy Client ID again from Google Cloud Console
2. Make sure it's the full ID (including `.apps.googleusercontent.com`)
3. Check `.env.local` for typos
4. Restart dev server

### Issue: Can't Access /dashboard After Signin
**Cause:** Middleware not recognizing auth_token cookie  
**Solution:**
1. Check browser cookies (DevTools > Application > Cookies)
2. `auth_token` should exist and not be expired
3. Check browser console for errors
4. Restart dev server
5. Clear browser cookies and try again

---

## Production Deployment

### For Production, Update:

1. **Google Cloud Console:**
   ```
   Authorized JavaScript origins:
   - https://yourdomain.com
   - https://www.yourdomain.com
   
   Authorized redirect URIs:
   - https://yourdomain.com
   - https://www.yourdomain.com
   ```

2. **.env.production:**
   ```
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_production_client_id
   JWT_SECRET=your_production_jwt_secret
   FIREBASE_ADMIN_SDK_PRIVATE_KEY=your_production_key
   ```

3. **Middleware Settings:**
   - Change `secure: process.env.NODE_ENV === 'production'` in cookie settings
   - In production, cookies should be `secure: true`

4. **Rate Limiting:**
   - Consider upgrading from in-memory to Redis
   - Current in-memory store resets on server restart

---

## Verification Checklist

- [ ] Google Client ID added to `.env.local`
- [ ] Dev server restarted
- [ ] "Continue with Google" button is enabled (not grayed out)
- [ ] Google popup appears when clicking button
- [ ] After Google auth, redirected to `/dashboard`
- [ ] `auth_token` cookie exists
- [ ] Email/password signin still works
- [ ] Route protection works (unauthenticated users redirected)
- [ ] Logout works and clears cookies
- [ ] Can access `/dashboard` after signin
- [ ] Cannot access `/dashboard` after logout
- [ ] Page refresh keeps session (cookie persists)

---

## Support

If you encounter issues:
1. Check browser console for errors (F12)
2. Check DevTools Network tab for API responses
3. Verify `.env.local` has the Client ID
4. Verify Google Cloud Console has correct origins/URIs
5. Try clearing browser cookies and cache
6. Restart dev server (`npm run dev`)
