# EventAST - Project Architecture & Skeleton

## 📁 Project Structure

```
event_ast/
├── 📂 src/
│   ├── 📂 app/                          # Next.js App Router
│   │   ├── 📂 api/                      # Backend API Routes
│   │   │   ├── 📂 auth/
│   │   │   │   ├── signup/route.ts      # User registration
│   │   │   │   ├── signin/route.ts      # User login
│   │   │   │   ├── logout/route.ts      # User logout
│   │   │   │   └── me/route.ts          # Get current user
│   │   │   ├── 📂 events/
│   │   │   │   ├── route.ts             # List/create events
│   │   │   │   └── 📂 [id]/
│   │   │   │       ├── route.ts         # Get/update event
│   │   │   │       └── analytics/route.ts # Event analytics
│   │   │   ├── 📂 bookings/
│   │   │   │   └── route.ts             # Manage bookings
│   │   │   ├── 📂 payments/
│   │   │   │   ├── 📂 initiate/
│   │   │   │   │   └── route.ts         # Start payment
│   │   │   │   └── 📂 verify/
│   │   │   │       └── 📂 paystack/
│   │   │   │           └── route.ts     # Verify payment
│   │   │   ├── 📂 admin/
│   │   │   │   └── route.ts             # Admin operations
│   │   │   ├── 📂 users/
│   │   │   │   └── 📂 sync/
│   │   │   │       └── route.ts         # Sync user data
│   │   │   └── 📂 upload/
│   │   │       └── route.ts             # File upload
│   │   │
│   │   ├── 📂 auth/                     # Authentication Pages
│   │   │   ├── page.tsx                 # Choice screen
│   │   │   ├── 📂 signup/
│   │   │   │   └── page.tsx             # Signup form
│   │   │   └── 📂 signin/
│   │   │       └── page.tsx             # Signin form
│   │   │
│   │   ├── 📂 dashboard/                # Organizer Dashboard
│   │   │   └── page.tsx                 # Main dashboard
│   │   │
│   │   ├── 📂 events/                   # Event Pages
│   │   │   ├── page.tsx                 # Browse events
│   │   │   ├── 📂 [id]/
│   │   │   │   └── page.tsx             # Event details
│   │   │   └── 📂 create/
│   │   │       └── page.tsx             # Create event form
│   │   │
│   │   ├── 📂 book/                     # Event Booking
│   │   │   └── page.tsx                 # Booking page
│   │   │
│   │   ├── 📂 bookings/
│   │   │   └── 📂 [code]/
│   │   │       └── page.tsx             # Booking confirmation
│   │   │
│   │   ├── 📂 payments/
│   │   │   └── 📂 return/
│   │   │       └── 📂 paystack/
│   │   │           └── page.tsx         # Payment return
│   │   │
│   │   ├── 📂 organizer/
│   │   │   └── 📂 analytics/
│   │   │       └── page.tsx             # Analytics dashboard
│   │   │
│   │   ├── 📂 scan/
│   │   │   └── page.tsx                 # QR code scanner
│   │   │
│   │   ├── 📂 admin/
│   │   │   └── page.tsx                 # Admin panel
│   │   │
│   │   ├── 📂 about/
│   │   │   └── page.tsx                 # About page
│   │   │
│   │   ├── 📂 sign-in/ & 📂 sign-up/    # Legacy auth (kept for compatibility)
│   │   │
│   │   ├── page.tsx                     # Homepage
│   │   ├── layout.tsx                   # Root layout
│   │   └── globals.css                  # Global styles
│   │
│   ├── 📂 components/                   # Reusable Components
│   │   ├── Navigation.tsx               # Header/nav
│   │   ├── Hero.tsx                     # Landing hero
│   │   ├── Featured.tsx                 # Featured events
│   │   ├── Categories.tsx               # Category selector
│   │   ├── SearchBar.tsx                # Search component
│   │   ├── UpcomingCarousel.tsx         # Events carousel
│   │   ├── AboutCards.tsx               # Info cards
│   │   ├── Footer.tsx                   # Footer
│   │   ├── CreateNowButton.tsx          # CTA button
│   │   ├── index.ts                     # Component exports
│   │   └── 📂 dashboard/
│   │       ├── MyBookings.tsx           # User bookings tab
│   │       ├── ETickets.tsx             # User tickets tab
│   │       ├── PaymentHistory.tsx       # Payments tab
│   │       └── ProfileManagement.tsx    # Profile tab
│   │
│   ├── 📂 hooks/                        # Custom React Hooks
│   │   └── useAuth.ts                   # Authentication hook
│   │
│   ├── 📂 lib/                          # Utility Libraries
│   │   ├── jwt.ts                       # JWT token management
│   │   ├── db.ts                        # Database utilities
│   │   ├── supabase.ts                  # Supabase client
│   │   ├── bookings.ts                  # Booking logic
│   │   ├── payments.ts                  # Payment logic
│   │   └── email.ts                     # Email utilities
│   │
│   ├── 📂 types/                        # TypeScript Types
│   │   └── pg-shim.d.ts                 # PostgreSQL types
│   │
│   ├── 📂 utils/                        # Helper Functions
│   │   └── generateTicket.js            # Ticket generation
│   │
│   └── 📂 routes/
│       └── ticket.js                    # Ticket route handler
│
├── 📂 backend/                          # Duplicate backend routes (legacy)
│   ├── 📂 events/
│   ├── 📂 bookings/
│   ├── 📂 payments/
│   ├── 📂 admin/
│   └── 📂 users/
│
├── 📂 public/                           # Static assets
│   └── 📂 favicons/
│
├── 📂 scripts/                          # Build scripts
│
├── 📋 Configuration Files
│   ├── package.json                     # Dependencies
│   ├── tsconfig.json                    # TypeScript config
│   ├── next.config.ts                   # Next.js config
│   ├── tailwind.config.js               # Tailwind CSS config
│   ├── postcss.config.mjs                # PostCSS config
│   ├── eslint.config.mjs                # ESLint config
│   ├── .env.local                       # Environment variables
│   └── .gitignore
│
└── 📄 Documentation
    ├── README.md
    ├── SUPABASE_SETUP.md
    ├── QUICK_START.md
    ├── ROOT_CAUSE_ANALYSIS.md
    └── COMPLETE_FIX_SUMMARY.md
```

