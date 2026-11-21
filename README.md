# Student Management REST API

A RESTful API built using Node.js, Express.js, MongoDB and Mongoose to manage student records.

## Technologies Used
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- Thunder Client / Postman

## Features
- Add new students
- Retrieve all students
- Retrieve a student by ID
- Update student details
- Delete student records
- Search students by department
- Schema validation
- Automatic timestamps

## Student Details
- Student ID
- Name
- Department
- Semester

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /students | Get all students |
| GET | /students/:id | Get student by ID |
| POST | /students | Add a new student |
| PUT | /students/:id | Update student |
| DELETE | /students/:id | Delete student |
| GET | /students/search/:department | Search by department |

## Setup Instructions

1. Clone the repository.

2. Install dependencies:

   npm install

3. Create a `.env` file in the project folder.

4. Add your MongoDB connection string:

   MONGO_URI=your_mongodb_connection_string

   PORT=3000

5. Start the server:

   node index.js

6. Server runs at:

   http://localhost:3000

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