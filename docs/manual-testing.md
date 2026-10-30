# Local manual testing

An isolated Docker MySQL container named `maleq-test-mysql` is configured on port 3307, and the demo data has been seeded. The ignored `backend/keyes.env` contains local-only credentials. The container must be running before the backend starts; run `docker start maleq-test-mysql` if needed.

1. From the project root, run `make dev` to start both services. Press Ctrl+C to stop them.
2. Open the local address printed by Vite. Run `make help` to see the other commands. The backend permits `http://localhost:5173` by default; if Vite selects a different port, add that origin to `CORS_ORIGINS` in `backend/keyes.env` and restart the backend.
3. Sign in as `demo-admin@example.test` with password `MaleqDemo2026!`. This account and password are for the isolated local demo only.
4. Open the admin designer to edit the sample story and explore the five layouts. Menu, branches, sessions and the sample order are available for testing. Demo records are marked `DEMO`.
5. To restore missing demo records, run `node scripts/seed-demo.js` from `backend`. It creates the initial schema and refuses a remote database or one whose name does not end in `_test`. It leaves existing demo records and passwords intact.
6. Billplz settings in `backend/keyes.env` are empty. Configure sandbox keys, a collection ID, and publicly reachable HTTPS callback and redirect URLs to test it. The callback is `/api/payment/billplz/callback`. Use sandbox only until the complete payment lifecycle and reconciliation have been verified.

Guests should save their private order tracking link. Signed-in customers can find orders created while signed in in My Orders. Public phone-only recovery is disabled. Receipt images are stored privately and staff can open them from order and payment management.

For a fresh local setup, start a MySQL 8 server with a database ending in `_test`, copy `backend/.env.example` to `backend/keyes.env`, fill in the local connection and a unique demo password, then run the seed command. The seed creates the base tables and sample records; it does not create the database itself.