---

## 🏗️ Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      FRONTEND (Next.js)                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Homepage   │  │   Dashboard  │  │ Event Pages  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Auth Flow  │  │   Bookings   │  │  Payments    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│       │                   │                  │               │
│       └───────────────────┼──────────────────┘               │
│                           ▼                                   │
│              useAuth Hook + Components                       │
│              (React Context, State Mgmt)                     │
└────────────────────────────┬────────────────────────────────┘
                             │ HTTP Requests
                             ▼
┌─────────────────────────────────────────────────────────────┐
│                  BACKEND API (Next.js)                       │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Authentication Routes                  │   │
│  │  POST /api/auth/signup    POST /api/auth/signin    │   │
│  │  POST /api/auth/logout    GET  /api/auth/me        │   │
│  │                                                      │   │
│  │              JWT Token Generation                   │   │
│  │       (HttpOnly Cookies + 7-day expiration)        │   │
│  └─────────────────────────────────────────────────────┘   │
│                           │                                  │
│  ┌────────────────────────┼────────────────────────────┐   │
│  │                        ▼                            │   │
│  │  ┌──────────────┐  ┌──────────────────────────┐   │   │
│  │  │ Events API   │  │ Bookings & Payments      │   │   │
│  │  │ /api/events  │  │ /api/bookings            │   │   │
│  │  │              │  │ /api/payments/initiate   │   │   │
│  │  └──────────────┘  └──────────────────────────┘   │   │
│  │  ┌──────────────┐  ┌──────────────────────────┐   │   │
│  │  │  Admin API   │  │  Analytics & Reporting   │   │   │
│  │  │ /api/admin   │  │ /api/events/[id]/        │   │   │
│  │  │              │  │   analytics              │   │   │
│  │  └──────────────┘  └──────────────────────────┘   │   │
│  └────────────────────────┬─────────────────────────┘   │
│                           │                              │
└───────────────────────────┼──────────────────────────────┘
                            │ Database Queries
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              DATABASE (Supabase PostgreSQL)                 │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Users Table  │  │ Events Table  │  │Bookings Tbl  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Payments Tbl │  │ Tickets Tbl   │  │ Analytics    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
└─────────────────────────────────────────────────────────────┘
                            │
            ┌───────────────┴───────────────┐
            ▼                               ▼
    ┌──────────────────┐           ┌──────────────────┐
    │ Email Service    │           │ Payment Provider │
    │ (Nodemailer)     │           │ (Paystack/M-Pesa)│
    └──────────────────┘           └──────────────────┘
