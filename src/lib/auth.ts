import crypto from 'crypto';

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required');
  }
  return new TextEncoder().encode(secret || 'gcp-iam-super-secret-security-key-2026');
}

const JWT_SECRET = getJwtSecret();

export type UserRole = 'ADMIN' | 'MEMBER';

export interface UserSession {
  email: string;
  name: string;
  role: UserRole;
  picture?: string;
}

export const ADMIN_EMAIL = 'logeshwar2525@gmail.com';

export function hashPassword(password: string, salt: string = 'gcp-iam-salt'): string {
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
}

export function verifyPassword(password: string, expectedHash: string, salt: string = 'gcp-iam-salt'): boolean {
  const hash = hashPassword(password, salt);
  if (hash.length !== expectedHash.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(expectedHash));
  } catch {
    return false;
  }
}

// Database with real GCP accounts (passwords stored hashed)
export const MOCK_USERS: Record<string, { name: string; passwordHash: string; role: UserRole }> = {
  'logeshwar2525@gmail.com': {
    name: 'Logeshwar (GCP Admin Owner)',
    passwordHash: hashPassword('Loki$20262026'),
    role: 'ADMIN',
  },
  'logeshwar2424@gmail.com': {
    name: 'Logeshwar (GCP Viewer Member)',
    passwordHash: hashPassword('user123'),
    role: 'MEMBER',
  },
  '1092945188165-compute@developer.gserviceaccount.com': {
    name: 'Compute Engine Service Account',
    passwordHash: hashPassword('service123'),
    role: 'MEMBER',
  },
};

export const mockUsers = MOCK_USERS;

export function getRoleForEmail(email: string): UserRole {
  const user = MOCK_USERS[email.toLowerCase().trim()];
  if (user) return user.role;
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
