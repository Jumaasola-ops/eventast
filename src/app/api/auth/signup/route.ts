import { NextRequest, NextResponse } from 'next/server';
import { generateToken, JWTPayload } from '@/lib/jwt';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { firstName, lastName, email, company, phone, password } = body;

    // Validate required fields
    if (!firstName || !lastName || !email || !company || !password) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // TODO: In production, hash password with bcrypt and store in database
    // For now, we simulate successful signup
    
    const userId = 'user_' + Date.now();
    const payload: JWTPayload = {
      userId,
      userEmail: email,
      userName: `${firstName} ${lastName}`,
      userPhone: phone,
      userCompany: company,
      accountType: 'organizer',
    };

    const token = generateToken(payload);

    // Create response with HttpOnly cookie
    const response = NextResponse.json(
      {
        success: true,
        message: 'Account created successfully',
        user: payload,
      },
      { status: 201 }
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
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Signup failed' },
      { status: 500 }
    );
  }
}
