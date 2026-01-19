# 🚀 Firebase Auth Deployment Guide

## Phase 1: Local Development (15 minutes)

### Step 1: Create Firebase Project
```bash
# Go to Firebase Console
# https://console.firebase.google.com
# Click "Create project"
# Name: "event-ast-dev" (or your project name)
# Click "Create project"
```

### Step 2: Enable Authentication
```
Firebase Console
→ Authentication
→ Get started
→ Sign-in method: Email/Password
→ Enable → Save
```

### Step 3: Create Firestore Database
```
Firebase Console
→ Firestore Database
→ Create Database
→ Production mode
→ Select region (us-central1 recommended)
→ Create
```

### Step 4: Get Configuration Keys

**Client Keys:**
```
Firebase Console
→ Project Settings (gear icon)
→ General tab
→ Scroll to "Your apps"
→ Click Web icon (if no apps, create one)
→ Copy the config object
```

**Admin Keys:**
```
Firebase Console
→ Project Settings
→ Service Accounts tab
→ Node.js → Generate New Private Key
→ Save the JSON file
```

### Step 5: Configure Environment
```bash
# Create .env.local
cp .env.example .env.local

# Fill with your Firebase credentials
# From Client Keys:
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# From Admin Keys (JSON file):
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

### Step 6: Initialize Firestore
```bash
# From project root
node scripts/setup-firestore.js

# This creates:
# - users collection
# - audit_logs collection
# - security_alerts collection
# - sessions collection
```

### Step 7: Apply Firestore Security Rules
```
Firebase Console
→ Firestore Database
→ Rules tab
→ Replace with this:
```

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
      allow create: if request.auth.uid == resource.data.uid;
    }
    
    // Only users can read their own audit logs
    match /audit_logs/{document=**} {
      allow read: if request.auth != null && resource.data.userId == request.auth.uid;
      allow write: if false; // Backend only
    }
    
    // Security alerts are backend only
    match /security_alerts/{document=**} {
      allow read, write: if false;
    }
    
    // Sessions are backend only
    match /sessions/{document=**} {
      allow read, write: if false;
    }
  }
}
```

### Step 8: Test Locally
```bash
# Start development server
npm run dev

# Open http://localhost:3000

# Test signup:
# POST http://localhost:3000/api/auth/signup
# with valid credentials

# Test signin:
# POST http://localhost:3000/api/auth/signin
# with valid credentials
```

---

## Phase 2: Staging Deployment (30 minutes)

### Step 1: Create Staging Firebase Project
```bash
# Firebase Console
# Create new project: "event-ast-staging"
# Repeat Steps 2-7 from Local Development
```

### Step 2: Add Staging Environment
```bash
# Create .env.staging
cp .env.example .env.staging

# Fill with staging Firebase credentials
```

### Step 3: Deploy to Staging
```bash
# If using Vercel:
vercel --prod --env staging

# If using other hosting:
NODE_ENV=staging npm run build
NODE_ENV=staging npm run start
```

### Step 4: Test Staging
```bash
# Test all auth flows on staging URL
# Test password validation
# Test rate limiting
# Test error handling
```

### Step 5: Security Review
```
Checklist:
☐ Passwords enforce requirements
☐ Rate limiting works
☐ Audit logs are created
☐ Cookies are secure
☐ Error messages don't leak data
☐ No console errors
☐ No sensitive data in logs
```

---

## Phase 3: Production Deployment (20 minutes)

### Step 1: Create Production Firebase Project
```bash
# Firebase Console
# Create new project: "event-ast-prod"
# Repeat Steps 2-7 from Local Development
# Use production settings:
# - Firestore: Production mode
# - Authentication: Enable everything needed
```

### Step 2: Production Environment Variables
```bash
# Create .env.production
# Get production Firebase credentials
# Add to your hosting platform:
# - Vercel: Settings → Environment Variables
# - Heroku: Settings → Config Vars
# - Docker: environment file
```

### Step 3: Production Build
```bash
# Build for production
NODE_ENV=production npm run build

# Test build locally first
npm run start
```

### Step 4: Deploy to Production
```bash
# Vercel
vercel --prod

# Or your hosting platform
# Heroku: git push heroku main
# Docker: docker build . && docker run
# AWS: amplify publish
```

### Step 5: Post-Deployment Checks

**Security:**
```bash
# Verify HTTPS
✓ All auth endpoints use HTTPS

# Verify headers
curl -i https://your-site.com/api/auth/signin
✓ Look for security headers

# Test authentication
✓ Sign up works
✓ Sign in works
✓ Logout works
✓ Cookies are HttpOnly & Secure

# Test rate limiting
# Make 6 rapid signin attempts
✓ Should get 429 after 5 attempts

# Test password validation
# Try weak password
✓ Should be rejected with message
```

**Monitoring:**
```bash
# Set up Firebase alerts
Firebase Console
→ Project Settings
→ Integration → Cloud Logging

# Monitor audit logs
Firestore → audit_logs collection → Check for errors

# Set up error tracking (optional)
# Sentry, Rollbar, or Firebase Crash Reporting
```

---

## Phase 4: Maintenance & Monitoring

