#!/usr/bin/env node
// Generate a salt + PBKDF2-SHA256 hash for src/utils/staffAuth.ts.
// Usage: node scripts/hash-staff-password.mjs "your-new-password"
import { randomBytes, pbkdf2Sync } from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Usage: node scripts/hash-staff-password.mjs "password-at-least-8-chars"');
  process.exit(1);
}

const salt = randomBytes(16).toString('hex');
const hash = pbkdf2Sync(password, Buffer.from(salt, 'hex'), 120000, 32, 'sha256').toString('hex');
console.log(`salt: '${salt}',`);
console.log(`hash: '${hash}',`);
