# Project memory

## Product intent & audience

- Final assignment: convert an existing Student Management API into a complete MERN Student Management System.
- Audience: course instructor / grader; single-admin usage model.
- Core features required: full CRUD, search & filtering, professional admin dashboard, responsive design, REST API integration.

## Brand personality & voice

- Academic/administrative tool — functional and professional, not consumer-facing.
- UI tone should be clean, dashboard-style, clarity over decoration.

## Visual design & UX direction

- Admin dashboard layout: stats overview cards on top, student table below.
- Table supports search (name/studentId) and filters (department + semester).
- Add/Edit via modal forms with field validation; delete requires confirmation step.
- Responsive across mobile and desktop (inferred from "responsive design" requirement; no specific framework or palette chosen yet).
- No existing frontend exists yet — all UI is greenfield.

## Decisions, constraints & rationale

- **Preserve existing backend code** — do not modify or delete existing routes or schema fields.
- **Keep MongoDB Atlas + Mongoose** — explicitly no Supabase or Firebase.
- Existing Student schema: `studentId`, `name`, `department`, `semester` (range 1–8), auto timestamps; required-field validation at schema level.
- Existing routes: GET all students, GET by studentId, POST, PUT, DELETE, department-based search.
- Backend improvements are **additive only** (optional): extend search to name/studentId, add stats endpoint for dashboard counts.
- No live Atlas access in this environment — end-to-end DB testing deferred to user's machine.

## Open questions & assumptions

- Frontend tooling/stack not yet chosen (Vite vs CRA, styling approach, component library) — assumed pending user confirmation.
- Whether optional backend additions (stats endpoint, expanded search) are desired before or after frontend build.
- Department list is open-vocabulary in schema; may need a known list for filter dropdowns.
- Auth not mentioned in requirements — assumed none needed for this assignment.