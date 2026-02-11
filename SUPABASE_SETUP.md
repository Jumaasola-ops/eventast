# Supabase Setup - Database Auto-Population

Your EventAST application is now configured to automatically populate your Supabase database when you create events and book tickets.

## ✅ Current Status

Your `.env.local` file contains:
- ✅ `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- ✅ `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Anon key for client-side operations
- ✅ `SUPABASE_SERVICE_ROLE_KEY` - Service role key for server-side operations
- ✅ `DATABASE_URL` - PostgreSQL connection string

## 🔄 Data Flow

### Event Creation
1. User creates event at `/events/create`
2. Event data is sent to `/api/events` or `/backend/events`
3. **Supabase automatically creates:**
   - `events` table - stores event details
   - `e_{eventId}_bookings` table - stores event-specific bookings
   - `bookings_index` table - global index for all bookings

### Event Booking with Payment
1. User browses events at `/book`
2. Clicks event and fills booking form at `/events/[id]`
3. Completes payment (Paystack or M-Pesa)
4. **Payment verification triggers:**
   - Payment status is verified with payment provider
   - Booking is created in Supabase
   - `e_{eventId}_bookings` is populated
   - `bookings_index` is updated
   - Ticket email is sent to user
   - User sees booking confirmation with QR code

## 🧪 Testing the Setup

### Option 1: Quick Test (Node.js)
```bash
node test-supabase.js
```

### Option 2: Manual Test
1. **Create an event:**
   - Go to http://localhost:3000/events/create
   - Fill in event details
   - Click "Publish"
   - Check your Supabase dashboard at https://app.supabase.com

2. **Check if event is in database:**
   - Go to Supabase Dashboard
   - Select your project
   - Navigate to the `events` table
   - You should see your newly created event

3. **Book a ticket:**
   - Go to http://localhost:3000/book
   - Click on your event
   - Fill booking form
   - Complete payment (use test credentials)
   - Booking should appear in Supabase

## 📊 Database Tables Created Automatically

### `events` table
```
id (UUID) - auto-generated
title (text)
date (date)
time (text)
venue (text)
category (text)
banner_url (text)
description (text)
organizer (text)
contact (text)
capacity (integer)
tickets (JSONB) - array of {name, price}
created_at (timestamp)
```

### `bookings_index` table
```
code (text) - booking reference code
event_id (text)
user_email (text)
user_name (text)
tier (text)
price (numeric)
quantity (integer)
total (numeric)
payment_method (text)
payment_status (text)
payment_reference (text)
created_at (timestamp)
```

### `e_{eventId}_bookings` table (per-event)
```
id (UUID)
code (text)
user_email (text)
user_name (text)
tier (text)
price (numeric)
quantity (integer)
total (numeric)
status (text)
payment_method (text)
payment_status (text)
payment_reference (text)
created_at (timestamp)
```

## 🔍 Troubleshooting

### Events not showing in Supabase
1. Check browser console for errors
2. Check server logs: `npm run dev` output
3. Verify environment variables are set correctly:
   ```bash
   echo $NEXT_PUBLIC_SUPABASE_URL
   echo $SUPABASE_SERVICE_ROLE_KEY
   ```

### Bookings not appearing
1. Check that payment verification succeeded
2. Verify `DATABASE_URL` is correct
3. Check server logs for database connection errors
4. Ensure Supabase RLS policies allow writes

### Connection errors
1. Verify Supabase URL is correct (no trailing slash)
2. Check API keys haven't been rotated
3. Verify PostgreSQL connection string includes auth

## 🛠️ Environment Variables

All credentials are stored in `.env.local` (never commit this file):

```env
# Supabase API - Get from Supabase Dashboard → Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# PostgreSQL direct connection (from Supabase Dashboard → Database → Connection Pooling)
DATABASE_URL=postgresql://user:pass@host:6543/postgres
```

⚠️ **NEVER commit actual secrets to version control**

## 🔐 Security Notes

- ✅ Service role key is only used on server-side (`backend/` routes)
- ✅ Anon key is used for client-side queries
- ✅ Row-level security (RLS) policies manage access
- ✅ Never commit `.env.local` to git

## 📝 Next Steps

1. Test the setup with the test script
2. Create your first event
3. Make a test booking
4. Verify data in Supabase dashboard
5. Check email for booking confirmation
6. View booking confirmation with QR code

Happy bookings! 🎫
