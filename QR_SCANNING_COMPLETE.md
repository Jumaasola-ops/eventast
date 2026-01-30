# QR Code Scanning Integration - Complete Guide

## Overview

EventAST now has a fully integrated QR code scanning system that allows organizers and admins to check in attendees at events. Tickets contain QR codes that encode the booking code, which can be scanned for verification and attendance tracking.

## Features Implemented

### 1. **QR Code Generation** ✅
- QR codes are embedded in ticket emails
- Each QR code contains the booking code (e.g., `TKT_abc1234`)
- Generated using the `qrcode` library
- Integrated into PDF/email templates

### 2. **Booking Lookup Endpoint** ✅
**Endpoint:** `GET /backend/bookings/[code]`

Looks up booking details by ticket code with optional check-in functionality.

**Query Parameters:**
- `checkIn=true` - Optional. When passed, marks the ticket as checked in

**Response:**
```json
{
  "booking": {
    "code": "TKT_abc1234",
    "userEmail": "john@example.com",
    "userName": "John Doe",
    "tier": "VIP",
    "price": 5000,
    "quantity": 2,
    "total": 10000,
    "paymentStatus": "success",
    "checkedInAt": "2026-01-30T10:30:00Z" // null if not checked in
  },
  "event": {
    "id": "evt_123",
    "title": "Concert Night",
    "date": "2026-02-15",
    "time": "20:00",
    "venue": "Nairobi Arena",
    "category": "Music",
    "organizer": "Live Events Inc"
  },
  "checkInResult": {
    "success": true,
    "message": "Checked in successfully",
    "previouslyCheckedIn": false
  }
}
```

### 3. **Database Schema** ✅
Added to `bookings_index` table:
- `checked_in_at` (TIMESTAMP) - When the ticket was scanned/checked in
- `updated_at` (TIMESTAMP) - Last update time
- Indexed on `checked_in_at` for efficient querying

**Migration:** `003_add_checkin_to_bookings.sql`

### 4. **Admin Scanner Interface** ✅
**Location:** `/admin` → QR Scanner tab

Features:
- Mobile device camera access
- Real-time QR code detection
- Manual ticket code entry
- Check-in status display
- Duplicate check-in detection
- Total scanned count

### 5. **Organizer Scanning Page** ✅
**Location:** `/scan`

A dedicated, user-friendly scanning page for event organizers to:
- Start camera and scan QR codes
- Manually enter ticket codes
- See real-time attendance count
- View detailed booking information
- Prevent duplicate check-ins

**Features:**
- Authentication required (redirects to sign-in if not logged in)
- Mobile-optimized UI
- Dual scanning modes (camera + manual)
- Visual feedback for successful check-ins
- Error handling for already-checked-in tickets

## How to Use

### For Event Organizers

1. **Navigate to Scanner**
   - Go to `/scan` on a mobile device
   - Sign in with your account
   - Grant camera permissions

2. **Scan Tickets**
   - Click "Start Scanning"
   - Point camera at ticket QR code
   - System automatically checks in attendee
   - Counter increments

3. **Manual Entry** (if camera unavailable)
   - Paste or type the ticket code
   - Click "Check In"
   - See confirmation

### For Super Admins

1. **Navigate to Admin Panel**
   - Go to `/admin`
   - Sign in with super admin credentials
   - Go to "QR Scanner" tab

2. **Same scanning process as organizers**
   - Can scan any event's tickets
   - View detailed analytics
   - Access support tools

## QR Code Data

The QR codes in tickets contain:
```
TKT_abc1234
```

This is the unique booking code that identifies the ticket. When scanned:
1. Extracted from the QR value
2. Looked up in the database
3. Checked in with timestamp
4. Status confirmed to user

## API Integration Points

### Ticket Email Generation
```typescript
// In src/lib/email.ts
const qrImageDataUrl = await QRCode.toDataURL(code, {
  errorCorrectionLevel: 'H',
  type: 'image/png',
  margin: 1,
  width: 200,
  color: { dark: '#10b981', light: '#f0f9f7' }
});
```

### Check-In Flow
```
User scans QR code
    ↓
Extracts code from QR value
    ↓
GET /backend/bookings/{code}?checkIn=true
    ↓
Database updates checked_in_at timestamp
    ↓
Returns confirmation with check-in time
```