### Weekly Tasks
- [ ] Review Firebase console for errors
- [ ] Check audit logs for suspicious activity
- [ ] Monitor authentication failure rate
- [ ] Check rate limiting effectiveness

### Monthly Tasks
- [ ] Update npm packages: `npm audit fix`
- [ ] Review security rules
- [ ] Backup Firestore data
- [ ] Check Firebase quotas/usage
- [ ] Review authentication analytics

### Quarterly Tasks
- [ ] Security penetration test
- [ ] Review password policy
- [ ] Update security headers
- [ ] Add new features/improvements

---

## Troubleshooting Deployment

### Issue: "Firebase credentials not found"
**Solution:** Verify environment variables are set correctly
```bash
# Check env vars (don't echo actual values!)
echo $FIREBASE_PROJECT_ID
echo $NEXT_PUBLIC_FIREBASE_API_KEY
```

### Issue: "CORS errors on production"
**Solution:** Add your domain to Firebase
```
Firebase Console
→ Authentication
→ Authorized domains
→ Add your production domain
```

### Issue: "Firestore security error"
**Solution:** Verify security rules are deployed
```
Firebase Console
→ Firestore Database
→ Rules
→ Check rules are saved (should say "Last updated: X minutes ago")
```

### Issue: "Rate limiting not working"
**Solution:** For production, use Redis instead of in-memory
```typescript
// In production, replace rateLimitStore with Redis:
import Redis from 'redis';
const redis = Redis.createClient();
// Use redis instead of Map
```

### Issue: "Cookies not being set"
**Solution:** Verify in production code
```typescript
// Ensure NODE_ENV is set to 'production'
// Cookies use secure: process.env.NODE_ENV === 'production'
```

---

## Performance Optimization

### For Production Scale:

1. **Replace in-memory rate limiting with Redis:**
```typescript
import redis from 'redis';
const client = redis.createClient(process.env.REDIS_URL);
// Use Redis instead of Map for rate limiting
```

2. **Add caching:**
```typescript
// Cache user lookups in production
const cache = new Map();
```

3. **Database indexing:**
```
Firestore Console
→ Indexes
→ Create composite index on users.email + users.createdAt
```

4. **CDN for static assets:**
```
Add Cloudflare or similar for:
- Static CSS/JS
- Images
- API caching
```

---

## Scaling Checklist

As you grow from 100 to 10,000 creators:

**10 - 100 creators:**
- ✅ Current setup sufficient
- In-memory rate limiting fine

**100 - 1,000 creators:**
- ✅ Monitor Firestore usage
- ✅ Consider Redis for rate limiting
- ✅ Set up Firebase alerts

**1,000 - 10,000 creators:**
- ✅ Migrate to Redis-based rate limiting
- ✅ Implement database sharding
- ✅ Add CDN for assets
- ✅ Set up dedicated Firebase project

**10,000+ creators:**
- ✅ Custom authentication service
- ✅ Load balancing
- ✅ Database replication
- ✅ 24/7 monitoring

---

## Monitoring URLs

After deployment, monitor these:

```
Firebase Console:
https://console.firebase.google.com/project/[YOUR_PROJECT]/

Firestore Data:
https://console.firebase.google.com/project/[YOUR_PROJECT]/firestore/

Authentication Users:
https://console.firebase.google.com/project/[YOUR_PROJECT]/authentication/

Audit Logs (Firestore):
https://console.firebase.google.com/project/[YOUR_PROJECT]/firestore/data/audit_logs/

Analytics (if enabled):
https://console.firebase.google.com/project/[YOUR_PROJECT]/analytics
```

---

## Emergency Procedures

### If Authentication Breaks:

1. **Check Firebase status:** https://status.firebase.google.com/
2. **Verify credentials:** Check .env variables
3. **Check rate limiting:** May be blocking all requests
4. **Review recent changes:** Roll back if needed
5. **Check Firestore security rules:** May be too restrictive

### If Credentials Leaked:

1. **Rotate API keys:** Firebase Console → Settings → Regenerate
2. **Rotate service account:** Delete old, create new
3. **Review audit logs:** Check for unauthorized access
4. **Monitor for abuse:** Watch for unusual activity
5. **Update CI/CD:** Re-deploy with new credentials

---

## Success Criteria

✅ Production ready when:

- [ ] All auth endpoints returning correct status codes
- [ ] Rate limiting working (HTTP 429)
- [ ] Audit logs being created
- [ ] Cookies are HttpOnly & Secure
- [ ] No auth errors in Firebase console
- [ ] Response time < 200ms
- [ ] No security vulnerabilities in npm audit
- [ ] All tests passing
- [ ] Error tracking configured
- [ ] Team trained on procedures

---

## Next Steps

1. **Email Verification** - Require email confirmation
2. **Password Reset** - Add forgot password flow
3. **2FA/MFA** - Two-factor authentication
4. **OAuth** - Allow social login
5. **Session Management** - Device tracking, logout other sessions

---

## Support Resources

- Firebase Docs: https://firebase.google.com/docs
- Next.js Docs: https://nextjs.org/docs
- OWASP Security: https://owasp.org/www-project-top-ten/
- Email: support@yourcompany.com (internal)

---

**Deployment Ready! 🚀**
