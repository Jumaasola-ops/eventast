import { NextRequest, NextResponse } from 'next/server';
import { auth as adminAuth, db } from '@/lib/firebaseAdmin';
import { generateToken, JWTPayload } from '@/lib/jwt';

// Rate limiting in-memory store (use Redis in production)
const rateLimitStore = new Map<string, { attempts: number; resetTime: number }>();

const RATE_LIMIT_MAX_ATTEMPTS = 3;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

/**
 * Check rate limiting based on IP
 */
function checkRateLimit(identifier: string): boolean {
  const now = Date.now();
  const record = rateLimitStore.get(identifier);

  if (!record || record.resetTime < now) {
    rateLimitStore.set(identifier, { attempts: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (record.attempts >= RATE_LIMIT_MAX_ATTEMPTS) {
    return false;
  }

  record.attempts++;
  return true;
}

/**
 * Get client IP address
 */
function getClientIP(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0] ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

/**
 * Validate email format with strict rules
 */
function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254;
}

/**
 * Validate password strength
 */
function validatePasswordStrength(password: string): { valid: boolean; message?: string } {
  if (password.length < 12) return { valid: false, message: 'Password must be at least 12 characters' };
  if (!/[A-Z]/.test(password)) return { valid: false, message: 'Password must contain uppercase letter' };
  if (!/[a-z]/.test(password)) return { valid: false, message: 'Password must contain lowercase letter' };
  if (!/[0-9]/.test(password)) return { valid: false, message: 'Password must contain number' };
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { valid: false, message: 'Password must contain special character' };
  }
  return { valid: true };
}

/**
 * Sanitize user input
 */
function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, '');
}

/**
 * Validate name format
 */
function validateName(name: string): boolean {
  return name.length >= 2 && name.length <= 50 && /^[a-zA-Z\s'-]+$/.test(name);
}

/**
 * Validate phone format (E.164 or basic format)
 */
function validatePhone(phone: string): boolean {
  if (!phone) return true; // Optional field
  // Allow various phone formats: +1234567890, 1234567890, etc.
  const cleaned = phone.replace(/[\s+\-()]/g, '');
  return cleaned.length >= 7 && /^[0-9+]+$/.test(cleaned);
}

export async function POST(request: NextRequest) {
  try {
    // Check rate limiting
    const clientIP = getClientIP(request);
    if (!checkRateLimit(clientIP)) {
      return NextResponse.json(
        { error: 'Too many sign-up attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { firstName, lastName, email, company, phone, password } = body;

    // Validate required fields
    if (!firstName || !lastName || !email || !company || !password) {
      return NextResponse.json(
        { error: 'First name, last name, email, company, and password are required' },
        { status: 400 }
      );
    }

    // Validate email format
    if (!validateEmail(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Validate names
    if (!validateName(firstName) || !validateName(lastName)) {
      return NextResponse.json(
        { error: 'Names must be 2-50 characters and contain only letters, spaces, hyphens, or apostrophes' },
        { status: 400 }
      );
    }

    // Validate phone only if provided
    if (phone && !validatePhone(phone)) {
      return NextResponse.json(
        { error: 'Invalid phone number format' },
        { status: 400 }
      );
    }

    // Validate company name
    if (company.length < 2 || company.length > 100) {
      return NextResponse.json(
        { error: 'Company name must be 2-100 characters' },
        { status: 400 }
      );
    }

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        { error: passwordValidation.message },
        { status: 400 }
      );
    }

    const sanitizedEmail = sanitizeInput(email).toLowerCase();

    // Check if user already exists
    try {
      await adminAuth.getUserByEmail(sanitizedEmail);
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      );
    } catch (error: any) {
      if (error.code !== 'auth/user-not-found') {
        throw error;
      }
    }

    // Create user in Firebase Authentication
    let firebaseUser;
    try {
      firebaseUser = await adminAuth.createUser({
        email: sanitizedEmail,
        password,
        displayName: `${sanitizeInput(firstName)} ${sanitizeInput(lastName)}`,
        disabled: false,
      });
    } catch (firebaseError: any) {
      console.error('Firebase user creation error:', firebaseError);
      if (firebaseError.code === 'auth/email-already-exists') {
        return NextResponse.json(
          { error: 'Email already registered' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: 'Failed to create account' },
        { status: 500 }
      );
    }

    // Store user profile in Firestore
    try {
      await db.collection('users').doc(firebaseUser.uid).set({
        uid: firebaseUser.uid,
        email: sanitizedEmail,
        name: `${sanitizeInput(firstName)} ${sanitizeInput(lastName)}`,
        firstName: sanitizeInput(firstName),
        lastName: sanitizeInput(lastName),
        company: sanitizeInput(company),
        phone: phone.replace(/[\s-]/g, ''),
        accountType: 'organizer',
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLogin: new Date(),
        emailVerified: false,
        twoFactorEnabled: false,
      });
    } catch (firestoreError) {
      // Rollback user creation if Firestore fails
      await adminAuth.deleteUser(firebaseUser.uid);
      console.error('Firestore error:', firestoreError);
      return NextResponse.json(
        { error: 'Failed to create user profile' },
        { status: 500 }
      );
    }

    // Generate custom token for immediate signin
    let _customToken;
    try {
      _customToken = await adminAuth.createCustomToken(firebaseUser.uid, {
        email: sanitizedEmail,
        role: 'organizer',
      });
    } catch (tokenError) {
      console.error('Token generation error:', tokenError);
      return NextResponse.json(
        { error: 'Failed to generate authentication token' },
        { status: 500 }
      );
    }

    // Create JWT payload
    const payload: JWTPayload = {
      userId: firebaseUser.uid,
      userEmail: sanitizedEmail,
      userName: `${sanitizeInput(firstName)} ${sanitizeInput(lastName)}`,
      userPhone: phone,
      userCompany: company,
      accountType: 'organizer',
      firebaseUID: firebaseUser.uid,
    };

    const token = generateToken(payload);

    // Log signup activity
    await db.collection('audit_logs').add({
      userId: firebaseUser.uid,
      action: 'signup',
      timestamp: new Date(),
      ipAddress: clientIP,
      userAgent: request.headers.get('user-agent'),
    });

    // Create secure response
    const response = NextResponse.json(
      {
        success: true,
        message: 'Account created successfully',
        user: {
          uid: firebaseUser.uid,
          email: sanitizedEmail,
          displayName: `${sanitizeInput(firstName)} ${sanitizeInput(lastName)}`,
          company: sanitizeInput(company),
        },
      },
      { status: 201 }
    );

    // Set secure HttpOnly cookie
    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production', // false in development
      sameSite: 'lax', // Changed from 'strict' to 'lax' for better cookie persistence
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Signup failed' },
      { status: 500 }
    );
  }
}
