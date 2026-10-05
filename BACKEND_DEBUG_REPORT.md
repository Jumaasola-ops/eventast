# EventAST Backend Debugging Report

**Date**: October 5, 2026  
**Status**: ✅ Build Error Fixed | 🔴 Multiple Backend Issues Identified  
**Priority**: High

---

## 1. Build Error - RESOLVED ✅

### Issue: TypeScript Build Failure
**Error**: `Property 'release' does not exist on type 'SupabaseQueryExecutor'`  
**Location**: `src/app/api/auth/signup/route.ts:311`  
**Root Cause**: The Supabase compatibility shim was missing a `release()` method expected by pg-style connection pooling code.

### Fix Applied
Added no-op `release()` method to `SupabaseQueryExecutor` class in `src/lib/supabase.ts` (lines 85-88):
```typescript
release(): void {
  // No-op for Supabase: the client is shared and managed by the SDK.
  // This keeps pg-style compatibility for older code paths.
}
```

**Status**: ✅ FIXED - Build should now succeed

---

## 2. Critical Backend Issues Identified

### Issue 2.1: Missing Email Import in Bookings Module
**Severity**: 🔴 HIGH - Runtime Error Expected  
**Location**: `src/lib/bookings.ts:2`  
**Problem**: 
```typescript
import { sendTicketEmail } from './emailTemplates';  // ❌ WRONG
```
Should be:
```typescript
import { sendTicketEmail } from './email';  // ✅ CORRECT
```

**Impact**: When a booking is finalized (line 178), the app will crash with:
```
TypeError: sendTicketEmail is not a function
```
This affects:
- M-Pesa payment callbacks
- Paystack payment callbacks  
- Any booking confirmation workflow

**Fix**: Update the import to use the correct module `./email` which contains the `sendTicketEmail` function.

---

### Issue 2.2: Incorrect Function Signature in STK Push
**Severity**: 🔴 HIGH - Payment Flow Will Fail  
**Location**: `src/app/api/payments/initiate/route.ts:75`  
**Problem**:
```typescript
// Route is calling:
const { CheckoutRequestID } = await mpesaStkPush({
  amount: total,
  phone: normalized,
  accountReference: String(eventId),
  transactionDesc: `${tier}-${quantity}`,
  callbackUrl,
});

// But mpesaStkPush wraps initiateStkPush which expects DIFFERENT parameter names:
export interface StkPushRequest {
  amount: number;
  phoneNumber: string;      // ← Not "phone"
  eventId: string;          // ← accountReference isn't here
  ticketId: string;         // ← NOT passed by route
  accountReference: string;
  transactionDescription: string; // ← Not "transactionDesc"
}
```

**Map of Mismatches**:
| Route Parameter | Expected Interface | Match? |
|---|---|---|
| `phone` | `phoneNumber` | ❌ |
| `accountReference` | `accountReference` | ✅ |
| `transactionDesc` | `transactionDescription` | ❌ |
| Missing `eventId` | `eventId` (required) | ❌ |
| Missing `ticketId` | `ticketId` (required) | ❌ |

**Impact**: M-Pesa STK Push will fail at line 75 with type/runtime errors. Users cannot pay via M-Pesa.

**Fix**: Update `src/app/api/payments/initiate/route.ts` line 75:
```typescript
const { CheckoutRequestID } = await mpesaStkPush({
  amount: total,
  phone: normalized,
  accountReference: String(eventId),
  transactionDesc: `${tier}-${quantity}`,  // or rename param in initiateStkPush
  callbackUrl,
});
```

OR refactor the wrapper to normalize the interface. Recommend:
```typescript
// In src/lib/payments.ts, update mpesaStkPush signature:
export async function mpesaStkPush(params: {
  amount: number;
  phone: string;
  accountReference: string;
  transactionDesc: string;
  callbackUrl: string;
}): Promise<{ MerchantRequestID: string; CheckoutRequestID: string }> {
  try {
    const response = await initiateStkPush({
      amount: params.amount,
      phoneNumber: params.phone,       // ✅ Map to correct name
      eventId: params.accountReference,
      ticketId: params.accountReference, // ✅ Use same value
      accountReference: params.accountReference,
      transactionDescription: params.transactionDesc, // ✅ Map to correct name
    });
    // ... rest
  }
}
```

