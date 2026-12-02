# CampusDesk – Student Management System

CampusDesk is an existing full-stack student administration application. It combines a responsive React dashboard with a Node.js/Express REST API and MongoDB/Mongoose persistence.

- **Live application:** https://student-management-api-1-8awq.onrender.com
- **Live backend API:** https://student-management-api-h4s2.onrender.com
- **GitHub repository:** https://github.com/Pradyumna737/student-management-api

## Problem statement

Student details are often spread across manual or disconnected records, making it harder for administrators to find, review, and maintain enrollment information. CampusDesk provides one authenticated interface and API for those records.

## Project objectives

- Provide a responsive administration interface for student records.
- Support validated create, read, update, and delete operations.
- Protect administrative and student APIs with authentication.
- Make records easier to locate through search, filters, and sorting.
- Summarize actual student enrollment data in a dashboard.
- Provide a safe CSV export of the records currently shown.

## Features

### Authentication and authorization

- Admin sign-in uses `POST /auth/login` and returns a JWT.
- Protected API requests send the token as a Bearer token.
- Student routes require a valid token and an active admin account.
- Login attempts are rate-limited per client IP in the running API process.
- Logout increments the admin token version, revoking the current token.
- Password hashes and token-version fields are excluded from normal Admin model queries; authentication responses return only the admin ID and email.

The initial admin is created after MongoDB connects, using `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Creation is one-time: restarting the server does not overwrite an existing account or change its credentials.

### Student records

- Create, list, inspect, edit, and delete student records.
- Student writes are validated by the Mongoose schema: required student fields, unique student IDs, and semester bounds (1–8). Update routes run schema validators and return client errors for invalid data.
- Dashboard and directory use the existing student collection and schema.
- Student details show the schema fields and Mongoose timestamps.

### Search, filtering, and sorting

- Search by student name or student ID.
- Filter by department and semester.
- Sort by name, student ID, or semester in ascending or descending order.
- Export the records matching the current search and filters as CSV. Export columns are student ID, name, department, semester, creation time, and update time. MongoDB IDs and authentication data are not included. Spreadsheet formula-like cell values are escaped.

### Dashboard analytics

- Total student count and department-wise counts are retrieved from the authenticated stats endpoint.
- Semester distribution is calculated from the student records returned by the API.
- Recent records and enrollment insights use actual record data; the application does not seed or display fabricated student records.

### User experience

- Burgundy, ivory, champagne, and sage visual theme.
- Responsive desktop and mobile layouts.
- Loading skeletons, empty states, inline validation, error messages, and success notifications.
- Animated charts, counters, navigation, and dialogs, with reduced-motion support.

## Technology stack

- **Frontend:** React, Vite, Motion, Recharts, Lucide React
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens (`jsonwebtoken`), password hashing (`bcryptjs`)
- **Testing:** Node.js test runner and Supertest; Oxlint for frontend linting
- **Hosting:** Render frontend and backend services; MongoDB Atlas

## Architecture

The React/Vite client calls the Express REST API over HTTP. The API verifies admin JWTs on protected routes and reads or writes student documents through Mongoose, whose schema validators enforce the student data rules. MongoDB Atlas stores admin and student documents. Production CORS access is configured with `CORS_ORIGIN`.

## Project structure

```text
.
├── .bolt/
│   └── memory.md                 # Existing workspace metadata
├── .env.example                 # Backend environment template (placeholders only)
├── .gitignore
├── index.js                     # Express app, API routes, startup and initial admin
├── middleware/
│   └── auth.js                  # JWT, active-admin and token-version validation
├── models/
│   ├── Admin.js                 # Admin account schema and password comparison
│   └── Student.js               # Existing student schema and timestamps
├── test/
│   └── auth.test.js             # Authentication and protected-route tests
├── package-lock.json
├── package.json
├── client/
│   ├── .env.example             # Optional public API URL override template
│   ├── .env.production          # Public production API URL (not a secret)
│   ├── .gitignore
│   ├── .oxlintrc.json
│   ├── README.md
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx               # Login, dashboard, student directory and dialogs
│       ├── academicGroups.js     # Department and semester counts from student records
│       ├── academicGroups.test.js # Department and semester count tests
│       ├── DashboardCharts.jsx   # Data-driven department and semester charts
│       ├── api.js                # Authenticated API client and CRUD calls
│       ├── csv.js                # CSV generation and browser download
│       ├── csv.test.js           # CSV escaping and formula-injection tests
│       ├── index.css             # Theme, layout and responsive styles
│       └── main.jsx              # React application entry point
```

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A MongoDB Atlas cluster or another MongoDB deployment

## MongoDB setup

1. Create a MongoDB cluster and database user.
2. Configure network access for the machine or hosting service that will connect.
3. Copy the MongoDB driver connection string into the backend environment as `MONGO_URI`.
4. Do not commit the real connection string or any `.env` file.

## Backend installation and startup

From the repository root:

```sh
npm install
```

Create a root `.env` based on `.env.example` and fill in local values:

| Variable | Required | Description |
|---|---:|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `PORT` | No | API port; defaults to `3000` |
| `CORS_ORIGIN` | Production | Comma-separated allowed frontend origin(s); leave unset for local development |
| `JWT_SECRET` | Yes | Unique random signing secret, at least 32 characters |
| `JWT_EXPIRES_IN` | No | JWT lifetime; defaults to `8h` |
| `ADMIN_EMAIL` | Yes | Email for one-time initial admin creation |
| `ADMIN_PASSWORD` | Yes | Initial admin password: at least 12 characters with uppercase, lowercase, number, and special character |

The values in `.env.example` are placeholders and must be replaced. Do not reuse them as production credentials.

Start the API:

```sh
npm start
```

Run backend tests without connecting to MongoDB:

```sh
npm test
```

The authentication tests stub database model calls and do not modify student records.

## Frontend installation and startup

In another terminal:

```sh
cd client
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173). By default the client uses the configured production API URL. For local API development, create `client/.env.local` with:

