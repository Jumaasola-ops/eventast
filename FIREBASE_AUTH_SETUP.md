# Firebase Authentication Setup Guide

## Overview
This guide covers the implementation of Firebase Authentication for creator signin and signup with enterprise-grade security practices.

## Security Features Implemented

### 1. **Password Security**
- Minimum 12 characters
- Must contain uppercase, lowercase, numbers, and special characters
- Passwords are hashed by Firebase using bcrypt

### 2. **Rate Limiting**
- Sign-in: Max 5 attempts per 15 minutes per IP
- Sign-up: Max 3 attempts per 1 hour per IP
- Returns 429 (Too Many Requests) when exceeded

### 3. **Input Validation & Sanitization**
- Email validation with RFC 5322 regex
- Phone number validation (E.164 format)
- Name validation (alphanumeric + special chars)
- XSS prevention through input sanitization

### 4. **Secure Cookies**
- `HttpOnly` - Prevents XSS attacks
- `Secure` - Only transmitted over HTTPS in production
- `SameSite: strict` - Prevents CSRF attacks
- 7-day expiration

### 5. **Audit Logging**
- All signin/signup attempts logged to Firestore
- Includes IP address, user agent, timestamp
- Helps detect suspicious activity

### 6. **Token Management**
- Firebase ID tokens (1 hour)
- JWT tokens (7 days)
- Custom claims for role-based access

## Setup Steps

### Step 1: Firebase Project Setup
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project
3. Enable **Authentication** > Sign-in method:
   - Enable **Email/Password**
4. Create a **Firestore Database** in production mode

### Step 2: Get Configuration Keys

#### Client Keys (Public - safe to expose)
1. Go to Project Settings → General
2. Scroll to "Your apps" and select "Web"
3. Copy the config object:
   ```javascript
   {
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   }
   ```

#### Admin Keys (Server-side only - KEEP SECRET)
1. Go to Project Settings → Service Accounts
2. Click "Generate New Private Key"
3. You'll get a JSON file with:
   - `project_id`
   - `client_email`
   - `private_key`

### Step 3: Environment Variables
1. Copy `.env.example` to `.env.local`
2. Fill in the values:

```env
# Firebase Client Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

NODE_ENV=production
```

### Step 4: Firestore Security Rules
Set these rules in Firestore for user data protection:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    
    // Only authenticated users can read audit logs of their own actions
    match /audit_logs/{document=**} {
      allow read: if request.auth != null && resource.data.userId == request.auth.uid;
      allow write: if false; // Only backend writes
    }
  }
}
```

### Step 5: Install Dependencies
All Firebase packages are already installed:
```bash
npm install firebase firebase-admin
```

## Usage

### Client-Side Sign Up
```typescript
import { useFirebaseAuth } from '@/hooks/useFirebaseAuth';

export function SignUpForm() {
  const { signup, loading, error } = useFirebaseAuth();

  const handleSignUp = async (formData) => {
    try {
      await signup(
        formData.firstName,
        formData.lastName,
        formData.email,
        formData.company,
        formData.phone,
        formData.password
      );
      // Redirect to dashboard
    } catch (err) {
      console.error('Signup failed:', err);
    }
  };

  return (
    // Your form JSX
  );
}
```

### Client-Side Sign In
```typescript
const { signin, loading, error } = useFirebaseAuth();

const handleSignIn = async (email: string, password: string) => {
  try {
    await signin(email, password);
    // Redirect to dashboard
  } catch (err) {
    console.error('Signin failed:', err);
  }
};
```

## API Endpoints

### POST /api/auth/signup
Creates a new organizer account

**Request:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "company": "My Events Inc",
  "phone": "+1234567890",
  "password": "SecurePass123!@#"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Account created successfully",
  "user": {
    "uid": "firebase_uid",
    "email": "john@example.com",
    "displayName": "John Doe",
    "company": "My Events Inc"
  }
}
```

### POST /api/auth/signin
Authenticates organizer with email and password

**Request:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!@#"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Signed in successfully",
  "user": {
    "uid": "firebase_uid",
    "email": "john@example.com",
    "displayName": "John Doe",
    "company": "My Events Inc"
  }
}
```

## Security Best Practices

1. **Never hardcode credentials** - Always use environment variables
2. **Use HTTPS only** - Ensure secure communication in production
3. **Enable MFA** - Consider implementing two-factor authentication
4. **Monitor audit logs** - Regularly check for suspicious activity
5. **Keep Firebase SDK updated** - Run `npm audit fix` regularly
6. **Rotate credentials** - Periodically regenerate service account keys
7. **Implement CORS** - Only allow requests from your domain

## Troubleshooting

### "Auth/email-already-exists"
- User already has an account
- Suggest password reset instead

### "Auth/weak-password"
- Check password meets requirements (12+ chars, upper, lower, number, special)

### Rate limit errors (429)
- Too many attempts from same IP
- Wait 15 minutes for signin or 1 hour for signup

### "CSRF token missing"
- Ensure client sends CSRF token in headers
- This prevents cross-site request forgery attacks

## Additional Security Considerations

1. **Email Verification**: Add email verification before allowing signin
2. **Password Reset**: Implement secure password reset flow
3. **Two-Factor Authentication**: Enable MFA for extra security
4. **Device Fingerprinting**: Detect suspicious login patterns
5. **API Rate Limiting**: Use a dedicated rate limiting service (Redis) for production
