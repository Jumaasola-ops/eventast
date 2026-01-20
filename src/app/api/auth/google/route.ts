import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebaseAdmin';
import { generateToken, JWTPayload } from '@/lib/jwt';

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
 * Sanitize user input
 */
function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, '');
}

/**
 * Verify Google ID token using Google's tokeninfo endpoint
 */
async function verifyGoogleToken(idToken: string) {
  try {
    // Verify with Google's tokeninfo endpoint
    const response = await fetch(
      `https://www.googleapis.com/oauth2/v1/tokeninfo?id_token=${idToken}`
    );

    if (!response.ok) {
      throw new Error('Token verification failed');
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(data.error_description || 'Token verification failed');
    }

    return {
      uid: data.user_id,
      email: data.email,
      name: data.name,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Token verification failed';
    throw new Error(`Failed to verify Google token: ${message}`);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get Authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing authorization token' },
        { status: 401 }
      );
    }

    const idToken = authHeader.substring(7);

    // Verify Google ID token
    let tokenData;
    try {
      tokenData = await verifyGoogleToken(idToken);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { firstName, lastName, email, company, phone } = body;

    // Validate required fields
    if (!firstName || !lastName || !email) {
      return NextResponse.json(
        { error: 'First name, last name, and email are required' },
        { status: 400 }
      );
    }

    const sanitizedEmail = sanitizeInput(email).toLowerCase();
    const sanitizedFirstName = sanitizeInput(firstName);
    const sanitizedLastName = sanitizeInput(lastName);
    const sanitizedCompany = sanitizeInput(company || 'Google Sign-In User');

    // Check if user already exists in Firestore
    const existingUser = await db.collection('users').doc(tokenData.uid).get();

    if (!existingUser.exists) {
      // Create new user profile
      await db.collection('users').doc(tokenData.uid).set({
        userId: tokenData.uid,
        firebaseUID: tokenData.uid,
        email: sanitizedEmail,
        name: `${sanitizedFirstName} ${sanitizedLastName}`,
        firstName: sanitizedFirstName,
        lastName: sanitizedLastName,
        phone: phone || '',
        company: sanitizedCompany,
        authMethod: 'google',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Log the signin for audit
      await db.collection('audit_logs').add({
        userId: tokenData.uid,
        action: 'google_signin',
        timestamp: new Date(),
        ipAddress: getClientIP(request),
        userAgent: request.headers.get('user-agent'),
        email: sanitizedEmail,
      });
    } else {
      // Update existing user
      await db.collection('users').doc(tokenData.uid).update({
        updatedAt: new Date(),
        lastLogin: new Date(),
      });

      // Log the signin for audit
      await db.collection('audit_logs').add({
        userId: tokenData.uid,
        action: 'google_signin',
        timestamp: new Date(),
        ipAddress: getClientIP(request),
        userAgent: request.headers.get('user-agent'),
        email: sanitizedEmail,
      });
    }

    // Fetch user profile
    const userDoc = await db.collection('users').doc(tokenData.uid).get();
    const userData = userDoc.data();

    // Create JWT payload
    const payload: JWTPayload = {
      userId: tokenData.uid,
      userEmail: tokenData.email || sanitizedEmail,
      userName: userData?.name || `${sanitizedFirstName} ${sanitizedLastName}`,
      userPhone: userData?.phone || phone || '',
      userCompany: userData?.company || sanitizedCompany,
      accountType: 'organizer',
      firebaseUID: tokenData.uid,
    };

    const token = generateToken(payload);

    // Set secure cookie with JWT
    const response = NextResponse.json(
      {
        success: true,
        user: {
          id: tokenData.uid,
          email: sanitizedEmail,
          name: `${sanitizedFirstName} ${sanitizedLastName}`,
          company: sanitizedCompany,
        },
      },
      { status: 200 }
    );

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Google authentication failed';
    console.error('[POST /api/auth/google]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

