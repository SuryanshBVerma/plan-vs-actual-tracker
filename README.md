# Ledgerline

Plan vs actual tracking for monthly spending. The backend is an Express/TypeScript API with MongoDB persistence and onion architecture; the frontend is a Next.js dashboard.

## Run Locally

Prerequisites: Node.js 20+, npm, and Docker Desktop.

```bash
git clone <repository-url>
cd plan-vs-actual-tracker
docker compose up --build
```

Open `http://localhost:3000`. The API health check is `http://localhost:4000/health` and returns `{ "status": "ok" }`.

For backend-only development:

```bash
cd backend
npm ci
copy .env.example .env
npm run dev
```

For frontend-only development, run `npm ci` and `npm run dev` from `frontend` with `NEXT_PUBLIC_API_URL=http://localhost:4000`.

## Checks

```bash
cd backend
npm test                 # unit and integration suites
npm run typecheck
npm run build

cd ../frontend
npm run typecheck
npm run build
```

CI runs these checks on pushes to `main`/`master` and pull requests through `.github/workflows/ci.yml`.

## Product Rules

- Missing actuals are returned as `null`, not zero. This keeps a data-entry gap visible instead of making it look on plan.
- A zero plan returns `variancePct: null`; the API never emits `NaN` or `Infinity`.
- Variance is calculated only on the server. The frontend renders the report values it receives.
- Locks are month-level. Every plan and actual write checks `LockPolicy` before touching a repository; a locked write returns `409 PERIOD_LOCKED` even when called directly through the API.
- Lock and unlock actions write audit records with actor, user, month, action, and timestamp.
- Categories, plans, actuals, locks, and report data are scoped by authenticated `userId` at repository query time.
- CSV imports accept partial success: malformed rows and unknown categories are reported in `errors`, duplicate hashes are counted in `skipped`, and valid rows continue importing.
- CSV idempotency uses SHA-256 over user, month, category, and amount, backed by a unique sparse Mongo index.

## API Surface

All routes under `/api` require a Bearer JWT except `/api/auth/signup` and `/api/auth/login`.

- `GET /health`
- `POST /api/auth/signup`, `POST /api/auth/login`
- `GET/POST /api/categories`
- `GET/POST /api/plans`, `PUT /api/plans/:id`
- `GET/POST /api/actuals`, `POST /api/actuals/import`
- `POST /api/locks`, `DELETE /api/locks/:month`
- `GET /api/report?from=YYYY-MM&to=YYYY-MM`

## Architecture

Dependencies point inward: HTTP interfaces call application use cases, which depend on ports implemented by infrastructure adapters. Domain services contain no Express, Mongoose, or HTTP concerns. This keeps variance and lock rules independently testable and makes repository/database replacement possible without changing the business rules.

The report endpoint returns rows grouped by category and month plus a `monthlyNetVariance` chart series. The frontend does not recompute those values.

## Production Notes

This take-home uses JavaScript numbers for money because the calculations are simple subtraction and the local scope is time-boxed. A production accounting system should use integer cents or MongoDB `Decimal128`. At higher read volume, materialized monthly rollups and the documented compound indexes would reduce report aggregation cost; ECS Fargate is the current deployment shape, with EKS/HPA as a possible scaling path.

The CI workflow validates and builds both applications. AWS ECR/ECS deployment needs repository-specific AWS credentials, cluster/service names, and secrets, so it is intentionally a deployment handoff rather than an unverified workflow with placeholder credentials.

## Planning Artifacts

The `.plan/` directory contains the assignment context, architecture decisions, implementation phases, and session progress. It is intentionally ignored by Git and is not included in application commits.
