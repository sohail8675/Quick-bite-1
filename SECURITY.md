# Quick Bite — Staff Access & Security Notes

## Two staff accounts (ID-only demo access)

| Role | Staff ID | Access |
| --- | --- | --- |
| Operations Head | `QB-OPS-00001` | Operations dashboard, order queue & status updates, read-only routes/stops |
| Super Admin | `QB-ADMIN-0001` | Full Admin Control Center |

On the login screen, tap **Ops** or **Admin** to enter directly, or **Staff Sign In** to pick a role / type a Staff ID. No password is required.

## Current behaviour

- Staff role is kept in a short-lived (12-hour) `sessionStorage` session and cleared when the tab closes, rather than stored permanently in `localStorage`.
- Admin/ops screens are gated behind a validated staff session, and the old one-click "Demo Admin" bypasses were removed.
- Every status change from the Operations Head screen records timestamp, actor ID/name, and optional remark in the order's `auditTrail`.

## Important honesty: there is NO authentication right now

Because passwords were removed at the owner's request and this is a **static GitHub Pages site with no backend**:

1. **Anyone who opens the site can enter the Operations Head or Super Admin panel** with one tap. Staff IDs are identifiers, not secrets.
2. All app data lives in browser `localStorage` and can be edited or cleared by anyone using developer tools.
3. Role checks run only in the browser and can be bypassed.
4. Customer phone OTP, restaurant passwords, UPI/online payments, and notifications are demo/simulated unless real services are configured.

**Do not use this build to protect real money, real customer records, or production operations.**

## To make staff access genuinely secure

A backend is required:
- Server-side authentication (Firebase Auth with custom claims, or a backend using Argon2id/bcrypt password hashing) with server-enforced role checks on every API call.
- Server-side data storage (Firestore/Postgres) with per-role access rules instead of shared `localStorage`.
- Server-side rate limiting and audit logging, HTTPS everywhere, and secrets stored only on the server / in GitHub Actions secrets.
