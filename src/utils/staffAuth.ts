/**
 * Staff sign-in helper for the two demo staff accounts (ID-only access).
 *
 * SECURITY NOTE: This is a static client-side prototype (GitHub Pages) with no
 * backend. Staff IDs are not secret and anyone can enter these roles. Do not
 * use this to protect real money or personal data. See SECURITY.md.
 */

export type StaffRole = 'ops' | 'admin';

export interface StaffAccount {
  id: string;
  name: string;
  title: string;
  role: StaffRole;
}

export interface StaffSession {
  id: string;
  name: string;
  title: string;
  role: StaffRole;
  expiresAt: number;
  check: string;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const SESSION_KEY = 'qb_staff_session';
const CHECK_SALT = 'quickbite-staff-session-v1';

export const STAFF_ACCOUNTS: readonly StaffAccount[] = [
  { id: 'QB-OPS-00001', name: 'Operations Head', title: 'Operations Head', role: 'ops' },
  { id: 'QB-ADMIN-0001', name: 'Super Admin', title: 'Super Admin', role: 'admin' },
] as const;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function deriveCheck(value: string): Promise<string> {
  const data = new TextEncoder().encode(`${CHECK_SALT}:${value}`);
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data as BufferSource);
    return toHex(new Uint8Array(digest));
  }
  // Fallback for insecure origins where Web Crypto is unavailable
  let hash = 2166136261;
  for (const b of data) {
    hash ^= b;
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Look up a staff account by ID (no password required in demo mode). */
export function getStaffAccount(id: string): StaffAccount | null {
  const normalized = id.trim().toUpperCase();
  return STAFF_ACCOUNTS.find((a) => a.id === normalized) || null;
}

/** Create a short-lived tab session for a verified staff ID. */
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

/** Read and validate the current staff session; returns null if expired or invalid. */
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
    if (!constantTimeEqual(s.check || '', expectedCheck)) {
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
    sessionStorage.removeItem('qb_staff_failed');
  } catch {
    /* storage unavailable */
  }
}
