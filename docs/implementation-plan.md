# MaleqCuisine implementation plan

Review date: 30 October 2026. This is a source review, not a penetration test or a guarantee that every vulnerability has been found. `STATE.md` describes earlier work; the code is the source of truth where they differ.

## Existing improvements

- Orders have server-calculated prices, transactional creation, item remarks, order numbers and tracking tokens. Authenticated order details check ownership. Menu queries normally check availability, with a fallback for older schemas.
- Admin routes use role checks; passwords are hashed and access tokens expire. Customer and admin flows cover menus, branches, delivery sessions, order status, dashboard content and manual QR receipt verification.
- Delivery sessions have daily templates and cleanup. Shared styling tokens, header and layout exist, although management screens still have substantial page-specific styling.
- `.gitignore` excludes env files. This does not establish whether a secret was previously committed or exposed. Check history and rotate any exposed credentials without copying them into documentation.

Current differences from `STATE.md`: order creation and receipt upload are public, `createOrder` has no optional authentication middleware and therefore does not populate `req.userId`, and manual payment verification updates payment status only. Treat the document's claims about authenticated uploads, user-linked orders and automatic confirmation as needing correction.

## Security and correctness priorities

| Priority | Finding and evidence | Implementation and acceptance criteria |
| --- | --- | --- |
| Critical | Receipt endpoint accepts an unauthenticated upload for any numeric order ID; it changes the payment status and has no file type or size limits. `backend/routes/paymentRoutes.js`, `backend/controllers/paymentController.js` | Authorize the order owner or a scoped guest capability before accepting the file; allow uploads only for eligible payment states. Apply strict size limits, inspect file content, generate safe filenames, store receipts privately and serve them only to authorized staff/owners. Reject nonexistent orders, clean up failed/replaced files, and verify that another customer cannot upload or read receipts. |
| Critical | Public phone-only lookup returns matching orders and tracking tokens; tokens can also authorize completion. `backend/controllers/orderController.js` | Replace phone-only disclosure with verified one-time recovery or another strong proof of ownership; rate-limit attempts and return minimal data. Protect tracking links from referrer/log leakage, consider expiry and revocation, and test enumeration and cross-customer access. Preserve a usable guest recovery path. |
| High | Order quantities and other inputs lack strict validation; session capacity uses a read followed by an unconditional increment, allowing concurrent overbooking. Order number allocation can race and wraps at 999. `backend/controllers/orderController.js` | Validate bounded positive integer quantities, item counts, contact details, payment methods and type-specific fields; confirm active, valid sessions and branches. Use a conditional capacity update or row lock inside the transaction and check affected rows. Allocate display numbers atomically and define reuse rules. Test simultaneous orders, invalid quantities and rollback. |
| High | Login distinguishes unknown users from wrong passwords, has no rate limit, and returns some raw errors. JWTs are held in `localStorage` for 24 hours. `backend/controllers/authController.js`, `backend/middleware/authMiddleware.js` | Use generic login failures, rate limits and progressive abuse controls; validate inputs and replace raw server errors with logged correlation IDs. Review token lifetime, revocation and role changes. Consider secure HttpOnly, SameSite cookies with CSRF protection and HTTPS; audit XSS exposure during migration. |
| High | Payment verification updates any specified order to paid without checking current status, receipt or affected rows, and has no audit record. `backend/controllers/paymentController.js` | Define allowed payment and order transitions, enforce them atomically, record verifier, time and reason, and prevent manual verification from overriding a gateway payment. Establish receipt retention policy before cleanup; current cleanup can delete pending receipts after three days. |
| High | Uploads are publicly served from one directory; the shared image middleware checks a client-provided MIME type, while payment uploads have no filter. `backend/server.js`, `backend/middleware/uploadMiddleware.js`, `backend/routes/paymentRoutes.js` | Separate public content from private receipts, enforce file and request limits, inspect/decode permitted image formats and reject mismatches. Use private storage and controlled downloads; clean orphaned files and send safe content headers. |
| Medium | Global open CORS, raw error messages, repeated hard-coded localhost URLs and no visible baseline security headers. | Configure allowed origins and API base URL per environment, restrict methods and headers, add appropriate security headers and HTTPS at deployment, and centralize error handling. CORS is not an authorization control. |
| Medium | Guest creation always sets `user_id` to null even if a bearer token is sent. | Add optional verified authentication on creation and attach the verified user ID; retain guest ordering. Test user order history and reject invalid supplied tokens. |