```dotenv
VITE_API_URL=http://localhost:3000
```

Local environment files are ignored by Git. `VITE_API_URL` is a public API base URL, not a place for secrets. For a production build:

```sh
npm run lint
npm test
npm run build
```

The client uses `client/.env.production` as the deployed API base URL unless overridden by the deployment environment.

## REST API

Student endpoints require `Authorization: Bearer <JWT>`. Login is public.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/login` | Sign in with admin email and password |
| `GET` | `/auth/me` | Return the authenticated admin identity |
| `POST` | `/auth/logout` | Revoke the current admin token |
| `GET` | `/students` | List records; supports `q`, `department`, `semester`, `sortBy`, and `order` query parameters |
| `GET` | `/students/stats/overview` | Total and department distribution |
| `GET` | `/students/:id` | Get a student by student ID |
| `GET` | `/students/search/:department` | Get students in a department |
| `POST` | `/students` | Create a student |
| `PUT` | `/students/:id` | Update a student by student ID |
| `DELETE` | `/students/:id` | Delete a student by student ID |

Student request fields are `studentId`, `name`, `department`, and `semester` (integer from 1 to 8). List search matches name and student ID. Sorting uses `sortBy=name|studentId|semester` and `order=asc|desc`. Invalid inputs return client errors; unauthorized or invalid tokens are rejected with `401`.

## Deployment

The project is deployed on Render with MongoDB Atlas:

- **Backend Web Service:** repository root; build command `npm install`; start command `npm start`.
- **Frontend Static Site:** root directory `client`; build command `npm install && npm run build`; publish directory `dist`.
- Set backend `CORS_ORIGIN` to the exact deployed frontend origin.
- Set backend secrets (`MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) in the hosting provider's environment settings, not in Git.
- The frontend's production API URL is configured in the tracked `client/.env.production`; override it with the public `VITE_API_URL` build variable only when required.

## Screenshots / Application Preview

The following screenshots show the main CampusDesk pages and student-management workflows. Several images display student names and IDs; confirm that this information is approved for public sharing before publishing the screenshots.

### Login

![CampusDesk administrator login page](screenshots/01-login.png)

The two-panel login page with the CampusDesk branding and administrator form.

### Dashboard

![Dashboard overview with statistics and charts](screenshots/02-dashboard-top.png)

The dashboard overview, including student statistics and department and semester charts.

![Dashboard recent records and enrollment summary](screenshots/03-dashboard-bottom.png)

The lower dashboard panels show recent student records and an enrollment summary.

### Student Management

![Student directory](screenshots/04-students.png)

The student directory with record details and available management actions.

### Filtering

![Student directory with search applied](screenshots/05-search-filters.png)

The directory after applying a name search.

![Student directory filtered by department](screenshots/08-depatment-filter.png)

The directory filtered to students in a selected department.

![Student directory filtered by semester](screenshots/09-semester-filter.png)

The directory filtered to students in a selected semester.

### Departments

![Departments page with student counts](screenshots/06-depatments.png)

Department cards display student counts based on the available student records.

### Semesters

![Semesters page with enrollment counts](screenshots/07-semesters.png)

Semester 1 through Semester 8 cards show their current enrollment counts.

### CSV Export

![Student records exported to a spreadsheet](screenshots/10-csv-export.png)

An exported student CSV opened in a spreadsheet application.

## Future improvements

- Add paginated student listing for larger datasets.
- Add automated component and API integration coverage for student CRUD and filters.
- Add an admin-management interface with carefully scoped roles.
- Add accessible chart alternatives and downloadable analytics summaries.

## Author

Pradyumna Acharya
