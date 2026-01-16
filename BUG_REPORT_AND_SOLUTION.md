# Event Storage Issue - Bug Report & Solution

## Problems Identified

### 1. **PostgreSQL Connection Pooler Error**
**Error:** `SASL: SCRAM-SERVER-FINAL-MESSAGE: server signature is missing`
- **Cause:** The PostgreSQL connection via Supabase connection pooler is failing due to SSL/SASL authentication issues
- **Impact:** `ensureBaseTables()` function cannot create tables automatically
- **Status:** Critical

### 2. **Missing Database Tables**
**Error:** `Could not find the table 'public.events' in the schema cache`
- **Cause:** Because the PostgreSQL connection fails, the `events` table is never created in Supabase
- **Impact:** Events cannot be stored in the database and fall back to in-memory storage
- **Status:** Critical

### 3. **Row-Level Security Policy Blocking Storage**
**Error:** `[Error [StorageApiError]: new row violates row-level security policy]`
- **Cause:** RLS policies are too restrictive on the storage bucket
- **Impact:** File uploads (like event banners) are blocked
- **Status:** High Priority

### 4. **Missing Backend Routes**
**Error:** `GET /backend/events 404`
- **Cause:** The app references backend routes that don't exist in the current structure
- **Impact:** API fallback logic may not work as intended
- **Status:** Medium Priority

---

## Solutions

### Solution 1: Create Tables Directly in Supabase (Recommended)

**Steps:**
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project: `ihppegyrwmkqlytggebe`
3. Click **SQL Editor** → **New Query**
4. Copy the contents from `supabase_migration.sql` file in your project root
5. Run the query

This will:
- ✅ Create all required tables (`events`, `bookings_index`, `payments_sessions`, `users`, etc.)
- ✅ Create necessary indexes for performance
- ✅ Enable Row Level Security
- ✅ Create basic RLS policies to allow reads/writes

### Solution 2: Fix PostgreSQL Connection (Optional)

If you want to use the `ensureBaseTables()` auto-creation:

**Option A: Use Supabase Connection URL (not pooler)**
- Update `.env.local`:
  ```
  DATABASE_URL=postgresql://postgres.[project-id]:[password]@db.[project-id].supabase.co:5432/postgres
  ```
  - Remove the `:6543` port (that's for pooler)
  - Use port `5432` for direct connection

**Option B: Disable SSL for local pooler**
- The pooler may need SSL disabled; modify [src/lib/supabase.ts](src/lib/supabase.ts#L43):
  ```typescript
  return { rejectUnauthorized: false, sslmode: 'allow' };
  ```

### Solution 3: Fix RLS Policies for Storage (Optional)

1. Go to Supabase Dashboard → **Storage**
2. Click your storage bucket
3. Go to **Policies** tab
4. Add a policy allowing uploads:
   ```sql
   CREATE POLICY "allow_uploads" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'your-bucket-name');
   ```

---

## Recommended Action Plan

1. **Immediate:** Run the SQL migration using Solution 1
   - This will immediately fix the event storage issue
   
2. **Test:** Try creating an event again at http://localhost:3000/events/create

3. **Verify:** Check your Supabase dashboard to confirm the event is stored

4. **Optional:** Fix the PostgreSQL pooler connection for proper auto-table creation in the future

---

## Testing After Fix

Run the test script:
```bash
node test-supabase.mjs
```

Expected output:
```
✅ Supabase connection successful
   Found X events in the database
✅ PostgreSQL connection successful
   Found Y tables
```

---

## Files Involved

- [src/lib/supabase.ts](src/lib/supabase.ts) - Database initialization
- [src/app/api/events/route.ts](src/app/api/events/route.ts) - Event creation endpoint
- [supabase_migration.sql](supabase_migration.sql) - **Run this in Supabase SQL Editor**
- [test-supabase.mjs](test-supabase.mjs) - Testing script

---

## Additional Notes

- The app falls back to **in-memory storage** when database fails (see logs: "Falling back to in-memory store")
- This means events are only stored temporarily and lost on server restart
- Once tables are created in Supabase, events will persist permanently
- The in-memory fallback is intentional for development but should not be used in production
