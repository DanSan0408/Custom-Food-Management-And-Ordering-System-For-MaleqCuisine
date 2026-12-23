# Graph Report - Custom-Food-Management-And-Ordering-System-For-MaleqCuisine  (2026-12-22)

## Corpus Check
- 104 files · ~108,591 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 3, .css 2, .example 1)

## Summary
- 766 nodes · 1467 edges · 35 communities (30 shown, 5 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 28 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `886c01ae`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- adminRoutes.js
- maleq-admin/package.json
- CanvasBlockRenderer.jsx
- backend/package.json
- dashboardController.js
- adminController.js
- react
- orderController.js
- paymentController.js
- canvasDefaults.js
- billplzController.js
- package.json
- dashboardConfigController.js
- 📚 Complete Documentation Index
- vercel.json
- MaleqCuisine - System State
- Dashboard Configuration Implementation
- 🍽️ Maleq Cuisine - Full Stack Restaurant Ordering & Admin System
- MaleqCuisine implementation plan
- PosTerminal.jsx
- 🏗️ System Architecture Overview
- React + Vite
- manual-testing.md
- paymentRoutes.js
- iamController.js
- uploadMiddleware.js
- server.js
- db.js
- dashboardRoutes.js
- iam.test.js
- authController.js
- integration.test.js
- AdminDashboard.jsx

## God Nodes (most connected - your core abstractions)
1. `react` - 46 edges
2. `axios` - 31 edges
3. `CanvasBlockRenderer()` - 27 edges
4. `react-router-dom` - 18 edges
5. `App()` - 17 edges
6. `pool` - 16 edges
7. `resolveMediaUrl()` - 16 edges
8. `AdminDashboardInner()` - 15 edges
9. `decorateOrder()` - 15 edges
10. `📚 Complete Documentation Index` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Existing improvements` --references--> `createOrder()`  [INFERRED]
  docs/implementation-plan.md → backend/controllers/orderController.js
- `Data and Contract Alignment` --references--> `createOrder()`  [INFERRED]
  STATE.md → backend/controllers/orderController.js
- `Design System` --references--> `Header()`  [INFERRED]
  STATE.md → maleq-admin/src/components/Header.jsx
- `Current Behavior` --references--> `PaymentManagement()`  [INFERRED]
  STATE.md → maleq-admin/src/pages/PaymentManagement.jsx
- `UI/Project Structure Notes` --references--> `OrderProvider()`  [INFERRED]
  STATE.md → maleq-admin/src/context/OrderContext.jsx

## Import Cycles
- None detected.

## Communities (35 total, 5 thin omitted)

### Community 0 - "adminRoutes.js"
Cohesion: 0.14
Nodes (14): jwt, optionalToken(), verifyToken(), authLimit, express, router, express, router (+6 more)

### Community 1 - "maleq-admin/package.json"
Cohesion: 0.06
Nodes (42): dependencies, axios@^1.16.0, react@^19.2.5, react-dom@^19.2.5, react-grid-layout@^2.2.3, react-router-dom@^7.14.2, devDependencies, autoprefixer@^10.5.0 (+34 more)

### Community 2 - "CanvasBlockRenderer.jsx"
Cohesion: 0.15
Nodes (30): AmbienceStripBlock(), AnnouncementBlock(), BentoShowcaseBlock(), ButtonBlock(), CanvasBlockRenderer(), DishSpotlightBlock(), DividerBlock(), HEADING_SIZE_CLASS (+22 more)

### Community 3 - "backend/package.json"
Cohesion: 0.07
Nodes (30): mysql, author, dependencies, bcryptjs@^3.0.3, cors@^2.8.6, dotenv@^17.4.2, express@^5.2.1, jsonwebtoken@^9.0.3 (+22 more)

### Community 5 - "adminController.js"
Cohesion: 0.09
Nodes (31): bcrypt, clampPct(), columnExistsCache, createDeliverySession(), createMenuItem(), deleteBranchMenuOverride(), ensureTodaySessions(), getDailySessionTemplates() (+23 more)

### Community 6 - "react"
Cohesion: 0.08
Nodes (41): App(), ProtectedRoute(), Cart(), getCartImageUrl(), orderTypeLabels, Checkout(), CustomerOrderingSystem(), orderMethods (+33 more)

### Community 7 - "orderController.js"
Cohesion: 0.12
Nodes (26): appendOrderItems(), columnExistsCache, computeOrderFinancials(), confirmTrackedOrder(), createOrder(), crypto, decorateOrder(), getAdminActionLabel() (+18 more)

### Community 8 - "paymentController.js"
Cohesion: 0.13
Nodes (11): cleanupOldReceipts(), crypto, fs, imageType(), migrateReceipts(), path, privateDir, uploadReceipt() (+3 more)

### Community 9 - "canvasDefaults.js"
Cohesion: 0.16
Nodes (30): BrandStyleInjector(), CanvasPageRenderer(), computeSectionTone(), getSectionBackgroundStyle(), DashboardSections(), Header(), ALLOWED_BLOCK_TYPES, ALLOWED_BRAND_TOKEN_KEYS (+22 more)

### Community 10 - "billplzController.js"
Cohesion: 0.23
Nodes (11): billplzAuthHeader(), buildRedirectUrl(), callback(), createBill(), crypto, normalizeMalaysiaMobile(), reconcileAttempt(), validSignature() (+3 more)

### Community 11 - "package.json"
Cohesion: 0.11
Nodes (17): author, bugs, url, description, homepage, keywords, license, main (+9 more)

### Community 12 - "dashboardConfigController.js"
Cohesion: 0.08
Nodes (19): buildPnLSummary(), classifyMenuEngineering(), createExpense(), enumerateDates(), EXPENSE_CATEGORIES, getAnalytics(), round2(), toIsoDate() (+11 more)

### Community 13 - "📚 Complete Documentation Index"
Cohesion: 0.04
Nodes (45): 🚀 30-Second Overview, Admin Features:, Code Changes:, 🎯 Common Questions Answered, 📚 Complete Documentation Index, Completely New (Phase 2):, Customer Features:, Dashboard Widgets: (+37 more)

### Community 14 - "vercel.json"
Cohesion: 0.50
Nodes (3): builds, routes, version

### Community 17 - "MaleqCuisine - System State"
Cohesion: 0.07
Nodes (29): inviteAdmin(), addAdmin(), 1. Design Tokens & Visual Hierarchy, 2. Revamped Components & Pages, API Surface, Auth, Auth and RBAC, Backend State (`backend/`) (+21 more)

### Community 18 - "Dashboard Configuration Implementation"
Cohesion: 0.08
Nodes (24): 1. **Database Schema** (`backend/database/dashboard-schema.sql`), 1. Run Database Migration, 2. **Backend API**, 2. Restart Backend, 3. **Admin Dashboard Designer** (`maleq-admin/src/pages/DashboardDesigner.jsx`), 3. Frontend Ready, 4. **Customer Dashboard Sections Component** (`maleq-admin/src/components/DashboardSections.jsx`), 5. **Updated Customer Dashboard** (`maleq-admin/src/pages/CustomerDashboard.jsx`) (+16 more)

### Community 19 - "🍽️ Maleq Cuisine - Full Stack Restaurant Ordering & Admin System"
Cohesion: 0.13
Nodes (14): 1. Clone the repository, 2. Database Setup, 3. Backend Setup, 4. Frontend Setup, 🤝 Contact, ✨ Features, For Administrators, For Customers (+6 more)

### Community 20 - "MaleqCuisine implementation plan"
Cohesion: 0.17
Nodes (10): Billplz gateway plan, Existing improvements, MaleqCuisine implementation plan, Management interface plan, Security and correctness priorities, Suggested delivery order, 1. Warm Modern Kitchen — recommended, 2. Contemporary Bistro (+2 more)

### Community 21 - "PosTerminal.jsx"
Cohesion: 0.14
Nodes (12): PAYMENT_LABELS, PosReceiptPrint(), GUEST_LABELS, PosSplitBillModal(), CategoryIcon(), DEFAULT_TABLES, FALLBACK_MENU, getAuthHeaders() (+4 more)

### Community 22 - "🏗️ System Architecture Overview"
Cohesion: 0.18
Nodes (10): API Endpoint Map, Component Hierarchy, Data Flow, Database Schema Relationships, Environment Variables Required, File Dependencies, Next Steps Development Path, State Management (OrderContext) (+2 more)

### Community 23 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the ESLint configuration, React Compiler, React + Vite

### Community 25 - "paymentRoutes.js"
Cohesion: 0.18
Nodes (9): express, fs, multer, path, receiptUpload, router, storage, upload (+1 more)

### Community 26 - "iamController.js"
Cohesion: 0.24
Nodes (10): sanitizePermissions(), bcrypt, createGroup(), createStaff(), getGroups(), getStaff(), parsePermissions(), syncUserGroups() (+2 more)

### Community 27 - "uploadMiddleware.js"
Cohesion: 0.18
Nodes (8): fs, multer, path, storage, upload, uploadsDir, multer@^2.1.1, multer

### Community 28 - "server.js"
Cohesion: 0.19
Nodes (10): requirePermission(), express, router, express, router, allowedOrigins, app, cors (+2 more)

### Community 29 - "db.js"
Cohesion: 0.15
Nodes (12): dbUrl, ensureDashboardTables(), ensureOrderTables(), isLocal, mysql, pool, tableHasColumn(), bcrypt (+4 more)

### Community 30 - "dashboardRoutes.js"
Cohesion: 0.25
Nodes (6): express, multer, path, router, storage, upload

### Community 31 - "iam.test.js"
Cohesion: 0.27
Nodes (8): ALL_PERMISSION_KEYS, DEFAULT_GROUPS, PERMISSION_CATALOG, assert, createMockRes(), invokeMiddleware(), jwt, test

### Community 32 - "authController.js"
Cohesion: 0.33
Nodes (8): bcrypt, jwt, login(), me(), register(), signAccessToken(), getUserAccess(), parsePermissionsJson()

### Community 35 - "AdminDashboard.jsx"
Cohesion: 0.05
Nodes (61): axios, CanvasInspector(), Field(), OrderLine(), formatTime(), getElapsedMinutes(), OrderManagement(), OrderTicketCard() (+53 more)

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Frontend State (`maleq-admin/`)` connect `MaleqCuisine - System State` to `react`?**
  _High betweenness centrality (0.347) - this node is a cross-community bridge._
- **Should `adminRoutes.js` be split into smaller, more focused modules?**
  _Cohesion score 0.14210526315789473 - nodes in this community are weakly interconnected._
- **Why does `Current Behavior` connect `react` to `canvasDefaults.js`, `AdminDashboard.jsx`, `MaleqCuisine - System State`?**
  _High betweenness centrality (0.250) - this node is a cross-community bridge._
- **Should `maleq-admin/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06363636363636363 - nodes in this community are weakly interconnected._
- **Should `CanvasBlockRenderer.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14516129032258066 - nodes in this community are weakly interconnected._
- **Should `backend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07196969696969698 - nodes in this community are weakly interconnected._
- **Should `dashboardController.js` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._