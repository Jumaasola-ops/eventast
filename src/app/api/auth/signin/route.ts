import { NextRequest, NextResponse } from 'next/server';
import { auth as adminAuth, db } from '@/lib/firebaseAdmin';
import { generateToken, JWTPayload } from '@/lib/jwt';
import { getPg } from '@/lib/supabase';
import { redisIncr, redisSet } from '@/lib/redis';

const RATE_LIMIT_MAX_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_SECONDS = 15 * 60; // 15 minutes

/**
 * Check rate limiting based on IP using Redis
 */
async function checkRateLimit(identifier: string): Promise<boolean> {
  const key = `rate_limit:signin:${identifier}`;
  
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

const ADMIN_EMAIL = 'a.juma@eventast.co.ke';
const ADMIN_PASSWORD = 'EventAST@2026';

/**
 * Validate email format with strict rules
 */
function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254;
}

/**
 * Sanitize user input
 */
function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, '');
}

export async function POST(request: NextRequest) {
  try {
    // Check rate limiting
    const clientIP = getClientIP(request);
    const rateLimited = !(await checkRateLimit(clientIP));
    if (rateLimited) {
      return NextResponse.json(
        { error: 'Too many sign-in attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { email, password } = body;

    // Input validation
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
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

    const sanitizedEmail = sanitizeInput(email).toLowerCase();

    // Check for admin credentials first
    if (sanitizedEmail === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASSWORD) {
      // Create JWT payload for admin
      const adminPayload: JWTPayload = {
        userId: 'admin-001',
        userEmail: ADMIN_EMAIL,
        userName: 'Administrator',
        accountType: 'admin',
        firebaseUID: 'admin-001',
      };

      const token = generateToken(adminPayload);

      // Log admin sign-in activity
      console.info('[signin] Admin login successful:', ADMIN_EMAIL);

      // Log admin signin to Supabase
      try {
        const pg = getPg();
        if (pg) {
          const client = await pg.connect();
          try {
            await client.query(
              `INSERT INTO public.auth_audit_logs (user_email, event_type, ip_address, user_agent, status, device_info)
               VALUES ($1, $2, $3, $4, $5, $6)`,
              [
                ADMIN_EMAIL,
                'signin',
                clientIP,
                request.headers.get('user-agent'),
                'success',
                JSON.stringify({
                  browser: request.headers.get('user-agent')?.split(' ').pop() || 'unknown',
                }),
              ]
            );
          } finally {
            client.release();
          }
        }
      } catch (supabaseLogError) {
        console.warn('Failed to log admin signin to Supabase:', supabaseLogError);
      }

      // Set secure cookie with the token
      const response = NextResponse.json({
        success: true,
        message: 'Admin login successful',
        token,
      });

      response.cookies.set('auth_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });

      return response;
    }

    // Sign in with Firebase using identity toolkit
    try {
      const firebaseResponse = await fetch(
        'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' +
          process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: sanitizedEmail,
            password,
            returnSecureToken: true,
          }),
        }
      );

      if (!firebaseResponse.ok) {
        const errorData = await firebaseResponse.json();
        console.error('[signin] Firebase error:', errorData);
        return NextResponse.json(
          { error: 'Invalid email or password' },
          { status: 401 }
        );
      }

      const { idToken } = await firebaseResponse.json();

      // Verify the ID token using Firebase Admin SDK
      const decodedToken = await adminAuth.verifyIdToken(idToken);

      // Fetch user profile from Firestore
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();

      if (!userDoc.exists) {
        console.error('[signin] User profile not found for UID:', decodedToken.uid);
        return NextResponse.json(
          { error: 'User profile not found' },
          { status: 404 }
        );
      }

      const userData = userDoc.data();

      // Create JWT payload
      const payload: JWTPayload = {
        userId: decodedToken.uid,
        userEmail: decodedToken.email || email,
        userName: userData?.name,
        userPhone: userData?.phone,
        userCompany: userData?.company,
        accountType: 'organizer',
        firebaseUID: decodedToken.uid,
      };

      const token = generateToken(payload);

      // Log sign-in activity for security audit
      try {
        // Firestore audit log
        await db.collection('audit_logs').add({
          userId: decodedToken.uid,
          action: 'signin',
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
        if (pg) {
          const client = await pg.connect();
          try {
            await client.query(
              `INSERT INTO public.auth_audit_logs (user_id, user_email, event_type, ip_address, user_agent, status, device_info)
               VALUES ($1, $2, $3, $4, $5, $6, $7)`,
              [
                decodedToken.uid,
                decodedToken.email || sanitizedEmail,
                'signin',
                clientIP,
                request.headers.get('user-agent'),
                'success',
                JSON.stringify({
                  browser: request.headers.get('user-agent')?.split(' ').pop() || 'unknown',
                }),
              ]
            );
          } finally {
            client.release();
          }
        }
      } catch (supabaseLogError) {
        console.warn('Failed to log to Supabase:', supabaseLogError);
      }

      // Create secure response
      const response = NextResponse.json(
        {
          success: true,
          message: 'Signed in successfully',
          user: {
            uid: decodedToken.uid,
            email: decodedToken.email,
            displayName: userData?.name,
            company: userData?.company,
          },
        },
        { status: 200 }
      );
    
      // Set secure HttpOnly cookie
      response.cookies.set('auth_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // false in development
        sameSite: 'lax', // Changed from 'strict' to 'lax' for better cookie persistence
        maxAge: 7 * 24 * 60 * 60, // 7 days
        path: '/',
      });

      console.log('[signin] Cookie set successfully, auth_token length:', token.length);

      return response;
    } catch (firebaseError) {
      console.error('[signin] Firebase authentication error:', firebaseError);
      return NextResponse.json(
        { error: 'Authentication failed' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Signin error:', error);
    return NextResponse.json(
      { error: 'Signin failed' },
      { status: 500 }
    );
  }
}
