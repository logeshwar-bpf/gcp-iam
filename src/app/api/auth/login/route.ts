import { NextResponse } from 'next/server';
import { MOCK_USERS, signJWT, UserRole } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    // Rule: ONLY logeshwar2525@gmail.com is ADMIN. All other emails are Members
    const assignedRole: UserRole = cleanEmail === 'logeshwar2525@gmail.com' ? 'ADMIN' : 'MEMBER';

    const existingUser = MOCK_USERS[cleanEmail];
    let userName = cleanEmail.split('@')[0];

    if (existingUser) {
      userName = existingUser.name;
    }

    const userSession = {
      email: cleanEmail,
      name: userName,
      role: assignedRole,
      picture: `https://lh3.googleusercontent.com/a/default-user`,
    };

    const token = await signJWT(userSession);

    const response = NextResponse.json({
      success: true,
      user: userSession,
    });

    response.cookies.set({
      name: 'session_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (error) {
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
