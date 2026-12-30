/**
 * Staff sign-in helper for the two demo staff accounts.
 *
 * SECURITY NOTE: This app is a static client-side prototype (GitHub Pages).
 * Passwords are derived with salted PBKDF2-SHA256 so no plaintext password is
 * stored in source or browser storage, but a determined user can still inspect
 * or bypass client-side checks. Real protection requires a backend auth service.
 * See SECURITY.md.
 */

export type StaffRole = 'ops' | 'admin';

export interface StaffAccount {
  id: string;
  name: string;
  title: string;
  role: StaffRole;
  salt: string;
  hash: string;
}

export interface StaffSession {
  id: string;
  name: string;
  title: string;
  role: StaffRole;
  expiresAt: number;
  check: string;
}

const PBKDF2_ITERATIONS = 120_000;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000;
const SESSION_KEY = 'qb_staff_session';
const FAILED_KEY = 'qb_staff_failed';
const CHECK_SALT = 'quickbite-staff-session-v1';

// Salted PBKDF2-SHA256 (32-byte) digests of the demo passwords.
export const STAFF_ACCOUNTS: readonly StaffAccount[] = [
  {
    id: 'QB-OPS-00001',
    name: 'Operations Head',
    title: 'Operations Head',
    role: 'ops',
    salt: '7f3a9c21e4b86d05a1c9f2e37b5d8041',
    hash: '8fc339ab856190585fdebff87a5a8e4d0a0f1c8150130ec29a17f3713aa99221',
  },
  {
    id: 'QB-ADMIN-0001',
    name: 'Super Admin',
    title: 'Super Admin',
    role: 'admin',
    salt: 'b2e41d8c9a0763f5c1d8e4a927f6035b',
    hash: 'd5d070685febf440859c28448c8526e89d165a9baa5d516852eabca745db47f8',
  },
] as const;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function deriveKey(password: string, saltHex: string, iterations: number): Promise<Uint8Array> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure sign-in requires HTTPS or localhost.');
  }
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(saltHex) as BufferSource, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

async function deriveCheck(value: string): Promise<string> {
  return toHex(await deriveKey(value, Buffer.from(CHECK_SALT, 'utf8').reduce((s, b) => s + b.toString(16).padStart(2, '0'), ''), 10_000));
}

function getFailedState(): { count: number; lockedUntil: number } {
  try {
    const raw = sessionStorage.getItem(FAILED_KEY);
    if (!raw) return { count: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw);
    return {
      count: Number(parsed.count) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { count: 0, lockedUntil: 0 };
  }
}

function setFailedState(state: { count: number; lockedUntil: number }): void {
  try {
    sessionStorage.setItem(FAILED_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}

export function getLockoutRemainingMs(): number {
  return Math.max(0, getFailedState().lockedUntil - Date.now());
}

/**
 * Verify a staff ID and password. Returns the account on success, or null.
 */
export async function verifyStaffCredentials(id: string, password: string): Promise<StaffAccount | null> {
  const lockout = getLockoutRemainingMs();
  if (lockout > 0) throw new Error(`Too many failed attempts. Try again in ${Math.ceil(lockout / 1000)}s.`);

  const normalizedId = id.trim().toUpperCase();
  const account = STAFF_ACCOUNTS.find((a) => a.id === normalizedId);

  // Always do a derivation even for unknown IDs to reduce timing leakage.
  const salt = account?.salt || '00000000000000000000000000000000';
  const derived = await deriveKey(password, salt, PBKDF2_ITERATIONS);
  const expected = account ? fromHex(account.hash) : new Uint8Array(32);
  const ok = Boolean(account) && constantTimeEqual(derived, expected);

  if (!ok) {
    const state = getFailedState();
    const count = state.count + 1;
    setFailedState({
      count,
      lockedUntil: count >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0,
    });
    return null;
  }

  setFailedState({ count: 0, lockedUntil: 0 });
  return account ?? null;
}

/**
 * Create a short-lived tab session (sessionStorage, cleared when the tab closes).
 */
export async function createStaffSession(account: StaffAccount): Promise<StaffSession> {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const check = await deriveCheck(`${account.id}|${account.role}|${expiresAt}`);
  const session: StaffSession = {
    id: account.id,
    name: account.name,
    title: account.title,
    role: account.role,
    expiresAt,
    check,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

/**
 * Read and validate the current staff session. Returns null if expired or tampered with.
 */
export async function getStaffSession(): Promise<StaffSession | null> {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as StaffSession;
    const account = STAFF_ACCOUNTS.find((a) => a.id === s.id && a.role === s.role);
    if (!account || typeof s.expiresAt !== 'number' || s.expiresAt <= Date.now()) {
      clearStaffSession();
      return null;
    }
    const expectedCheck = await deriveCheck(`${s.id}|${s.role}|${s.expiresAt}`);
    if (!constantTimeEqual(fromHex(s.check || ''), fromHex(expectedCheck))) {
      clearStaffSession();
      return null;
    }
    return { ...s, name: account.name, title: account.title };
  } catch {
    clearStaffSession();
    return null;
  }
}

export function clearStaffSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(FAILED_KEY);
  } catch {
    /* storage unavailable */
  }
}
