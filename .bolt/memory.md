# Project memory

## Product intent & audience

- MERN Student Management System: admin dashboard to manage student records.
- Audience: administrators performing CRUD on students and viewing summary stats.
- Week 09 & 10 final MERN project submission.

## Brand personality & voice

- Practical, utility-focused admin tool. Communication is concise and direct.

## Visual design & UX direction

- React SPA dashboard (`client` app, Vite), responsive for mobile and desktop.
- Stats cards for total students and per-department counts.
- Student table with live search (name or student ID), department and semester filters.
- Add/Edit forms in a popup with validation (ID, name, department, semester 1–8).
- Delete with confirmation popup; success/error notifications; loading and empty states.
- Uses `lucide-react` for icons.

## Decisions, constraints & rationale

- Backend kept intact; improvements are additive only — no working functionality removed.
- All original routes verified working (12 automated checks passed, including department search).
- Student list route extended to accept name/ID search, department, and semester filters.
- New stats endpoint added to feed dashboard cards.
- MongoDB Atlas + Mongoose configuration untouched; connection string lives in `.env` as `MONGO_URI`.
- Backend guards missing/invalid `MONGO_URI` with clear startup error.
- CORS is now configurable via `CORS_ORIGIN` environment variable.
- Backend `start` script added (`npm start`) for production deployment.
- Frontend uses `VITE_API_URL` for production API base URL.
- `.env` confirmed git-ignored; `.env.example` created with placeholder values.
- README updated with full submission docs: description, features, tech, folder structure, install, env vars, API endpoints, deployment info, screenshot placeholder at `docs/screenshot-dashboard.png`.
- Deployment target chosen: Render free tier — backend as Web Service (`npm start`), frontend as Static Site (root `client/`, build `npm install && npm run build`, publish `dist/`).
- Run backend: `npm start` (prod) / `node index.js`; run frontend: `npm run dev` in `client/`; build: `npm run build` → `dist/`.
- Final verification passed: production build, lint, backend startup with/without DB, CORS, full CRUD with combined filters.

## Open questions & assumptions

- Real MongoDB Atlas connection only validated at local runtime, not during automated tests.
- Auth/roles not implemented; assuming single-admin access model.
- Actual deployment not performed from here — user must push to GitHub and create Render accounts manually.
- README screenshot is a placeholder until user adds `docs/screenshot-dashboard.png` or removes the reference.