Also review every admin route, dependency versions, deployment configuration and database privileges before release. Check git history for credentials and rotate affected keys; do not assume ignored files were never tracked. These are review tasks, not verified findings.

## Billplz gateway plan

**Currency decision:** the business confirmed MYR. The interface has been updated to display RM; existing stored numeric prices are treated as MYR without conversion. Before charging, verify existing prices with the business and define integer sen rounding and Billplz account capabilities.

1. Prepare separate sandbox and production accounts, collection IDs, API secret keys and X Signature keys. Store keys only in server-side secrets, use HTTPS and publicly reachable callback URLs. The API secret and X Signature key have different purposes. Configure a collection for customer bills, not the V5 Payment Order disbursement API.
2. Add a payment-attempt table linked to an order: provider, environment, bill ID with unique constraint, expected amount in integer minor units, currency, state, timestamps and audit metadata. Keep attempts separate from order status; define retry, cancellation, duplicate and late-payment handling. Never trust a client-supplied total.
3. After validating and committing an order, create a Billplz v3 bill server-side using `POST /api/v3/bills`, the collection ID, name, email or properly formatted mobile, integer amount, description, callback URL and redirect URL. Save the returned bill ID and URL before redirecting the customer. Handle timeouts and ambiguous creation outcomes without blindly creating duplicate bills; provide an operational reconciliation path.
4. Add a dedicated public callback endpoint accepting Billplz's form-encoded POST. Verify X Signature using the complete received parameter set, the documented case-insensitive ordering and HMAC-SHA256; compare signatures in constant time. Check the bill ID, collection, environment, expected amount and paid amount against the stored attempt. Process valid events idempotently in a database transaction, including duplicates and out-of-order events; only a verified successful payment can mark the order paid. Log safely, return HTTP 200 promptly after durable processing, and handle failures so Billplz can retry.
5. Use the browser redirect to show a pending or confirmed result by reading the application's payment state; the redirect alone must not mark an order paid. Provide a safe retry and recovery experience and retain manual QR payments as a separately identified option if the business wants it.
6. Exercise the sandbox with successful and failed payments, abandoned redirects, invalid signatures, mismatched amount/collection, duplicate and delayed callbacks, simultaneous attempts and outages. Test operational reconciliation and verify that no unpaid order becomes paid. Billplz advises against routine Get Bill polling because of rate limits; reserve status queries for controlled reconciliation.
7. Before production, confirm account configuration, supported payment methods, fees, webhook reachability, monitoring, reconciliation and rollback. Deploy database migrations and credentials first, then enable the gateway deliberately.

Billplz documents callbacks as compulsory and redirects as optional; its bill callback retries when it does not receive HTTP 200 within 20 seconds. Its sandbox and production credentials and endpoints are separate. References: [Billplz API documentation](https://support.billplz.com/api), [authentication](https://support.billplz.com/guide/authentication), [webhooks and callbacks](https://support.billplz.com/guide/webhooks-and-callbacks), [sandbox testing](https://support.billplz.com/guide/sandbox-testing).

## Management interface plan

1. Inventory admin and superadmin screens and their common tasks, including phone and desktop layouts. Establish navigation, component and accessibility requirements.
2. Choose a visual direction from [theme recommendations](theme-recommendations.md). Introduce scoped admin tokens and reusable shell, navigation, headings, buttons, forms, tables, status indicators and feedback states.
3. Redesign order management first, followed by menu, restaurants, delivery sessions, payments, dashboard designer and superadmin screens. Preserve existing API behavior and provide clear confirmation for consequential actions.
4. Review keyboard access, focus, contrast, responsive tables, loading, errors and empty states. Verify workflows against a representative local backend and update `STATE.md` after implementation.

## Suggested delivery order

1. Contain receipt upload and order recovery exposure; review secrets and deployment access.
2. Correct validation, capacity concurrency, authentication linkage and payment state transitions.
3. Agree on currency and payment rules; design and sandbox the Billplz integration.
4. Implement the selected management theme, coordinating payment screens with the gateway work.
5. Perform targeted security, concurrency and payment integration verification, then release in stages with monitoring.