```

---

## 🔄 Data Flow

### **User Registration Flow**
```
User fills signup form
         │
         ▼
POST /api/auth/signup
         │
         ├─ Validate input
         ├─ Generate JWT token
         ├─ Set HttpOnly cookie
         └─ Return success
         │
         ▼
Frontend redirects to /dashboard
         │
         ▼
useAuth hook validates user via /api/auth/me
         │
         ▼
Display user dashboard
```

### **Event Creation Flow**
```
Organizer fills event form
         │
         ▼
POST /api/events
         │
         ├─ Verify JWT from cookie
         ├─ Validate event data
         ├─ Store in Supabase
         ├─ Generate event ID
         └─ Return event details
         │
         ▼
Create successful notification
```

### **Event Booking & Payment Flow**
```
User selects event
         │
         ▼
Clicks "Book Event"
         │
         ▼
POST /api/payments/initiate
         │
         ├─ Create booking record
         ├─ Get payment session
         └─ Return payment URL
         │
         ▼
Redirect to Paystack
         │
         ▼
User completes payment
         │
         ▼
Paystack webhook to /backend/payments/webhook/paystack
         │
         ├─ Verify payment signature
         ├─ Update booking status
         ├─ Generate ticket
         ├─ Send confirmation email
         └─ Update analytics
         │
         ▼
User receives email with QR code
```

---

## 📊 Key Components & Relationships

### **Authentication Layer**
```
useAuth Hook
    │
    ├─ Calls /api/auth/me
    ├─ Validates JWT cookie
    ├─ Updates user state
    └─ Triggers redirects
    
    Used by:
    ├─ /dashboard (protected)
    ├─ /events/create (protected)
    └─ /organizer/analytics (protected)
```

### **Event Management System**
```
Event Creation
    │
    ├─ CreateEventPage component
    │   └─ POST /api/events
    │
    ├─ Stores in events table
    │
    ├─ Creates ticket tiers
    │
    └─ Generates event ID
    
Event Display
    │
    ├─ Events browsing page
    │   └─ GET /api/events
    │
    ├─ Event detail page
    │   └─ GET /api/events/[id]
    │
    └─ Featured component
```

### **Booking & Payment System**
```
Booking Process
    │
    ├─ Book page (GET /api/events)
    │
    ├─ Event detail page
    │
    ├─ Initiate payment
    │   └─ POST /api/payments/initiate
    │
    ├─ Payment gateway (Paystack)
    │
    ├─ Payment verification
    │   └─ POST /api/payments/verify/paystack
    │
    ├─ Create booking record
    │
    ├─ Generate ticket
    │
    ├─ Send email with QR code
    │
    └─ Display confirmation
```

### **Dashboard System**
```
Dashboard (Protected Route)
    │
    ├─ useAuth validation
    │
    ├─ Four Tabs:
    │   ├─ MyBookings
    │   │   └─ GET /api/bookings
    │   │
    │   ├─ ETickets
    │   │   └─ Display generated tickets
    │   │
    │   ├─ PaymentHistory
    │   │   └─ GET /api/payments/history
    │   │
    │   └─ ProfileManagement
    │       └─ GET /api/users/[id]
    │
    └─ Analytics (for organizers)
        └─ GET /api/events/[id]/analytics
```

---

## 🔐 Authentication & Security

### **JWT Token Structure**
```
JWTPayload {
  userId: string;
  userEmail: string;
  userName: string;
  userPhone?: string;
  userCompany?: string;
  accountType: string;
}

Stored in: HttpOnly Cookie (NOT localStorage)
Expires: 7 days
Secure: HTTPS only in production
SameSite: Lax (CSRF protection)
```

### **Protected Route Pattern**
```
@page.tsx
  ├─ useAuth('/auth') hook
  ├─ Checks if user authenticated
  ├─ Redirects to /auth if not
  └─ Renders component if authenticated
