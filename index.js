
const express = require("express");

const app = express();
const PORT = 3000;

app.use(express.json());

let students = [
    { id: 1, name: "Rahul", department: "CSE", semester: 3 },
    { id: 2, name: "Priya", department: "ECE", semester: 4 },
    { id: 3, name: "Arjun", department: "IT", semester: 5 }
];

let nextId = 4;

// GET all students
app.get("/students", (req, res) => {
    res.status(200).json(students);
});

// GET student by ID
app.get("/students/:id", (req, res) => {
    const id = Number(req.params.id);
    const student = students.find(s => s.id === id);

    if (!student) {
        return res.status(404).json({ message: "Student not found" });
    }

    res.status(200).json(student);
});

// POST new student
app.post("/students", (req, res) => {
    const { name, department, semester } = req.body;

    if (!name || typeof name !== "string" || !name.trim() ||
        !department || typeof department !== "string" ||
        !department.trim() || !Number.isInteger(semester) ||
        semester < 1 || semester > 8) {
        return res.status(400).json({ message: "Invalid student details" });
    }

    const newStudent = {
        id: nextId++,
        name: name.trim(),
        department: department.trim(),
        semester
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });
});

// PUT update student
app.put("/students/:id", (req, res) => {
    const id = Number(req.params.id);
    const student = students.find(s => s.id === id);

    if (!student) {
        return res.status(404).json({ message: "Student not found" });
    }

    const { name, department, semester } = req.body;

    if (!name || typeof name !== "string" || !name.trim() ||
        !department || typeof department !== "string" ||
        !department.trim() || !Number.isInteger(semester) ||
        semester < 1 || semester > 8) {
        return res.status(400).json({ message: "Invalid student details" });
    }

    student.name = name.trim();
    student.department = department.trim();
    student.semester = semester;

    res.status(200).json({
        message: "Student updated successfully",
        student
    });
});

// DELETE student
app.delete("/students/:id", (req, res) => {
    const id = Number(req.params.id);
    const index = students.findIndex(s => s.id === id);

    if (index === -1) {
        return res.status(404).json({ message: "Student not found" });
    }

    const deleted = students.splice(index, 1);

    res.status(200).json({
        message: "Student deleted successfully",
        student: deleted[0]
    });
});

// Search by department
app.get("/students/search/:department", (req, res) => {
    const department = req.params.department.toLowerCase();

    const result = students.filter(
        s => s.department.toLowerCase() === department
    );

    res.status(200).json(result);
});

// Invalid JSON and server error handling
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400) {
        return res.status(400).json({ message: "Invalid JSON" });
    }

    res.status(500).json({ message: "Internal server error" });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