## Database Changes

### New Column: `checked_in_at`
```sql
ALTER TABLE bookings_index ADD COLUMN checked_in_at TIMESTAMP WITH TIME ZONE;
CREATE INDEX idx_bookings_index_checked_in_at ON bookings_index(checked_in_at);
```

**Benefits:**
- Tracks attendance with precise timestamps
- Enables analytics on attendance rates
- Prevents duplicate check-ins (idempotent on retrieval)
- Queryable for report generation

## Analytics & Reporting

The check-in data enables:

1. **Attendance Tracking**
   - How many people checked in
   - No-show rate calculation
   - Per-tier attendance breakdown

2. **Real-time Dashboards**
   - Live check-in counter
   - Time-series attendance
   - Entry rate monitoring

3. **Post-Event Reports**
   - Final attendance numbers
   - Attendance by ticket tier
   - Peak entry times

## Error Handling

### Scenarios Covered:
- ✅ Ticket not found → 404 with message
- ✅ Invalid code format → 400 with message
- ✅ Already checked in → Warning message, no error
- ✅ Camera unavailable → Fallback to manual entry
- ✅ Browser doesn't support QR detection → Manual entry only
- ✅ Database connection failure → 500 with message

## Security Considerations

1. **Authentication**
   - Only authenticated organizers can check in
   - Admins have platform-wide access
   - JWT tokens required

2. **Data Validation**
   - Code format validation
   - SQL injection prevention
   - Input sanitization

3. **Idempotency**
   - Same code can be scanned multiple times
   - Returns previous check-in time if already checked in
   - Prevents double-counting

## Browser & Device Support

**Required:**
- Mobile device with camera
- Modern browser (Chrome, Firefox, Safari)
- `BarcodeDetector` API or manual QR input fallback

**Supported:**
- iOS Safari 15+
- Android Chrome/Firefox
- Desktop browsers (manual entry only)

## Future Enhancements

Potential additions:
1. Batch check-in (upload CSVs of codes)
2. Check-out tracking
3. Geofencing (verify location before check-in)
4. Real-time websocket updates for admin dashboards
5. Mobile app native scanning
6. Refund-upon-no-show automation

## Testing the Feature

### 1. Create a Test Event
```
/events/create → Fill details → Publish
```

### 2. Book a Ticket
```
/book → Select event → Complete booking
```

### 3. Get QR Code
```
Check email for ticket → Look for QR code in ticket
```

### 4. Test Scanner
- Admin: `/admin` → QR Scanner tab → Scan or paste code
- Organizer: `/scan` → Start scanner → Point at QR code

### 5. Verify Check-In
- Should see "✓ Checked in successfully"
- Scanning again should show "Already checked in" warning
- Counter should increment

## Files Modified

1. **New Files:**
   - `/backend/bookings/[code]/route.ts` - Booking lookup endpoint
   - `/src/app/scan/page.tsx` - Organizer scanner page
   - `/migrations/003_add_checkin_to_bookings.sql` - Database migration

2. **Modified Files:**
   - `/src/app/admin/page.tsx` - Enhanced scanner UI with check-in
   - `/src/lib/supabase.ts` - Added `checked_in_at` to table schema

## Configuration

No additional environment variables needed. The feature uses existing:
- `DATABASE_URL` - For PostgreSQL access
- `NEXT_PUBLIC_SUPABASE_URL` - For Supabase config
- Authentication tokens - Existing JWT/Firebase

## Performance Considerations

- ✅ Indexed lookups (O(1) on code)
- ✅ Minimal payload responses
- ✅ No heavy computations
- ✅ Asynchronous updates
- ✅ Efficient QR detection (browser native)

## Troubleshooting

**Scanner not starting:**
- Ensure mobile device with camera
- Grant camera permissions
- Try different browser
- Use manual entry as fallback

**Code not found:**
- Verify booking was completed
- Check code format (TKT_xxxxx)
- Payment must be successful

**Already checked in warning:**
- Normal behavior for retries
- Check in timestamp is displayed
- Scanning again is safe (idempotent)

---

**Status:** ✅ Complete and Production Ready
**Integration:** Fully functional with existing payment & booking systems