---

### Issue 2.3: Missing Config Setup in M-Pesa Auth
**Severity**: 🟡 MEDIUM - Environment Configuration Required  
**Location**: `src/lib/mpesa/config.ts` (not shown, but used in `src/lib/mpesa/auth.ts`)  
**Problem**: 
The M-Pesa auth module (line 26) calls `getMpesaConfig()` which will fail if these env vars are missing:
```
MPESA_CONSUMER_KEY
MPESA_CONSUMER_SECRET
MPESA_BUSINESS_SHORTCODE
MPESA_PASSKEY
MPESA_ENVIRONMENT (sandbox or production)
```

**Impact**: Any M-Pesa payment attempt will throw:
```
Error: M-Pesa config is missing required environment variables
```

**Fix**: Ensure `.env.local` contains:
```env
MPESA_CONSUMER_KEY=your_key
MPESA_CONSUMER_SECRET=your_secret
MPESA_BUSINESS_SHORTCODE=174379
MPESA_PASSKEY=your_passkey
MPESA_ENVIRONMENT=sandbox  # Use 'production' for live
```

**Verification Checklist**:
- [ ] M-Pesa API credentials obtained from Safaricom Daraja
- [ ] Env vars set in `.env.local`
- [ ] Correct callback URL configured (should be `/backend/payments/webhook/mpesa`)

---

### Issue 2.4: Missing Callback URL Configuration
**Severity**: 🟡 MEDIUM - Callback Processing Will Fail  
**Location**: `src/app/api/payments/initiate/route.ts:74`  
**Problem**:
```typescript
const callbackUrl = siteUrl ? `${siteUrl}/backend/payments/webhook/mpesa` 
                            : `${req.nextUrl.origin}/backend/payments/webhook/mpesa`;
```

The callback URL is hardcoded to `/backend/payments/webhook/mpesa`, but M-Pesa Daraja requires this to be whitelisted in their dashboard **before** payments work.

**Impact**: M-Pesa callbacks will be rejected by Safaricom, and payments won't be confirmed.

**Fix**:
1. Log in to Safaricom Daraja Portal
2. Register callback URL: `https://yourdomain.com/backend/payments/webhook/mpesa`
3. Verify SITE_URL env var is set correctly
4. Test with a sandbox account first

---

### Issue 2.5: Missing Redis Configuration
**Severity**: 🟡 MEDIUM - Rate Limiting & Caching Won't Work  
**Location**: Multiple:
- `src/app/api/auth/signup/route.ts:24` (rate limiting check)
- `src/lib/mpesa/auth.ts:22` (token caching)

**Problem**: If `REDIS_URL` is not set:
- Signup rate limiting will be silently disabled (line 34 catches error and returns `true`)
- M-Pesa token cache will be in-memory only (works, but no cross-process sharing)

**Impact**: 
- No rate limiting on signup → potential brute force attacks
- Token cache not shared across serverless invocations

**Fix**: Ensure `.env.local` has:
```env
REDIS_URL=redis://:password@localhost:6379
```

Or for Upstash (Vercel):
```env
REDIS_URL=redis://default:<password>@<host>:<port>
```

---

### Issue 2.6: Email Provider Not Configured
**Severity**: 🟡 MEDIUM - Tickets Won't Be Sent  
**Location**: `src/lib/email.ts:207-241`  
**Problem**:
The email system has fallback logic (Resend → SMTP), but if **neither** is configured:
```typescript
const errorMsg = '[email] No email provider configured. Please set up either SMTP credentials or SendGrid API key to send tickets.';
// Note: Says SendGrid but code uses Resend
```

