# Board management application — integration fixes

This is a corrected copy of the uploaded project, not a replacement of the original.
The existing React/TypeScript, Tailwind, Axios, Express, Mongoose and JWT stack is retained.

## Run on your computer (PowerShell)

Use Node.js 24 LTS (or a compatible Node version for the locked dependencies).
Keep your existing local environment settings. The private .env files from the upload
have intentionally been omitted from this ZIP. Copy them from your original local
project or use each folder's .env.example as a template.

**Backend (terminal 1):**

```powershell
cd Trello/server
npm ci
# If you do not already have .env, create it from the example and edit the values:
# Copy-Item .env.example .env
npm run dev
```

Set MONGO_URI to your development MongoDB connection string and JWT_SECRET to a strong
random secret. PORT defaults to 5000.

**Frontend (terminal 2, from the extracted ZIP root):**

```powershell
cd Trello/client
npm ci
# Optional: Copy-Item .env.example .env
npm run dev
```

Open http://localhost:5173. The default API URL is http://localhost:5000/api.
If an earlier version stored login data incorrectly, log out and sign in again;
the updated auth context discards malformed stored sessions automatically.

## What was created and fixed

| File | Change |
| --- | --- |
| server/src/models/Board.ts | New board model: name, owner, timestamps. |
| server/src/models/List.ts | New list model: name, board reference, order. |
| server/src/models/Card.ts | New card model: title, description, list reference, order, dueDate, labels. |
| server/src/routes/boardRoutes.ts | New GET, POST, GET by ID, PATCH and DELETE endpoints. |
| server/src/server.ts | Mounted the correct /api/boards, /api/lists and /api/cards paths. |
| server/src/routes/listRoutes.ts | Fixed import, validated inputs and checked board ownership. |
| server/src/routes/cardRoutes.ts | Fixed PATCH path, labels, list movement and ownership checks. |
| server/src/routes/authRoutes.ts, models/User.ts, middleware/auth.ts | Validated input/token ID, removed password hash from signup response, fixed save hook signature. |
| client/src/types.ts | Fixed CardTypr typo, added labels and nullable dueDate. |
| client/src/pages/LoginPage.tsx, SignupPage.tsx | Corrected login(user, token) argument order. |
| client/src/context/authContext.tsx, api/axios.ts | Discard invalid stored sessions, clear rejected sessions, expose API errors. |
| client/src/components/Sidebar.tsx, pages/BoardListPage.tsx | Board create/delete synchronization and visible errors. |
| client/src/pages/BoardPage.tsx | Displays actual board name; connects list/card creation, list deletion and card modal. |
| client/src/components/CardModal.tsx | Handles save/delete API errors, preserves design. |
| client/src/App.tsx, main.tsx | Reviewed; no changes necessary. |

## ID conventions

MongoDB stores all documents with the native ObjectId _id. The board API intentionally
serializes its ID as **id** because the existing BoardType, Sidebar and BoardListPage
already expect that name. Lists and cards continue returning **_id**, matching the
existing ListType and CardType. The route parameter named boardId simply receives
the board's id. In the database List.board references Board._id, Card.list references
List._id and Board.owner references User._id.

Example GET /api/boards response:
```json
[{ "id": "67b000000000000000000001", "name": "Project", "createdAt": "2026-12-23T00:00:00.000Z" }]
```

## Verify yourself

From server: `npm run typecheck` and `npm run build`.
From client: `npm run build`.

From server: `npm run test:mock` repeats the isolated HTTP contract test (no database needed). It does not verify actual MongoDB persistence or database concurrency.

For a real database HTTP smoke test, start the backend on a **disposable test database**
and run in another server terminal:

```powershell
npm run test:smoke
```

It creates two random test users, runs board/list/card CRUD and permission checks,
and removes the board and descendants. The two test users remain in the test database.
Do not run against a production database.

During reconstruction both TypeScript checks and the Vite production build passed.
Mongoose model validation and an HTTP smoke test with isolated mocked storage passed.
The execution environment prevented a real MongoDB process from starting; the end-to-end
test must still be run against your own development MongoDB before deployment.

## Known boundaries

- Single-owner authorization currently protects boards, lists and cards. Full team
  membership / role-based access control (RBAC) and AI summaries are not implemented yet.
- Cascade deletion uses sequential database operations, not a transaction. Concurrent
  edits/deletes and reorder operations have not been made transaction-safe.
- Login/signup visual styling was left unchanged. The existing board UI and modal design
  are retained. Drag-and-drop and collaborative real-time synchronization are not added.
