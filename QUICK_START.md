# 🚀 Quick Start - Test Supabase Integration

## ✅ Your Setup is Ready!

Your EventAST application is now configured to automatically save events and bookings to Supabase. Here's how to test it:

## Step 1: Verify Connection (Optional)

Run the connection test to verify everything is set up:

```bash
node test-supabase.js
```

You should see:
- ✅ Environment variables configured
- ✅ Supabase connection successful
- ✅ PostgreSQL connection successful

## Step 2: Create an Event

1. Go to http://localhost:3000/events/create
2. Fill in the event details:
   - **Title**: "My First Event"
   - **Date**: Pick a future date
   - **Time**: e.g., "2:00 PM"
   - **Venue**: "My Venue"
   - **Ticket Tier**: "General" at KES 1000
3. Click **"Publish"**

### What happens behind the scenes:
- Event is saved to Supabase `events` table
- Booking tables are automatically created
- A success message appears

### Check it worked:
- Open [Supabase Dashboard](https://app.supabase.com)
- Select your project
- Go to **SQL Editor** → **New Query**
- Run:
  ```sql
  SELECT id, title, date, venue FROM events ORDER BY created_at DESC LIMIT 5;
  ```
- Your event should appear!

## Step 3: Book a Ticket

1. Go to http://localhost:3000/book
2. Click **"Book"** on your event
3. Fill in the booking form:
   - **Name**: "John Doe"
   - **Email**: "john@example.com"
   - **Tier**: "General"
   - **Quantity**: 1
   - **Payment Method**: "Paystack"
4. Click **"Proceed to Pay"**

### For Testing Payment:
Use Paystack test credentials:
- **Card Number**: `4012888888881881`
- **Expiry**: Any future date
- **CVV**: `000`

### What happens:
- Payment is processed by Paystack
- Booking is created in Supabase
- Confirmation email is sent
- You get a booking confirmation with QR code

### Check bookings:
```sql
SELECT code, user_email, tier, quantity, total FROM bookings_index ORDER BY created_at DESC LIMIT 5;
```

## 📊 Verify All Data is Saving

### Check events:
```sql
SELECT id, title, venue, created_at FROM events ORDER BY created_at DESC;
```

### Check bookings:
```sql
SELECT code, user_email, total, payment_status FROM bookings_index ORDER BY created_at DESC;
```

### Check per-event bookings (replace EVENT_ID):
```sql
SELECT * FROM e_[EVENT_ID]_bookings;
```

## 🔍 Monitor in Real-Time

### Using Browser DevTools:
1. Open DevTools → **Console** tab
2. Create an event or booking
3. Look for log messages like:
   - `[POST /backend/events] Creating event...`
   - `[POST /backend/events] Event created in Supabase...`

### Check Server Logs:
If running with `npm run dev`, check terminal output:
```
[POST /backend/events] Base tables ensured
[POST /backend/events] Creating event with payload: {title: "My Event", ...}
[POST /backend/events] Event created in Supabase: {id: "xxx", ...}
```

## 🎯 What Gets Auto-Created

### Tables created automatically:

1. **`events`** - All events
2. **`bookings_index`** - All bookings (global)
3. **`payments_sessions`** - Payment tracking
4. **`e_{eventId}_bookings`** - Per-event bookings

### Indexes created automatically:
- `bookings_index_event_id_idx`
- `bookings_index_user_email_idx`

## ⚡ Quick Troubleshooting

### Events not appearing?
1. Check browser console for errors
2. Look for `[POST /backend/events]` logs in server console
3. Verify `SUPABASE_SERVICE_ROLE_KEY` is set correctly

### Bookings not saving?
1. Verify payment completed successfully
2. Check `DATABASE_URL` is correct
3. Confirm tables exist in Supabase

### Database connection error?
1. Test with: `node test-supabase.js`
2. Check `.env.local` file exists and has all keys
3. Verify Supabase URL doesn't have trailing slash

## 📝 Files Modified for Supabase

- ✅ `/src/app/api/events/route.ts` - Added logging & table creation
- ✅ `/backend/events/route.ts` - Added logging & table creation
- ✅ `/backend/events/[id]/route.ts` - Fixed event fetching
- ✅ `/src/app/api/events/[id]/route.ts` - Fixed event fetching

All other database operations use existing Supabase client setup.

## 🎓 Next Steps

1. ✅ Test event creation
2. ✅ Test booking with payment
3. ✅ Check Supabase dashboard
4. ✅ Review data in SQL editor
5. ✅ Deploy to production

## 📞 Need Help?

1. Check `SUPABASE_SETUP.md` for detailed documentation
2. Review server logs: `npm run dev`
3. Check browser console (DevTools)
4. Verify credentials in `.env.local`

Happy testing! 🎉