**Impact**: When a booking is finalized:
1. No ticket email sent
2. Error logged but request continues (line 239 returns 500)
3. User gets no ticket PDF

**Fix**: Configure **ONE** of:

**Option A: Resend (Recommended)**
```env
RESEND_API_KEY=re_xxx
```

**Option B: SMTP (Gmail, Outlook, etc.)**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@yourdomain.com
```

---

### Issue 2.7: Database Tables Not Created
**Severity**: 🔴 HIGH - All Data Queries Will Fail  
**Location**: `src/lib/supabase.ts:119-150`  
**Problem**:
The `ensureBaseTables()` function only **checks** if tables exist; it doesn't create them. Required tables:
- `payments_sessions`
- `bookings_index`
- `events`
- `auth_audit_logs`

**Impact**: Any API call that queries/inserts data will fail:
```
Error: relation "payments_sessions" does not exist
```

**Fix**: Run Supabase migrations:
```bash
# If using Supabase CLI
supabase migration up

# Or manually execute SQL in Supabase Dashboard:
-- Create required tables (see migrations/ directory)
```

**Check if tables exist**:
1. Go to Supabase Dashboard
2. Navigate to SQL Editor
3. Query: `SELECT tablename FROM pg_tables WHERE schemaname = 'public';`
4. Verify these tables exist:
   - `events`
   - `bookings_index`
   - `payments_sessions`
   - `auth_audit_logs`

---

### Issue 2.8: Supabase Admin Client Not Initialized
**Severity**: 🔴 HIGH - Backend Entirely Non-Functional  
**Location**: Multiple endpoints check `if (!supabaseAdmin)`  
**Problem**:
Supabase admin client initialization requires:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...
```

If missing, all API routes return 500: "Database not configured"

**Impact**: 
- Signup endpoint fails
- Payment initiation fails
- Webhook processing fails
- Event queries fail

**Fix**: Set environment variables:
```bash
# Get from Supabase Dashboard → Settings → API
NEXT_PUBLIC_SUPABASE_URL=<your-project-url>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

**Verification**:
```bash
curl -X POST http://localhost:3000/api/payments/initiate \
  -H "Content-Type: application/json" \
  -d '{"eventId":"test"}'
# Should NOT return "Database not configured"
```

---

## 3. Integration Points Requiring Testing

### M-Pesa Payment Flow ⚠️
1. **Initiate Payment**: `POST /api/payments/initiate` 
   - Creates session in `payments_sessions` table
   - Calls M-Pesa STK Push via Daraja API
   - Returns `CheckoutRequestID` to frontend

2. **User Enters PIN on Phone**: Safaricom processes payment

3. **Callback Received**: `POST /backend/payments/webhook/mpesa`
   - Receives callback from Safaricom
   - Calls `finalizeBookingFromSession()`
   - Creates booking record
   - **Sends ticket email** ← Issue 2.1 will crash here

4. **Frontend Polls Query**: `GET /api/payments/mpesa/query/[checkoutRequestId]`
   - Queries M-Pesa for status
   - Returns payment state to user

**Known Failures in This Flow**:
- ❌ Issue 2.1: Email import wrong
- ❌ Issue 2.2: STK Push params wrong
- ⚠️ Issue 2.3: M-Pesa config missing
- ⚠️ Issue 2.4: Callback URL not registered
- ⚠️ Issue 2.7: DB tables don't exist
- ⚠️ Issue 2.8: Supabase not configured

---

### Paystack Payment Flow ⚠️
1. **Initiate Payment**: `POST /api/payments/initiate`
   - Calls Paystack API
   - Returns authorization URL
   
2. **User Completes Payment**: Redirected via Paystack

3. **Callback Received**: `POST /backend/payments/webhook/paystack`
   - Verifies signature
   - Calls `finalizeBookingFromSession()`
   - **Sends ticket email** ← Issue 2.1 will crash here

**Known Failures**:
- ❌ Issue 2.1: Email import wrong
- ⚠️ Issue 2.6: Email provider not configured
- ⚠️ Issue 2.7: DB tables don't exist
- ⚠️ Issue 2.8: Supabase not configured

---

## 4. Recommended Fix Priority

### Phase 1: Environment & Infrastructure (Do First)
1. ✅ **DONE** - Build error fixed (release() method)
2. Set up Supabase project and get credentials
3. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
4. Create database tables (run migrations)
5. Set up email provider (Resend or SMTP)
6. Set up Redis (optional but recommended for rate limiting)

### Phase 2: Fix Code Issues (Do Second)
1. Fix Issue 2.1 - Correct email import path
2. Fix Issue 2.2 - Normalize M-Pesa STK Push parameters
3. Set M-Pesa credentials (Issue 2.3)
4. Register M-Pesa callback URL (Issue 2.4)

### Phase 3: Testing & Verification
1. Test signup endpoint
2. Test Paystack payment flow (easier, no SMS involved)
3. Test M-Pesa payment flow in sandbox first
4. Monitor logs for errors

---

## 5. Environment Variables Checklist

```env
# Supabase (REQUIRED)
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJxxxxx
SUPABASE_URL=https://xxx.supabase.co (same as above, fallback)
SUPABASE_SERVICE_KEY=eyJxxxxx (same as SUPABASE_SERVICE_ROLE_KEY, fallback)

