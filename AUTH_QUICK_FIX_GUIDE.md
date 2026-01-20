# Quick Fix Guide - Authentication Production Issues

## 🎯 Three Main Problems

### Problem #1: Frontend Pages Use Mock Auth (Not Real API)
**Files:** 
- `src/app/auth/signin/page.tsx` 
- `src/app/auth/signup/page.tsx`
- `src/app/sign-in/[[...sign-in]]/page.tsx`
- `src/app/sign-up/[[...sign-up]]/page.tsx`

**Current (WRONG):**
```typescript
// Just stores in localStorage
localStorage.setItem('userEmail', email);
localStorage.setItem('userId', 'user_' + Date.now());
router.push('/dashboard');
```

**Should Be:**
```typescript
// Call real API
const response = await fetch('/api/auth/signin', {
  method: 'POST',
  credentials: 'include', // Important for cookies
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});

if (response.ok) {
  router.push('/dashboard');
} else {
  const error = await response.json();
  throw new Error(error.error);
}
```

---

### Problem #2: Google OAuth Is Mocked
**Files:**
- `src/app/sign-in/[[...sign-in]]/page.tsx` - Line 84-110 (handleGoogleSignIn)
- `src/app/sign-up/[[...sign-up]]/page.tsx` - Line 138-160 (handleGoogleSignUp)

**Current (WRONG):**
```typescript
// Completely fake
const userId = 'user_' + Date.now();
localStorage.setItem('userEmail', 'organizer@gmail.com');
router.push('/dashboard');
```

**Should Be:**
1. Install: `npm install @react-oauth/google`
2. Use actual Google OAuth flow
3. Send token to backend `/api/auth/google`

---

### Problem #3: No Server-Side Route Protection
**Issue:** Anyone can navigate to `/dashboard` even without signing in

**Files Affected:**
- `middleware.ts` - Currently empty (placeholder)
- `src/app/dashboard/page.tsx` - Only client-side redirect

**Current (VULNERABLE):**
- Dashboard only checks auth in browser (useAuth hook)
- JavaScript disabled = access granted
- Direct navigation works

**Should Add:**
```typescript
// middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/jwt';

export function middleware(request: NextRequest) {
  // Protected routes
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    const token = request.cookies.get('auth_token')?.value;
    
    if (!token || !verifyToken(token)) {
      return NextResponse.redirect(new URL('/auth', request.url));
    }
  }
}

export const config = {
  matcher: ['/dashboard/:path*', '/organizer/:path*', '/api/admin/:path*']
};
```

---

## 🚀 Action Items (Priority Order)

### Priority 1: Fix Frontend Auth Pages (4-6 hours)
1. Update `src/app/auth/signin/page.tsx` - Line 61-100
2. Update `src/app/auth/signup/page.tsx` - Line 120-180
3. Remove or unify duplicate pages (`/sign-in/[[...sign-in]]` vs `/auth/signin`)
4. Test with real Firebase credentials

### Priority 2: Fix Google OAuth (2-4 hours)
1. Get Google OAuth credentials
2. Install `@react-oauth/google`
3. Implement frontend flow in both signin/signup
4. Test end-to-end

### Priority 3: Add Middleware Protection (1-2 hours)
1. Implement proper middleware.ts
2. Protect dashboard and organizer routes
3. Test unauthorized access attempts

### Priority 4: Fix In-Memory Rate Limiting (1 hour)
1. Replace with Redis or database
2. Or use a library like `Ratelimit`

---

## ✅ What's Already Working

- ✅ `/api/auth/signin` - Real Firebase auth
- ✅ `/api/auth/signup` - Real Firebase auth
- ✅ `/api/auth/me` - Session verification
- ✅ JWT token generation
- ✅ HttpOnly cookies
- ✅ Logout functionality
- ✅ Audit logging

---

## 🔍 How to Verify Current Flow

### Test Email/Password Signin:
1. Go to `/auth/signin`
2. Enter credentials
3. **Check Browser DevTools:**
   - Application → Cookies → `auth_token` should exist
   - It should NOT be in localStorage

### Test Dashboard Access:
1. After signin, you should be at `/dashboard`
2. Refresh page → Should stay authenticated (cookie persists)
3. Open DevTools Console → Should see user data logged

### Test Google OAuth:
1. Currently broken/mocked
2. Should be: Redirects to Google login → Returns with token

---

## 📝 Configuration Check

Verify these environment variables exist:
```
NEXT_PUBLIC_FIREBASE_API_KEY=...
FIREBASE_ADMIN_SDK_PRIVATE_KEY=...
FIREBASE_ADMIN_SDK_CLIENT_EMAIL=...
FIREBASE_DATABASE_URL=...
JWT_SECRET=...
```

And for Google OAuth (after implementation):
```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

---

## 🎬 Current Sign-In Flow (Development Only)

```
User enters credentials
         ↓
Frontend page (mocked with localStorage)
         ↓
No real authentication happens
         ↓
localStorage set to dummy values
         ↓
Redirected to dashboard
         ↓
useAuth hook reads localStorage (not cookies)
         ↓
Works in dev, fails in production ❌
```

## 🎬 Correct Sign-In Flow (Production)

```
User enters credentials
         ↓
Frontend calls /api/auth/signin
         ↓
Backend verifies with Firebase
         ↓
Returns JWT in HttpOnly cookie
         ↓
Frontend redirected to dashboard
         ↓
Dashboard useAuth reads cookie via /api/auth/me
         ↓
Session persists across page reloads ✅
```

---

## ⚠️ Security Concerns Currently

1. **localStorage Auth is weak**
   - Vulnerable to XSS attacks
   - Can be read by JavaScript
   - Not standard

2. **No Middleware Protection**
   - Routes not protected server-side
   - API endpoints don't validate cookies

3. **Google OAuth Not Implemented**
   - If you need it, must be implemented
   - Current mock is dangerous in production

4. **Rate Limiting In Memory**
   - Resets on server restart
   - Doesn't work with multiple servers
   - No persistence

---

## Next Steps

1. Review [AUTH_IMPLEMENTATION_REVIEW.md](AUTH_IMPLEMENTATION_REVIEW.md) for detailed analysis
2. Start with Priority 1 fixes
3. Test thoroughly before production deploy
4. Use real Supabase/Firebase credentials in prod
5. Set `NODE_ENV=production` before deploying
