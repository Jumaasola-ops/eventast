import { NextRequest, NextResponse } from 'next/server';
import { generateToken, JWTPayload } from '@/lib/jwt';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // Validate required fields
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // TODO: In production, query database and verify password with bcrypt
    // For now, we simulate successful signin
    
    const userId = 'user_' + Date.now();
    const userName = email.split('@')[0];

    const payload: JWTPayload = {
      userId,
      userEmail: email,
      userName,
      accountType: 'organizer',
    };

    const token = generateToken(payload);

    // Create response with HttpOnly cookie
    const response = NextResponse.json(
      {
        success: true,
        message: 'Signed in successfully',
        user: payload,
      },
      { status: 200 }
    );

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Signin error:', error);
    return NextResponse.json(
      { error: 'Signin failed' },
      { status: 500 }
    );
  }
}
