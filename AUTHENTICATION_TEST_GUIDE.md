# Quick Test Guide - Verify Authentication Works

## 🧪 Test Signin Flow

### Step 1: Start Dev Server
```bash
npm run dev
```

### Step 2: Test Email/Password Signin
```bash
# Go to: http://localhost:3000/sign-in
# Or: http://localhost:3000/auth/signin

# Enter test credentials:
Email: test@example.com
Password: TestPassword123! (at least 8 chars)
```

**Expected Result:**
- ✅ Success message appears
- ✅ Redirected to /dashboard
- ✅ Cookie `auth_token` appears in DevTools → Application → Cookies
- ✅ User info displays on dashboard

**If Failed:**
- Check browser console for errors
- Check server logs for API response
- Verify Firebase credentials in `.env.local`

---

## 🧪 Test Signup Flow

### Go to Signup Page
```
http://localhost:3000/sign-up
or
http://localhost:3000/auth/signup
```

### Fill Signup Form
```
First Name: Test
Last Name: User
Email: newtestuser@example.com
Organization: Test Company
Phone: (optional)
Password: TestPassword123!@#$ (12+ chars, uppercase, lowercase, number, special char)
Confirm: TestPassword123!@#$
Terms: Check the box
```

**Expected Result:**
- ✅ Success message appears
- ✅ Account created in Firebase
- ✅ Redirected to /dashboard
- ✅ Cookie set automatically
- ✅ Can signin with new credentials

---

## 🧪 Test Route Protection

### Test Unauthorized Access
1. Open DevTools → Application → Cookies
2. Delete the `auth_token` cookie
3. Manually navigate to: `http://localhost:3000/dashboard`

**Expected Result:**
- ✅ Middleware redirects to `/auth`
- ✅ Cannot access dashboard without auth
- ✅ Works even if JavaScript is disabled (server-side!)

---

## 🧪 Test Session Persistence

### Session Persistence Test
1. Sign in successfully
2. You should see `auth_token` in cookies
3. Refresh the page (F5)
4. Dashboard should still show
5. User info should persist

**Expected Result:**
- ✅ You stay signed in
- ✅ useAuth hook retrieves user from cookie
- ✅ No need to sign in again

---

## 🧪 Test Logout

### Logout Test
1. Sign in
2. Click logout button (when implemented)
3. Check cookies - `auth_token` should be gone
4. Try accessing dashboard

**Expected Result:**
- ✅ Cookie cleared
- ✅ Redirected to `/auth`
- ✅ Cannot access dashboard

---

## 🧪 Test Google OAuth (After Setup)

### Once you add Google Client ID:

1. Add Client ID to `.env.local`:
   ```
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_client_id_here
   ```

2. Restart dev server:
   ```bash
   npm run dev
   ```

3. Go to signin page and click "Continue with Google"

**Expected Result:**
- ✅ Redirects to Google login
- ✅ You authenticate with Google
- ✅ Returns to site with token
- ✅ User profile created/updated
- ✅ Redirected to dashboard
- ✅ HttpOnly cookie set

---

## 🧪 Test Rate Limiting

### Signin Rate Limit Test
```bash
# Try 6 rapid signins with wrong password
for i in {1..6}; do
  curl -X POST http://localhost:3000/api/auth/signin \
    -H "Content-Type: application/json" \
    -d '{
      "email": "test@example.com",
      "password": "wrongpassword"
    }'
  echo "Attempt $i"
done
```

**Expected Result:**
- ✅ First 5 attempts show "Invalid credentials"
- ✅ 6th attempt shows "Too many attempts, try again later"
- ✅ Resets after 15 minutes

---

## 🧪 Test Middleware Protection

### Middleware Test
1. Open DevTools → Network tab
2. Sign in successfully
3. Copy the `auth_token` cookie value
4. Delete the cookie
5. Refresh dashboard

**Server-Side Result:**
- ✅ Middleware catches missing token
- ✅ Redirects to /auth before page loads
- ✅ No dashboard content visible

---

## 🔍 API Endpoint Testing

### Test Signin Endpoint
```bash
curl -X POST http://localhost:3000/api/auth/signin \
  -H "Content-Type: application/json" \
  -H "Cookie: auth_token=; Path=/; HttpOnly" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!"
  }' \
  -v
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Signed in successfully",
  "user": {
    "uid": "firebase_uid",
    "email": "test@example.com",
    "displayName": "User Name",
    "company": "Company Name"
  }
}
```

**Check Headers:**
- ✅ `Set-Cookie: auth_token=...` present
- ✅ Cookie has `HttpOnly` flag
- ✅ Cookie has `Secure` flag (in production)
- ✅ `Max-Age=604800` (7 days)

---

## 🔍 Test Session Verification

### Test /api/auth/me Endpoint
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Cookie: auth_token=YOUR_TOKEN_HERE" \
  -v
```

**Expected Response:**
```json
{
  "success": true,
  "user": {
    "userId": "...",
    "userEmail": "...",
    "userName": "...",
    "accountType": "organizer"
  }
}
```

---

## 📋 Checklist

- [ ] Signin page loads and calls `/api/auth/signin`
- [ ] Signup page loads and calls `/api/auth/signup`
- [ ] Credentials are validated
- [ ] auth_token cookie is set after signin
- [ ] Dashboard redirects to /auth without valid token
- [ ] Middleware protects dashboard route
- [ ] useAuth hook retrieves user data
- [ ] Session persists after page refresh
- [ ] Logout clears cookies
- [ ] Rate limiting prevents brute force
- [ ] Google OAuth button appears (if Client ID added)

---

## 🐛 Troubleshooting

### Issue: "Sign in failed" but no clear error
**Solution:**
- Check browser console (F12) for detailed error
- Check server logs in terminal
- Verify Firebase credentials

### Issue: Cookie not being set
**Solution:**
- Check Response Headers in Network tab
- Look for `Set-Cookie: auth_token=...`
- Verify `credentials: 'include'` in fetch

### Issue: Middleware not redirecting
**Solution:**
- Check middleware.ts is in root of project
- Verify route is in PROTECTED_ROUTES array
- Check auth_token cookie exists
- Look at server logs for middleware errors

### Issue: Google button disabled
**Solution:**
- Add `NEXT_PUBLIC_GOOGLE_CLIENT_ID` to `.env.local`
- Restart dev server
- Check browser console for errors
- Verify Client ID format

---

## ✅ Success Indicators

When everything works:
1. ✅ Can signin with email/password
2. ✅ Protected routes require authentication
3. ✅ Session persists across pages
4. ✅ HttpOnly cookie set in browser
5. ✅ Server validates all requests
6. ✅ Logout clears session
7. ✅ Rate limiting prevents abuse
8. ✅ Google OAuth available (optional)

---

## 📊 Real-Time Testing

### Monitor in DevTools

**Application Tab:**
```
Storage → Cookies → localhost:3000
├─ auth_token: (HttpOnly ✓, Secure ✓)
└─ (may have old localStorage entries - safe to ignore)
```

**Network Tab:**
```
When signin:
├─ POST /api/auth/signin
├─ Response headers include: Set-Cookie
└─ See auth_token being set
```

**Console Tab:**
```
Look for:
├─ No red errors
├─ "[useAuth] User authenticated: {...}"
└─ No 401/403 errors
```

---

**All tests passing? Your authentication is production-ready!** 🚀
