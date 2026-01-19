## 🔐 Firebase Creator Authentication - Quick Start

### What's Included?

This implementation provides **enterprise-grade, hack-resistant authentication** with:

✅ **Strong Password Requirements**
- Minimum 12 characters
- Must include: uppercase, lowercase, numbers, special characters
- Tested against common password patterns

✅ **Multi-Layer Security**
- Rate limiting (prevent brute force attacks)
- Input validation & sanitization (prevent injection)
- HttpOnly secure cookies (prevent XSS)
- CSRF protection
- Audit logging (detect suspicious activity)

✅ **Firebase Integration**
- Server-side verification (can't be bypassed)
- Automatic password hashing with bcrypt
- Session management
- User profile storage in Firestore

✅ **Production Ready**
- Error handling
- Security headers
- Middleware support
- Firestore security rules included

---

## 📦 Quick Setup (5 minutes)

### 1. Get Firebase Credentials
1. Go to https://console.firebase.google.com
2. Create a new project (or use existing)
3. Enable "Authentication" → "Email/Password"
4. Create a "Firestore Database" (production mode)
5. Go to "Project Settings" → "Service Accounts"
6. Download the JSON key file

### 2. Configure Environment
Copy `.env.example` → `.env.local` and fill with your Firebase keys:

```bash
cp .env.example .env.local
```

Then add your Firebase credentials:
- `NEXT_PUBLIC_FIREBASE_API_KEY` → Firebase → Project Settings → Web API Key
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID` → Firebase Project ID
- `FIREBASE_CLIENT_EMAIL` → Service Account Client Email
- `FIREBASE_PRIVATE_KEY` → Service Account Private Key

### 3. Initialize Firestore
```bash
node scripts/setup-firestore.js
```

### 4. Apply Firestore Security Rules
In Firebase Console → Firestore → Rules, paste this:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    match /audit_logs/{document=**} {
      allow read: if request.auth != null && resource.data.userId == request.auth.uid;
      allow write: if false;
    }
    match /security_alerts/{document=**} {
      allow write: if false;
    }
  }
}
```

### 5. Done! ✅

---

## 🚀 Usage Examples

### Sign Up (Frontend)
```typescript
import { useFirebaseAuth } from '@/hooks/useFirebaseAuth';

export function SignUpForm() {
  const { signup, loading, error } = useFirebaseAuth();

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      await signup(
        formData.get('firstName') as string,
        formData.get('lastName') as string,
        formData.get('email') as string,
        formData.get('company') as string,
        formData.get('phone') as string,
        formData.get('password') as string
      );
      // Redirect to dashboard
      window.location.href = '/dashboard';
    } catch (err) {
      console.error('Signup failed:', err);
    }
  };

  return (
    <form onSubmit={handleSignUp}>
      <input name="firstName" required />
      <input name="lastName" required />
      <input name="email" type="email" required />
      <input name="company" required />
      <input name="phone" required />
      <input name="password" type="password" required />
      <button type="submit" disabled={loading}>
        {loading ? 'Creating account...' : 'Sign Up'}
      </button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </form>
  );
}
```

### Sign In (Frontend)
```typescript
const { signin, loading, error } = useFirebaseAuth();

const handleSignIn = async (email: string, password: string) => {
  try {
    await signin(email, password);
    window.location.href = '/dashboard';
  } catch (err) {
    console.error('Sign in failed:', err);
  }
};
```

---

## 🔒 Security Features Explained

### 1. Rate Limiting
Prevents brute force attacks:
- **Sign In**: 5 attempts per 15 minutes
- **Sign Up**: 3 attempts per hour
- Returns HTTP 429 when exceeded

### 2. Password Validation
```
✓ Must be 12+ characters
✓ Must have uppercase letter (A-Z)
✓ Must have lowercase letter (a-z)
✓ Must have number (0-9)
✓ Must have special character (!@#$%^&*)
```

### 3. Input Sanitization
- Removes dangerous characters (< >)
- Validates email format (RFC 5322)
- Validates phone format (E.164)
- Validates names (letters + common chars)

### 4. Secure Cookies
```
HttpOnly   → Can't be accessed by JavaScript (prevents XSS)
Secure     → Only sent over HTTPS
SameSite   → Strict (prevents CSRF)
```

### 5. Audit Logging
Every login attempt is logged:
- User ID
- Action (signin/signup)
- IP address
- User agent
- Timestamp

Check logs in Firestore → `audit_logs` collection

### 6. Firestore Security
Only authenticated users can read their own data. Malicious clients can't access other users' information.

---

## 🐛 Troubleshooting

### "ENOENT: no such file or directory, open '.env.local'"
Create `.env.local` and add Firebase credentials

### "Firebase API key not valid"
Check that `NEXT_PUBLIC_FIREBASE_API_KEY` matches your Firebase project

### "auth/email-already-exists"
Email already has an account. Show "Email already registered" error

### "Too many sign-in attempts"
Rate limit exceeded. Show message: "Please try again in 15 minutes"

### "Password must contain uppercase"
Client-side validation before submitting. Guide user to create stronger password

---

## 📋 Password Requirements Checklist

When users create passwords, they must meet ALL requirements:

- [ ] At least 12 characters
- [ ] Contains uppercase letter (e.g., A, B, C, etc.)
- [ ] Contains lowercase letter (e.g., a, b, c, etc.)
- [ ] Contains number (0-9)
- [ ] Contains special character (!@#$%^&*)

**Good passwords:**
- `MyCompany#2024!`
- `SecurePass@123`
- `EventMgmt_2024#`

**Bad passwords:**
- `password123` ❌ (no special char, no uppercase)
- `Pass@12` ❌ (only 7 chars)
- `ALLUPPERCASE123!` ❌ (no lowercase)

---

## 🎯 Next Steps

### To enhance security further:

1. **Email Verification** - Require users to verify email before signin
2. **Two-Factor Authentication** - Add SMS/authenticator app
3. **Password Reset** - Implement secure password reset flow
4. **Session Timeout** - Automatically logout after inactivity
5. **Device Fingerprinting** - Detect suspicious login locations
6. **OAuth Integration** - Allow Google/GitHub login

### Production Checklist:

- [ ] Set `NODE_ENV=production`
- [ ] Enable HTTPS
- [ ] Configure Firestore security rules
- [ ] Set up monitoring/alerts
- [ ] Regular security audits
- [ ] Update packages regularly (`npm audit fix`)
- [ ] Backup Firestore data
- [ ] Set up error logging (Sentry, etc.)

---

## 📚 Files Created/Modified

**New Files:**
- `lib/firebase.ts` - Client Firebase config
- `lib/firebaseAdmin.ts` - Admin SDK
- `lib/middleware.ts` - Security middlewares
- `hooks/useFirebaseAuth.ts` - Authentication hook
- `scripts/setup-firestore.js` - Firestore initialization
- `FIREBASE_AUTH_SETUP.md` - Detailed documentation

**Modified Files:**
- `src/app/api/auth/signin/route.ts` - Secure signin
- `src/app/api/auth/signup/route.ts` - Secure signup
- `src/lib/jwt.ts` - Updated JWT payload
- `.env.example` - Firebase config template

---

## 💡 Key Security Principles

1. **Never trust client** - Always verify on server
2. **Defense in depth** - Multiple layers of security
3. **Least privilege** - Users only access their own data
4. **Secure by default** - Strong passwords, secure cookies
5. **Audit everything** - Log all authentication attempts
6. **Stay updated** - Keep dependencies patched

---

## 🆘 Need Help?

Check the detailed guide: [FIREBASE_AUTH_SETUP.md](./FIREBASE_AUTH_SETUP.md)

Or review the security middleware: [lib/middleware.ts](./lib/middleware.ts)