```

---

## 📦 Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend Framework** | Next.js 15.4.6 |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS 4 |
| **Authentication** | JWT + HttpOnly Cookies |
| **Database** | Supabase (PostgreSQL) |
| **Payment** | Paystack / M-Pesa |
| **Email** | Nodemailer |
| **PDF/QR Code** | pdf-lib, qrcode |
| **Icons** | Material-UI, Lucide React |
| **State Management** | React Hooks |
| **UI Components** | Custom + Material-UI |

---

## 🚀 API Endpoints Summary

### **Authentication**
- `POST /api/auth/signup` - Register organizer
- `POST /api/auth/signin` - Login organizer
- `POST /api/auth/logout` - Logout organizer
- `GET /api/auth/me` - Get current user

### **Events**
- `GET /api/events` - List all events
- `POST /api/events` - Create new event
- `GET /api/events/[id]` - Get event details
- `PATCH /api/events/[id]` - Update event
- `GET /api/events/[id]/analytics` - Get event analytics

### **Bookings**
- `GET /api/bookings` - List user bookings
- `POST /api/bookings` - Create booking
- `GET /api/bookings/[code]` - Get booking details

### **Payments**
- `POST /api/payments/initiate` - Start payment session
- `POST /api/payments/verify/paystack` - Verify payment
- `POST /backend/payments/webhook/paystack` - Paystack webhook
- `POST /backend/payments/webhook/mpesa` - M-Pesa webhook

### **Admin**
- `GET /api/admin` - Admin dashboard data
- `POST /api/admin/users/[id]` - Manage users

### **Utilities**
- `POST /api/upload` - Upload files
- `POST /api/users/sync` - Sync user data

---

## 📂 Key Features

✅ **User Authentication** - JWT-based with HttpOnly cookies
✅ **Event Management** - Create, browse, and manage events
✅ **Booking System** - Create and track event bookings
✅ **Payment Integration** - Paystack & M-Pesa support
✅ **Email Notifications** - Automated email confirmations
✅ **QR Code Tickets** - Generate tickets with QR codes
✅ **Analytics** - Event performance insights
✅ **Admin Panel** - Manage users and events
✅ **Responsive UI** - Mobile-friendly design
✅ **Protected Routes** - Organizer-only pages

---

## 🔄 Page Structure

### **Public Pages**
- `/` - Homepage with hero, featured events
- `/about` - About page
- `/events` - Browse all events
- `/events/[id]` - Event details with booking
- `/book` - Booking page
- `/auth` - Authentication choice screen
- `/auth/signup` - Register new organizer
- `/auth/signin` - Login organizer

### **Protected Pages (Organizer Only)**
- `/dashboard` - Organizer dashboard (bookings, tickets, payments, profile)
- `/events/create` - Create new event
- `/organizer/analytics` - View event analytics
- `/admin` - Admin panel
- `/scan` - QR code scanner for ticket validation

### **Post-Transaction Pages**
- `/bookings/[code]` - Booking confirmation
- `/payments/return/paystack` - Payment return page

---

## 🎯 User Journeys

### **Organizer Journey**
```
1. Visit homepage → 2. Click "Create Event" 
   → 3. Redirected to /auth
   → 4. Sign up at /auth/signup
   → 5. Redirected to /dashboard
   → 6. Click "Create Event"
   → 7. Fill event form at /events/create
   → 8. Event published
   → 9. View analytics at /organizer/analytics
```

### **Attendee Journey**
```
1. Visit homepage
   → 2. Browse events at /events
   → 3. Click event → /events/[id]
   → 4. Click "Book" → /book
   → 5. Fill booking form
   → 6. Initiate payment
   → 7. Complete payment at Paystack
   → 8. Receive confirmation email with QR
   → 9. View ticket in organizer's app
```

---

## 🔗 File Dependencies

```
useAuth Hook
    ↓
    ├─ Used by: Dashboard, Create Event, Analytics pages
    └─ Uses: /api/auth/me

Signup Form
    ↓
    └─ Calls: /api/auth/signup → JWT generation

Signin Form
    ↓
    └─ Calls: /api/auth/signin → JWT generation

Event Creation
    ↓
    └─ Calls: /api/events → Database storage

Payment Initiation
    ↓
    └─ Calls: /api/payments/initiate → Paystack session

Payment Verification
    ↓
    ├─ Calls: /api/payments/verify/paystack
    └─ Triggers: Email, Analytics update, Ticket generation
```

---

This documentation provides a complete overview of your EventAST project architecture! 🎉
