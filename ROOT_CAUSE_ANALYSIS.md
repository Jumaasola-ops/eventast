# Event Fetch Issues - Root Cause Analysis

## 🔴 PRIMARY ISSUE: Routes in Wrong Location

### The Problem
The app has routes in TWO locations:
1. **`/backend/`** - Root directory (NOT recognized by Next.js)
2. **`/src/app/api/`** - Proper Next.js app router location (WORKING)

**Why This Breaks:**
- Next.js App Router only recognizes routes in `src/app/`
- Routes in `/backend/` at the root are completely ignored
- When frontend calls `/backend/events`, Next.js responds with 404

### Current Structure
```
event_ast/
├── backend/              ❌ NOT IN src/app - IGNORED BY NEXT.JS
│   ├── events/
│   │   ├── route.ts      ❌ Cannot be accessed
│   │   └── [id]/
│   │       └── route.ts  ❌ Cannot be accessed
│   ├── bookings/
│   ├── payments/
│   └── ...
├── src/app/
│   └── api/
│       ├── events/
│       │   ├── route.ts  ✅ CAN be accessed at /api/events
│       │   └── [id]/
│       └── ...
```

---

## 🔴 SECONDARY ISSUE: Duplicate Routes

There are TWO implementations of the same endpoints:

| Endpoint | Backend Location | Frontend Uses |
|----------|-----------------|---------------|
| Events List | `/backend/events/route.ts` ❌ (404) | `/backend/events` ❌ |
| Events List | `/src/app/api/events/route.ts` ✅ | Not used ❌ |
| Event Detail | `/backend/events/[id]/route.ts` ❌ (404) | `/backend/events/:id` ❌ |
| Event Detail | `/src/app/api/events/[id]/route.ts` ✅ | Not used ❌ |
| Analytics | `/backend/events/[id]/analytics/route.ts` ❌ (404) | `/backend/events/:id/analytics` ❌ |
| Payments Initiate | `/src/app/api/payments/initiate/route.ts` ✅ | `/api/payments/initiate` ✅ |
| Upload | `/src/app/api/upload/route.ts` ✅ | `/api/upload` ✅ |

---

## 🔴 TERTIARY ISSUE: Missing Analytics Endpoint

**Frontend Requests:**
- `GET /backend/events/{id}/analytics`

**What Exists:**
- ❌ `/backend/events/[id]/analytics/route.ts` - Not accessible (in wrong directory)

**What's Missing:**
- ❌ `/src/app/api/events/[id]/analytics/route.ts` - Never created

---

## Why You See "Error 200 with 404"

**Flow:**
1. Frontend calls `/backend/events` → Gets 404 (route doesn't exist)
2. Frontend also tries `/api/events` in some places → Gets 200 (works!)
3. Some pages still try to access `/backend/events/[id]/analytics` → Gets 404
4. Mixed results: Some requests succeed (200), others fail (404)

---

## Frontend API Calls That Will Fail

| Page/Component | Endpoint | Status | Why |
|---|---|---|---|
| `/book` | GET `/backend/events` | 404 | Route in wrong location |
| `/events/[id]` | GET `/backend/events/[id]` | 404 | Route in wrong location |
| `/organizer/analytics` | GET `/backend/events/[id]/analytics` | 404 | Route missing entirely |
| `/events/create` | POST `/api/events` | 200 | ✅ Works (in src/app/api) |
| `/events/create` | POST `/api/upload` | 200 | ✅ Works (in src/app/api) |
| `/events/[id]` | POST `/api/payments/initiate` | 200 | ✅ Works (in src/app/api) |

---

## Solution

### Option 1: Move Routes to Correct Location (Recommended)
Move all `/backend/*` routes to `/src/app/api/` instead:

```
/backend/events/route.ts → /src/app/api/backend-events/route.ts
/backend/events/[id]/route.ts → /src/app/api/backend-events/[id]/route.ts
/backend/events/[id]/analytics/route.ts → /src/app/api/events/[id]/analytics/route.ts
```

Then update frontend to use `/api/backend-events` or just use existing `/api/events`

### Option 2: Create Symlinks or Aliases
Configure Next.js to recognize `/backend` routes (not standard, more complex)

### Option 3: Proxy/Alias Configuration
Set up rewrite rules in `next.config.ts` to redirect `/backend/*` to `/api/*`

---

## Recommended Fix Steps

1. **Delete `/backend` folder** - It's not being used
2. **Update Frontend** to use `/api/events` instead of `/backend/events`
3. **Create missing analytics route** at `/src/app/api/events/[id]/analytics/route.ts`
4. **Update all fetch calls** in components to use `/api/` paths

This makes the app properly aligned with Next.js App Router conventions.
