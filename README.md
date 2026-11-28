# Student Management System (MERN)

A full-stack MERN application for managing student records: a React admin dashboard backed by the original Node.js/Express REST API with MongoDB Atlas and Mongoose.

## Technologies Used
- React.js (Vite) frontend
- Node.js + Express.js REST API
- MongoDB Atlas with Mongoose
- CORS for frontend-backend communication

## Features
- Admin dashboard with stats overview (total students, per-department counts)
- Student table with live search (name or student ID)
- Filter by department and semester
- Add, edit, and delete students with form validation and confirmation dialogs
- Responsive design for mobile and desktop
- Schema validation and automatic timestamps
- All original API endpoints preserved

## Project Structure
```
├── index.js              # Express API server
├── models/Student.js     # Mongoose schema
└── client/               # React frontend (Vite)
    └── src/
        ├── App.jsx       # Dashboard UI
        ├── api.js        # API client
        └── index.css     # Styles
```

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

## Setup Instructions

1. Clone the repository.

2. Install backend dependencies:

   npm install

3. Create a `.env` file in the project folder (see `.env.example`):

   MONGO_URI=your_mongodb_connection_string

   PORT=3000

4. Start the backend server:

   node index.js

5. In a second terminal, install and start the frontend:

   cd client
   npm install
   npm run dev

6. Open the dashboard at the URL Vite prints (default: http://localhost:5173).

The frontend proxies `/api` requests to the backend on port 3000 during development. For a custom backend URL, set `VITE_API_URL` in `client/.env`.

## Example POST Request

POST /students

```json
{
  "studentId": "101",
  "name": "Rahul",
  "department": "CSE",
  "semester": 3
}
```

## Database

Student records are stored in MongoDB Atlas using Mongoose.

## Author

Pradyumna Acharya
