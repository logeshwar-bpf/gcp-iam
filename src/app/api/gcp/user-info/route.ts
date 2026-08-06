import { NextResponse } from 'next/server';

export async function GET() {
  const token = process.env.GCP_ACCESS_TOKEN;

  if (!token) {
    return NextResponse.json({ configured: false, tokenInfo: null });
  }

  try {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${token}`);
    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json({
        configured: true,
        valid: false,
        error: data.error_description || 'Token expired or invalid',
        preview: `${token.substring(0, 15)}...`,
      });
    }

    return NextResponse.json({
      configured: true,
      valid: true,
      tokenInfo: data,
      preview: `${token.substring(0, 15)}...`,
    });
  } catch (error) {
    return NextResponse.json({
      configured: true,
      valid: false,
      error: 'Token inspection failed',
    });
  }
}
