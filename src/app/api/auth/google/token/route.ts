import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { googleCredential } = body;

    if (!googleCredential) {
      return NextResponse.json(
        { error: 'Google credential is required' },
        { status: 400 }
      );
    }

    // Return the credential directly - it will be verified by the main auth endpoint
    return NextResponse.json(
      {
        idToken: googleCredential,
      },
      { status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Token exchange failed';
    console.error('[POST /api/auth/google/token]', message);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

