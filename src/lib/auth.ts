import { SignJWT, jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'gcp-iam-super-secret-security-key-2026'
);

export type UserRole = 'ADMIN' | 'MEMBER';

export interface UserSession {
  email: string;
  name: string;
  role: UserRole;
  picture?: string;
}

export const ADMIN_EMAIL = 'logeshwar2525@gmail.com';

// Database with real GCP accounts
export const MOCK_USERS: Record<string, { name: string; passwordHash: string; role: UserRole }> = {
  'logeshwar2525@gmail.com': {
    name: 'Logeshwar (GCP Admin Owner)',
    passwordHash: 'Loki$20262026',
    role: 'ADMIN',
  },
  'logeshwar2424@gmail.com': {
    name: 'Logeshwar (GCP Viewer Member)',
    passwordHash: 'user123',
    role: 'MEMBER',
  },
  '1092945188165-compute@developer.gserviceaccount.com': {
    name: 'Compute Engine Service Account',
    passwordHash: 'service123',
    role: 'MEMBER',
  },
};

export const mockUsers = MOCK_USERS;

export function getRoleForEmail(email: string): UserRole {
  if (email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase()) {
    return 'ADMIN';
  }
  return 'MEMBER';
}

export async function signJWT(payload: UserSession): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(JWT_SECRET);
}

export const signSessionToken = signJWT;

export async function verifyJWT(token: string): Promise<UserSession | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as UserSession;
  } catch (error) {
    return null;
  }
}

export const verifySessionToken = verifyJWT;

export async function getCurrentUser(): Promise<UserSession | null> {
  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const token = cookieStore.get('session_token')?.value;

    if (!token) return null;
    return await verifySessionToken(token);
  } catch (error) {
    return null;
  }
}
