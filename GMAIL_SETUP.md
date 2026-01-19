# How to Get Gmail App Password

## Step 1: Enable 2-Factor Authentication
1. Go to https://myaccount.google.com/security
2. Click "2-Step Verification" 
3. Follow the setup process

## Step 2: Generate App Password
1. Go to https://myaccount.google.com/apppasswords
2. Select "Mail" and "Windows Computer" (or your device)
3. Click "Generate"
4. Copy the 16-character password (it will have spaces, copy without spaces)

## Step 3: Add to .env.local
Create or update `.env.local` with:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=jumaasola@gmail.com
SMTP_PASS=your-16-char-app-password-without-spaces
SMTP_FROM=jumaasola@gmail.com
```

## Step 4: Run the Test
```bash
node test-ticket-email.js
```

You should receive a test ticket email within seconds!
