# Quick Bite — Staff Login & Security Notes

## Two staff accounts

| Role | Staff ID | Demo password | Access |
| --- | --- | --- | --- |
| Operations Head | `QB-OPS-00001` | `demo123` | Operations dashboard, order queue & status updates, read-only routes/stops |
| Super Admin | `QB-ADMIN-0001` | `admin123` | Full Admin Control Center |

Sign in via **Ops** or **Admin** on the login screen → **Staff Sign In** modal → enter Staff ID and password.

## Security measures applied in this frontend

- **No plaintext passwords in source or browser storage.** Staff passwords are verified with salted PBKDF2-SHA256 (120,000 iterations) using Web Crypto (`crypto.subtle`), plus constant-time hash comparison.
- **No persistent privileged sessions.** Staff role is no longer saved to `localStorage`; a short-lived (12-hour) signed session lives in `sessionStorage` and is cleared when the tab closes.
- **Locked-down bypasses.** The previous one-click "Demo Admin" buttons in the header, customer profile, kitchen portal, and login modal were removed; admin/ops screens require credential verification.
- **Failed-attempt throttling.** Five wrong attempts trigger a 30-second cooldown.
- **HTTPS required for staff sign-in.** Web Crypto is unavailable on insecure origins.
- **Audit trail.** Every status change made from the Operations Head screen records the timestamp, actor ID/name, and optional remark on the order (`auditTrail`).

## Important honesty: client-side only is NOT secure authentication

This project is a static GitHub Pages site with LocalStorage persistence and no backend. That means:

1. Anyone can inspect the bundled JavaScript, read the PBKDF2 hashes, and brute-force weak demo passwords offline.
2. Anyone can edit `localStorage` data or bypass client-side role checks using browser developer tools.
3. Customer phone OTP, restaurant passwords, UPI/online payments, and notifications are demo/simulated unless real services are configured.

**Do not use these demo logins or LocalStorage data to protect real money, real personal data, or production operations.**

For real security you need a backend:
- Server-side authentication (e.g. Firebase Auth with custom claims, or a backend with password hashing such as Argon2id/bcrypt) and server-enforced role checks on every API call.
- Server-side data persistence (Firestore/Postgres) with per-role access rules, not shared `localStorage`.
- Rate limiting and audit logging on the server, HTTPS everywhere, and secrets stored only in server environment variables / GitHub Actions secrets.

## Changing the demo passwords

Generate a new salt + PBKDF2-SHA256 hash pair with `node scripts/hash-staff-password.mjs "your-new-password"` and replace the matching account's `salt` and `hash` in `src/utils/staffAuth.ts`, then rebuild and deploy.
