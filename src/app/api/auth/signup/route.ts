import { NextRequest, NextResponse } from 'next/server';
import { auth as adminAuth, db } from '@/lib/firebaseAdmin';
import { generateToken, JWTPayload } from '@/lib/jwt';
import { getPg } from '@/lib/supabase';
import { redisIncr, redisSet } from '@/lib/redis';

const RATE_LIMIT_MAX_ATTEMPTS = 3;
const RATE_LIMIT_WINDOW_SECONDS = 60 * 60; // 1 hour
const MAX_EMAIL_LENGTH = 254;
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 50;
const MIN_COMPANY_LENGTH = 2;
const MAX_COMPANY_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 12;
const MIN_PHONE_LENGTH = 7;

/**
 * Check rate limiting based on IP using Redis
 */
async function checkRateLimit(identifier: string): Promise<boolean> {
  const key = `rate_limit:signup:${identifier}`;
  
  try {
    const attempts = await redisIncr(key);
    
    // Set TTL on first attempt
    if (attempts === 1) {
      await redisSet(key, attempts, RATE_LIMIT_WINDOW_SECONDS);
    }
    
    return attempts < RATE_LIMIT_MAX_ATTEMPTS;
  } catch (error) {
    console.error('[Rate Limit] Redis error:', error);
    // Allow request if Redis is down (fail open)
    return true;
  }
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
  return emailRegex.test(email) && email.length <= MAX_EMAIL_LENGTH;
}

/**
 * Validate password strength
 */
function validatePasswordStrength(password: string): { valid: boolean; message?: string } {
  if (password.length < MIN_PASSWORD_LENGTH) return { valid: false, message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` };
  if (!/[A-Z]/.test(password)) return { valid: false, message: 'Password must contain uppercase letter' };
  if (!/[a-z]/.test(password)) return { valid: false, message: 'Password must contain lowercase letter' };
  if (!/[0-9]/.test(password)) return { valid: false, message: 'Password must contain number' };
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { valid: false, message: 'Password must contain special character' };
  }
  return { valid: true };
}

/**
 * Sanitize user input - removes leading/trailing whitespace and dangerous HTML characters
 */
function sanitizeInput(input: string): string {
  if (typeof input !== 'string') return '';
  return input.trim().replace(/[<>"'`]/g, '');
}

/**
 * Normalize phone number - removes whitespace and hyphens
 */
function normalizePhone(phone: string | null | undefined): string | undefined {
  if (!phone) return undefined;
  return phone.replace(/[\s\-()]/g, '');
}

/**
 * Parse user-agent string to extract browser info
 */
function extractBrowserInfo(userAgent: string | null): string {
  if (!userAgent) return 'unknown';
  // Extract browser name from user-agent
  if (userAgent.includes('Chrome')) return 'Chrome';
  if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('Edge')) return 'Edge';
  if (userAgent.includes('Opera') || userAgent.includes('OPR')) return 'Opera';
  return 'Unknown';
}

/**
 * Validate name format
 */
function validateName(name: string): boolean {
  return name.length >= MIN_NAME_LENGTH && name.length <= MAX_NAME_LENGTH && /^[a-zA-Z\s'-]+$/.test(name);
}

/**
 * Validate phone format (E.164 or basic format)
 */
function validatePhone(phone: string): boolean {
  if (!phone) return true; // Optional field
  // Allow various phone formats: +1234567890, 1234567890, etc.
  const cleaned = phone.replace(/[\s+\-()]/g, '');
  return cleaned.length >= MIN_PHONE_LENGTH && /^[0-9+]+$/.test(cleaned);
}

export async function POST(request: NextRequest) {
  try {
    // Check rate limiting
    const clientIP = getClientIP(request);
    const rateLimited = !(await checkRateLimit(clientIP));
    if (rateLimited) {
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
    if (company.length < MIN_COMPANY_LENGTH || company.length > MAX_COMPANY_LENGTH) {
      return NextResponse.json(
        { error: `Company name must be ${MIN_COMPANY_LENGTH}-${MAX_COMPANY_LENGTH} characters` },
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
    const sanitizedFirstName = sanitizeInput(firstName);
    const sanitizedLastName = sanitizeInput(lastName);
    const sanitizedCompany = sanitizeInput(company);
    const normalizedPhone = normalizePhone(phone);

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
        displayName: `${sanitizedFirstName} ${sanitizedLastName}`,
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
        name: `${sanitizedFirstName} ${sanitizedLastName}`,
        firstName: sanitizedFirstName,
        lastName: sanitizedLastName,
        company: sanitizedCompany,
        phone: normalizedPhone,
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

    // Create JWT payload
    const payload: JWTPayload = {
      userId: firebaseUser.uid,
      userEmail: sanitizedEmail,
      userName: `${sanitizedFirstName} ${sanitizedLastName}`,
      userPhone: normalizedPhone,
      userCompany: sanitizedCompany,
      accountType: 'organizer',
      firebaseUID: firebaseUser.uid,
    };

    const token = generateToken(payload);

    // Log signup activity to both Firestore and Supabase
    try {
      // Firestore audit log
      await db.collection('audit_logs').add({
        userId: firebaseUser.uid,
        action: 'signup',
        timestamp: new Date(),
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent'),
      });
    } catch (firestoreLogError) {
      console.warn('Failed to log to Firestore:', firestoreLogError);
    }

    // Log to Supabase auth_audit_logs table
    try {
      const pg = getPg();
      if (!pg) {
        console.warn('Supabase client is unavailable, skipping audit log');
      } else {
        let client;
        try {
          client = await pg.connect();
          const userAgent = request.headers.get('user-agent');
          const browserInfo = extractBrowserInfo(userAgent);
          
          await client.query(
            `INSERT INTO public.auth_audit_logs (user_id, user_email, event_type, ip_address, user_agent, status, device_info)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              firebaseUser.uid,
              sanitizedEmail,
              'signup',
              clientIP,
              userAgent,
              'success',
              JSON.stringify({
                browser: browserInfo,
              }),
            ]
          );
        } catch (queryError) {
          console.error('Supabase query failed:', queryError);
        } finally {
          if (client) {
            try {
              client.release();
            } catch (releaseError) {
              console.error('Failed to release Supabase client:', releaseError);
            }
          }
        }
      }
    } catch (supabaseLogError) {
      console.warn('Failed to initialize Supabase logging:', supabaseLogError);
    }

    // Create secure response
    const response = NextResponse.json(
      {
        success: true,
        message: 'Account created successfully',
        user: {
          uid: firebaseUser.uid,
          email: sanitizedEmail,
          displayName: `${sanitizedFirstName} ${sanitizedLastName}`,
          company: sanitizedCompany,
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
