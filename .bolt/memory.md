# Project memory

## Product intent & audience

- MERN Student Management System: admin dashboard to manage student records.
- Audience: administrators performing CRUD on students and viewing summary stats.

## Brand personality & voice

- Practical, utility-focused admin tool. Communication is concise and direct.

## Visual design & UX direction

- React SPA dashboard (`client` app), responsive for mobile and desktop.
- Stats cards for total students and per-department counts.
- Student table with live search (name or student ID), department and semester filters.
- Add/Edit forms in a popup with validation (ID, name, department, semester 1–8).
- Delete with confirmation popup; success/error notifications.
- Uses `lucide-react` for icons.

## Decisions, constraints & rationale

- Backend kept intact; improvements are additive only.
- All original routes verified working (12 automated checks passed, including department search).
- Student list route extended to accept name/ID search, department, and semester filters.
- New stats endpoint added to feed dashboard cards.
- MongoDB Atlas + Mongoose configuration untouched; connection string lives in `.env`.
- Automated tests used a temporary in-memory MongoDB; live Atlas run happens locally.
- Run backend with `node index.js`; run frontend via `npm run dev` in `client/`.

## Open questions & assumptions

- Real MongoDB Atlas connection only validated at local runtime, not during automated tests.
- Auth/roles not mentioned; assuming single-admin access model.
- Deployment target and production build flow not yet specified.