# Events Fetch Problem - Comprehensive Analysis

## Executive Summary
**Events cannot be fetched because there are TWO conflicting API endpoints returning different data structures, and the frontend is using the wrong route.**

---

## Issues Found

### 🔴 Issue #1: TWO Different Event API Endpoints

**Endpoint 1: `/backend/events` (Legacy - Currently Used)**
- Location: [backend/events/route.ts](backend/events/route.ts)
- Returns: `{ events: [...] }`
- Status: **Works but no data sanitization**
- Frontend uses: ✅ **This endpoint** (book page fetches from here)

**Endpoint 2: `/api/events` (Modern - Not Used)**
- Location: [src/app/api/events/route.ts](src/app/api/events/route.ts)
- Returns: `{ events: [...] }`
- Status: **Has JSON sanitization but frontend ignores it**
- Frontend uses: ❌ **Not called**

**Problem**: You have duplicate endpoints doing the same thing!

---

### 🔴 Issue #2: Missing JSON Sanitization in Backend Route

**File**: [backend/events/route.ts](backend/events/route.ts)

**Current Code (Line 10-11):**
```typescript
const { data, error } = await supabase.from('events').select('*').order('date', { ascending: true });
if (error) throw error;
return NextResponse.json({ events: data ?? [] });
```

**Problem**: 
- Does NOT sanitize the `tickets` field
- If tickets contain malformed JSON, it will crash when frontend tries to parse it
- No error handling for bad data

**Fixed Code** (already applied to `/api/events`):
```typescript
const events = (data ?? []).map((event: any) => ({
  ...event,
  tickets: Array.isArray(event.tickets) ? event.tickets : (typeof event.tickets === 'string' ? JSON.parse(event.tickets) : [])
}));
return NextResponse.json({ events });
```

---

### 🔴 Issue #3: Database Schema Mismatch

**Frontend Expected Field Names:**
```typescript
banner_url, description, organizer, contact, capacity
```

**What's Being Stored:**
```typescript
bannerUrl (in some places), description, organizer, contact, capacity
```

**In Database** (Supabase):
```sql
banner_url, description, organizer, contact, capacity
```

**Problem**: Inconsistent field naming between:
- Frontend sends: `bannerUrl`
- Database stores: `banner_url`
- API returns: `banner_url` ✅

---

### 🟡 Issue #4: Tickets Field Type Mismatch

**In Frontend:**
```typescript
tickets?: { name: string; price: number }[];
```

**In Database (Supabase):**
```sql
tickets jsonb NULL
```

**Problem**: 
- Some events have `tickets` as STRING instead of JSONB
- Parser crashes when trying to parse malformed JSON
- No validation when inserting

---

## Data Flow Analysis

### ✅ Event Creation Flow (WORKS)
```
Frontend Form → POST /backend/events 
  ↓ 
Create event with tickets as array: [{ name, price }]
  ↓
Insert to Supabase → tickets stored as JSONB
  ↓
Response sent back
```

### ❌ Event Fetching Flow (BROKEN)
```
Frontend → GET /backend/events
  ↓
Supabase query: SELECT * FROM events
  ↓
Return raw data WITHOUT sanitization
  ↓
Frontend receives event with:
   - tickets might be: STRING, JSONB, NULL, or MALFORMED
  ↓
Frontend tries to parse → JSON.parse FAILS
  ↓
Events list shows as empty or errors
```

---

## Root Causes

| Issue | Cause | Impact |
|-------|-------|--------|
| No JSON sanitization | [backend/events/route.ts](backend/events/route.ts) line 10-11 not filtering data | Malformed tickets crash frontend |
| Duplicate endpoints | 2 different routes (`/backend/events` vs `/api/events`) | Confusion & inconsistent fixes |
| Tickets type inconsistency | Some INSERT as STRING, some as JSONB | Parser can't handle both |
| Missing validation | No schema validation on INSERT | Dirty data in database |

---

## Solutions

### Solution 1: Fix the Backend Route (Immediate)
Update [backend/events/route.ts](backend/events/route.ts) to sanitize data:

```typescript
export async function GET() {
  if (supabase) {
    try {
      await ensureBaseTables();
      const { data, error } = await supabase.from('events').select('*').order('date', { ascending: true });
      if (error) throw error;
      
      // SANITIZE tickets field
      const events = (data ?? []).map((event: any) => ({
        ...event,
        tickets: Array.isArray(event.tickets) 
          ? event.tickets 
          : (typeof event.tickets === 'string' ? JSON.parse(event.tickets) : [])
      }));
      
      return NextResponse.json({ events });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to fetch events';
      console.error('[GET /backend/events] Supabase error:', message);
      console.log('[GET /backend/events] Falling back to in-memory store');
      return NextResponse.json({ events: listMemoryEvents() });
    }
  }
  const events = listMemoryEvents();
  return NextResponse.json({ events });
}
```

### Solution 2: Fix Existing Data in Database
Run in Supabase SQL Editor:
```sql
-- Convert all tickets to proper JSONB format
UPDATE events
SET tickets = CASE 
  WHEN tickets IS NULL THEN '[]'::jsonb
  WHEN tickets::text = '' THEN '[]'::jsonb
  WHEN tickets::text = 'null' THEN '[]'::jsonb
  WHEN jsonb_typeof(tickets) = 'array' THEN tickets
  ELSE '[]'::jsonb
END;
```

### Solution 3: Consolidate API Routes
Delete `/api/events` and keep only `/backend/events`, OR reverse it - make `/api/events` the primary route and update frontend.

---

## Files That Need Changes

| File | Change | Priority |
|------|--------|----------|
| [backend/events/route.ts](backend/events/route.ts) | Add JSON sanitization to GET | 🔴 HIGH |
| [src/lib/supabase.ts](src/lib/supabase.ts) | Add validation on INSERT | 🟡 MEDIUM |
| Supabase Database | Fix malformed tickets data | 🔴 HIGH |
| [src/app/book/page.tsx](src/app/book/page.tsx) | Add error boundary for parse errors | 🟡 MEDIUM |

---

## Current Status

✅ Tables exist in Supabase  
✅ Events are being created  
❌ Events contain malformed tickets  
❌ Backend route doesn't sanitize  
❌ Frontend crashes parsing bad data  
❌ No validation on INSERT  

**Why you can't fetch events:**
1. Event is created with `tickets` as array
2. Stored in Supabase as JSONB or corrupted
3. When fetched, frontend receives `tickets` field
4. Frontend tries to display but encounters malformed JSON
5. Parser crashes silently → events appear as empty list