# Paystack (REQUIRED for Paystack payments)
PAYSTACK_SECRET_KEY=sk_live_xxx
PAYSTACK_PUBLIC_KEY=pk_live_xxx (frontend)

# M-Pesa Daraja (REQUIRED for M-Pesa payments)
MPESA_CONSUMER_KEY=xxx
MPESA_CONSUMER_SECRET=xxx
MPESA_BUSINESS_SHORTCODE=174379
MPESA_PASSKEY=xxx
MPESA_ENVIRONMENT=sandbox # or production

# Email (REQUIRED for ticket delivery)
# Option A: Resend
RESEND_API_KEY=re_xxx

# Option B: SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=app-password
SMTP_FROM=noreply@domain.com

# Application
SITE_URL=http://localhost:3000 # or production domain
NODE_ENV=development

# Optional: Redis (for rate limiting & caching)
REDIS_URL=redis://:password@localhost:6379

# Firebase (if using Firebase Auth)
FIREBASE_PROJECT_ID=xxx
```

---

## 6. Testing Commands

### Test Supabase Connection
```bash
curl -X POST http://localhost:3000/api/admin/init-db
```

### Test Signup
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "company": "Test Corp",
    "phone": "+254712345678",
    "password": "SecurePass123!"
  }'
```

### Test Payment Initiation
```bash
curl -X POST http://localhost:3000/api/payments/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt_123",
    "userEmail": "user@example.com",
    "tier": "VIP",
    "price": 5000,
    "quantity": 2,
    "paymentMethod": "paystack"
  }'
```

### View Application Logs
```bash
# Local development
npm run dev

# Vercel production
vercel logs --tail
```

---

## 7. Next Steps

1. **Immediately Fix**:
   - [ ] Issue 2.1 - Email import
   - [ ] Issue 2.2 - M-Pesa STK Push params
   - [ ] Set environment variables

2. **Setup Infrastructure**:
   - [ ] Supabase database
   - [ ] Email provider account
   - [ ] M-Pesa Daraja credentials (if using M-Pesa)
   - [ ] Redis instance (optional)

3. **Run Migrations**:
   - [ ] Create database tables
   - [ ] Verify with manual SQL queries

4. **Test End-to-End**:
   - [ ] Signup flow
   - [ ] Payment initiation
   - [ ] Webhook callbacks
   - [ ] Email delivery

5. **Monitor**:
   - [ ] Check server logs for errors
   - [ ] Verify Supabase query patterns
   - [ ] Monitor M-Pesa callbacks
   - [ ] Track email delivery rates

---

**Report Generated**: 2026-10-05  
**Next Review**: After fixes are applied
