# Student Management REST API

A REST API built using Node.js and Express.js to manage student records.

## Technologies
- Node.js
- Express.js
- JavaScript
- Postman

## Features
- Get all students
- Get student by ID
- Add a student
- Update student details
- Delete a student
- Search students by department
- Input validation
- Error handling

## Installation

Install dependencies:

    npm install

Start the server:

    node index.js

Server runs at:

    http://localhost:3000

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /students | Get all students |
| GET | /students/:id | Get student by ID |
| POST | /students | Add student |
| PUT | /students/:id | Update student |
| DELETE | /students/:id | Delete student |
| GET | /students/search/:department | Search by department |

## Author
Pradyumna Acharya