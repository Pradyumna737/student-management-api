# Student Management System (MERN)

A full-stack MERN application for managing student records: a React admin dashboard backed by a Node.js/Express REST API with MongoDB Atlas and Mongoose.

**Repository:** https://github.com/Pradyumna737/student-management-api

## Features
- Admin dashboard with stats overview (total students, per-department counts)
- Student table with live search (by name or student ID)
- Filter by department and by semester
- Add, edit, and delete students with form validation and confirmation dialogs
- Success and error notifications; loading and empty states
- Fully responsive design for mobile and desktop
- REST API with input validation and consistent error handling
- Automatic timestamps via Mongoose
- Deployment-ready: configurable CORS and production API URL

## Technologies Used
- React.js (Vite) frontend with Lucide icons
- Node.js + Express.js REST API
- MongoDB Atlas with Mongoose
- CORS for frontend-backend communication

## Folder Structure
```
├── index.js              # Express API server (all routes)
├── models/Student.js     # Mongoose schema
├── .env.example          # Backend environment variable template
└── client/               # React frontend (Vite)
    ├── index.html
    ├── vite.config.js    # Dev proxy to backend
    ├── .env.example      # Frontend environment variable template
    └── src/
        ├── App.jsx       # Dashboard UI (stats, table, forms, dialogs)
        ├── api.js        # API client (fetch wrapper)
        ├── index.css     # Styles
        └── main.jsx      # App entry point
```

## Environment Variables

Never commit `.env` files or real credentials. Both `.env` files are git-ignored.

### Backend (`.env` in project root, see `.env.example`)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB Atlas connection string |
| `PORT` | No | API port (default 3000) |
| `CORS_ORIGIN` | No | Comma-separated allowed frontend origins (production) |

### Frontend (`client/.env`, see `client/.env.example`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Production only | Deployed backend URL (unset = use dev proxy) |

## Installation

1. Clone the repository:

   git clone https://github.com/Pradyumna737/student-management-api.git
   cd student-management-api

2. Install backend dependencies:

   npm install

3. Create a `.env` file in the project root (copy `.env.example`) and add your MongoDB Atlas connection string:

   MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority

   PORT=3000

4. Start the backend:

   npm start

5. In a second terminal, install and start the frontend:

   cd client
   npm install
   npm run dev

6. Open the dashboard at the URL Vite prints (default: http://localhost:5173). During development, `/api` requests are proxied to the backend on port 3000.

## MongoDB Atlas Setup

1. Create a free cluster at https://www.mongodb.com/cloud/atlas (M0 free tier is sufficient).
2. Create a database user (Database Access → Add New Database User).
3. Under Network Access, add your IP address (or `0.0.0.0/0` for deployment from hosting providers).
4. Get the connection string (Connect → Drivers) and put it in `.env` as `MONGO_URI`.
5. The database and collections are created automatically on first write.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /students | Get all students (supports `?q=&department=&semester=` filters) |
| GET | /students/stats/overview | Dashboard stats (total + per-department counts) |
| GET | /students/:id | Get student by ID |
| POST | /students | Add a new student |
| PUT | /students/:id | Update student |
| DELETE | /students/:id | Delete student |
| GET | /students/search/:department | Search by department |

## Deployment

The app is deployed on Render (free tier) with MongoDB Atlas as the database.

### Backend (Render Web Service)
- Root directory: repository root
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: `MONGO_URI` (Atlas connection string), `CORS_ORIGIN` (frontend URL)

### Frontend (Render Static Site)
- Root directory: `client`
- Build command: `npm install && npm run build`
- Publish directory: `client/dist`
- Environment variable: `VITE_API_URL` (backend URL, e.g. `https://<your-api>.onrender.com`)

After deploying both, set the backend's `CORS_ORIGIN` to the frontend URL and redeploy the backend so the API only accepts requests from your dashboard.

### Screenshots

Add dashboard screenshots here after deploying (drag images into the GitHub editor):
![Dashboard](docs/screenshot-dashboard.png)

## Author

Pradyumna Acharya
